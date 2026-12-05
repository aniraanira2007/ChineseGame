import * as THREE from "three";

const AVATAR_PORTRAIT_META = {
  "boy-base":      { emoji: "👦", bg: ["#1d4ed8", "#38bdf8"], ring: "#38bdf8" },
  "girl-base":     { emoji: "👧", bg: ["#be185d", "#f472b6"], ring: "#f472b6" },
  "ren-base":      { emoji: "✨", bg: ["#2563eb", "#f472b6"], ring: "#38bdf8" },
  "kai-blue":      { emoji: "🧥", bg: ["#1d4ed8", "#38bdf8"], ring: "#38bdf8" },
  "ren-dj":        { emoji: "🎧", bg: ["#4c1d95", "#ec4899"], ring: "#00f0ff" },
  "sakura-street": { emoji: "✨", bg: ["#0f766e", "#34d399"], ring: "#34d399" },
  "violet-atelier":{ emoji: "🌸", bg: ["#9d174d", "#f472b6"], ring: "#f472b6" },
  "mei-crimson":   { emoji: "🏮", bg: ["#991b1b", "#f59e0b"], ring: "#fbbf24" },
  "yuki-idol":     { emoji: "🐱", bg: ["#be185d", "#f9a8d4"], ring: "#f9a8d4" },
  "sora-scholar":  { emoji: "👓", bg: ["#78350f", "#d97706"], ring: "#fbbf24" },
  "mochi-bot":     { emoji: "📺", bg: ["#0284c7", "#e0f2fe"], ring: "#38bdf8" },
  "kaito-bot":     { emoji: "🤖", bg: ["#1e1b4b", "#f472b6"], ring: "#f472b6" },
  "juniper-tech":  { emoji: "⚡", bg: ["#1e293b", "#f97316"], ring: "#fb923c" },
};

function drawPortraitCanvas(canvas, {
  name = "Worldmate",
  characterId = "boy-base",
  status = "",
  badgeText = "",
  accentColor = "",
  emojiOverride = "",
  isOnline = true,
}) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const meta = AVATAR_PORTRAIT_META[characterId] || { emoji: "✦", bg: ["#334155", "#60a5fa"], ring: "#38bdf8" };
  const ringColor = accentColor || meta.ring || "#38bdf8";
  const initial = (name || "W").trim().slice(0, 1).toUpperCase();
  const displayEmoji = emojiOverride || meta.emoji;

  // 1. Floating top status pill (if studying / vibing / custom status)
  if (status) {
    ctx.save();
    ctx.font = 'bold 24px "Segoe UI", "Microsoft YaHei", sans-serif';
    const textW = Math.min(W - 80, ctx.measureText(status).width + 38);
    const px = (W - textW) / 2;
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.beginPath();
    ctx.roundRect(px, 6, textW, 38, 19);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(status, W / 2, 26);
    ctx.restore();
  }

  // 2. Virtual Shibuya / Cluster Circular Portrait Medallion centered above nameplate
  const cx = W / 2;
  const cy = status ? 96 : 74;
  const r = 42;

  // Subtle outer neon halo
  ctx.save();
  ctx.shadowColor = ringColor;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();
  ctx.restore();

  // Inner circular portrait disc
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, meta.bg[0]);
  grad.addColorStop(1, meta.bg[1]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Avatar icon / initial inside portrait medallion
  ctx.font = '38px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(displayEmoji || initial, cx, cy + 2);

  // Small floating corner badge dot (online emerald / level / badge)
  const dotX = cx + r * 0.72;
  const dotY = cy + r * 0.68;
  ctx.beginPath();
  ctx.arc(dotX, dotY, 12, 0, Math.PI * 2);
  ctx.fillStyle = isOnline ? "#10b981" : "#f59e0b";
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;
  ctx.stroke();
  if (badgeText) {
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillStyle = "#ffffff";
    ctx.fillText(badgeText.slice(0, 2), dotX, dotY + 1);
  }

  // 3. Sleek dark frosted glass Name Pill underneath portrait
  const cleanName = String(name || "Worldmate").slice(0, 18);
  ctx.font = 'bold 30px "Segoe UI", "Microsoft YaHei", sans-serif';
  const pillW = Math.max(190, Math.min(W - 24, ctx.measureText(cleanName).width + 64));
  const pillH = 50;
  const pillX = (W - pillW) / 2;
  const pillY = cy + r + 10;

  ctx.fillStyle = "rgba(10, 15, 28, 0.88)";
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 25);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cleanName, W / 2, pillY + pillH / 2 + 1);
}

/**
 * Creates a crisp Cluster / Virtual Shibuya-style Circular Portrait Nameplate sprite
 * that floats cleanly above an avatar or NPC's head.
 */
export function createPortraitNameplate(options = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 240;
  const state = {
    name: options.name || "Worldmate",
    characterId: options.characterId || "boy-base",
    status: options.status || "",
    badgeText: options.badgeText || "",
    accentColor: options.accentColor || "",
    emojiOverride: options.emojiOverride || "",
    isOnline: options.isOnline !== false,
  };
  drawPortraitCanvas(canvas, state);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  const scale = options.scale || 1.0;
  sprite.scale.set(1.78 * scale, 0.84 * scale, 1);
  sprite.position.set(0, options.yOffset ?? 2.38, 0);
  sprite.userData.nameplate = true;
  sprite.userData.updateNameplate = (patch = {}) => {
    Object.assign(state, patch);
    drawPortraitCanvas(canvas, state);
    texture.needsUpdate = true;
  };
  return sprite;
}
