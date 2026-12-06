import * as THREE from "three";
import { getProfile } from "../profile.js";

/**
 * 1. Floating Screen +Coins / +XP Popups + Level-Up Celebration Banner
 * Automatically triggers anywhere in the game whenever the player earns Coins, XP, or Levels Up!
 */
export function mountFloatingRewards() {
  if (window.__worldmatesRewardsMounted) return;
  window.__worldmatesRewardsMounted = true;

  let prev = getProfile();
  let lastXp = prev.xp || 0;
  let lastCoins = prev.coins || 0;
  let lastLevel = prev.level || 1;

  const host = document.createElement("div");
  host.className = "wm-float-rewards-host";
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);

  function spawnPill(text, kind = "xp", delayMs = 0) {
    setTimeout(() => {
      const el = document.createElement("div");
      el.className = `wm-float-pill is-${kind}`;
      el.textContent = text;
      host.append(el);
      setTimeout(() => el.remove(), 1450);
    }, delayMs);
  }

  window.addEventListener("lantern:profile", event => {
    const next = event.detail || getProfile();
    const dxp = (next.xp || 0) - lastXp;
    const dcoins = (next.coins || 0) - lastCoins;
    const nextLevel = next.level || Math.floor((next.xp || 0) / 100) + 1;

    if (dcoins > 0) spawnPill(`+◉ ${dcoins} Coins`, "coins", 0);
    if (dxp > 0) spawnPill(`+✦ ${dxp} XP`, "xp", dcoins > 0 ? 150 : 0);
    if (nextLevel > lastLevel) {
      spawnPill(`🎉 LEVEL UP! Lv.${nextLevel}`, "level", 260);
      window.dispatchEvent(new CustomEvent("worldmates:celebrate-burst"));
    }

    lastXp = next.xp || 0;
    lastCoins = next.coins || 0;
    lastLevel = nextLevel;
  });
}

/**
 * 2. Cozy 3D Shanghai Atmosphere (Drifting Cherry Blossom Petals / Golden Lantern Sparks)
 * + 3D Confetti Sparkle Burst on Celebrations & Level-Ups!
 */
export function createShanghaiAtmosphere(scene) {
  const group = new THREE.Group();
  group.name = "ShanghaiAtmosphere";
  scene.add(group);

  // A. Drifting Ambient Petals / Lantern Embers
  const COUNT = 84;
  const positions = new Float32Array(COUNT * 3);
  const speeds = new Float32Array(COUNT);
  const phases = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * 44;
    positions[i * 3 + 1] = 0.8 + Math.random() * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    speeds[i] = 0.45 + Math.random() * 0.75;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: "#ffd1dc",
    size: 0.24,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);

  // B. 3D Confetti / Sparkle Burst Pool
  const confettiBursts = [];
  const confettiGeo = new THREE.BoxGeometry(0.11, 0.11, 0.03);
  const confettiPalette = ["#f43f5e", "#facc15", "#38bdf8", "#34d399", "#c084fc", "#fb923c"];

  function triggerConfetti(origin, layer = 0) {
    if (!origin) return;
    const pieces = [];
    for (let i = 0; i < 28; i++) {
      const m = new THREE.MeshBasicMaterial({
        color: confettiPalette[i % confettiPalette.length],
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(confettiGeo, m);
      mesh.layers.set(layer);
      mesh.position.set(origin.x, origin.y + 1.5, origin.z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      group.add(mesh);
      pieces.push({
        mesh,
        mat: m,
        vx: Math.cos(ang) * spd,
        vy: 2.6 + Math.random() * 3.0,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
      });
    }
    confettiBursts.push({ pieces, age: 0, life: 1.45 });
  }

  function update(dt, time, playerPos, skyMode, insideRoom) {
    points.visible = !insideRoom;
    if (!insideRoom && playerPos) {
      const isNight = skyMode === "night";
      mat.color.set(isNight ? "#fde047" : skyMode === "day" ? "#ffb7d5" : "#ffd6a5");
      mat.size = isNight ? 0.28 : 0.23;

      const posAttr = geo.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < COUNT; i++) {
        const ix = i * 3;
        if (isNight) {
          // Warm lantern embers drifting gently upward
          arr[ix + 1] += speeds[i] * 0.55 * dt;
          if (arr[ix + 1] > 15) arr[ix + 1] = 0.6;
        } else {
          // Cherry blossoms drifting softly downward
          arr[ix + 1] -= speeds[i] * 0.72 * dt;
          if (arr[ix + 1] < 0.35) arr[ix + 1] = 14.5;
        }
        arr[ix]     += Math.sin(time * 0.0011 + phases[i]) * 0.45 * dt;
        arr[ix + 2] += Math.cos(time * 0.0009 + phases[i]) * 0.38 * dt;

        // Keep particles centered gently around the player
        if (arr[ix] - playerPos.x > 24) arr[ix] -= 48;
        if (arr[ix] - playerPos.x < -24) arr[ix] += 48;
        if (arr[ix + 2] - playerPos.z > 24) arr[ix + 2] -= 48;
        if (arr[ix + 2] - playerPos.z < -24) arr[ix + 2] += 48;
      }
      posAttr.needsUpdate = true;
    }

    for (let i = confettiBursts.length - 1; i >= 0; i--) {
      const b = confettiBursts[i];
      b.age += dt;
      const t = b.age / b.life;
      if (t >= 1) {
        b.pieces.forEach(p => { group.remove(p.mesh); p.mat.dispose(); });
        confettiBursts.splice(i, 1);
        continue;
      }
      for (const p of b.pieces) {
        p.vy -= 5.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mat.opacity = Math.max(0, 1 - t * t);
      }
    }
  }

  return { update, triggerConfetti };
}
