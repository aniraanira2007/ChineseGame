import { supabaseClient, paymentsEnabled } from "./supabaseClient.js";
import { startPayPalCheckout, isVietnamPlayer } from "./utils/paypalCheckout.js";
import { openBuyCoinsModal, COIN_PACKS } from "./utils/coinUpsellModal.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { getProfile, updateProfile } from "./profile.js";
import { getAllWardrobeItems, renderWardrobeThumbSvg } from "./utils/modularWardrobe.js";
import { characterCatalog } from "./utils/characterLoader.js";
import { createCharacterPreview } from "./components/Character/characterPreview.js";
import { showToast } from "./utils/toast.js";
import { t } from "./utils/i18n.js";
import "./clubShop.css";

export { COIN_PACKS };

const h = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const isLocalHost = () => ["localhost", "127.0.0.1"].includes(window.location.hostname);

const getShopCategories = () => [
  { id: "all",         label: t("catAll"),      icon: "✨" },
  { id: "characterId", label: t("catAvatar"),   icon: "👤" },
  { id: "topId",       label: t("catTop"),      icon: "👕" },
  { id: "bottomId",    label: t("catBottom"),   icon: "👖" },
  { id: "shoesId",     label: t("catShoes"),    icon: "👟" },
  { id: "accessoryId", label: t("catHeadwear"), icon: "🎩" },
  { id: "backGearId",  label: t("catBackGear"), icon: "🎒" },
];

function coinPriceForItem(item) {
  if (item.coins) return item.coins;
  const usdNum = parseFloat(String(item.usd || "0").replace(/[^0-9.]/g, "")) || 2;
  return Math.max(20, Math.round((usdNum * 20) / 5) * 5);
}

export function mountClubStore(root) {
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = "true";
  let session = null;
  let membership = null;
  let cloudOwned = new Set();
  let status = "";
  let statusKind = "";
  let activeCategory = window.__worldmatesShopCategory || "all";
  let activePrice = "all"; // "all" | "coins" | "paid"

  // Live 3D Fitting Room Mirror state (Try On any avatar, shirt, pants, shoes, or 3D gear BEFORE buying!)
  let shopPreview = null;
  let mirrorAppearance = { ...(getProfile().appearance || {}) };
  let activeTryOnItem = null; // Last item tried on
  let activePose = "Idle";

  const speak = text => { speakMandarin(text, 0.88); };

  function itemKey(item) {
    return item.productKey || `${item.slot}:${item.id}`;
  }

  function isOwned(item) {
    if (item.priceType === "free") return true;
    const key = itemKey(item);
    const slotKey = `${item.slot}:${item.id}`;
    if (cloudOwned.has(key)) return true;
    const localOwned = new Set(getProfile().ownedItems || []);
    return localOwned.has(key) || localOwned.has(slotKey);
  }

  function isCurrentlyWearing(item) {
    const app = getProfile().appearance || {};
    return app[item.slot] === item.id;
  }

  function isTryingItem(item) {
    return Boolean(activeTryOnItem && activeTryOnItem.slot === item.slot && activeTryOnItem.id === item.id);
  }

  function getAllShopCatalog() {
    const shopAvatars = (characterCatalog.freeCharacters || [])
      .filter(c => c.priceType && c.priceType !== "free")
      .map(c => ({
        id: c.id,
        name: c.name,
        slot: "characterId",
        category: "3D Avatar",
        priceType: c.priceType,
        coins: c.coins,
        usd: c.usd,
        productKey: c.productKey,
        thumb: c.thumb,
        description: c.description,
      }));
    return [
      ...shopAvatars,
      ...getAllWardrobeItems().filter(item => item.priceType !== "free"),
    ];
  }

  function buildShellOnce() {
    if (root.querySelector("#shop-tryon-canvas")) return;
    root.innerHTML = `
      <div id="boutique-header-host"></div>
      <div id="boutique-status-host"></div>
      <div id="boutique-coinbank-host"></div>

      <section class="boutique-layout" aria-label="3D Fitting Room and Fashion Boutique">
        <aside class="boutique-mirror-panel" aria-label="3D Try-On Fitting Mirror">
          <div class="boutique-mirror-head">
            <b id="shop-mirror-title">${h(t("fittingRoomTitle"))}</b>
            <span class="boutique-mirror-badge" id="shop-mirror-badge">${h(t("fittingYourLook"))}</span>
          </div>
          <div class="boutique-mirror-stage">
            <canvas id="shop-tryon-canvas" aria-label="Live 3D Try-On Mirror"></canvas>
            <div class="boutique-mirror-loading" id="shop-mirror-loading"><span class="loader"></span><span>${h(t("fittingLoading"))}</span></div>
            <div class="boutique-mirror-hint" id="shop-mirror-hint">${h(t("fittingDragHint"))}</div>
          </div>
          <div class="boutique-mirror-poses" id="shop-mirror-poses">
            <button type="button" class="is-active" data-mirror-pose="Idle">${h(t("poseIdle"))}</button>
            <button type="button" data-mirror-pose="Wave">${h(t("poseWave"))}</button>
            <button type="button" data-mirror-pose="Dance">${h(t("poseDance"))}</button>
          </div>
          <div class="boutique-tryon-tray" id="shop-tryon-tray"></div>
        </aside>

        <div class="boutique-gallery-panel" id="boutique-gallery-host"></div>
      </section>

      <div id="boutique-extra-host"></div>`;

    const mirrorCanvas = root.querySelector("#shop-tryon-canvas");
    const loadingEl = root.querySelector("#shop-mirror-loading");
    mirrorAppearance = { characterId: "boy-base", topId: "none", bottomId: "none", shoesId: "none", accessoryId: "none", backGearId: "none", ...(getProfile().appearance || {}) };
    shopPreview = createCharacterPreview(mirrorCanvas, {
      characterId: mirrorAppearance.characterId,
      appearance: mirrorAppearance,
      onStatus: res => {
        if (!loadingEl) return;
        if (res.state === "loading") { loadingEl.hidden = false; }
        else if (res.state === "ready" || res.state === "error") { loadingEl.hidden = true; }
      },
    });
    shopPreview.setVisible(document.querySelector("#club-view")?.classList.contains("active") !== false);
  }

  function renderTryOnTray() {
    const trayEl = root.querySelector("#shop-tryon-tray");
    const badgeEl = root.querySelector("#shop-mirror-badge");
    const titleEl = root.querySelector("#shop-mirror-title");
    const hintEl = root.querySelector("#shop-mirror-hint");
    if (titleEl) titleEl.textContent = t("fittingRoomTitle");
    if (hintEl) hintEl.textContent = t("fittingDragHint");
    root.querySelectorAll("[data-mirror-pose]").forEach(btn => {
      const pose = btn.dataset.mirrorPose;
      if (pose === "Idle") btn.textContent = t("poseIdle");
      else if (pose === "Wave") btn.textContent = t("poseWave");
      else if (pose === "Dance") btn.textContent = t("poseDance");
    });
    if (!trayEl) return;

    if (!activeTryOnItem) {
      if (badgeEl) badgeEl.textContent = t("fittingYourLook");
      trayEl.className = "boutique-tryon-tray";
      trayEl.innerHTML = `
        <b>${h(t("fittingTapTitle"))}</b>
        <small>${h(t("fittingTapDesc"))}</small>`;
      return;
    }

    const owned = isOwned(activeTryOnItem);
    const cost = coinPriceForItem(activeTryOnItem);
    if (badgeEl) badgeEl.textContent = owned ? t("fittingOwned") : t("fittingTryOn", { n: cost });
    trayEl.className = "boutique-tryon-tray has-tryon";
    trayEl.innerHTML = `
      <b>${h(t("fittingTrying", { name: activeTryOnItem.name }))}</b>
      <small>${owned ? h(t("fittingOwnedNote")) : h(t("fittingUnlockNote", { n: cost }))}</small>
      <div class="boutique-tryon-tray-btns">
        ${owned
          ? `<button type="button" class="boutique-tryon-buy" data-shop-wear-slot="${h(activeTryOnItem.slot)}" data-shop-wear-id="${h(activeTryOnItem.id)}" data-shop-name="${h(activeTryOnItem.name)}">${h(t("btnWearNow"))}</button>`
          : `<button type="button" class="boutique-tryon-buy" data-shop-coin-slot="${h(activeTryOnItem.slot)}" data-shop-coin-id="${h(activeTryOnItem.id)}" data-shop-coin-key="${h(itemKey(activeTryOnItem))}" data-shop-coin-cost="${cost}" data-shop-name="${h(activeTryOnItem.name)}">${h(t("btnBuyCoinsItem", { n: cost }))}</button>`}
        <button type="button" class="boutique-tryon-reset" data-mirror-reset>${h(t("fittingReset"))}</button>
      </div>`;
  }

  function render() {
    buildShellOnce();
    const profile = getProfile();
    const isMember = membership?.status === "active" || membership?.status === "trialing";
    const allShopItems = getAllShopCatalog();

    const filteredItems = allShopItems.filter(item => {
      if (activeCategory !== "all" && item.slot !== activeCategory) return false;
      if (activePrice === "coins" && item.priceType !== "coins") return false;
      if (activePrice === "paid" && item.priceType !== "paid") return false;
      return true;
    });

    const headerHost = root.querySelector("#boutique-header-host");
    if (headerHost) {
      headerHost.innerHTML = `
        <header class="boutique-header">
          <div>
            <p class="eyebrow"><span class="eyebrow-dot"></span> ${h(t("shopEyebrow"))}</p>
            <h1 id="club-title">${t("shopTitleHtml")}</h1>
            <p>${t("shopSubHtml")}</p>
          </div>
          <div class="boutique-header-actions">
            <span class="boutique-balance-pill">◉ ${profile.coins || 0} ${h(t("coinsUnit"))}</span>
            <button type="button" class="boutique-topup-btn" data-open-buy-coins>${h(t("shopBuyCoinsBtn"))}</button>
            <button type="button" class="shop-wardrobe-btn" data-route="character">${h(t("shopWardrobeBtn"))}</button>
            <button type="button" class="studio-back-game-btn" data-route="world">${h(t("shopBackGameBtn"))}</button>
          </div>
        </header>`;
    }

    const statusHost = root.querySelector("#boutique-status-host");
    if (statusHost) {
      statusHost.innerHTML = status ? `<p class="store-message ${statusKind === "error" ? "is-error" : ""}" role="status">${h(status)}</p>` : "";
    }

    const vnMode = isVietnamPlayer();
    const coinPacksHtml = COIN_PACKS.map(pack => {
      const packName = pack.nameKey ? t(pack.nameKey) : pack.name;
      const packTag = pack.tagKey ? t(pack.tagKey) : pack.tag;
      return `
      <article class="boutique-coin-card ${pack.featured ? "is-featured" : ""}">
        <span class="boutique-coin-tag">${h(packTag)}</span>
        <div class="boutique-coin-row"><span>${pack.icon}</span><b>◉ ${pack.coins} ${h(t("coinsUnit"))}</b></div>
        <small>${h(packName)}</small>
        <button class="boutique-paypal-btn" type="button" data-shop-buy-key="${h(pack.key)}" data-shop-name="${h(packName)} (${pack.coins} Coins)" data-shop-price="${vnMode ? `${h(pack.vnd)} / ${h(pack.usd)}` : h(pack.usd)}">${vnMode ? `💳 ${h(pack.vndShort)} · ${h(pack.usd)}` : h(t("btnBuyUsd", { usd: pack.usd }))}</button>
        ${isLocalHost() ? `<button class="boutique-local-btn" type="button" data-shop-test-coins="${pack.coins}" data-shop-name="${h(packName)}">🧪 Localhost +${pack.coins} ${h(t("coinsUnit"))}</button>` : ""}
      </article>`;
    }).join("");

    const coinBankHost = root.querySelector("#boutique-coinbank-host");
    if (coinBankHost) {
      const hasStarterPack = cloudOwned.has("starter-pack") || (profile.ownedItems || []).includes("starter-pack");
      coinBankHost.innerHTML = `
        <section class="boutique-coinbank-strip" id="coin-bank" aria-labelledby="coin-bank-title">
          <div class="boutique-coinbank-top">
            <div>
              <p class="club-kicker" style="margin:0">${h(vnMode ? t("coinBankKickerVn") : t("coinBankKickerGlobal"))}</p>
              <h2 id="coin-bank-title">${h(t("coinBankTitle"))}</h2>
              <p>${vnMode ? t("coinBankSubVn") : t("coinBankSubGlobal")}</p>
            </div>
            <span class="boutique-paypal-pill">${h(vnMode ? t("coinBankPillVn") : t("coinBankPillGlobal"))}</span>
          </div>
          <div class="boutique-starter-banner">
            <div class="boutique-starter-copy">
              <span class="boutique-starter-icon">👑</span>
              <div>
                <span class="boutique-starter-tag">${h(t("starterTag"))}</span>
                <b>${h(t("starterTitle"))}</b>
                <small>${h(t("starterDesc"))}</small>
              </div>
            </div>
            ${hasStarterPack
              ? `<span class="boutique-starter-cta is-claimed">${h(t("starterClaimed"))}</span>`
              : `<button type="button" class="boutique-starter-cta" data-shop-buy-key="starter-pack" data-shop-name="VIP Starter Bundle (50 Coins + 3D Wings + Crown)" data-shop-price="${vnMode ? "49.000đ / $1.99" : "$1.99"}">${h(vnMode ? t("starterCtaVn") : t("starterCtaGlobal"))}</button>`}
          </div>
          <div class="boutique-coinbank-grid">${coinPacksHtml}</div>
        </section>`;
    }

    const catTabsHtml = getShopCategories().map(cat => {
      const count = cat.id === "all"
        ? allShopItems.length
        : allShopItems.filter(i => i.slot === cat.id).length;
      const active = activeCategory === cat.id;
      return `<button type="button" class="boutique-cat-tab ${active ? "is-active" : ""}" data-shop-cat="${cat.id}"><span>${cat.icon}</span><b>${h(cat.label)}</b><small>${count}</small></button>`;
    }).join("");

    const priceTabsHtml = [
      { id: "all",   label: t("filterAll") },
      { id: "coins", label: t("filterClassic") },
      { id: "paid",  label: t("filterVip") },
    ].map(p => `<button type="button" class="shop-price-pill ${activePrice === p.id ? "is-active" : ""}" data-shop-price-filter="${p.id}">${h(p.label)}</button>`).join("");

    const shopCards = filteredItems.map(item => {
      const owned = isOwned(item);
      const wearing = owned && isCurrentlyWearing(item);
      const trying = isTryingItem(item);
      const isCoins = item.priceType === "coins";
      const coinCost = coinPriceForItem(item);
      return `
        <article class="boutique-card ${item.slot === "characterId" ? "is-avatar-card" : ""} ${owned ? "is-owned" : ""} ${trying ? "is-trying" : ""}" data-shop-try-slot="${h(item.slot)}" data-shop-try-id="${h(item.id)}" title="Click to try ${h(item.name)} on in 3D">
          <div class="boutique-card-stage" aria-hidden="true">
            <span class="boutique-stage-cat">${h(item.category)}</span>
            <span class="boutique-stage-price ${owned ? "is-owned" : isCoins ? "is-coins" : "is-vip"}">${owned ? h(t("badgeOwned")) : `◉ ${coinCost}`}</span>
            ${trying ? `<span class="boutique-stage-trying">${h(t("badgeTryingOn"))}</span>` : ""}
            ${item.thumb
              ? `<img class="boutique-avatar-img" src="${import.meta.env.BASE_URL}${h(item.thumb)}" alt="${h(item.name)}" />`
              : renderWardrobeThumbSvg(item.slot, item)}
          </div>
          <div class="boutique-card-body">
            <h3>${h(item.name)}</h3>
            <p>${item.description ? h(item.description) : isCoins ? h(t("itemTapCoins")) : h(t("itemTapVip", { n: coinCost, usd: item.usd }))}</p>
            <div class="boutique-card-actions">
              ${owned
                ? `<button type="button" class="boutique-buy-btn ${wearing ? "is-wearing" : "is-wear"}" data-shop-wear-slot="${h(item.slot)}" data-shop-wear-id="${h(item.id)}" data-shop-name="${h(item.name)}">${wearing ? h(t("btnWearingNow")) : h(t("btnWearNow"))}</button>`
                : `<button type="button" class="boutique-buy-btn" data-shop-coin-slot="${h(item.slot)}" data-shop-coin-id="${h(item.id)}" data-shop-coin-key="${h(itemKey(item))}" data-shop-coin-cost="${coinCost}" data-shop-name="${h(item.name)}">${h(t("btnBuyCoinsItem", { n: coinCost }))}</button>`}
            </div>
          </div>
        </article>`;
    }).join("");

    const galleryHost = root.querySelector("#boutique-gallery-host");
    if (galleryHost) {
      galleryHost.innerHTML = `
        <div class="boutique-controls-bar">
          <div>
            <p class="club-kicker">${h(t("boutiqueCatalogKicker", { n: allShopItems.length }))}</p>
            <h2 id="club-wardrobe-title" style="margin:0;font:800 18px 'Nunito',sans-serif;color:#1e293b">${h(t("catalogTitle"))}</h2>
          </div>
          <div class="shop-price-filter" role="group" aria-label="Filter by tier">${priceTabsHtml}</div>
        </div>
        <div class="boutique-cat-tabs" role="tablist" aria-label="Fashion categories">${catTabsHtml}</div>
        <div class="boutique-grid">${shopCards || `<p class="shop-empty-note">${h(t("shopEmptyFilter"))}</p>`}</div>`;
    }

    renderTryOnTray();

    const extraHost = root.querySelector("#boutique-extra-host");
    if (extraHost) {
      extraHost.innerHTML = `
        <section class="club-plan-card" aria-labelledby="club-plan-title">
          <div class="club-plan-main">
            <span class="club-plan-mark">✦</span>
            <div class="club-plan-intro">
              <p class="club-kicker">${h(t("clubKicker"))}</p>
              <h2 id="club-plan-title">${h(t("clubTitle"))}</h2>
              <p>${h(t("clubDesc"))}</p>
            </div>
            <div class="club-price"><b>US$5</b><span>${h(t("clubPriceUnit"))}</span></div>
          </div>
          ${isMember
            ? `<div class="club-member-state" role="status">✦ Your membership is ${h(membership.status)}${membership.current_period_end ? ` through ${h(new Date(membership.current_period_end).toLocaleDateString())}` : ""}.</div>`
            : `<button class="club-button club-button-primary" type="button" data-shop-buy-key="club-monthly" data-shop-name="Worldmates Club (30-Day Pass)" data-shop-price="$5.00">${h(session ? t("clubJoinBtn") : t("clubSignInBtn"))}</button>`}
        </section>

        <section class="club-preview" aria-labelledby="club-preview-title">
          <div class="club-section-heading">
            <div>
              <p class="club-kicker">${h(t("phraseKicker"))}</p>
              <h2 id="club-preview-title">${h(t("phraseTitle"))}</h2>
            </div>
            <button class="club-listen" type="button" data-speak="我可以试穿这件吗？" aria-label="Listen to the Chinese sentence">${h(t("phraseListen"))}</button>
          </div>
          <div class="club-phrase"><b lang="zh">我可以试穿这件吗？</b><span>Wǒ kěyǐ shìchuān zhè jiàn ma?</span><small>${h(t("phraseMeaning"))}</small></div>
        </section>

        <footer class="boutique-trust-footer">
          <span>${h(t("trustCheckout"))}</span>
          <span>
            <button type="button" class="footer-legal-link" data-open-legal="refund">${h(t("footerRefund"))}</button> ·
            <button type="button" class="footer-legal-link" data-open-legal="terms">${h(t("footerTerms"))}</button> ·
            <button type="button" class="footer-legal-link" data-open-legal="privacy">${h(t("footerPrivacy"))}</button> ·
            <button type="button" class="footer-legal-link" data-open-legal="support">${h(t("footerBillingSupport"))}</button>
          </span>
        </footer>`;
    }
  }

  async function loadCloudState() {
    if (!supabaseClient) { render(); return; }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) { render(); return; }
    session = data.session;
    if (session?.user) {
      const [subResult, entResult, saveResult] = await Promise.all([
        supabaseClient.from("store_subscriptions").select("status,current_period_end").eq("user_id", session.user.id).maybeSingle(),
        supabaseClient.from("store_entitlements").select("product_key").eq("user_id", session.user.id).eq("active", true),
        supabaseClient.from("player_saves").select("profile").eq("user_id", session.user.id).maybeSingle(),
      ]);
      if (!subResult.error) membership = subResult.data;
      if (!entResult.error) cloudOwned = new Set((entResult.data || []).map(row => row.product_key));
      const cloudCoins = Number(saveResult?.data?.profile?.coins);
      const localCoins = Number(getProfile().coins) || 0;
      if (!saveResult.error && Number.isFinite(cloudCoins) && cloudCoins > localCoins) {
        const diff = cloudCoins - localCoins;
        updateProfile({ coins: cloudCoins });
        showToast(`💰 +◉ ${diff} Coins added to your balance!`, "success", 3600);
      }
    }
    render();
  }

  root.addEventListener("click", async event => {
    const listen = event.target.closest("[data-speak]");
    if (listen) { speak(listen.dataset.speak); return; }

    // 3D Fitting Room Pose Buttons
    const poseBtn = event.target.closest("[data-mirror-pose]");
    if (poseBtn) {
      activePose = poseBtn.dataset.mirrorPose;
      root.querySelectorAll("[data-mirror-pose]").forEach(b => b.classList.toggle("is-active", b === poseBtn));
      shopPreview?.setAnimation(activePose);
      return;
    }

    // Reset 3D Mirror to Player's Saved Look
    if (event.target.closest("[data-mirror-reset]")) {
      const prevChar = mirrorAppearance.characterId;
      mirrorAppearance = { characterId: "boy-base", topId: "none", bottomId: "none", shoesId: "none", accessoryId: "none", backGearId: "none", ...(getProfile().appearance || {}) };
      activeTryOnItem = null;
      if (mirrorAppearance.characterId !== prevChar) shopPreview?.setCharacter(mirrorAppearance.characterId, mirrorAppearance);
      else shopPreview?.setAppearance(mirrorAppearance);
      showToast("↺ Fitting room reset to your saved outfit.", "info", 1800);
      render();
      return;
    }

    // 1-TAP CARD TRY-ON (Auto-removes previous try-on item cleanly! Ignore clicks on Buy/Wear buttons inside the card)
    const tryCard = !event.target.closest("button") ? event.target.closest("[data-shop-try-id]") : null;
    if (tryCard) {
      const slot = tryCard.dataset.shopTrySlot;
      const id = tryCard.dataset.shopTryId;
      const item = getAllShopCatalog().find(x => x.slot === slot && x.id === id);
      if (!item) return;

      const prevChar = mirrorAppearance.characterId;
      const savedBase = {
        characterId: "boy-base", topId: "none", bottomId: "none", shoesId: "none",
        accessoryId: "none", backGearId: "none",
        ...(getProfile().appearance || {}),
      };

      // Tapping the same card again takes it off cleanly!
      if (activeTryOnItem && activeTryOnItem.slot === slot && activeTryOnItem.id === id) {
        mirrorAppearance = { ...savedBase };
        activeTryOnItem = null;
        if (mirrorAppearance.characterId !== prevChar) shopPreview?.setCharacter(mirrorAppearance.characterId, mirrorAppearance);
        else shopPreview?.setAppearance(mirrorAppearance);
        render();
        return;
      }

      // Reset to saved base first so the previous tried-on item is ALWAYS removed before putting on the new one!
      mirrorAppearance = { ...savedBase, [slot]: id };
      if (slot === "topId") mirrorAppearance.customTop = null;

      // If trying a Shirt / Pants / Shoes while wearing a full-dress authored VRoid avatar (e.g. Violet Star Idol),
      // switch the fitting-room mannequin to Girl Base so the shirt/pants/shoes fit visibly!
      const isClothingSlot = slot === "topId" || slot === "bottomId" || slot === "shoesId";
      const curCharMeta = (characterCatalog.freeCharacters || []).find(c => c.id === mirrorAppearance.characterId);
      if (isClothingSlot && curCharMeta?.preserveAuthored) {
        mirrorAppearance.characterId = "girl-base";
      }

      activeTryOnItem = item;
      if (mirrorAppearance.characterId !== prevChar) {
        shopPreview?.setCharacter(mirrorAppearance.characterId, mirrorAppearance);
      } else {
        shopPreview?.setAppearance(mirrorAppearance);
      }
      render();
      if (window.innerWidth <= 820) {
        root.querySelector(".boutique-mirror-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return;
    }

    const catBtn = event.target.closest("[data-shop-cat]");
    if (catBtn) {
      activeCategory = catBtn.dataset.shopCat;
      window.__worldmatesShopCategory = activeCategory;
      render();
      return;
    }

    const priceBtn = event.target.closest("[data-shop-price-filter]");
    if (priceBtn) {
      activePrice = priceBtn.dataset.shopPriceFilter;
      render();
      return;
    }

    const wearBtn = event.target.closest("[data-shop-wear-id]");
    if (wearBtn) {
      const slot = wearBtn.dataset.shopWearSlot;
      const id = wearBtn.dataset.shopWearId;
      const name = wearBtn.dataset.shopName || "Item";
      const p = getProfile();
      const nextApp = { ...(p.appearance || {}), [slot]: id };
      if (slot === "topId") nextApp.customTop = null;
      updateProfile({ appearance: nextApp });
      mirrorAppearance = { ...nextApp };
      if (slot === "characterId") shopPreview?.setCharacter(id, mirrorAppearance);
      else shopPreview?.setAppearance(mirrorAppearance);
      window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
      status = `✨ Now wearing ${name}! Ready to show off in 3D Shanghai.`;
      statusKind = "";
      showToast(`✨ Wearing ${name}!`, "success", 2400);
      render();
      return;
    }

    const testCoinsBtn = event.target.closest("[data-shop-test-coins]");
    if (testCoinsBtn && isLocalHost()) {
      const add = Number(testCoinsBtn.dataset.shopTestCoins) || 20;
      const p = getProfile();
      updateProfile({ coins: (p.coins || 0) + add });
      status = `🧪 Localhost Test Top-Up: Added ◉ ${add} Coins (${testCoinsBtn.dataset.shopName})!`;
      statusKind = "";
      showToast(`💰 +◉ ${add} Coins added!`, "success", 2400);
      render();
      return;
    }

    if (event.target.closest("[data-open-buy-coins]")) {
      openBuyCoinsModal({ currentCoins: getProfile().coins || 0 });
      return;
    }

    const coinBtn = event.target.closest("[data-shop-coin-id]");
    if (coinBtn) {
      const cost = Number(coinBtn.dataset.shopCoinCost) || 0;
      const p = getProfile();
      if ((p.coins || 0) < cost) {
        openBuyCoinsModal({ itemName: coinBtn.dataset.shopName || "this item", neededCoins: cost, currentCoins: p.coins || 0 });
        return;
      }
      const key = coinBtn.dataset.shopCoinKey || `${coinBtn.dataset.shopCoinSlot}:${coinBtn.dataset.shopCoinId}`;
      const slotKey = `${coinBtn.dataset.shopCoinSlot}:${coinBtn.dataset.shopCoinId}`;
      const nextAch = [...new Set([...(p.achievements || []), "fashion-buyer"])];
      updateProfile({
        coins: (p.coins || 0) - cost,
        ownedItems: [...new Set([...(p.ownedItems || []), key, slotKey])],
        achievements: nextAch,
      });
      window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
      status = `✓ Bought ${coinBtn.dataset.shopName} for ◉ ${cost} Coins! Tap "✨ Wear" to equip now.`;
      statusKind = "";
      showToast(status, "success", 3200);
      render();
      return;
    }

    const buyBtn = event.target.closest("[data-shop-buy-key]");
    if (!buyBtn) return;
    const productKey = buyBtn.dataset.shopBuyKey;
    const name = buyBtn.dataset.shopName || productKey;
    const price = buyBtn.dataset.shopPrice || "";

    const origText = buyBtn.textContent;
    buyBtn.disabled = true;
    buyBtn.textContent = "Opening Checkout…";
    const res = await startPayPalCheckout(productKey, { label: name, price });
    buyBtn.disabled = false;
    buyBtn.textContent = origText;
    if (!res.ok) {
      status = res.message;
      statusKind = "error";
      showToast(res.needsAuth ? `🔒 ${res.message}` : `⚠ ${res.message}`, res.needsAuth ? "warning" : "error", 4000);
      render();
    }
  });

  render();
  loadCloudState();
  window.addEventListener("worldmates:route-change", e => {
    const isClub = e.detail?.route === "club";
    shopPreview?.setVisible(isClub);
    if (isClub) {
      if (!activeTryOnItem) {
        const saved = getProfile().appearance || {};
        const prevChar = mirrorAppearance.characterId;
        mirrorAppearance = { ...mirrorAppearance, ...saved };
        if (saved.characterId && saved.characterId !== prevChar) shopPreview?.setCharacter(saved.characterId, mirrorAppearance);
        else shopPreview?.setAppearance(mirrorAppearance);
      }
      render();
    }
  });
  window.addEventListener("worldmates:shop-category", e => {
    if (e.detail?.category) {
      activeCategory = e.detail.category;
      render();
    }
  });
  window.addEventListener("lantern:profile", () => render());
  window.addEventListener("worldmates:entitlements-refresh", () => loadCloudState());
  window.addEventListener("worldmates:lang-change", () => render());
  supabaseClient?.auth.onAuthStateChange((_event, nextSession) => {
    session = nextSession;
    membership = null;
    cloudOwned = new Set();
    loadCloudState();
  });
}
