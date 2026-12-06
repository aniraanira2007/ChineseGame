import { supabaseClient } from "../supabaseClient.js";
import { getProfile } from "../profile.js";
import { showToast } from "./toast.js";
import "./quickAuthModal.css";

const GUEST_SKIP_KEY = "worldmates-auth-prompt-skipped-v1";
let authModalEl = null;
let currentMode = "login";
let onSuccessCallback = null;

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

export function closeQuickAuthModal({ markSkipped = false } = {}) {
  if (authModalEl) authModalEl.hidden = true;
  if (markSkipped) {
    try { sessionStorage.setItem(GUEST_SKIP_KEY, "1"); } catch { /* ignore */ }
  }
  onSuccessCallback = null;
}

function ensureAuthModal() {
  if (authModalEl) return authModalEl;
  authModalEl = document.createElement("div");
  authModalEl.id = "wm-quick-auth-modal";
  authModalEl.className = "wm-qauth-backdrop";
  authModalEl.hidden = true;

  authModalEl.addEventListener("click", event => {
    if (event.target === authModalEl || event.target.closest("[data-qauth-close]")) {
      closeQuickAuthModal({ markSkipped: true });
      return;
    }
    const tab = event.target.closest("[data-qauth-mode]");
    if (tab) {
      currentMode = tab.dataset.qauthMode;
      syncModeUi();
    }
  });

  window.addEventListener("keydown", e => {
    if (e.key === "Escape" && authModalEl && !authModalEl.hidden) {
      closeQuickAuthModal({ markSkipped: true });
    }
  });

  document.body.appendChild(authModalEl);
  return authModalEl;
}

function syncModeUi() {
  if (!authModalEl) return;
  const isSignup = currentMode === "signup";
  authModalEl.querySelectorAll("[data-qauth-mode]").forEach(btn => {
    btn.classList.toggle("is-active", btn.dataset.qauthMode === currentMode);
  });
  const passEl = authModalEl.querySelector("#wm-qauth-password");
  if (passEl) passEl.autocomplete = isSignup ? "new-password" : "current-password";
  const submitEl = authModalEl.querySelector("#wm-qauth-submit");
  if (submitEl && !submitEl.disabled) {
    submitEl.textContent = isSignup ? "Create Account & Continue →" : "Sign In Once & Continue →";
  }
}

export function openQuickAuthModal({
  title = "Sign In Once to Play & Buy",
  subtitle = "Sign in 1 time with Email & Password — you stay logged in automatically so buying Coins & saving outfits is 1-tap easy!",
  defaultMode = "login",
  onSuccess = null,
} = {}) {
  if (!supabaseClient) return;
  const el = ensureAuthModal();
  currentMode = defaultMode;
  onSuccessCallback = onSuccess;

  el.innerHTML = `
    <section class="wm-qauth-card" role="dialog" aria-modal="true" aria-labelledby="wm-qauth-title">
      <button type="button" class="wm-qauth-close" data-qauth-close aria-label="Close">×</button>
      <div class="wm-qauth-brand">
        <span class="wm-qauth-mark">友</span>
        <span>WORLDMATES ACCOUNT</span>
      </div>
      <h2 id="wm-qauth-title">${esc(title)}</h2>
      <p class="wm-qauth-sub">${esc(subtitle)}</p>

      <div class="wm-qauth-tabs" role="tablist">
        <button type="button" class="wm-qauth-tab ${currentMode === "login" ? "is-active" : ""}" data-qauth-mode="login">Sign In</button>
        <button type="button" class="wm-qauth-tab ${currentMode === "signup" ? "is-active" : ""}" data-qauth-mode="signup">Create Account</button>
      </div>

      <form class="wm-qauth-form" id="wm-qauth-form" novalidate>
        <label class="wm-qauth-field">
          <span>Email</span>
          <input id="wm-qauth-email" type="email" autocomplete="email" placeholder="you@example.com" required />
        </label>
        <label class="wm-qauth-field">
          <span>Password (8+ characters)</span>
          <input id="wm-qauth-password" type="password" autocomplete="${currentMode === "signup" ? "new-password" : "current-password"}" placeholder="••••••••" minlength="8" required />
        </label>
        <p class="wm-qauth-status" id="wm-qauth-status" hidden role="status"></p>
        <button type="submit" class="wm-qauth-submit" id="wm-qauth-submit">
          ${currentMode === "signup" ? "Create Account & Continue →" : "Sign In Once & Continue →"}
        </button>
      </form>

      <div class="wm-qauth-perks">
        <span>✓ Stay signed in automatically</span>
        <span>✓ 1-tap Coin purchases</span>
        <span>✓ Cloud save across devices</span>
      </div>

      <button type="button" class="wm-qauth-guest" data-qauth-close>Play as Guest for now →</button>
    </section>`;

  const form = el.querySelector("#wm-qauth-form");
  const emailEl = el.querySelector("#wm-qauth-email");
  const passEl = el.querySelector("#wm-qauth-password");
  const statusEl = el.querySelector("#wm-qauth-status");
  const submitEl = el.querySelector("#wm-qauth-submit");

  const setStatus = (msg, kind = "") => {
    if (!statusEl) return;
    statusEl.hidden = !msg;
    statusEl.className = `wm-qauth-status ${kind ? `is-${kind}` : ""}`;
    statusEl.textContent = msg;
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const email = emailEl.value.trim();
    const password = passEl.value;
    if (!email || password.length < 8) {
      setStatus("Enter a valid email and a password of at least 8 characters.", "error");
      return;
    }

    submitEl.disabled = true;
    submitEl.textContent = currentMode === "signup" ? "Creating account…" : "Signing in…";
    setStatus("");

    try {
      const p = getProfile();
      const result = currentMode === "signup"
        ? await supabaseClient.auth.signUp({
            email,
            password,
            options: { data: { username: p.name || "Worldmate" } },
          })
        : await supabaseClient.auth.signInWithPassword({ email, password });

      if (result.error) throw result.error;

      if (result.data.session?.user) {
        const cb = onSuccessCallback;
        closeQuickAuthModal();
        showToast("✓ Signed in! You'll stay logged in automatically.", "success", 3200);
        if (typeof cb === "function") {
          setTimeout(() => cb(result.data.session), 150);
        }
      } else {
        setStatus("✓ Account created! Check your email for the 1-click verification link, then click Sign In.", "success");
        currentMode = "login";
        submitEl.disabled = false;
        syncModeUi();
      }
    } catch (err) {
      setStatus(err?.message || "Could not sign in. Double-check your email and password.", "error");
      submitEl.disabled = false;
      syncModeUi();
    }
  });

  el.hidden = false;
  setTimeout(() => emailEl?.focus(), 60);
}

export async function mountOneTimeLoginExperience() {
  if (!supabaseClient) return;

  const topbarBtn = document.querySelector("#topbar-signin-btn");
  const syncTopbar = session => {
    if (topbarBtn) topbarBtn.hidden = Boolean(session?.user);
  };

  topbarBtn?.addEventListener("click", () => {
    openQuickAuthModal({
      title: "Sign In Once to Worldmates",
      subtitle: "Log in 1 time — your Coins, 3D outfits, pets & purchases save automatically with 1-tap PayPal checkout!",
    });
  });

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    syncTopbar(session);
  });

  const { data } = await supabaseClient.auth.getSession();
  syncTopbar(data?.session);

  // If already signed in, or returning from PayPal, or viewing a public verify page, never interrupt!
  const params = new URLSearchParams(window.location.search);
  if (data?.session?.user) return;
  if (params.has("paypal") || params.has("checkout")) return;
  if (window.location.hash.startsWith("#verify")) return;

  // Don't nag again in the same browser session if they chose "Play as Guest for now"
  try {
    if (sessionStorage.getItem(GUEST_SKIP_KEY) === "1") return;
  } catch { /* ignore */ }

  // Wait slightly so first-visit avatar setup (if open) doesn't collide; show cleanly right after load
  setTimeout(() => {
    const welcomeOpen = document.querySelector("#welcome-flow") && !document.querySelector("#welcome-flow").hidden;
    if (!welcomeOpen) {
      openQuickAuthModal({
        title: "Welcome to Worldmates!",
        subtitle: "Sign in 1 time before playing so your Coins, 3D avatars, and purchases save permanently — no need to type info again later!",
      });
    }
  }, 500);
}
