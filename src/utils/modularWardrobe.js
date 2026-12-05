import * as THREE from "three";

// ============================================================================
// WORLDMATES MODULAR WARDROBE CATALOG
// Pricing tiers:
//  • priceType: "free"  -> 100% Free for all players
//  • priceType: "coins" -> Unlockable with in-game study Coins (◉)
//  • priceType: "paid"  -> Real-money Stripe Checkout (USD) via store_entitlements
// Every item includes a crisp Roblox/ZEPETO-style SVG thumbnail illustration!
// ============================================================================

export const WARDROBE_TOPS = [
  { id: "none",            name: "No Top (Base)",      style: "base",    color: null,      accent: "#cbd5e1", swatch: "#e5e7eb", priceType: "free",  priceLabel: "FREE" },
  { id: "cream-minimal",   name: "Minimal White Hoodie", style: "hoodie", color: "#f4f1ea", accent: "#94a3b8", swatch: "#f4f1ea", priceType: "free",  priceLabel: "FREE" },
  { id: "matcha-lofi",     name: "Matcha Study Hoodie", style: "varsity", color: "#4e7c61", accent: "#f5efe6", swatch: "#4e7c61", priceType: "free",  priceLabel: "FREE", badgeText: "LO-FI" },
  { id: "sky-varsity",     name: "Bund Street Jacket", style: "jacket",  color: "#2563eb", accent: "#f8fafc", swatch: "#2563eb", priceType: "free",  priceLabel: "FREE", badgeText: "BUND" },
  { id: "sakura-street",   name: "Sakura Blossom Hoodie", style: "sakura", color: "#f497b6", accent: "#fff1f2", swatch: "#f497b6", priceType: "coins", coins: 30, priceLabel: "◉ 30" },
  { id: "sunset-coral",    name: "Wukang Street Tee",  style: "stripe",  color: "#ea580c", accent: "#fef3c7", swatch: "#ea580c", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "shanghai-cyber",  name: "Cyber Neon Techwear", style: "cyber",  color: "#151929", accent: "#00f0ff", swatch: "#151929", priceType: "paid",  usd: "$1.99", productKey: "fit-cyber-tech", priceLabel: "$1.99" },
  { id: "crimson-guochao", name: "Crimson Dragon Coat", style: "dragon", color: "#991b1b", accent: "#fbbf24", swatch: "#991b1b", priceType: "paid",  usd: "$1.99", productKey: "fit-crimson-dragon", priceLabel: "$1.99" },
  { id: "hanfu-tang",      name: "Imperial Tang Suit",  style: "hanfu",  color: "#1e2a4a", accent: "#f59e0b", swatch: "#1e2a4a", priceType: "paid",  usd: "$2.99", productKey: "fit-hanfu-tang", priceLabel: "$2.99" },
  { id: "academy-blazer",  name: "Shanghai Prep Blazer", style: "blazer", color: "#1e293b", accent: "#e11d48", swatch: "#1e293b", priceType: "paid",  usd: "$2.99", productKey: "fit-academy-blazer", priceLabel: "$2.99" },
];

export const WARDROBE_BOTTOMS = [
  { id: "none",           name: "No Pants (Shorts)",   style: "base",   color: null,      accent: "#94a3b8", swatch: "#e5e7eb", priceType: "free",  priceLabel: "FREE" },
  { id: "dark-denim",     name: "Indigo Street Jeans", style: "denim",  color: "#1e3a5f", accent: "#60a5fa", swatch: "#1e3a5f", priceType: "free",  priceLabel: "FREE" },
  { id: "charcoal-cargo", name: "Charcoal Cargo Pants", style: "cargo", color: "#27272a", accent: "#a1a1aa", swatch: "#27272a", priceType: "free",  priceLabel: "FREE" },
  { id: "cream-chino",    name: "Wukang Cream Chinos", style: "chino",  color: "#e6dfd1", accent: "#a8a29e", swatch: "#e6dfd1", priceType: "coins", coins: 20, priceLabel: "◉ 20" },
  { id: "olive-joggers",  name: "Urban Olive Joggers", style: "jogger", color: "#4d5d42", accent: "#d9f99d", swatch: "#4d5d42", priceType: "coins", coins: 25, priceLabel: "◉ 25" },
  { id: "wine-street",    name: "Crimson Tech Pants",  style: "tech",   color: "#6b2137", accent: "#f43f5e", swatch: "#6b2137", priceType: "paid",  usd: "$1.49", productKey: "fit-crimson-pants", priceLabel: "$1.49" },
];

export const WARDROBE_SHOES = [
  { id: "none",           name: "No Shoes (Barefoot)", style: "base",   color: null,      accent: "#cbd5e1", swatch: "#e5e7eb", priceType: "free",  priceLabel: "FREE" },
  { id: "white-kicks",    name: "Crisp White Sneakers", style: "low",   color: "#f8fafc", accent: "#94a3b8", swatch: "#f8fafc", priceType: "free",  priceLabel: "FREE" },
  { id: "obsidian-kicks", name: "Midnight Runner Kicks", style: "low",  color: "#18181b", accent: "#e2e8f0", swatch: "#18181b", priceType: "free",  priceLabel: "FREE" },
  { id: "tan-loafers",    name: "Wukang Tan Loafers",  style: "loafer", color: "#a16207", accent: "#fde68a", swatch: "#a16207", priceType: "coins", coins: 20, priceLabel: "◉ 20" },
  { id: "sakura-kicks",   name: "Sakura High-Tops",    style: "high",   color: "#f472b6", accent: "#ffffff", swatch: "#f472b6", priceType: "coins", coins: 25, priceLabel: "◉ 25" },
  { id: "crimson-high",   name: "Dragon Red High-Tops", style: "high",  color: "#dc2626", accent: "#fbbf24", swatch: "#dc2626", priceType: "paid",  usd: "$1.49", productKey: "fit-dragon-kicks", priceLabel: "$1.49" },
  { id: "cyber-cyan",     name: "Cyber Neon Kicks",    style: "cyber",  color: "#06b6d4", accent: "#0f172a", swatch: "#06b6d4", priceType: "paid",  usd: "$1.49", productKey: "fit-cyber-kicks", priceLabel: "$1.49" },
];

export const WARDROBE_HEADWEAR = [
  { id: "none",       name: "No Headwear",       icon: "🚫", color: "#cbd5e1", accent: "#94a3b8", priceType: "free",  priceLabel: "FREE" },
  { id: "cap",        name: "Streetwear Cap",    icon: "🧢", color: "#1d4ed8", accent: "#f8fafc", priceType: "free",  priceLabel: "FREE" },
  { id: "glasses",    name: "Gold Glasses",      icon: "👓", color: "#d4af37", accent: "#bae6fd", priceType: "free",  priceLabel: "FREE" },
  { id: "beanie",     name: "Lo-Fi Knit Beanie", icon: "🧶", color: "#d97706", accent: "#fef3c7", priceType: "coins", coins: 25, priceLabel: "◉ 25" },
  { id: "cat-ears",   name: "Kawaii Cat Ears",   icon: "🐱", color: "#1e1b2e", accent: "#f9a8d4", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "headphones", name: "Neon DJ Headphones", icon: "🎧", color: "#1e1b4b", accent: "#00f0ff", priceType: "coins", coins: 45, priceLabel: "◉ 45" },
  { id: "halo",       name: "Glowing Angel Halo", icon: "😇", color: "#fde047", accent: "#fffbeb", priceType: "paid",  usd: "$1.99", productKey: "gear-halo", priceLabel: "$1.99" },
  { id: "crown",      name: "Golden Star Crown", icon: "👑", color: "#fbbf24", accent: "#f43f5e", priceType: "paid",  usd: "$2.49", productKey: "gear-crown", priceLabel: "$2.49" },
];

export const WARDROBE_BACKGEAR = [
  { id: "none",        name: "No Back Gear",      icon: "🚫", color: "#cbd5e1", accent: "#94a3b8", priceType: "free",  priceLabel: "FREE" },
  { id: "backpack",    name: "Student Backpack",  icon: "🎒", color: "#3b82f6", accent: "#facc15", priceType: "free",  priceLabel: "FREE" },
  { id: "scarf-cape",  name: "Crimson Cape",      icon: "🧣", color: "#be123c", accent: "#fda4af", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "guitar",      name: "Lo-Fi Guitar",      icon: "🎸", color: "#c2783e", accent: "#3b2314", priceType: "coins", coins: 50, priceLabel: "◉ 50" },
  { id: "cyber-wings", name: "Cyber Holo-Wings",  icon: "💠", color: "#00f0ff", accent: "#1e1b4b", priceType: "paid",  usd: "$2.99", productKey: "gear-cyber-wings", priceLabel: "$2.99" },
  { id: "angel-wings", name: "Angel Wings",       icon: "🪽", color: "#fffdf8", accent: "#fde68a", priceType: "paid",  usd: "$2.99", productKey: "gear-angel-wings", priceLabel: "$2.99" },
];

export function getAllWardrobeItems() {
  return [
    ...WARDROBE_TOPS.map(i => ({ ...i, slot: "topId", category: "Top" })),
    ...WARDROBE_BOTTOMS.map(i => ({ ...i, slot: "bottomId", category: "Pants" })),
    ...WARDROBE_SHOES.map(i => ({ ...i, slot: "shoesId", category: "Shoes" })),
    ...WARDROBE_HEADWEAR.map(i => ({ ...i, slot: "accessoryId", category: "Headwear" })),
    ...WARDROBE_BACKGEAR.map(i => ({ ...i, slot: "backGearId", category: "Back Gear" })),
  ];
}

export function getWardrobeItem(slot, id) {
  const map = {
    topId: WARDROBE_TOPS,
    bottomId: WARDROBE_BOTTOMS,
    shoesId: WARDROBE_SHOES,
    accessoryId: WARDROBE_HEADWEAR,
    backGearId: WARDROBE_BACKGEAR,
  };
  const list = map[slot] || [];
  return list.find(item => item.id === id) || list[0];
}

export function getWardrobeTop(id) {
  return WARDROBE_TOPS.find(t => t.id === id) || WARDROBE_TOPS[0];
}
export function getWardrobeBottom(id) {
  return WARDROBE_BOTTOMS.find(b => b.id === id) || WARDROBE_BOTTOMS[0];
}
export function getWardrobeShoes(id) {
  return WARDROBE_SHOES.find(s => s.id === id) || WARDROBE_SHOES[0];
}

/**
 * Generates crisp Roblox/ZEPETO-style illustrated item preview artwork (inline SVG)
 * so every Top, Pants, Shoes, Headwear, and Back Gear card shows an unmistakable visual picture!
 */
export function renderWardrobeThumbSvg(slot, item) {
  if (!item || item.id === "none") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><circle cx="40" cy="40" r="24" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="5 4"/><line x1="25" y1="25" x2="55" y2="55" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  const c = item.color || "#64748b";
  const a = item.accent || "#ffffff";

  if (slot === "topId") {
    let detail = "";
    if (item.style === "cyber") {
      detail = `<path d="M26 30 L54 30 M26 42 L54 42" stroke="${a}" stroke-width="2.5" opacity="0.9"/><rect x="33" y="33" width="14" height="6" rx="2" fill="${a}"/>`;
    } else if (item.style === "hanfu") {
      detail = `<path d="M31 20 L49 40 L49 66" fill="none" stroke="${a}" stroke-width="3"/><line x1="36" y1="34" x2="44" y2="34" stroke="${a}" stroke-width="2"/><line x1="36" y1="44" x2="44" y2="44" stroke="${a}" stroke-width="2"/><line x1="36" y1="54" x2="44" y2="54" stroke="${a}" stroke-width="2"/>`;
    } else if (item.style === "blazer") {
      detail = `<polygon points="32,20 40,42 48,20" fill="#ffffff"/><polygon points="38,24 42,24 41,42 40,46 39,42" fill="${a}"/><circle cx="44" cy="52" r="2" fill="#fbbf24"/><circle cx="44" cy="60" r="2" fill="#fbbf24"/>`;
    } else if (item.style === "dragon") {
      detail = `<path d="M26 24 Q40 34 54 24 M26 60 Q40 52 54 60" fill="none" stroke="${a}" stroke-width="2.6"/><circle cx="40" cy="42" r="7" fill="none" stroke="${a}" stroke-width="2.2"/>`;
    } else if (item.style === "sakura") {
      detail = `<circle cx="33" cy="37" r="4" fill="${a}"/><circle cx="48" cy="46" r="3.5" fill="${a}"/><circle cx="38" cy="54" r="3" fill="${a}"/>`;
    } else if (item.style === "varsity" || item.style === "jacket") {
      detail = `<line x1="40" y1="22" x2="40" y2="66" stroke="${a}" stroke-width="2.2"/><rect x="28" y="34" width="24" height="7" rx="3" fill="${a}" opacity="0.9"/>`;
    } else if (item.style === "stripe") {
      detail = `<rect x="24" y="36" width="32" height="7" fill="${a}"/><rect x="24" y="48" width="32" height="4" fill="${a}" opacity="0.7"/>`;
    } else {
      detail = `<path d="M34 22 L34 34 M46 22 L46 34" stroke="${a}" stroke-width="2" stroke-linecap="round"/><rect x="30" y="48" width="20" height="11" rx="4" fill="${a}" opacity="0.35"/>`;
    }
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true">
      <path d="M24 20 L32 16 Q40 22 48 16 L56 20 L69 36 L60 44 L54 36 L54 66 L26 66 L26 36 L20 44 L11 36 Z" fill="${c}" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
      ${detail}
    </svg>`;
  }

  if (slot === "bottomId") {
    const pocket = item.style === "cargo"
      ? `<rect x="22" y="38" width="11" height="11" rx="2" fill="${a}" opacity="0.55"/><rect x="47" y="38" width="11" height="11" rx="2" fill="${a}" opacity="0.55"/>`
      : item.style === "tech" || item.style === "jogger"
      ? `<line x1="25" y1="22" x2="22" y2="66" stroke="${a}" stroke-width="2.5"/><line x1="55" y1="22" x2="58" y2="66" stroke="${a}" stroke-width="2.5"/>`
      : `<path d="M26 24 Q32 30 25 34 M54 24 Q48 30 55 34" fill="none" stroke="${a}" stroke-width="2"/>`;
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true">
      <path d="M24 14 L56 14 L60 68 L44 68 L40 36 L36 68 L20 68 Z" fill="${c}" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="24" y="14" width="32" height="6" fill="#0f172a" opacity="0.35"/>
      ${pocket}
    </svg>`;
  }

  if (slot === "shoesId") {
    const high = item.style === "high" || item.style === "cyber";
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true">
      <path d="${high ? "M16 24 L36 24 L42 42 L64 46 Q69 48 68 56 L14 56 Z" : "M16 36 L36 34 L44 44 L64 47 Q69 49 68 56 L14 56 Z"}" fill="${c}" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="13" y="54" width="56" height="7" rx="3" fill="${a}" stroke="#1e293b" stroke-width="1.8"/>
      <line x1="36" y1="36" x2="43" y2="39" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="39" y1="42" x2="46" y2="44" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }

  if (slot === "accessoryId") {
    if (item.id === "headphones") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M18 46 A22 22 0 0 1 62 46" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><rect x="12" y="42" width="12" height="20" rx="5" fill="${c}" stroke="${a}" stroke-width="2.5"/><rect x="56" y="42" width="12" height="20" rx="5" fill="${c}" stroke="${a}" stroke-width="2.5"/></svg>`;
    }
    if (item.id === "cap") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M16 48 A22 20 0 0 1 60 48 Z" fill="${c}" stroke="#1e293b" stroke-width="2.2"/><path d="M16 48 L72 52 Q64 58 18 54 Z" fill="${c}" stroke="#1e293b" stroke-width="2"/><rect x="33" y="34" width="12" height="7" rx="2" fill="${a}"/></svg>`;
    }
    if (item.id === "glasses") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><circle cx="26" cy="42" r="13" fill="${a}" fill-opacity="0.45" stroke="${c}" stroke-width="3.5"/><circle cx="54" cy="42" r="13" fill="${a}" fill-opacity="0.45" stroke="${c}" stroke-width="3.5"/><line x1="39" y1="42" x2="41" y2="42" stroke="${c}" stroke-width="3.5"/></svg>`;
    }
    if (item.id === "cat-ears") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M18 54 A22 18 0 0 1 62 54" fill="none" stroke="${c}" stroke-width="4"/><polygon points="20,42 26,18 38,34" fill="${c}"/><polygon points="24,38 27,24 34,34" fill="${a}"/><polygon points="60,42 54,18 42,34" fill="${c}"/><polygon points="56,38 53,24 46,34" fill="${a}"/></svg>`;
    }
    if (item.id === "halo") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><ellipse cx="40" cy="40" rx="25" ry="10" fill="none" stroke="${c}" stroke-width="6"/><ellipse cx="40" cy="40" rx="25" ry="10" fill="none" stroke="#ffffff" stroke-width="2"/></svg>`;
    }
    if (item.id === "crown") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><polygon points="16,56 14,26 30,40 40,20 50,40 66,26 64,56" fill="${c}" stroke="#92400e" stroke-width="2.2" stroke-linejoin="round"/><circle cx="40" cy="46" r="4" fill="${a}"/></svg>`;
    }
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M18 52 A22 22 0 0 1 62 52 Z" fill="${c}" stroke="#78350f" stroke-width="2"/><rect x="16" y="48" width="48" height="10" rx="4" fill="#b45309"/><circle cx="40" cy="24" r="7" fill="${a}"/></svg>`;
  }

  // Back gear thumbnails
  if (item.id === "backpack") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><rect x="22" y="18" width="36" height="46" rx="11" fill="${c}" stroke="#1e293b" stroke-width="2.2"/><rect x="28" y="40" width="24" height="16" rx="5" fill="#1d4ed8"/><circle cx="52" cy="54" r="4" fill="${a}"/></svg>`;
  }
  if (item.id === "cyber-wings") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><polygon points="36,36 8,20 14,34 36,42" fill="${c}"/><polygon points="36,44 12,42 18,52 36,48" fill="${c}" opacity="0.8"/><polygon points="44,36 72,20 66,34 44,42" fill="${c}"/><polygon points="44,44 68,42 62,52 44,48" fill="${c}" opacity="0.8"/><rect x="34" y="30" width="12" height="24" rx="3" fill="${a}"/></svg>`;
  }
  if (item.id === "angel-wings") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M38 42 Q14 14 10 38 Q14 54 36 52 Z" fill="${c}" stroke="${a}" stroke-width="2.5"/><path d="M42 42 Q66 14 70 38 Q66 54 44 52 Z" fill="${c}" stroke="${a}" stroke-width="2.5"/></svg>`;
  }
  if (item.id === "guitar") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><g transform="rotate(-30 40 40)"><rect x="37" y="10" width="6" height="28" fill="${a}"/><circle cx="40" cy="44" r="10" fill="${c}" stroke="#7c2d12" stroke-width="2"/><circle cx="40" cy="56" r="13" fill="${c}" stroke="#7c2d12" stroke-width="2"/><circle cx="40" cy="48" r="4" fill="#1c120c"/></g></svg>`;
  }
  return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M24 20 L56 20 L66 64 Q40 58 14 64 Z" fill="${c}" stroke="#881337" stroke-width="2.2"/><ellipse cx="40" cy="20" rx="16" ry="5" fill="${a}"/></svg>`;
}

/**
 * Generates distinct patterned canvas textures for VRM Tops (Cyber Neon, Hanfu Tang Suit,
 * Shanghai Prep Blazer, Imperial Dragon, Sakura Blossom, Varsity Matcha, Street Jacket)
 * so outfits look genuinely DIFFERENT rather than just flat color tints!
 */
const styledTopTextureCache = new Map();
export function getStyledTopTexture(topItem, baseTex) {
  if (!topItem || topItem.id === "none") return baseTex;
  const cacheKey = `${topItem.id}_${baseTex?.uuid || "nomap"}`;
  if (styledTopTextureCache.has(cacheKey)) return styledTopTextureCache.get(cacheKey);

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const baseColor = topItem.color || "#f4f1ea";
  const accent = topItem.accent || "#ffffff";
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle fabric weave shading for depth
  for (let y = 0; y < 512; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(0, y, 512, 4);
  }

  if (topItem.style === "cyber") {
    // Glowing cyan/magenta cyberpunk techwear stripes & Shanghai 2099 trim!
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(0, 140, 512, 16);
    ctx.fillRect(0, 390, 512, 12);
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(0, 162, 512, 6);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64 + 32, 512); ctx.stroke();
    }
  } else if (topItem.style === "hanfu") {
    // Traditional Chinese Tang Suit / Hanfu gold silk lapel & golden frog buttons!
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 476, 476);
    ctx.fillStyle = accent;
    for (let y = 90; y < 440; y += 64) {
      ctx.fillRect(216, y, 80, 10);
      ctx.beginPath(); ctx.arc(256, y + 5, 9, 0, Math.PI * 2); ctx.fill();
    }
  } else if (topItem.style === "blazer") {
    // Preppy Shanghai Academy Blazer with crisp white shirt V-panel + crimson tie + gold buttons!
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.moveTo(190, 0); ctx.lineTo(322, 0); ctx.lineTo(256, 230); ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(240, 20); ctx.lineTo(272, 20); ctx.lineTo(264, 215); ctx.lineTo(256, 235); ctx.lineTo(248, 215); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(290, 290, 10, 0, Math.PI * 2); ctx.arc(290, 355, 10, 0, Math.PI * 2); ctx.fill();
  } else if (topItem.style === "dragon") {
    // Crimson Guochao Imperial Dragon gold cloud & border patterns!
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    for (let y = 110; y < 440; y += 90) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 64) ctx.arc(x, y, 22, 0, Math.PI, false);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.fillRect(0, 455, 512, 18);
  } else if (topItem.style === "sakura") {
    // Soft pastel sakura petals scattered cleanly across the hoodie!
    ctx.fillStyle = accent;
    for (let i = 0; i < 36; i++) {
      const px = (i * 97) % 480 + 16;
      const py = (i * 131) % 460 + 24;
      ctx.beginPath();
      ctx.ellipse(px, py, 10, 6, (i * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (topItem.style === "varsity" || topItem.style === "jacket") {
    // Contrast athletic collar, sleeves & chest bar!
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 108, 512);
    ctx.fillRect(404, 0, 108, 512);
    ctx.fillRect(108, 210, 296, 26);
    ctx.fillRect(0, 468, 512, 22);
  } else if (topItem.style === "stripe") {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 180, 512, 34);
    ctx.fillRect(0, 232, 512, 14);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = baseTex ? baseTex.flipY : false;
  tex.needsUpdate = true;
  styledTopTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Builds crisp 3D bone-attached Headwear for VRM / GLB / FBX characters.
 * Assumes head bone faces +Z (VRM 1.0 / rotateVRM0 standard).
 */
export function buildModularHeadwear(type) {
  if (!type || type === "none") return null;
  const g = new THREE.Group();
  g.name = `ModularHeadwear_${type}`;

  if (type === "headphones") {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.018, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#1e1b4b", roughness: 0.3, metalness: 0.6 })
    );
    band.position.set(0, 0.14, 0);
    g.add(band);
    const glowMat = new THREE.MeshBasicMaterial({ color: "#00f0ff" });
    const cupMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.3, metalness: 0.5 });
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.145, 0.10, 0);
      g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 18), glowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * 0.168, 0.10, 0);
      g.add(ring);
    }
  } else if (type === "glasses") {
    const rimMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.25, metalness: 0.85 });
    const lensMat = new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.32 });
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0045, 8, 20), rimMat);
      rim.position.set(side * 0.042, 0.095, 0.105);
      g.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.030, 16), lensMat);
      lens.position.set(side * 0.042, 0.095, 0.105);
      g.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 0.006), rimMat);
    bridge.position.set(0, 0.098, 0.106);
    g.add(bridge);
  } else if (type === "cat-ears") {
    const outerMat = new THREE.MeshStandardMaterial({ color: "#1e1b2e", roughness: 0.4 });
    const innerMat = new THREE.MeshStandardMaterial({ color: "#f9a8d4", roughness: 0.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 8, 20, Math.PI), outerMat);
    band.position.set(0, 0.14, 0);
    g.add(band);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.088, 4), outerMat);
      ear.position.set(side * 0.082, 0.255, 0.01);
      ear.rotation.z = -side * 0.32;
      g.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.058, 4), innerMat);
      inner.position.set(side * 0.081, 0.25, 0.024);
      inner.rotation.z = -side * 0.32;
      g.add(inner);
    }
  } else if (type === "cap") {
    const capMat = new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
    dome.position.set(0, 0.155, -0.005);
    g.add(dome);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.138, 0.012, 16, 1, false, -Math.PI * 0.38, Math.PI * 0.76), capMat);
    visor.position.set(0, 0.168, 0.068);
    visor.rotation.x = 0.12;
    g.add(visor);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.024, 0.012), trimMat);
    badge.position.set(0, 0.215, 0.124);
    g.add(badge);
  } else if (type === "beanie") {
    const knitMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.85 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.9 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.134, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), knitMat);
    dome.position.set(0, 0.158, -0.01);
    g.add(dome);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.024, 8, 22), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.168, -0.01);
    g.add(cuff);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshStandardMaterial({ color: "#fef3c7", roughness: 0.9 }));
    pom.position.set(0, 0.30, -0.02);
    g.add(pom);
  } else if (type === "halo") {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.014, 10, 32),
      new THREE.MeshBasicMaterial({ color: "#fde047" })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.34, -0.01);
    g.add(halo);
  } else if (type === "crown") {
    const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", roughness: 0.22, metalness: 0.85 });
    const gemMat = new THREE.MeshBasicMaterial({ color: "#f43f5e" });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 20), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.26, 0);
    g.add(ring);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 4), goldMat);
      spike.position.set(Math.cos(ang) * 0.085, 0.288, Math.sin(ang) * 0.085);
      g.add(spike);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), gemMat);
    gem.position.set(0, 0.275, 0.095);
    g.add(gem);
  }
  return g;
}

/**
 * Builds crisp 3D bone-attached Back Gear mounted cleanly to the character's UpperChest / Spine bone!
 */
export function buildModularBackGear(type) {
  if (!type || type === "none") return null;
  const g = new THREE.Group();
  g.name = `ModularBackGear_${type}`;

  if (type === "backpack") {
    const bagMat = new THREE.MeshStandardMaterial({ color: "#3b82f6", roughness: 0.6 });
    const pocketMat = new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.55 });
    const strapMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.7 });
    const main = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.34, 0.14), bagMat);
    main.position.set(0, -0.02, -0.17);
    g.add(main);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.05), pocketMat);
    pocket.position.set(0, -0.09, -0.25);
    g.add(pocket);
    const charm = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), new THREE.MeshBasicMaterial({ color: "#facc15" }));
    charm.position.set(0.09, -0.14, -0.27);
    g.add(charm);
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 6, 16), strapMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(side * 0.11, 0.01, -0.07);
      g.add(strap);
    }
  } else if (type === "cyber-wings") {
    const coreMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.3, metalness: 0.75 });
    const wingMat = new THREE.MeshBasicMaterial({ color: "#00f0ff", transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.08), coreMat);
    pack.position.set(0, 0.02, -0.13);
    g.add(pack);
    for (const side of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46 - f * 0.09, 0.085, 0.018), wingMat);
        blade.position.set(side * (0.28 - f * 0.03), 0.14 - f * 0.11, -0.18 - f * 0.02);
        blade.rotation.set(0, -side * 0.35, side * (0.38 - f * 0.28));
        g.add(blade);
      }
    }
  } else if (type === "angel-wings") {
    const featherMat = new THREE.MeshStandardMaterial({ color: "#fffdf8", emissive: "#fef3c7", emissiveIntensity: 0.28, roughness: 0.45 });
    for (const side of [-1, 1]) {
      for (let f = 0; f < 4; f++) {
        const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 - f * 0.006, 0.32 - f * 0.05, 4, 8), featherMat);
        plume.position.set(side * (0.22 + f * 0.04), 0.14 - f * 0.09, -0.16 - f * 0.015);
        plume.rotation.set(0.15, -side * 0.35, side * (1.15 - f * 0.22));
        g.add(plume);
      }
    }
  } else if (type === "guitar") {
    const woodMat = new THREE.MeshStandardMaterial({ color: "#c2783e", roughness: 0.42 });
    const neckMat = new THREE.MeshStandardMaterial({ color: "#3b2314", roughness: 0.5 });
    const guitar = new THREE.Group();
    guitar.position.set(0, -0.02, -0.15);
    guitar.rotation.z = -0.62;
    const lowerBout = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16), woodMat);
    lowerBout.rotation.x = Math.PI / 2;
    lowerBout.position.y = -0.16;
    const upperBout = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.07, 16), woodMat);
    upperBout.rotation.x = Math.PI / 2;
    upperBout.position.y = 0.0;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.048, 14), new THREE.MeshBasicMaterial({ color: "#1c120c" }));
    hole.position.set(0, -0.05, -0.038);
    hole.rotation.y = Math.PI;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.03), neckMat);
    neck.position.y = 0.32;
    guitar.add(lowerBout, upperBout, hole, neck);
    g.add(guitar);
  } else if (type === "scarf-cape") {
    const capeMat = new THREE.MeshStandardMaterial({ color: "#be123c", roughness: 0.72, side: THREE.DoubleSide });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 18), capeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.14, -0.01);
    g.add(collar);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.022), capeMat);
    drape.position.set(0, -0.15, -0.14);
    drape.rotation.x = 0.16;
    g.add(drape);
  }
  return g;
}

/**
 * Future-proof Skeleton Binder: rebinds any VRoid-rigged 3D clothing SkinnedMesh
 * directly onto a base VRM avatar's existing skeleton so modular 3D outfits animate with 0 clipping!
 */
export function attachModularClothingMesh(vrm, clothingScene) {
  if (!vrm?.scene || !clothingScene) return null;
  let baseSkeleton = null;
  vrm.scene.traverse(obj => {
    if (!baseSkeleton && obj.isSkinnedMesh && obj.skeleton) baseSkeleton = obj.skeleton;
  });
  if (!baseSkeleton) return null;

  const boneMap = new Map();
  baseSkeleton.bones.forEach(b => boneMap.set(b.name, b));

  const wrapper = new THREE.Group();
  wrapper.name = "ModularClothingAttachment";
  clothingScene.traverse(obj => {
    if (!obj.isSkinnedMesh) return;
    const cloned = obj.clone();
    const mappedBones = obj.skeleton.bones.map(b => boneMap.get(b.name) || b);
    cloned.bind(new THREE.Skeleton(mappedBones, obj.skeleton.boneInverses), cloned.bindMatrix);
    wrapper.add(cloned);
  });
  vrm.scene.add(wrapper);
  return wrapper;
}
