import { getProfile } from "../profile.js";
import { startPayPalCheckout, isVietnamPlayer } from "./paypalCheckout.js";
import { showToast } from "./toast.js";
import { t } from "./i18n.js";
import "./coinUpsellModal.css";

export const COIN_PACKS = [
  { key: "coins-20",  coins: 20,  usd: "$1.00", vnd: "25.000đ",  vndShort: "25k đ",  name: "Starter Pouch",  nameKey: "packStarterName", icon: "✨", tag: "BASE RATE · 20 / $1",     tagKey: "packStarterTag" },
  { key: "coins-70",  coins: 70,  usd: "$2.99", vnd: "75.000đ",  vndShort: "75k đ",  name: "Street Bag",     nameKey: "packStreetName",  icon: "💰", tag: "+17% BONUS",               tagKey: "packStreetTag" },
  { key: "coins-130", coins: 130, usd: "$4.99", vnd: "125.000đ", vndShort: "125k đ", name: "Bund Chest",     nameKey: "packBundName",    icon: "🎁", tag: "+30% BONUS · POPULAR",     tagKey: "packBundTag", featured: true },
  { key: "coins-300", coins: 300, usd: "$9.99", vnd: "250.000đ", vndShort: "250k đ", name: "Shanghai Vault", nameKey: "packVaultName",   icon: "👑", tag: "+50% BONUS · BEST VALUE",  tagKey: "packVaultTag" },
];

const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

let modalEl = null;

function ensureModal() {
  if (modalEl) return modalEl;
  modalEl = document.createElement("div");
  modalEl.id = "wm-coin-upsell-modal";
  modalEl.className = "wm-coin-upsell-backdrop";
  modalEl.hidden = true;
  modalEl.addEventListener("click", async event => {
    if (event.target === modalEl || event.target.closest("[data-upsell-close]")) {
      closeBuyCoinsModal();
      return;
    }

    if (event.target.closest("[data-upsell-go-shop]")) {
      closeBuyCoinsModal();
      window.location.hash = "#club";
      setTimeout(() => {
        document.querySelector("#coin-bank")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return;
    }

    const buyBtn = event.target.closest("[data-upsell-pack]");
    if (buyBtn) {
      const packKey = buyBtn.dataset.upsellPack;
      const pack = COIN_PACKS.find(p => p.key === packKey);
      if (!pack) return;
      const origText = buyBtn.textContent;
      buyBtn.disabled = true;
      buyBtn.textContent = "Opening Checkout…";
      const statusEl = modalEl.querySelector("#wm-upsell-status");
      const res = await startPayPalCheckout(pack.key, { label: `${pack.name} (${pack.coins} Coins)`, price: pack.usd });
      buyBtn.disabled = false;
      buyBtn.textContent = origText;
      if (!res.ok) {
        if (statusEl) {
          statusEl.hidden = false;
          statusEl.className = "wm-coin-upsell-status is-error";
          statusEl.textContent = res.message;
        }
        showToast(res.needsAuth ? `🔒 ${res.message}` : `⚠ ${res.message}`, res.needsAuth ? "warning" : "error", 3800);
        if (res.needsAuth) closeBuyCoinsModal();
      }
    }
  });

  window.addEventListener("keydown", e => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) closeBuyCoinsModal();
  });

  document.body.appendChild(modalEl);
  return modalEl;
}

export function closeBuyCoinsModal() {
  if (modalEl) modalEl.hidden = true;
}

export function openBuyCoinsModal({ itemName = "", neededCoins = 0, currentCoins = null } = {}) {
  const el = ensureModal();
  const have = currentCoins != null ? Number(currentCoins) : (Number(getProfile().coins) || 0);
  const cost = Number(neededCoins) || 0;
  const shortfall = Math.max(0, cost - have);

  // Highlight the smallest pack that covers the shortfall (or Bund Chest if browsing generally)
  const bestPack = shortfall > 0
    ? (COIN_PACKS.find(p => p.coins >= shortfall) || COIN_PACKS[COIN_PACKS.length - 1])
    : COIN_PACKS.find(p => p.featured) || COIN_PACKS[1];

  const vnMode = isVietnamPlayer();
  const packsHtml = COIN_PACKS.map(pack => {
    const isBest = pack.key === bestPack.key;
    const packName = pack.nameKey ? t(pack.nameKey) : pack.name;
    const packTag = pack.tagKey ? t(pack.tagKey) : pack.tag;
    return `
      <article class="wm-coin-upsell-pack ${isBest ? "is-recommended" : ""}">
        <span class="wm-coin-upsell-badge">${isBest && shortfall > 0 ? esc(t("upsellBestMatch")) : esc(packTag)}</span>
        <div class="wm-coin-upsell-icon">${pack.icon}</div>
        <h3>◉ ${pack.coins} ${esc(t("coinsUnit"))}</h3>
        <small>${esc(packName)}</small>
        <button type="button" class="wm-coin-upsell-paypal-btn" data-upsell-pack="${esc(pack.key)}">${vnMode ? `💳 ${esc(pack.vndShort)} · ${esc(pack.usd)}` : esc(t("btnBuyUsd", { usd: pack.usd }))}</button>
      </article>`;
  }).join("");

  el.innerHTML = `
    <section class="wm-coin-upsell-card" role="dialog" aria-modal="true" aria-labelledby="wm-upsell-title">
      <button type="button" class="wm-coin-upsell-close" data-upsell-close aria-label="Close">×</button>
      <p class="wm-coin-upsell-kicker">💰 WORLDMATES COIN BANK</p>
      <h2 id="wm-upsell-title">${esc(shortfall > 0 ? t("upsellTitleShortfall") : t("upsellTitleGeneral"))}</h2>
      ${shortfall > 0 ? `
        <div class="wm-coin-upsell-shortfall">
          <div>
            <b>${esc(t("upsellNeedMore", { n: shortfall }))}${itemName ? esc(t("upsellForItem", { item: itemName })) : ""}</b>
            <small>${esc(t("upsellCostNote", { n: cost }))}</small>
          </div>
          <span class="wm-coin-upsell-bal-chip">${esc(t("upsellHaveChip", { n: have }))}</span>
        </div>` : `
        <div class="wm-coin-upsell-shortfall">
          <div>
            <b>${esc(t("coinBankTitle"))}</b>
            <small>${vnMode ? t("paySheetSubVn") : t("paySheetSubGlobal")}</small>
          </div>
          <span class="wm-coin-upsell-bal-chip">${esc(t("upsellBalanceChip", { n: have }))}</span>
        </div>`}
      <p class="wm-coin-upsell-status" id="wm-upsell-status" hidden role="status"></p>
      <div class="wm-coin-upsell-grid">${packsHtml}</div>
      <div class="wm-coin-upsell-footer">
        <button type="button" class="wm-coin-upsell-shop-btn" data-upsell-go-shop>${esc(t("upsellGoShop"))}</button>
        <button type="button" class="wm-coin-upsell-cancel-btn" data-upsell-close>${esc(t("upsellLater"))}</button>
        <p class="wm-coin-upsell-note">${esc(t("upsellTip"))}</p>
      </div>
    </section>`;

  el.hidden = false;
}
