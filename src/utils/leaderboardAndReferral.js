import { supabaseClient } from "../supabaseClient.js";
import { getProfile, updateProfile } from "../profile.js";
import { showToast } from "./toast.js";
import { t } from "./i18n.js";
import { openQuickAuthModal } from "./quickAuthModal.js";
import "./leaderboardAndReferral.css";

const PENDING_REF_KEY = "worldmates-pending-ref-v1";
const REF_CODE_REGEX = /^WM-[A-Z0-9]{4,12}$/i;

const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

let currentSession = null;
let cachedRows = [];
let activeSort = "xp"; // "xp" | "streak" | "lessons"
let invitedFriendsCount = 0;
let lastSyncAt = 0;
let hubRoot = null;
let syncInFlight = false;

export function getReferralCodeForUser(userId) {
  if (!userId) return "";
  return `WM-${String(userId).replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export function getPendingReferralCode() {
  try {
    const val = localStorage.getItem(PENDING_REF_KEY) || "";
    return REF_CODE_REGEX.test(val) ? val.toUpperCase() : "";
  } catch {
    return "";
  }
}

function clearPendingReferralCode() {
  try { localStorage.removeItem(PENDING_REF_KEY); } catch { /* ignore */ }
}

export function captureIncomingReferral() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get("ref") || "").trim().toUpperCase();
    if (raw && REF_CODE_REGEX.test(raw)) {
      localStorage.setItem(PENDING_REF_KEY, raw);
      params.delete("ref");
      const nextSearch = params.toString() ? `?${params.toString()}` : "";
      window.history.replaceState({}, "", `${window.location.pathname}${nextSearch}${window.location.hash}`);
    }
  } catch { /* ignore */ }
}

export function getPersonalInviteUrl() {
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`;
  const code = getReferralCodeForUser(currentSession?.user?.id);
  return code ? `${base}?ref=${encodeURIComponent(code)}` : base;
}

async function fetchLeaderboardRows() {
  if (!supabaseClient) return [];
  const orderCol = activeSort === "streak" ? "streak" : activeSort === "lessons" ? "lessons" : "xp";
  const { data, error } = await supabaseClient
    .from("leaderboard_entries")
    .select("user_id, display_name, country, xp, level, lessons, streak, referral_code, updated_at")
    .order(orderCol, { ascending: false })
    .order("xp", { ascending: false })
    .limit(10);
  if (error) return cachedRows;
  cachedRows = data || [];
  return cachedRows;
}

export async function syncLeaderboardAndReferrals(sessionOverride = null, { force = false } = {}) {
  if (!supabaseClient) return;
  if (syncInFlight && !force) return;
  syncInFlight = true;
  try {
    let session = sessionOverride;
    if (!session) {
      const { data } = await supabaseClient.auth.getSession();
      session = data?.session || null;
    }
    currentSession = session;
    if (!session?.user?.id) {
      renderHub();
      return;
    }

    const now = Date.now();
    if (!force && now - lastSyncAt < 8000) return;
    lastSyncAt = now;

    const uid = session.user.id;
    const myCode = getReferralCodeForUser(uid);
    const p = getProfile();
    const displayName = (p.name && p.name !== "Little learner" ? p.name : (session.user.email || "Explorer").split("@")[0]).slice(0, 28) || "Explorer";
    const level = Math.max(1, Math.floor((Number(p.xp) || 0) / 80) + 1);

    await supabaseClient.from("leaderboard_entries").upsert({
      user_id: uid,
      display_name: displayName,
      country: String(p.country || "").slice(0, 36),
      xp: Math.max(0, Math.floor(Number(p.xp) || 0)),
      level,
      lessons: Math.max(0, Math.floor(Number(p.lessons) || 0)),
      streak: Math.max(0, Math.floor(Number(p.studyStreak) || 0)),
      referral_code: myCode,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });

    // 1. Claim incoming referral bonus (+20 Coins for the invited friend, once per account)
    const pendingCode = getPendingReferralCode();
    if (pendingCode && pendingCode !== myCode) {
      const { data: refRow } = await supabaseClient
        .from("leaderboard_entries")
        .select("user_id, display_name")
        .eq("referral_code", pendingCode)
        .maybeSingle();

      if (refRow?.user_id && refRow.user_id !== uid) {
        const { error: insErr } = await supabaseClient.from("player_referrals").insert({
          referrer_user_id: refRow.user_id,
          referred_user_id: uid,
          referral_code: pendingCode,
          referrer_coins: 30,
          referred_coins: 20,
        });
        if (!insErr) {
          const latest = getProfile();
          updateProfile({ coins: (Number(latest.coins) || 0) + 20 });
          showToast(t("refWelcomeToast", { name: refRow.display_name || "Friend" }), "success", 5200);
          clearPendingReferralCode();
        } else if (insErr.code === "23505") {
          clearPendingReferralCode();
        }
      } else {
        clearPendingReferralCode();
      }
    } else if (pendingCode === myCode) {
      clearPendingReferralCode();
    }

    // 2. Claim outgoing referral rewards (+30 Coins per friend who joined via my link)
    const { data: myRefs } = await supabaseClient
      .from("player_referrals")
      .select("id, referrer_coins, claimed_by_referrer")
      .eq("referrer_user_id", uid);

    if (Array.isArray(myRefs)) {
      invitedFriendsCount = myRefs.length;
      const unclaimed = myRefs.filter(r => !r.claimed_by_referrer);
      if (unclaimed.length > 0) {
        const bonusCoins = unclaimed.reduce((sum, r) => sum + (Number(r.referrer_coins) || 30), 0);
        const ids = unclaimed.map(r => r.id);
        const { error: updErr } = await supabaseClient
          .from("player_referrals")
          .update({ claimed_by_referrer: true })
          .in("id", ids)
          .eq("referrer_user_id", uid);
        if (!updErr && bonusCoins > 0) {
          const latest = getProfile();
          updateProfile({ coins: (Number(latest.coins) || 0) + bonusCoins });
          showToast(t("refRewardToast", { count: unclaimed.length, coins: bonusCoins }), "success", 5500);
        }
      }
    }

    await fetchLeaderboardRows();
    renderHub();
  } catch {
    // Non-fatal if offline
  } finally {
    syncInFlight = false;
  }
}

function renderHub() {
  if (!hubRoot) return;
  const uid = currentSession?.user?.id || "";
  const myCode = getReferralCodeForUser(uid);
  const inviteUrl = getPersonalInviteUrl();
  const pendingRef = !uid ? getPendingReferralCode() : "";
  const p = getProfile();

  const bannerHtml = pendingRef
    ? `<div class="wm-ref-banner" role="status">
        <div class="wm-ref-banner-copy">
          <span class="wm-ref-banner-icon">🎁</span>
          <div>
            <b>${esc(t("refBannerTitle", { code: pendingRef }))}</b>
            <small>${esc(t("refBannerDesc"))}</small>
          </div>
        </div>
        <button type="button" class="wm-ref-banner-cta" data-ref-signin-claim>${esc(t("refBannerCta"))}</button>
      </div>`
    : "";

  const rowsToShow = cachedRows.length > 0
    ? cachedRows
    : [{
        user_id: uid || "local-me",
        display_name: p.name || "Little learner",
        country: p.country || "",
        xp: Math.max(0, Number(p.xp) || 0),
        level: Math.max(1, Math.floor((Number(p.xp) || 0) / 80) + 1),
        lessons: Math.max(0, Number(p.lessons) || 0),
        streak: Math.max(0, Number(p.studyStreak) || 0),
      }];

  const rowsHtml = rowsToShow.map((row, idx) => {
    const rank = idx + 1;
    const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
    const isMe = (uid && row.user_id === uid) || (!uid && row.user_id === "local-me");
    const initial = String(row.display_name || "友").trim().charAt(0).toUpperCase() || "友";
    const primaryMetric = activeSort === "streak"
      ? `🔥 ${row.streak || 0}`
      : activeSort === "lessons"
        ? `📚 ${row.lessons || 0}`
        : `✦ ${row.xp || 0} XP`;
    const subMetric = activeSort === "streak"
      ? `${row.xp || 0} XP`
      : activeSort === "lessons"
        ? `${row.xp || 0} XP`
        : `${t("lbLessonsShort", { n: row.lessons || 0 })} · 🔥 ${row.streak || 0}`;
    return `
      <div class="wm-lb-row ${rank <= 3 ? `is-top${rank}` : ""} ${isMe ? "is-me" : ""}">
        <span class="wm-lb-rank">${medal}</span>
        <span class="wm-lb-avatar">${esc(initial)}</span>
        <div class="wm-lb-meta">
          <span class="wm-lb-name">${esc(row.display_name || "Explorer")}${isMe ? `<span class="wm-lb-you">${esc(t("lbYouTag"))}</span>` : ""}</span>
          <span class="wm-lb-sub">Lv.${row.level || 1}${row.country ? ` · ${esc(row.country)}` : ""}</span>
        </div>
        <div class="wm-lb-score">${primaryMetric}<small>${esc(subMetric)}</small></div>
      </div>`;
  }).join("");

  hubRoot.innerHTML = `
    <section class="wm-community-hub" aria-label="Global Leaderboard and Friend Referrals">
      ${bannerHtml}
      <article class="wm-lb-card">
        <div class="wm-hub-head">
          <div>
            <p class="wm-hub-kicker">${esc(t("lbKicker"))}</p>
            <h3>🏆 ${esc(t("lbTitle"))}</h3>
          </div>
          <button type="button" class="wm-lb-refresh" data-lb-refresh>↻ ${esc(t("lbRefresh"))}</button>
        </div>
        <div class="wm-lb-tabs" role="tablist">
          <button type="button" class="wm-lb-tab ${activeSort === "xp" ? "is-active" : ""}" data-lb-sort="xp">⚡ ${esc(t("lbTabXp"))}</button>
          <button type="button" class="wm-lb-tab ${activeSort === "streak" ? "is-active" : ""}" data-lb-sort="streak">🔥 ${esc(t("lbTabStreak"))}</button>
          <button type="button" class="wm-lb-tab ${activeSort === "lessons" ? "is-active" : ""}" data-lb-sort="lessons">📚 ${esc(t("lbTabLessons"))}</button>
        </div>
        <div class="wm-lb-list">${rowsHtml}</div>
      </article>

      <article class="wm-invite-card">
        <div class="wm-hub-head">
          <div>
            <p class="wm-hub-kicker">${esc(t("refKicker"))}</p>
            <h3>🎁 ${esc(t("refTitle"))}</h3>
          </div>
        </div>
        <div class="wm-invite-rewards">
          <div class="wm-invite-pill"><b>+◉ 30</b><span>${esc(t("refYouGet"))}</span></div>
          <div class="wm-invite-pill"><b>+◉ 20</b><span>${esc(t("refFriendGets"))}</span></div>
        </div>
        <p class="wm-invite-desc">${esc(t("refDesc"))}</p>
        ${uid
          ? `<div class="wm-invite-code-box">
              <input type="text" readonly value="${esc(inviteUrl)}" aria-label="Your invite link" data-ref-input />
              <button type="button" class="wm-invite-copy-btn" data-ref-copy>📋 ${esc(t("refCopyBtn"))}</button>
            </div>
            <div class="wm-invite-actions">
              <button type="button" class="wm-invite-primary" data-ref-share>📤 ${esc(t("refShareBtn"))}</button>
            </div>
            <div class="wm-invite-stats">
              <span>${esc(t("refCodeLabel"))}: <strong>${esc(myCode)}</strong></span>
              <span>${esc(t("refInvitedCount", { n: invitedFriendsCount }))} · <strong>+◉ ${invitedFriendsCount * 30}</strong></span>
            </div>`
          : `<div class="wm-invite-actions">
              <button type="button" class="wm-invite-primary" data-ref-signin-unlock>🔑 ${esc(t("refSignInUnlock"))}</button>
            </div>
            <div class="wm-invite-stats">
              <span>${esc(t("refGuestNote"))}</span>
            </div>`}
      </article>
    </section>`;
}

export function mountHomeCommunityHub(root) {
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = "true";
  hubRoot = root;

  root.addEventListener("click", async event => {
    const sortBtn = event.target.closest("[data-lb-sort]");
    if (sortBtn) {
      activeSort = sortBtn.dataset.lbSort || "xp";
      await fetchLeaderboardRows();
      renderHub();
      return;
    }

    if (event.target.closest("[data-lb-refresh]")) {
      await syncLeaderboardAndReferrals(null, { force: true });
      await fetchLeaderboardRows();
      renderHub();
      showToast(t("lbRefreshedToast"), "info", 1800);
      return;
    }

    if (event.target.closest("[data-ref-signin-unlock]") || event.target.closest("[data-ref-signin-claim]")) {
      const ok = await openQuickAuthModal({ mode: "signup" });
      if (ok) {
        await syncLeaderboardAndReferrals(null, { force: true });
      }
      return;
    }

    if (event.target.closest("[data-ref-copy]")) {
      const url = getPersonalInviteUrl();
      try {
        await navigator.clipboard.writeText(url);
        showToast(t("refCopiedToast"), "success", 2800);
      } catch {
        const inp = root.querySelector("[data-ref-input]");
        inp?.select?.();
        showToast(t("refCopiedToast"), "info", 2800);
      }
      return;
    }

    if (event.target.closest("[data-ref-share]")) {
      const url = getPersonalInviteUrl();
      try {
        if (navigator.share) {
          await navigator.share({
            title: "Worldmates — 3D Shanghai & Mandarin",
            text: t("refShareText"),
            url,
          });
          return;
        }
        await navigator.clipboard.writeText(url);
        showToast(t("refCopiedToast"), "success", 2800);
      } catch (err) {
        if (err?.name !== "AbortError") {
          showToast(t("refCopiedToast"), "info", 2800);
        }
      }
    }
  });

  renderHub();

  if (supabaseClient) {
    supabaseClient.auth.getSession().then(async ({ data }) => {
      currentSession = data?.session || null;
      await fetchLeaderboardRows();
      renderHub();
      if (currentSession) {
        syncLeaderboardAndReferrals(currentSession, { force: true });
      }
    });

    supabaseClient.auth.onAuthStateChange((_ev, session) => {
      currentSession = session || null;
      if (session) {
        syncLeaderboardAndReferrals(session, { force: true });
      } else {
        invitedFriendsCount = 0;
        renderHub();
      }
    });
  }

  window.addEventListener("worldmates:lang-change", renderHub);
  window.addEventListener("lantern:profile", () => {
    if (currentSession) syncLeaderboardAndReferrals(currentSession);
    else renderHub();
  });
}
