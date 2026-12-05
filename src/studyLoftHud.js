import { audio, LOFI_TRACKS } from "./audioEngine.js";

const FOCUS_STATUSES = [
  { id: "study-hsk", label: "📖 Studying HSK 1", short: "📖 HSK 1" },
  { id: "lofi-chill", label: "🎧 Lo-Fi Focus", short: "🎧 Lo-Fi" },
  { id: "hanzi", label: "✍️ Writing Hanzi", short: "✍️ Hanzi" },
  { id: "chatting", label: "💬 Open to Chat", short: "💬 Chat" },
  { id: "coffee", label: "☕ Coffee Break", short: "☕ Break" },
];

const LOFT_ROOM_MATES = [
  { name: "Mina", emoji: "📖", color: "#3b82f6" },
  { name: "Kenji", emoji: "🎧", color: "#6366f1" },
  { name: "Yuki", emoji: "✍️", color: "#ec4899" },
  { name: "Sora", emoji: "☕", color: "#10b981" },
  { name: "Kiki", emoji: "🎵", color: "#a855f7" },
];

export function mountStudyLoftHud(container, { onStatusChange, onToggleRoomView } = {}) {
  if (!container) return { show: () => {}, hide: () => {}, setStatus: () => {}, getStatus: () => "", setRoomViewActive: () => {} };

  let visible = false;
  let activeTrackIdx = 0;
  let playing = false;
  let volume = 0.65;
  let currentStatus = FOCUS_STATUSES[0].label;
  let roomViewActive = false;
  let pomoSeconds = 25 * 60;
  let pomoRunning = false;
  let pomoInterval = null;
  let clockInterval = null;

  const root = document.createElement("div");
  root.className = "gogh-lofi-hud";
  root.hidden = true;
  root.innerHTML = `
    <div class="gogh-room-friends" aria-label="Friends studying in this room">
      <span class="gogh-friends-count">👥 6 in room</span>
      <div class="gogh-friends-avatars">
        ${LOFT_ROOM_MATES.map(m => `<span class="gogh-friend-dot" style="--dot-bg:${m.color}" title="${m.name}">${m.emoji}</span>`).join("")}
      </div>
      <button type="button" class="gogh-cam-pill" id="gogh-room-view-btn" title="Toggle Wide gogh Corner Room View">🎥 Room View</button>
    </div>

    <div class="gogh-clock-card" aria-live="off">
      <div class="gogh-date" id="gogh-date-label">Tuesday, Dec 2</div>
      <div class="gogh-time" id="gogh-time-label">00:00</div>
    </div>

    <div class="gogh-player-dock" role="region" aria-label="Lo-Fi Study Radio">
      <div class="gogh-vinyl-disc" id="gogh-vinyl-disc" aria-hidden="true">
        <span class="gogh-vinyl-label" id="gogh-vinyl-label"></span>
        <span class="gogh-vinyl-hole"></span>
      </div>
      <div class="gogh-track-meta">
        <b id="gogh-track-title">Rainy Nanjing Lo-Fi</b>
        <small id="gogh-track-sub">南京路雨夜黑胶 · Cozy Study Radio</small>
      </div>
      <div class="gogh-player-controls">
        <button type="button" class="gogh-ctl-btn" id="gogh-prev" title="Previous Lo-Fi Track">⏮</button>
        <button type="button" class="gogh-ctl-btn is-play" id="gogh-play" title="Play / Pause Lo-Fi Beats">▶</button>
        <button type="button" class="gogh-ctl-btn" id="gogh-next" title="Next Lo-Fi Track">⏭</button>
      </div>
      <div class="gogh-pomo-wrap">
        <button type="button" class="gogh-pomo-btn" id="gogh-pomo-btn" title="25-min Pomodoro Focus Timer">⏱ <span id="gogh-pomo-time">25:00</span></button>
      </div>
      <label class="gogh-vol-wrap" title="Lo-Fi Volume">
        <span>🔊</span>
        <input type="range" id="gogh-vol-slider" min="0" max="100" value="65" />
      </label>
    </div>

    <div class="gogh-status-strip" role="group" aria-label="Study Focus Status">
      ${FOCUS_STATUSES.map((s, idx) => `<button type="button" class="gogh-status-pill ${idx === 0 ? "is-active" : ""}" data-focus-status="${s.label}">${s.short}</button>`).join("")}
    </div>
  `;
  container.appendChild(root);

  const dateEl = root.querySelector("#gogh-date-label");
  const timeEl = root.querySelector("#gogh-time-label");
  const vinylDisc = root.querySelector("#gogh-vinyl-disc");
  const vinylLabel = root.querySelector("#gogh-vinyl-label");
  const titleEl = root.querySelector("#gogh-track-title");
  const subEl = root.querySelector("#gogh-track-sub");
  const playBtn = root.querySelector("#gogh-play");
  const prevBtn = root.querySelector("#gogh-prev");
  const nextBtn = root.querySelector("#gogh-next");
  const pomoBtn = root.querySelector("#gogh-pomo-btn");
  const pomoTimeEl = root.querySelector("#gogh-pomo-time");
  const volSlider = root.querySelector("#gogh-vol-slider");
  const roomViewBtn = root.querySelector("#gogh-room-view-btn");

  roomViewBtn?.addEventListener("click", () => {
    roomViewBtn.blur();
    roomViewActive = !roomViewActive;
    roomViewBtn.classList.toggle("is-active", roomViewActive);
    roomViewBtn.textContent = roomViewActive ? "🎥 Follow View" : "🎥 Room View";
    onToggleRoomView?.(roomViewActive);
  });

  function updateClock() {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
    timeEl.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  }

  function renderTrack() {
    const track = LOFI_TRACKS[activeTrackIdx] || LOFI_TRACKS[0];
    titleEl.textContent = track.title;
    subEl.textContent = `${track.zh} · ${track.artist}`;
    vinylLabel.style.background = track.vinylColor || "#38bdf8";
    vinylDisc.classList.toggle("is-spinning", playing);
    playBtn.textContent = playing ? "⏸" : "▶";
  }

  function startTrack(idx) {
    activeTrackIdx = (idx + LOFI_TRACKS.length) % LOFI_TRACKS.length;
    const track = LOFI_TRACKS[activeTrackIdx];
    playing = true;
    audio.setLofiVolume?.(volume);
    audio.playLofiTrack?.(track.id);
    renderTrack();
  }

  function togglePlay() {
    if (playing) {
      playing = false;
      audio.stopLofiMusic?.(false);
    } else {
      startTrack(activeTrackIdx);
    }
    renderTrack();
  }

  function renderPomo() {
    const m = String(Math.floor(pomoSeconds / 60)).padStart(2, "0");
    const s = String(pomoSeconds % 60).padStart(2, "0");
    pomoTimeEl.textContent = `${m}:${s}`;
    pomoBtn.classList.toggle("is-running", pomoRunning);
  }

  playBtn.addEventListener("click", () => { playBtn.blur(); togglePlay(); });
  prevBtn.addEventListener("click", () => { prevBtn.blur(); startTrack(activeTrackIdx - 1); });
  nextBtn.addEventListener("click", () => { nextBtn.blur(); startTrack(activeTrackIdx + 1); });

  volSlider.addEventListener("input", () => {
    volume = Number(volSlider.value) / 100;
    audio.setLofiVolume?.(volume);
  });

  pomoBtn.addEventListener("click", () => {
    pomoBtn.blur();
    if (pomoRunning) {
      pomoRunning = false;
      clearInterval(pomoInterval);
      pomoInterval = null;
    } else {
      if (pomoSeconds <= 0) pomoSeconds = 25 * 60;
      pomoRunning = true;
      pomoInterval = setInterval(() => {
        pomoSeconds = Math.max(0, pomoSeconds - 1);
        renderPomo();
        if (pomoSeconds === 0) {
          pomoRunning = false;
          clearInterval(pomoInterval);
          pomoInterval = null;
          audio.playFortuneBell?.();
        }
      }, 1000);
    }
    renderPomo();
  });

  root.querySelectorAll("[data-focus-status]").forEach(btn => {
    btn.addEventListener("click", () => {
      btn.blur();
      currentStatus = btn.dataset.focusStatus;
      root.querySelectorAll("[data-focus-status]").forEach(b => b.classList.toggle("is-active", b === btn));
      onStatusChange?.(currentStatus);
    });
  });

  updateClock();
  renderTrack();
  renderPomo();

  return {
    show(autoPlay = true) {
      visible = true;
      root.hidden = false;
      updateClock();
      if (!clockInterval) clockInterval = setInterval(updateClock, 15000);
      if (autoPlay && !playing) startTrack(activeTrackIdx);
      else renderTrack();
      onStatusChange?.(currentStatus);
    },
    hide(stopAudio = true) {
      visible = false;
      root.hidden = true;
      if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
      if (stopAudio && playing) {
        playing = false;
        audio.stopLofiMusic?.(true);
        renderTrack();
      }
    },
    isVisible: () => visible,
    isPlaying: () => playing,
    getStatus: () => currentStatus,
    setRoomViewActive(active) {
      roomViewActive = Boolean(active);
      if (roomViewBtn) {
        roomViewBtn.classList.toggle("is-active", roomViewActive);
        roomViewBtn.textContent = roomViewActive ? "🎥 Follow View" : "🎥 Room View";
      }
    },
  };
}
