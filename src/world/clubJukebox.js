import { audio, CLUB_TRACKS } from "../audioEngine.js";
import { getProfile, updateProfile } from "../profile.js";
import { speakMandarin } from "../utils/mandarinVoice.js";
import { showToast } from "../utils/toast.js";
import { openBuyCoinsModal } from "../utils/coinUpsellModal.js";

const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function isClubTrackOwned(track) {
  if (!track || (track.coins || 0) <= 0) return true;
  const owned = new Set(getProfile().ownedItems || []);
  return owned.has(`track:${track.id}`);
}

export function unlockClubTrack(track) {
  if (!track) return { ok: false, reason: "Unknown track." };
  if (isClubTrackOwned(track)) return { ok: true, alreadyOwned: true };
  const p = getProfile();
  const cost = track.coins || 0;
  if ((p.coins || 0) < cost) {
    return {
      ok: false,
      needCoins: cost,
      haveCoins: p.coins || 0,
      reason: `Need ◉ ${cost} Coins (you have ◉ ${p.coins || 0}). Top up in Coin Bank ($1 = ◉ 20) or play Boba Rush!`,
    };
  }
  const nextOwned = [...new Set([...(p.ownedItems || []), `track:${track.id}`])];
  const nextAch = [...new Set([...(p.achievements || []), "shanghai-dj"])];
  updateProfile({
    coins: (p.coins || 0) - cost,
    ownedItems: nextOwned,
    achievements: nextAch,
  });
  return { ok: true, cost };
}

export function createClubJukebox(container, { onCelebrate } = {}) {
  let modal = null;
  let previewTimer = null;
  let previewingId = null;

  function clearPreview(restoreTrackId = null) {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    previewingId = null;
    if (restoreTrackId) audio.playClubTrack(restoreTrackId);
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "wm-arcade-backdrop";
    modal.id = "wm-jukebox-modal";
    modal.hidden = true;
    modal.addEventListener("click", event => {
      if (event.target === modal || event.target.closest("[data-jb-close]")) { close(); return; }

      if (event.target.closest("[data-jb-buy-coins]")) {
        close();
        window.location.hash = "#club";
        return;
      }

      if (event.target.closest("[data-jb-pause]")) {
        clearPreview();
        audio.stopClubMusic(false);
        showToast("⏸️ Bar DJ music paused.", "info", 1800);
        render();
        return;
      }

      const prevBtn = event.target.closest("[data-jb-preview]");
      if (prevBtn) {
        const tid = prevBtn.dataset.jbPreview;
        const track = CLUB_TRACKS.find(t => t.id === tid);
        if (!track) return;
        const prevPlaying = audio.getClubState().track?.id || CLUB_TRACKS[0].id;
        clearPreview();
        previewingId = tid;
        audio.playClubTrack(tid);
        showToast(`🎧 5s Preview: ${track.title} (${track.bpm} BPM) — Unlock for ◉ ${track.coins} Coins!`, "info", 2800);
        render();
        previewTimer = setTimeout(() => {
          if (previewingId === tid) {
            clearPreview(isClubTrackOwned(CLUB_TRACKS.find(t => t.id === prevPlaying)) ? prevPlaying : CLUB_TRACKS[0].id);
            render();
          }
        }, 5000);
        return;
      }

      const playBtn = event.target.closest("[data-jb-play]");
      if (playBtn) {
        const tid = playBtn.dataset.jbPlay;
        const track = CLUB_TRACKS.find(t => t.id === tid);
        if (!track) return;
        clearPreview();
        if (!isClubTrackOwned(track)) {
          const res = unlockClubTrack(track);
          if (!res.ok) {
            openBuyCoinsModal({ itemName: `DJ Track: ${track.title}`, neededCoins: track.coins, currentCoins: res.haveCoins });
            render();
            return;
          }
          audio.playCoinSound?.();
          onCelebrate?.();
          showToast(`🎶 Unlocked "${track.title}" for ◉ ${track.coins} Coins! Spinning live now!`, "success", 3000);
        } else {
          showToast(`🎧 DJ Nova spinning: ${track.emoji} ${track.title} (${track.bpm} BPM)`, "success", 2200);
        }
        audio.playClubTrack(tid);
        if (track.zh) speakMandarin(`现在播放，${track.zh}`, 0.95);
        render();
      }
    });
    (container || document.body).append(modal);
    return modal;
  }

  function render() {
    if (!modal) return;
    const p = getProfile();
    const state = audio.getClubState();
    const playing = state.playing;
    const activeId = state.track?.id;

    modal.innerHTML = `
      <section class="wm-arcade-card wm-jukebox-card" role="dialog" aria-modal="true" aria-label="Shanghai Club DJ Jukebox">
        <header class="wm-arcade-head">
          <div>
            <span class="wm-arcade-kicker">SHANGHAI NEON BAR · YOUR COINS: ◉ ${p.coins || 0}</span>
            <h2>🎧 Club DJ Jukebox</h2>
          </div>
          <button type="button" class="wm-arcade-close" data-jb-close aria-label="Close">×</button>
        </header>
        <p class="wm-jukebox-sub">Track #1 is <b>FREE</b>. Unlock 7 VIP DJ tracks permanently with <b>◉ 8–20 Coins</b> (or top up <b>$1 = ◉ 20 Coins</b> in Fashion Shop)!</p>

        <div class="wm-jukebox-list">
          ${CLUB_TRACKS.map(t => {
            const owned = isClubTrackOwned(t);
            const isSpinning = playing && activeId === t.id && previewingId !== t.id;
            const isPrev = previewingId === t.id;
            return `
              <article class="wm-jb-row ${isSpinning ? "is-spinning" : ""} ${owned ? "is-owned" : ""}">
                <div class="wm-jb-emoji">${t.emoji}</div>
                <div class="wm-jb-info">
                  <b>${h(t.title)} <span lang="zh" class="wm-jb-zh">${h(t.zh)}</span></b>
                  <small>${h(t.vibe)} · ${t.bpm} BPM</small>
                </div>
                <div class="wm-jb-actions">
                  ${owned
                    ? `<button type="button" class="wm-jb-btn ${isSpinning ? "is-active" : "is-play"}" data-jb-play="${t.id}">${isSpinning ? "🔊 Spinning" : "▶ Play"}</button>`
                    : `<button type="button" class="wm-jb-btn is-preview" data-jb-preview="${t.id}">${isPrev ? "🎵 5s…" : "▶ Preview"}</button>
                       <button type="button" class="wm-jb-btn is-buy" data-jb-play="${t.id}">◉ ${t.coins}</button>`}
                </div>
              </article>`;
          }).join("")}
        </div>

        <div class="wm-arcade-footer-btns">
          <button type="button" class="wm-arcade-secondary" data-jb-pause ${playing ? "" : "disabled"}>⏸ Pause Beat</button>
          <button type="button" class="wm-arcade-primary" data-jb-buy-coins>💰 Get More Coins ($1 = ◉ 20) →</button>
        </div>
      </section>`;
  }

  function open() {
    ensureModal();
    modal.hidden = false;
    render();
  }

  function close() {
    clearPreview();
    if (modal) modal.hidden = true;
  }

  return { open, close, get isOpen() { return Boolean(modal && !modal.hidden); } };
}
