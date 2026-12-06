import * as THREE from "three";
import { getProfile, updateProfile } from "../profile.js";
import { showToast } from "../utils/toast.js";
import { audio } from "../audioEngine.js";

const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const DAILY_REWARDS = [
  { day: 1, icon: "💰", label: "+25 Coins",      coins: 25,  xp: 10, treats: 0 },
  { day: 2, icon: "✨", label: "+40 XP · +15◉",  coins: 15,  xp: 40, treats: 0 },
  { day: 3, icon: "🧋", label: "+45 Coins",      coins: 45,  xp: 15, treats: 1 },
  { day: 4, icon: "📚", label: "+60 XP · +25◉",  coins: 25,  xp: 60, treats: 0 },
  { day: 5, icon: "🏮", label: "+75 Coins",      coins: 75,  xp: 25, treats: 1 },
  { day: 6, icon: "🐾", label: "+4 Pet Treats",  coins: 35,  xp: 30, treats: 4 },
  { day: 7, icon: "👑", label: "+150 Coins!",    coins: 150, xp: 80, treats: 3 },
];

export const NPC_FRIEND_ROSTER = [
  { id: "npc-mei",  name: "小梅 Mei",        icon: "📸", role: "Bund Exchange Student", zh: "外滩的夜景真漂亮！" },
  { id: "npc-lin",  name: "林店长 Lin",      icon: "🧋", role: "HeyTea Boba Master",    zh: "欢迎光临喜茶！喝奶茶吗？" },
  { id: "npc-yuki", name: "由纪 Yuki",       icon: "🥟", role: "Food Street Explorer",  zh: "小笼包和煎饼果子真好吃！" },
  { id: "npc-kai",  name: "阿凯 Kai",        icon: "🏙️", role: "Skybridge Guide",       zh: "在天桥上看东方明珠！" },
  { id: "npc-chen", name: "陈老师 Chen",     icon: "📚", role: "Mandarin Teacher",      zh: "每天学五个生词，慢慢来！" },
  { id: "npc-wang", name: "王大爷 Wang",     icon: "🚋", role: "Old Shanghai Local",    zh: "铛铛车是老上海的回忆！" },
];

export function isDailyChestReady() {
  const dc = getProfile().dailyChest || {};
  return dc.lastClaimDate !== todayStr();
}

export function getNpcLevelInfo(points = 0) {
  const lv = points >= 200 ? 5 : points >= 120 ? 4 : points >= 60 ? 3 : points >= 25 ? 2 : 1;
  const titles = { 1: "New Friend", 2: "Classmate", 3: "City Buddy", 4: "Bestie", 5: "Shanghai Soulmate" };
  const nextThreshold = lv === 1 ? 25 : lv === 2 ? 60 : lv === 3 ? 120 : lv === 4 ? 200 : 200;
  return { lv, title: titles[lv], nextThreshold, pct: lv === 5 ? 100 : Math.min(100, Math.round((points / nextThreshold) * 100)) };
}

export function addNpcFriendship(npcId, deltaPoints = 15, displayName = "Friend") {
  const p = getProfile();
  const friends = { ...(p.npcFriends || {}) };
  const prev = friends[npcId] || { points: 0 };
  const oldLv = getNpcLevelInfo(prev.points).lv;
  const nextPts = (prev.points || 0) + deltaPoints;
  const nextInfo = getNpcLevelInfo(nextPts);
  friends[npcId] = { points: nextPts };
  let bonusCoins = 0;
  if (nextInfo.lv > oldLv) {
    bonusCoins = nextInfo.lv * 15;
    showToast(`❤️ ${displayName} reached Friendship Lv.${nextInfo.lv} (${nextInfo.title})! +◉ ${bonusCoins} Coins!`, "success", 3400);
  }
  updateProfile({
    npcFriends: friends,
    coins: (p.coins || 0) + bonusCoins,
  });
  return nextInfo;
}

export function createDailyAndFriendsHub(container, { onSpeakWithNpc, onLaunchFireworks } = {}) {
  let modal = null;
  let activeTab = "daily"; // "daily" | "friends"

  function claimToday() {
    const today = todayStr();
    const p = getProfile();
    const dc = p.dailyChest || { streak: 0, lastClaimDate: null };
    if (dc.lastClaimDate === today) {
      showToast("✓ Today’s Daily Gift is already claimed! Come back tomorrow.", "info", 2200);
      return;
    }
    const nextDay = ((Number(dc.streak) || 0) % 7) + 1;
    const reward = DAILY_REWARDS[nextDay - 1];
    const pet = { ...(p.pet || {}), treats: ((p.pet?.treats) || 0) + (reward.treats || 0) };
    updateProfile({
      coins: (p.coins || 0) + reward.coins,
      xp: (p.xp || 0) + reward.xp,
      pet,
      dailyChest: { streak: nextDay, lastClaimDate: today },
    });
    audio.playCoinSound?.();
    showToast(`🎁 Day ${nextDay} Chest Opened! ${reward.label}`, "success", 3200);
    window.dispatchEvent(new CustomEvent("worldmates:daily-claimed"));
    render();
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "wm-arcade-backdrop";
    modal.id = "wm-daily-hub-modal";
    modal.hidden = true;
    modal.addEventListener("click", event => {
      if (event.target === modal || event.target.closest("[data-daily-close]")) { close(); return; }
      const tabBtn = event.target.closest("[data-daily-tab]");
      if (tabBtn) { activeTab = tabBtn.dataset.dailyTab; render(); return; }
      if (event.target.closest("[data-daily-claim]")) { claimToday(); return; }
      if (event.target.closest("[data-daily-fireworks]")) {
        onLaunchFireworks?.();
        close();
        return;
      }
      const speakBtn = event.target.closest("[data-friend-speak]");
      if (speakBtn) {
        const npc = NPC_FRIEND_ROSTER.find(n => n.id === speakBtn.dataset.friendSpeak);
        if (npc) {
          close();
          onSpeakWithNpc?.(npc);
        }
      }
    });
    (container || document.body).append(modal);
    return modal;
  }

  function render() {
    if (!modal) return;
    const p = getProfile();
    const dc = p.dailyChest || { streak: 0, lastClaimDate: null };
    const ready = dc.lastClaimDate !== todayStr();
    const currentDay = ready ? ((Number(dc.streak) || 0) % 7) + 1 : (Number(dc.streak) || 1);

    const dailyHtml = `
      <div class="wm-daily-grid">
        ${DAILY_REWARDS.map(r => {
          const claimed = (!ready && r.day <= currentDay) || (ready && r.day < currentDay);
          const isToday = ready && r.day === currentDay;
          return `
            <div class="wm-daily-slot ${claimed ? "is-claimed" : ""} ${isToday ? "is-today" : ""}">
              <small>Day ${r.day}</small>
              <span class="wm-daily-icon">${r.icon}</span>
              <b>${h(r.label)}</b>
              <em>${claimed ? "✓ Claimed" : isToday ? "READY!" : "Locked"}</em>
            </div>`;
        }).join("")}
      </div>
      <div class="wm-arcade-footer-btns">
        <button type="button" class="wm-arcade-primary" data-daily-claim ${ready ? "" : "disabled"}>
          ${ready ? `🎁 Open Day ${currentDay} Gift Chest!` : "✓ Claimed Today — Come Back Tomorrow!"}
        </button>
        <button type="button" class="wm-arcade-secondary" data-daily-fireworks>🎆 Launch Bund Fireworks!</button>
      </div>`;

    const friendsHtml = `
      <p class="wm-friends-intro">Chat or speak Mandarin to Shanghai locals to raise Friendship Levels (❤️) and unlock Coin gifts!</p>
      <div class="wm-friends-list">
        ${NPC_FRIEND_ROSTER.map(npc => {
          const pts = p.npcFriends?.[npc.id]?.points || 0;
          const info = getNpcLevelInfo(pts);
          return `
            <article class="wm-friend-card">
              <div class="wm-friend-avatar">${npc.icon}</div>
              <div class="wm-friend-info">
                <div class="wm-friend-top">
                  <b>${h(npc.name)}</b>
                  <span class="wm-heart-pill">❤️ Lv.${info.lv} · ${h(info.title)}</span>
                </div>
                <small>${h(npc.role)}</small>
                <div class="wm-friend-bar"><div style="width:${info.pct}%"></div></div>
              </div>
              <button type="button" class="wm-chip-btn is-on" data-friend-speak="${npc.id}">🎤 Speak</button>
            </article>`;
        }).join("")}
      </div>`;

    modal.innerHTML = `
      <section class="wm-arcade-card wm-daily-card" role="dialog" aria-modal="true" aria-label="Daily Rewards and Shanghai Friends">
        <header class="wm-arcade-head">
          <div>
            <span class="wm-arcade-kicker">SHANGHAI DAILY LIFE · YOUR COINS: ◉ ${p.coins || 0}</span>
            <h2>🎁 Daily Chest &amp; ❤️ Friends</h2>
          </div>
          <button type="button" class="wm-arcade-close" data-daily-close aria-label="Close">×</button>
        </header>
        <div class="wm-subtabs">
          <button type="button" class="${activeTab === "daily" ? "is-active" : ""}" data-daily-tab="daily">🎁 7-Day Gift Chest ${ready ? "•" : ""}</button>
          <button type="button" class="${activeTab === "friends" ? "is-active" : ""}" data-daily-tab="friends">❤️ Shanghai Friends (${NPC_FRIEND_ROSTER.length})</button>
        </div>
        ${activeTab === "daily" ? dailyHtml : friendsHtml}
      </section>`;
  }

  function open(tab = "daily") {
    ensureModal();
    activeTab = tab;
    modal.hidden = false;
    render();
  }

  function close() {
    if (modal) modal.hidden = true;
  }

  return { open, close, render, get isOpen() { return Boolean(modal && !modal.hidden); } };
}

/**
 * Real-time 3D Bund Fireworks bursts over the Huangpu River & Oriental Pearl skyline!
 */
export function createBundFireworks(scene) {
  const group = new THREE.Group();
  group.name = "BundFireworks";
  scene.add(group);

  const bursts = [];
  const palette = ["#ff4d8d", "#fde047", "#38bdf8", "#34d399", "#c084fc", "#fb923c"];
  let enabled = false;
  let spawnTimer = 0;

  const sparkGeo = new THREE.SphereGeometry(0.24, 6, 6);

  function spawnBurst(forcedX = null) {
    const cx = forcedX !== null ? forcedX : (Math.random() - 0.5) * 68;
    const cy = 20 + Math.random() * 14;
    const cz = -58 - Math.random() * 16;
    const color = palette[Math.floor(Math.random() * palette.length)];
    const sparkMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    const count = 26;
    const particles = [];
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(sparkGeo, sparkMat);
      mesh.position.set(cx, cy, cz);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 4.5 + Math.random() * 5.2;
      group.add(mesh);
      particles.push({
        mesh,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 1.8,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
      });
    }
    bursts.push({ particles, mat: sparkMat, age: 0, life: 1.75 });
  }

  function triggerShow(burstCount = 4) {
    enabled = true;
    for (let i = 0; i < burstCount; i++) {
      setTimeout(() => spawnBurst((i - (burstCount - 1) / 2) * 16), i * 320);
    }
  }

  function setActive(active) {
    enabled = Boolean(active);
    if (enabled && bursts.length === 0) spawnBurst(0);
  }

  function update(dt, isInsideRoom) {
    group.visible = !isInsideRoom;
    if (isInsideRoom) return;
    if (enabled) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnBurst();
        spawnTimer = 1.4 + Math.random() * 1.4;
      }
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dt;
      const progress = b.age / b.life;
      if (progress >= 1) {
        b.particles.forEach(pt => group.remove(pt.mesh));
        b.mat.dispose();
        bursts.splice(i, 1);
        continue;
      }
      b.mat.opacity = Math.max(0, 1 - progress * progress);
      const scale = Math.max(0.15, 1.15 - progress * 0.85);
      for (const pt of b.particles) {
        pt.vy -= 4.2 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(scale);
      }
    }
  }

  return {
    setActive,
    triggerShow,
    update,
    get active() { return enabled; },
  };
}
