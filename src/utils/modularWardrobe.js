import * as THREE from "three";

// ============================================================================
// WORLDMATES PRO MODULAR WARDROBE CATALOG (63 ITEMS + CUSTOM SHIRT DESIGNER)
// Pricing tiers:
//  • priceType: "free"  -> 100% Free in My Wardrobe for every player
//  • priceType: "coins" -> Sold in Fashion Shop for in-game study Coins (◉)
//  • priceType: "paid"  -> Sold in Fashion Shop via Stripe Checkout (USD)
// ============================================================================

export const WARDROBE_TOPS = [
  { id: "none",            name: "No Top (Base)",            style: "base",       color: null,      accent: "#cbd5e1", swatch: "#e5e7eb", priceType: "free",  priceLabel: "FREE" },
  { id: "cream-minimal",   name: "Minimal White Hoodie",     style: "hoodie",     color: "#f4f1ea", accent: "#94a3b8", swatch: "#f4f1ea", priceType: "free",  priceLabel: "FREE" },
  { id: "matcha-lofi",     name: "Matcha Study Hoodie",      style: "varsity",    color: "#4e7c61", accent: "#f5efe6", swatch: "#4e7c61", priceType: "free",  priceLabel: "FREE", badgeText: "LO-FI" },
  { id: "sky-varsity",     name: "Bund Street Jacket",       style: "jacket",     color: "#2563eb", accent: "#f8fafc", swatch: "#2563eb", priceType: "free",  priceLabel: "FREE", badgeText: "BUND" },
  { id: "panda-hoodie",    name: "Chengdu Panda Hoodie",     style: "panda",      color: "#f8fafc", accent: "#111827", swatch: "#111827", priceType: "free",  priceLabel: "FREE" },
  { id: "boba-tee",        name: "Boba Milk Tea Tee",        style: "boba",       color: "#fef3c7", accent: "#92400e", swatch: "#fde68a", priceType: "free",  priceLabel: "FREE" },
  { id: "sakura-street",   name: "Sakura Blossom Hoodie",    style: "sakura",     color: "#f497b6", accent: "#fff1f2", swatch: "#f497b6", priceType: "coins", coins: 30, priceLabel: "◉ 30" },
  { id: "sunset-coral",    name: "Wukang Street Tee",        style: "stripe",     color: "#ea580c", accent: "#fef3c7", swatch: "#ea580c", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "pastel-cardigan", name: "Pastel Knit Cardigan",     style: "cardigan",   color: "#ddd6fe", accent: "#ffffff", swatch: "#c4b5fd", priceType: "coins", coins: 40, priceLabel: "◉ 40" },
  { id: "beijing-varsity", name: "Beijing Univ. Varsity",    style: "varsity-pk", color: "#7f1d1d", accent: "#fef3c7", swatch: "#7f1d1d", priceType: "coins", coins: 45, priceLabel: "◉ 45" },
  { id: "stealth-bomber",  name: "Lujiazui Stealth Bomber",  style: "bomber",     color: "#1f2937", accent: "#f59e0b", swatch: "#1f2937", priceType: "coins", coins: 50, priceLabel: "◉ 50" },
  { id: "shanghai-cyber",  name: "Cyber Neon Techwear",      style: "cyber",      color: "#151929", accent: "#00f0ff", swatch: "#151929", priceType: "paid",  usd: "$1.99", productKey: "fit-cyber-tech", priceLabel: "$1.99" },
  { id: "crimson-guochao", name: "Crimson Dragon Coat",      style: "dragon",     color: "#991b1b", accent: "#fbbf24", swatch: "#991b1b", priceType: "paid",  usd: "$1.99", productKey: "fit-crimson-dragon", priceLabel: "$1.99" },
  { id: "jade-qipao",      name: "Jade Silk Qipao Coat",     style: "qipao",      color: "#065f46", accent: "#fbbf24", swatch: "#065f46", priceType: "paid",  usd: "$2.49", productKey: "fit-jade-qipao", priceLabel: "$2.49" },
  { id: "hanfu-tang",      name: "Imperial Tang Suit",       style: "hanfu",      color: "#1e2a4a", accent: "#f59e0b", swatch: "#1e2a4a", priceType: "paid",  usd: "$2.99", productKey: "fit-hanfu-tang", priceLabel: "$2.99" },
  { id: "academy-blazer",  name: "Shanghai Prep Blazer",     style: "blazer",     color: "#1e293b", accent: "#e11d48", swatch: "#1e293b", priceType: "paid",  usd: "$2.99", productKey: "fit-academy-blazer", priceLabel: "$2.99" },
  { id: "shanghai-ceo",    name: "Shanghai CEO Suit",        style: "suit",       color: "#0f172a", accent: "#38bdf8", swatch: "#0f172a", priceType: "paid",  usd: "$2.99", productKey: "fit-shanghai-ceo", priceLabel: "$2.99" },
  { id: "imperial-hanfu",  name: "Forbidden City Hanfu",     style: "hanfu-gold", color: "#881337", accent: "#fde047", swatch: "#881337", priceType: "paid",  usd: "$3.49", productKey: "fit-imperial-hanfu", priceLabel: "$3.49" },
];

export const WARDROBE_BOTTOMS = [
  { id: "none",           name: "No Pants (Shorts)",        style: "base",        color: null,      accent: "#94a3b8", swatch: "#e5e7eb", priceType: "free",  priceLabel: "FREE" },
  { id: "dark-denim",     name: "Indigo Street Jeans",      style: "denim",       color: "#1e3a5f", accent: "#60a5fa", swatch: "#1e3a5f", priceType: "free",  priceLabel: "FREE" },
  { id: "charcoal-cargo", name: "Charcoal Cargo Pants",     style: "cargo",       color: "#27272a", accent: "#a1a1aa", swatch: "#27272a", priceType: "free",  priceLabel: "FREE" },
  { id: "sky-denim",      name: "Washed Sky Jeans",         style: "denim",       color: "#60a5fa", accent: "#e0f2fe", swatch: "#60a5fa", priceType: "free",  priceLabel: "FREE" },
  { id: "cream-chino",    name: "Wukang Cream Chinos",      style: "chino",       color: "#e6dfd1", accent: "#a8a29e", swatch: "#e6dfd1", priceType: "coins", coins: 20, priceLabel: "◉ 20" },
  { id: "olive-joggers",  name: "Urban Olive Joggers",      style: "jogger",      color: "#4d5d42", accent: "#d9f99d", swatch: "#4d5d42", priceType: "coins", coins: 25, priceLabel: "◉ 25" },
  { id: "academy-skirt",  name: "Pleated Academy Skirt",    style: "skirt",       color: "#1e293b", accent: "#e11d48", swatch: "#1e293b", priceType: "coins", coins: 30, priceLabel: "◉ 30" },
  { id: "tailored-slacks",name: "Tailored Charcoal Slacks", style: "slacks",      color: "#18181b", accent: "#94a3b8", swatch: "#18181b", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "wine-street",    name: "Crimson Tech Pants",       style: "tech",        color: "#6b2137", accent: "#f43f5e", swatch: "#6b2137", priceType: "paid",  usd: "$1.49", productKey: "fit-crimson-pants", priceLabel: "$1.49" },
  { id: "hanfu-trousers", name: "Silk Hanfu Trousers",      style: "hanfu-pants", color: "#1e2a4a", accent: "#fbbf24", swatch: "#1e2a4a", priceType: "paid",  usd: "$1.99", productKey: "fit-hanfu-trousers", priceLabel: "$1.99" },
  { id: "cyber-cargo",    name: "Cyber Neon Cargo",         style: "cyber-pants", color: "#0f172a", accent: "#00f0ff", swatch: "#0f172a", priceType: "paid",  usd: "$1.99", productKey: "fit-cyber-cargo", priceLabel: "$1.99" },
];

export const WARDROBE_SHOES = [
  { id: "none",           name: "No Shoes (Barefoot)",       style: "base",       color: null,      accent: "#cbd5e1", swatch: "#e5e7eb", priceType: "free",  priceLabel: "FREE" },
  { id: "white-kicks",    name: "Crisp White Sneakers",      style: "low",        color: "#f8fafc", accent: "#94a3b8", swatch: "#f8fafc", priceType: "free",  priceLabel: "FREE" },
  { id: "obsidian-kicks", name: "Midnight Runner Kicks",     style: "low",        color: "#18181b", accent: "#e2e8f0", swatch: "#18181b", priceType: "free",  priceLabel: "FREE" },
  { id: "retro-skate",    name: "Retro Gum-Sole Skaters",    style: "skate",      color: "#334155", accent: "#d97706", swatch: "#334155", priceType: "free",  priceLabel: "FREE" },
  { id: "tan-loafers",    name: "Wukang Tan Loafers",        style: "loafer",     color: "#a16207", accent: "#fde68a", swatch: "#a16207", priceType: "coins", coins: 20, priceLabel: "◉ 20" },
  { id: "sakura-kicks",   name: "Sakura High-Tops",          style: "high",       color: "#f472b6", accent: "#ffffff", swatch: "#f472b6", priceType: "coins", coins: 25, priceLabel: "◉ 25" },
  { id: "jade-kicks",     name: "Jade Cloud Sneakers",       style: "low",        color: "#10b981", accent: "#fef3c7", swatch: "#10b981", priceType: "coins", coins: 30, priceLabel: "◉ 30" },
  { id: "oxford-dress",   name: "Classic Black Oxfords",     style: "oxford",     color: "#111827", accent: "#475569", swatch: "#111827", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "crimson-high",   name: "Dragon Red High-Tops",      style: "high",       color: "#dc2626", accent: "#fbbf24", swatch: "#dc2626", priceType: "paid",  usd: "$1.49", productKey: "fit-dragon-kicks", priceLabel: "$1.49" },
  { id: "cyber-cyan",     name: "Cyber Neon Kicks",          style: "cyber",      color: "#06b6d4", accent: "#0f172a", swatch: "#06b6d4", priceType: "paid",  usd: "$1.49", productKey: "fit-cyber-kicks", priceLabel: "$1.49" },
  { id: "silk-slippers",  name: "Imperial Silk Slippers",    style: "silk-shoes", color: "#991b1b", accent: "#fde047", swatch: "#991b1b", priceType: "paid",  usd: "$1.99", productKey: "fit-silk-slippers", priceLabel: "$1.99" },
];

export const WARDROBE_HEADWEAR = [
  { id: "none",       name: "No Headwear",        icon: "🚫", color: "#cbd5e1", accent: "#94a3b8", priceType: "free",  priceLabel: "FREE" },
  { id: "cap",        name: "Streetwear Cap",     icon: "🧢", color: "#1d4ed8", accent: "#f8fafc", priceType: "free",  priceLabel: "FREE" },
  { id: "glasses",    name: "Gold Glasses",       icon: "👓", color: "#d4af37", accent: "#bae6fd", priceType: "free",  priceLabel: "FREE" },
  { id: "panda-ears", name: "Cute Panda Ears",    icon: "🐼", color: "#111827", accent: "#f8fafc", priceType: "free",  priceLabel: "FREE" },
  { id: "beanie",     name: "Lo-Fi Knit Beanie",  icon: "🧶", color: "#d97706", accent: "#fef3c7", priceType: "coins", coins: 25, priceLabel: "◉ 25" },
  { id: "beret",      name: "Shanghai Art Beret", icon: "🎨", color: "#9f1239", accent: "#fda4af", priceType: "coins", coins: 30, priceLabel: "◉ 30" },
  { id: "cat-ears",   name: "Kawaii Cat Ears",    icon: "🐱", color: "#1e1b2e", accent: "#f9a8d4", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "bunny-ears", name: "Kawaii Bunny Ears",  icon: "🐰", color: "#fff7ed", accent: "#f9a8d4", priceType: "coins", coins: 40, priceLabel: "◉ 40" },
  { id: "headphones", name: "Neon DJ Headphones", icon: "🎧", color: "#1e1b4b", accent: "#00f0ff", priceType: "coins", coins: 45, priceLabel: "◉ 45" },
  { id: "visor",      name: "Cyber Neon Visor",   icon: "🕶️", color: "#0f172a", accent: "#00f0ff", priceType: "paid",  usd: "$1.99", productKey: "gear-cyber-visor", priceLabel: "$1.99" },
  { id: "bamboo-hat", name: "Wuxia Bamboo Hat",   icon: "🎋", color: "#d97706", accent: "#991b1b", priceType: "paid",  usd: "$1.99", productKey: "gear-bamboo-hat", priceLabel: "$1.99" },
  { id: "halo",       name: "Glowing Angel Halo", icon: "😇", color: "#fde047", accent: "#fffbeb", priceType: "paid",  usd: "$1.99", productKey: "gear-halo", priceLabel: "$1.99" },
  { id: "crown",      name: "Golden Star Crown",  icon: "👑", color: "#fbbf24", accent: "#f43f5e", priceType: "paid",  usd: "$2.49", productKey: "gear-crown", priceLabel: "$2.49" },
];

export const WARDROBE_BACKGEAR = [
  { id: "none",          name: "No Back Gear",        icon: "🚫", color: "#cbd5e1", accent: "#94a3b8", priceType: "free",  priceLabel: "FREE" },
  { id: "backpack",      name: "Student Backpack",    icon: "🎒", color: "#3b82f6", accent: "#facc15", priceType: "free",  priceLabel: "FREE" },
  { id: "panda-pack",    name: "Panda Plush Pack",    icon: "🐼", color: "#f8fafc", accent: "#111827", priceType: "free",  priceLabel: "FREE" },
  { id: "scarf-cape",    name: "Crimson Cape",        icon: "🧣", color: "#be123c", accent: "#fda4af", priceType: "coins", coins: 35, priceLabel: "◉ 35" },
  { id: "boba-pack",     name: "Boba Tea Backpack",   icon: "🧋", color: "#f3d5b5", accent: "#78350f", priceType: "coins", coins: 40, priceLabel: "◉ 40" },
  { id: "guitar",        name: "Lo-Fi Guitar",        icon: "🎸", color: "#c2783e", accent: "#3b2314", priceType: "coins", coins: 50, priceLabel: "◉ 50" },
  { id: "scroll-pack",   name: "Jade Flute & Scroll", icon: "📜", color: "#059669", accent: "#fde68a", priceType: "coins", coins: 55, priceLabel: "◉ 55" },
  { id: "cyber-wings",   name: "Cyber Holo-Wings",    icon: "💠", color: "#00f0ff", accent: "#1e1b4b", priceType: "paid",  usd: "$2.99", productKey: "gear-cyber-wings", priceLabel: "$2.99" },
  { id: "angel-wings",   name: "Angel Wings",         icon: "✨", color: "#fffdf8", accent: "#fde68a", priceType: "paid",  usd: "$2.99", productKey: "gear-angel-wings", priceLabel: "$2.99" },
  { id: "phoenix-wings", name: "Golden Phoenix Wings",icon: "🔥", color: "#f97316", accent: "#fde047", priceType: "paid",  usd: "$3.49", productKey: "gear-phoenix-wings", priceLabel: "$3.49" },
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

export function getWardrobeTop(id, customTop = null) {
  if (id && String(id).startsWith("custom:") && customTop) {
    return {
      id,
      name: customTop.name || "My Custom Shirt",
      style: "custom",
      pattern: customTop.pattern || "hoodie",
      color: customTop.color || "#2563eb",
      accent: customTop.accent || "#ffffff",
      emblem: customTop.emblem || "",
      priceType: "free",
      priceLabel: "CUSTOM",
    };
  }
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
 * for every Top, Pants/Skirt, Shoes, Headwear, Back Gear, and Custom Designed Shirt!
 */
export function renderWardrobeThumbSvg(slot, item) {
  if (!item || item.id === "none") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><circle cx="40" cy="40" r="24" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="5 4"/><line x1="25" y1="25" x2="55" y2="55" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  const c = item.color || "#64748b";
  const a = item.accent || "#ffffff";

  if (slot === "topId") {
    const st = item.style === "custom" ? (item.pattern || "hoodie") : item.style;
    let detail = "";
    if (st === "cyber") {
      detail = `<path d="M26 30 L54 30 M26 42 L54 42" stroke="${a}" stroke-width="2.5" opacity="0.9"/><rect x="33" y="33" width="14" height="6" rx="2" fill="${a}"/>`;
    } else if (st === "hanfu" || st === "hanfu-gold" || st === "qipao") {
      detail = `<path d="M31 20 L49 40 L49 66" fill="none" stroke="${a}" stroke-width="3"/><line x1="35" y1="34" x2="45" y2="34" stroke="${a}" stroke-width="2"/><line x1="35" y1="44" x2="45" y2="44" stroke="${a}" stroke-width="2"/><line x1="35" y1="54" x2="45" y2="54" stroke="${a}" stroke-width="2"/>`;
    } else if (st === "blazer" || st === "suit") {
      detail = `<polygon points="32,20 40,42 48,20" fill="#ffffff"/><polygon points="38,24 42,24 41,42 40,46 39,42" fill="${a}"/><rect x="44" y="34" width="6" height="2.2" fill="#ffffff"/><circle cx="44" cy="52" r="2" fill="#fbbf24"/><circle cx="44" cy="60" r="2" fill="#fbbf24"/>`;
    } else if (st === "dragon") {
      detail = `<path d="M26 24 Q40 34 54 24 M26 60 Q40 52 54 60" fill="none" stroke="${a}" stroke-width="2.6"/><circle cx="40" cy="42" r="7" fill="none" stroke="${a}" stroke-width="2.2"/>`;
    } else if (st === "sakura") {
      detail = `<circle cx="33" cy="37" r="4" fill="${a}"/><circle cx="48" cy="46" r="3.5" fill="${a}"/><circle cx="38" cy="54" r="3" fill="${a}"/>`;
    } else if (st === "panda") {
      detail = `<circle cx="40" cy="42" r="10" fill="#ffffff" stroke="${a}" stroke-width="2"/><circle cx="33" cy="34" r="4" fill="${a}"/><circle cx="47" cy="34" r="4" fill="${a}"/><circle cx="36" cy="42" r="2.2" fill="${a}"/><circle cx="44" cy="42" r="2.2" fill="${a}"/>`;
    } else if (st === "boba") {
      detail = `<rect x="33" y="34" width="14" height="19" rx="3" fill="#d97706" stroke="${a}" stroke-width="1.8"/><line x1="40" y1="26" x2="40" y2="34" stroke="#1e293b" stroke-width="2.5"/><circle cx="37" cy="49" r="1.8" fill="#1e293b"/><circle cx="43" cy="49" r="1.8" fill="#1e293b"/>`;
    } else if (st === "cardigan") {
      detail = `<line x1="40" y1="22" x2="40" y2="66" stroke="${a}" stroke-width="3"/><circle cx="40" cy="34" r="2.2" fill="#6d28d9"/><circle cx="40" cy="45" r="2.2" fill="#6d28d9"/><circle cx="40" cy="56" r="2.2" fill="#6d28d9"/>`;
    } else if (st === "varsity" || st === "varsity-pk" || st === "jacket" || st === "bomber") {
      detail = `<line x1="40" y1="22" x2="40" y2="66" stroke="${a}" stroke-width="2.2"/><rect x="28" y="34" width="24" height="7" rx="3" fill="${a}" opacity="0.9"/>`;
    } else if (st === "stripe") {
      detail = `<rect x="24" y="36" width="32" height="7" fill="${a}"/><rect x="24" y="48" width="32" height="4" fill="${a}" opacity="0.7"/>`;
    } else {
      detail = `<path d="M34 22 L34 34 M46 22 L46 34" stroke="${a}" stroke-width="2" stroke-linecap="round"/><rect x="30" y="48" width="20" height="11" rx="4" fill="${a}" opacity="0.35"/>`;
    }
    const emblemTag = item.emblem
      ? `<text x="40" y="47" text-anchor="middle" font-size="13" font-weight="900" fill="${a}">${String(item.emblem).replace(/[<>&"]/g, "")}</text>`
      : "";
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true">
      <path d="M24 20 L32 16 Q40 22 48 16 L56 20 L69 36 L60 44 L54 36 L54 66 L26 66 L26 36 L20 44 L11 36 Z" fill="${c}" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
      ${detail}${emblemTag}
    </svg>`;
  }

  if (slot === "bottomId") {
    if (item.style === "skirt") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true">
        <path d="M24 18 L56 18 L66 64 L14 64 Z" fill="${c}" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="32" y1="22" x2="26" y2="63" stroke="#0f172a" stroke-width="1.6" opacity="0.5"/>
        <line x1="40" y1="22" x2="40" y2="63" stroke="#0f172a" stroke-width="1.6" opacity="0.5"/>
        <line x1="48" y1="22" x2="54" y2="63" stroke="#0f172a" stroke-width="1.6" opacity="0.5"/>
        <line x1="16" y1="56" x2="64" y2="56" stroke="${a}" stroke-width="3"/>
      </svg>`;
    }
    const pocket = item.style === "cargo" || item.style === "cyber-pants"
      ? `<rect x="22" y="38" width="11" height="11" rx="2" fill="${a}" opacity="0.65"/><rect x="47" y="38" width="11" height="11" rx="2" fill="${a}" opacity="0.65"/>`
      : item.style === "tech" || item.style === "jogger" || item.style === "hanfu-pants"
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
    if (item.id === "visor") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><rect x="12" y="32" width="56" height="18" rx="9" fill="${c}" stroke="${a}" stroke-width="3"/><line x1="20" y1="41" x2="60" y2="41" stroke="${a}" stroke-width="2.5"/></svg>`;
    }
    if (item.id === "panda-ears") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M18 54 A22 18 0 0 1 62 54" fill="none" stroke="${c}" stroke-width="4"/><circle cx="24" cy="30" r="10" fill="${c}"/><circle cx="56" cy="30" r="10" fill="${c}"/><circle cx="24" cy="30" r="4" fill="${a}"/><circle cx="56" cy="30" r="4" fill="${a}"/></svg>`;
    }
    if (item.id === "bunny-ears") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M18 58 A22 16 0 0 1 62 58" fill="none" stroke="#94a3b8" stroke-width="3.5"/><ellipse cx="28" cy="30" rx="7" ry="18" fill="${c}" stroke="#cbd5e1" stroke-width="2"/><ellipse cx="28" cy="31" rx="3.5" ry="12" fill="${a}"/><ellipse cx="52" cy="30" rx="7" ry="18" fill="${c}" stroke="#cbd5e1" stroke-width="2"/><ellipse cx="52" cy="31" rx="3.5" ry="12" fill="${a}"/></svg>`;
    }
    if (item.id === "beret") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><ellipse cx="42" cy="46" rx="28" ry="14" fill="${c}" stroke="#4c0519" stroke-width="2"/><line x1="40" y1="32" x2="43" y2="24" stroke="#4c0519" stroke-width="3" stroke-linecap="round"/></svg>`;
    }
    if (item.id === "bamboo-hat") {
      return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><polygon points="40,18 72,54 8,54" fill="${c}" stroke="#78350f" stroke-width="2.2" stroke-linejoin="round"/><line x1="22" y1="42" x2="58" y2="42" stroke="${a}" stroke-width="3"/></svg>`;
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
  if (item.id === "panda-pack") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><circle cx="24" cy="24" r="8" fill="${a}"/><circle cx="56" cy="24" r="8" fill="${a}"/><circle cx="40" cy="44" r="22" fill="${c}" stroke="${a}" stroke-width="2.5"/><ellipse cx="32" cy="42" rx="5" ry="6" fill="${a}"/><ellipse cx="48" cy="42" rx="5" ry="6" fill="${a}"/><circle cx="40" cy="50" r="3" fill="${a}"/></svg>`;
  }
  if (item.id === "boba-pack") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><rect x="37" y="10" width="6" height="16" fill="#1e293b"/><path d="M24 26 L56 26 L52 66 L28 66 Z" fill="${c}" stroke="${a}" stroke-width="2.2"/><circle cx="34" cy="58" r="3" fill="${a}"/><circle cx="40" cy="60" r="3" fill="${a}"/><circle cx="46" cy="58" r="3" fill="${a}"/></svg>`;
  }
  if (item.id === "scroll-pack") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><g transform="rotate(-28 40 40)"><rect x="33" y="14" width="14" height="52" rx="4" fill="${c}" stroke="#064e3b" stroke-width="2"/><rect x="30" y="14" width="20" height="6" rx="2" fill="${a}"/><rect x="30" y="60" width="20" height="6" rx="2" fill="${a}"/></g></svg>`;
  }
  if (item.id === "phoenix-wings") {
    return `<svg viewBox="0 0 80 80" class="fit-card-svg" aria-hidden="true"><path d="M38 44 Q12 10 8 34 Q12 54 36 52 Z" fill="${c}" stroke="${a}" stroke-width="2.5"/><path d="M42 44 Q68 10 72 34 Q68 54 44 52 Z" fill="${c}" stroke="${a}" stroke-width="2.5"/></svg>`;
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
 * Generates pro-grade 512x512 tailored fabric textures for Tops (including Custom Designed Shirts!)
 * with realistic weave, collar shading, seam stitching, lapels, emblems & folds!
 */
const styledTopTextureCache = new Map();
export function getStyledTopTexture(topItem, baseTex) {
  if (!topItem || topItem.id === "none") return baseTex;
  const cacheKey = `${topItem.id}_${topItem.color}_${topItem.accent}_${topItem.pattern || ""}_${topItem.emblem || ""}_${baseTex?.uuid || "nomap"}`;
  if (styledTopTextureCache.has(cacheKey)) return styledTopTextureCache.get(cacheKey);

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const baseColor = topItem.color || "#f4f1ea";
  const accent = topItem.accent || "#ffffff";
  const st = topItem.style === "custom" ? (topItem.pattern || "hoodie") : topItem.style;

  // Base tailored fabric gradient (subtle top-light to bottom-shadow volume!)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, baseColor);
  grad.addColorStop(1, baseColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine cloth weave + soft vertical tailoring folds
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(0, y, 512, 3);
  }
  const shadeGrad = ctx.createLinearGradient(0, 0, 0, 512);
  shadeGrad.addColorStop(0, "rgba(255,255,255,0.09)");
  shadeGrad.addColorStop(0.55, "rgba(0,0,0,0)");
  shadeGrad.addColorStop(1, "rgba(0,0,0,0.16)");
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Collar rim + ribbed hem stitching
  ctx.strokeStyle = "rgba(0,0,0,0.16)";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 500);

  if (st === "cyber") {
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(0, 140, 512, 16);
    ctx.fillRect(0, 390, 512, 12);
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(0, 162, 512, 6);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.48)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64 + 32, 512); ctx.stroke();
    }
  } else if (st === "hanfu" || st === "hanfu-gold" || st === "qipao") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 476, 476);
    // Diagonal silk lapel + frog knots
    ctx.beginPath(); ctx.moveTo(190, 18); ctx.lineTo(310, 180); ctx.lineTo(310, 490); ctx.stroke();
    ctx.fillStyle = accent;
    for (let y = 95; y < 440; y += 64) {
      ctx.fillRect(216, y, 80, 9);
      ctx.beginPath(); ctx.arc(256, y + 4, 8.5, 0, Math.PI * 2); ctx.fill();
    }
    if (st === "hanfu-gold") {
      ctx.strokeStyle = "rgba(253, 224, 71, 0.45)";
      ctx.lineWidth = 5;
      for (let y = 140; y < 440; y += 110) {
        ctx.beginPath();
        for (let x = 24; x <= 488; x += 58) ctx.arc(x, y, 18, 0, Math.PI, false);
        ctx.stroke();
      }
    }
  } else if (st === "blazer" || st === "suit") {
    // Crisp white dress shirt V-front + tailored lapels + silk tie + pocket square + gold buttons
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.moveTo(188, 0); ctx.lineTo(324, 0); ctx.lineTo(256, 236); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(182, 0); ctx.lineTo(256, 242); ctx.lineTo(330, 0); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(238, 18); ctx.lineTo(274, 18); ctx.lineTo(265, 215); ctx.lineTo(256, 238); ctx.lineTo(247, 215); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(334, 152, 46, 12);
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(286, 294, 9, 0, Math.PI * 2); ctx.arc(286, 358, 9, 0, Math.PI * 2); ctx.fill();
  } else if (st === "dragon") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    for (let y = 110; y < 440; y += 90) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 64) ctx.arc(x, y, 22, 0, Math.PI, false);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.fillRect(0, 455, 512, 18);
  } else if (st === "sakura") {
    ctx.fillStyle = accent;
    for (let i = 0; i < 40; i++) {
      const px = (i * 97) % 480 + 16;
      const py = (i * 131) % 460 + 24;
      ctx.beginPath();
      ctx.ellipse(px, py, 10, 6, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st === "panda") {
    // Contrast black sleeves + adorable panda face emblem on chest
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 104, 512);
    ctx.fillRect(408, 0, 104, 512);
    ctx.fillRect(0, 468, 512, 24);
    ctx.beginPath(); ctx.arc(224, 178, 22, 0, Math.PI * 2); ctx.arc(288, 178, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(256, 218, 48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.ellipse(238, 214, 11, 14, -0.2, 0, Math.PI * 2); ctx.ellipse(274, 214, 11, 14, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(256, 236, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (st === "boba") {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 466, 512, 18);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(220, 175, 72, 104);
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(220, 175, 72, 104);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(250, 134, 12, 42);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(232 + (i % 3) * 24, 250 + Math.floor(i / 3) * 16, 7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (st === "cardigan") {
    ctx.fillStyle = accent;
    ctx.fillRect(240, 0, 32, 512);
    ctx.fillRect(0, 466, 512, 22);
    ctx.fillStyle = "#7c3aed";
    for (let y = 110; y < 430; y += 76) {
      ctx.beginPath(); ctx.arc(256, y, 10, 0, Math.PI * 2); ctx.fill();
    }
  } else if (st === "varsity" || st === "varsity-pk" || st === "jacket" || st === "bomber") {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 104, 512);
    ctx.fillRect(408, 0, 104, 512);
    ctx.fillRect(104, 212, 304, 24);
    ctx.fillRect(0, 468, 512, 22);
    if (st === "bomber") {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(252, 0, 8, 512);
    }
  } else if (st === "stripe") {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 176, 512, 36);
    ctx.fillRect(0, 228, 512, 14);
  } else {
    // Hoodie drawstrings + front kangaroo pocket shading
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(226, 40); ctx.lineTo(226, 170); ctx.moveTo(286, 40); ctx.lineTo(286, 170); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(176, 330, 160, 86);
  }

  // Custom Designed Shirt Emblem / Chinese Text printed crisply on chest!
  if (topItem.emblem) {
    ctx.fillStyle = accent;
    ctx.font = '900 76px "Nunito", "Microsoft YaHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(topItem.emblem).slice(0, 4), 256, 224);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = baseTex ? baseTex.flipY : false;
  tex.needsUpdate = true;
  styledTopTextureCache.set(cacheKey, tex);
  return tex;
}

const styledBottomTextureCache = new Map();
export function getStyledBottomTexture(bottomItem, baseTex) {
  if (!bottomItem || bottomItem.id === "none") return baseTex;
  const cacheKey = `${bottomItem.id}_${baseTex?.uuid || "nomap"}`;
  if (styledBottomTextureCache.has(cacheKey)) return styledBottomTextureCache.get(cacheKey);

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const baseColor = bottomItem.color || "#1e3a5f";
  const accent = bottomItem.accent || "#94a3b8";
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal denim twill / fabric weave
  ctx.strokeStyle = "rgba(255,255,255,0.045)";
  ctx.lineWidth = 2;
  for (let i = -512; i < 1024; i += 10) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 512, 512); ctx.stroke();
  }
  // Waistband shadow
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(0, 0, 512, 36);

  if (bottomItem.style === "skirt") {
    // Crisp academy pleats + accent hem stripe
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.05)";
      ctx.fillRect(x, 36, 16, 476);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(0, 444, 512, 22);
    ctx.fillRect(0, 474, 512, 8);
  } else if (bottomItem.style === "cargo" || bottomItem.style === "cyber-pants") {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(68, 220, 120, 110);
    ctx.fillRect(324, 220, 120, 110);
    ctx.strokeStyle = accent;
    ctx.lineWidth = bottomItem.style === "cyber-pants" ? 8 : 4;
    ctx.strokeRect(68, 220, 120, 110);
    ctx.strokeRect(324, 220, 120, 110);
  } else if (bottomItem.style === "tech" || bottomItem.style === "jogger" || bottomItem.style === "hanfu-pants") {
    ctx.fillStyle = accent;
    ctx.fillRect(16, 0, 16, 512);
    ctx.fillRect(480, 0, 16, 512);
    ctx.fillRect(0, 476, 512, 18);
  } else {
    // Jeans / slacks vertical stitching seams
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.moveTo(256, 36); ctx.lineTo(256, 512); ctx.stroke();
    ctx.setLineDash([]);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = baseTex ? baseTex.flipY : false;
  tex.needsUpdate = true;
  styledBottomTextureCache.set(cacheKey, tex);
  return tex;
}

const styledShoesTextureCache = new Map();
export function getStyledShoesTexture(shoesItem, baseTex) {
  if (!shoesItem || shoesItem.id === "none") return baseTex;
  const cacheKey = `${shoesItem.id}_${baseTex?.uuid || "nomap"}`;
  if (styledShoesTextureCache.has(cacheKey)) return styledShoesTextureCache.get(cacheKey);

  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  const baseColor = shoesItem.color || "#f8fafc";
  const accent = shoesItem.accent || "#94a3b8";
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Contrast rubber sole + accent racing stripe + laces
  ctx.fillStyle = accent;
  ctx.fillRect(0, 204, 256, 52);
  ctx.fillRect(0, 122, 256, 14);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  for (let y = 50; y <= 100; y += 16) {
    ctx.beginPath(); ctx.moveTo(96, y); ctx.lineTo(160, y); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = baseTex ? baseTex.flipY : false;
  tex.needsUpdate = true;
  styledShoesTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Builds crisp 3D bone-attached Headwear for VRM / GLB / FBX characters.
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
  } else if (type === "visor") {
    const frameMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.25, metalness: 0.8 });
    const glowMat = new THREE.MeshBasicMaterial({ color: "#00f0ff", transparent: true, opacity: 0.78 });
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.044, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72), glowMat);
    shield.position.set(0, 0.098, 0.01);
    g.add(shield);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.007, 8, 24, Math.PI * 0.8), frameMat);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = -Math.PI * 0.4;
    rim.position.set(0, 0.12, 0.01);
    g.add(rim);
  } else if (type === "panda-ears") {
    const blackMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.65 });
    const innerMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.011, 8, 20, Math.PI), blackMat);
    band.position.set(0, 0.14, 0);
    g.add(band);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), blackMat);
      ear.scale.set(1, 1, 0.55);
      ear.position.set(side * 0.095, 0.245, 0.005);
      g.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), innerMat);
      inner.position.set(side * 0.095, 0.242, 0.024);
      g.add(inner);
    }
  } else if (type === "bunny-ears") {
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#fff7ed", roughness: 0.55 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: "#f9a8d4", roughness: 0.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 8, 20, Math.PI), whiteMat);
    band.position.set(0, 0.14, 0);
    g.add(band);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.14, 6, 12), whiteMat);
      ear.position.set(side * 0.056, 0.31, 0.0);
      ear.rotation.z = -side * 0.16;
      g.add(ear);
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.10, 4, 8), pinkMat);
      inner.position.set(side * 0.056, 0.31, 0.018);
      inner.rotation.z = -side * 0.16;
      g.add(inner);
    }
  } else if (type === "beret") {
    const beretMat = new THREE.MeshStandardMaterial({ color: "#9f1239", roughness: 0.78 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 12), beretMat);
    body.scale.set(1.08, 0.42, 1.08);
    body.position.set(0.015, 0.23, -0.01);
    body.rotation.z = -0.14;
    g.add(body);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.036, 8), beretMat);
    stem.position.set(0.02, 0.295, -0.01);
    g.add(stem);
  } else if (type === "bamboo-hat") {
    const bambooMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.72, side: THREE.DoubleSide });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: "#991b1b", roughness: 0.5 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.15, 24, 1, true), bambooMat);
    cone.position.set(0, 0.265, 0);
    g.add(cone);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 20), ribbonMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.23, 0);
    g.add(band);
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
 * Builds crisp 3D bone-attached Back Gear mounted cleanly to UpperChest / Spine!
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
  } else if (type === "panda-pack") {
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.65 });
    const blackMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), whiteMat);
    body.scale.set(1.0, 1.15, 0.68);
    body.position.set(0, -0.02, -0.17);
    g.add(body);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), blackMat);
      ear.position.set(side * 0.11, 0.12, -0.17);
      g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), blackMat);
      eye.position.set(side * 0.055, 0.01, -0.26);
      g.add(eye);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), blackMat);
    nose.position.set(0, -0.04, -0.27);
    g.add(nose);
  } else if (type === "boba-pack") {
    const cupMat = new THREE.MeshStandardMaterial({ color: "#f3d5b5", roughness: 0.45 });
    const lidMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35 });
    const strawMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.4 });
    const pearlMat = new THREE.MeshStandardMaterial({ color: "#3b1d0c", roughness: 0.3 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.28, 16), cupMat);
    cup.position.set(0, -0.02, -0.18);
    g.add(cup);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.025, 16), lidMat);
    lid.position.set(0, 0.12, -0.18);
    g.add(lid);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), strawMat);
    straw.position.set(0.02, 0.20, -0.18);
    straw.rotation.z = -0.18;
    g.add(straw);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pearlMat);
      p.position.set(-0.045 + i * 0.03, -0.12, -0.26);
      g.add(p);
    }
  } else if (type === "scroll-pack") {
    const jadeMat = new THREE.MeshStandardMaterial({ color: "#059669", roughness: 0.32, metalness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", roughness: 0.25, metalness: 0.8 });
    const scroll = new THREE.Group();
    scroll.position.set(0, 0.0, -0.15);
    scroll.rotation.z = -0.58;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.48, 16), jadeMat);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), goldMat);
    capTop.position.y = 0.24;
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), goldMat);
    capBot.position.y = -0.24;
    scroll.add(tube, capTop, capBot);
    g.add(scroll);
  } else if (type === "phoenix-wings") {
    const flameMat = new THREE.MeshStandardMaterial({ color: "#f97316", emissive: "#f59e0b", emissiveIntensity: 0.55, roughness: 0.3 });
    const tipMat = new THREE.MeshBasicMaterial({ color: "#fde047" });
    for (const side of [-1, 1]) {
      for (let f = 0; f < 4; f++) {
        const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.046 - f * 0.005, 0.36 - f * 0.05, 4, 8), f % 2 === 0 ? flameMat : tipMat);
        plume.position.set(side * (0.24 + f * 0.045), 0.16 - f * 0.09, -0.16 - f * 0.015);
        plume.rotation.set(0.15, -side * 0.32, side * (1.18 - f * 0.22));
        g.add(plume);
      }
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
