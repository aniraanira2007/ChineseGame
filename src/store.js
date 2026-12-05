import { supabaseClient, paymentsEnabled } from "./supabaseClient.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { getProfile, updateProfile } from "./profile.js";
import { getAllWardrobeItems, renderWardrobeThumbSvg } from "./utils/modularWardrobe.js";
import { showToast } from "./utils/toast.js";

const h = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const isLocalHost = () => ["localhost", "127.0.0.1"].includes(window.location.hostname);

const SHOP_CATEGORIES = [
  { id: "all",         label: "All Styles",     icon: "✨" },
  { id: "topId",       label: "Shirts & Tops",  icon: "👕" },
  { id: "bottomId",    label: "Pants & Skirts", icon: "👖" },
  { id: "shoesId",     label: "Shoes",          icon: "👟" },
  { id: "accessoryId", label: "Headwear",       icon: "🎩" },
  { id: "backGearId",  label: "Back Gear",      icon: "🎒" },
];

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

  const speak = text => { speakMandarin(text, 0.88); };

  function itemKey(item) {
    return item.productKey || `${item.slot}:${item.id}`;
  }

  function isOwned(item) {
    if (item.priceType === "free") return true;
    const key = itemKey(item);
    if (cloudOwned.has(key)) return true;
    if (item.priceType === "paid" && !isLocalHost()) return false;
    const localOwned = new Set(getProfile().ownedItems || []);
    return localOwned.has(key);
  }

  function isCurrentlyWearing(item) {
    const app = getProfile().appearance || {};
    return app[item.slot] === item.id;
  }

  function render() {
    const profile = getProfile();
    const isMember = membership?.status === "active" || membership?.status === "trialing";
    const allShopItems = getAllWardrobeItems().filter(item => item.priceType !== "free");

    const filteredItems = allShopItems.filter(item => {
      if (activeCategory !== "all" && item.slot !== activeCategory) return false;
      if (activePrice === "coins" && item.priceType !== "coins") return false;
      if (activePrice === "paid" && item.priceType !== "paid") return false;
      return true;
    });

    const catTabsHtml = SHOP_CATEGORIES.map(cat => {
      const count = cat.id === "all"
        ? allShopItems.length
        : allShopItems.filter(i => i.slot === cat.id).length;
      const active = activeCategory === cat.id;
      return `<button type="button" class="shop-cat-tab ${active ? "is-active" : ""}" data-shop-cat="${cat.id}"><span>${cat.icon}</span><b>${h(cat.label)}</b><small>${count}</small></button>`;
    }).join("");

    const priceTabsHtml = [
      { id: "all",   label: "All Prices" },
      { id: "coins", label: "◉ Study Coins" },
      { id: "paid",  label: "💳 Premium" },
    ].map(p => `<button type="button" class="shop-price-pill ${activePrice === p.id ? "is-active" : ""}" data-shop-price-filter="${p.id}">${h(p.label)}</button>`).join("");

    const shopCards = filteredItems.map(item => {
      const owned = isOwned(item);
      const wearing = owned && isCurrentlyWearing(item);
      const isCoins = item.priceType === "coins";
      return `
        <article class="club-outfit-card ${owned ? "is-owned" : ""} ${wearing ? "is-wearing" : ""}">
          <div class="club-outfit-art" style="background:linear-gradient(145deg,#f8fafc,#eef2ff)" aria-hidden="true">
            ${renderWardrobeThumbSvg(item.slot, item)}
          </div>
          <div class="club-outfit-copy">
            <div class="shop-card-tags">
              <span class="shop-cat-badge">${h(item.category)}</span>
              <span class="shop-tier-badge ${owned ? "is-owned" : isCoins ? "is-coins" : "is-paid"}">${owned ? "OWNED ✓" : isCoins ? `◉ ${item.coins}` : h(item.usd)}</span>
            </div>
            <h3>${h(item.name)}</h3>
            <p>${isCoins ? "Unlock with Study Coins earned from Chinese quests & plaza stars." : "Premium designer 3D fashion · One-time permanent unlock."}</p>
            ${owned
              ? `<div class="shop-owned-actions">
                   <button class="club-button ${wearing ? "club-button-soft" : "club-button-primary"}" type="button" data-shop-wear-slot="${h(item.slot)}" data-shop-wear-id="${h(item.id)}" data-shop-name="${h(item.name)}">${wearing ? "✓ Wearing Now" : "✨ Wear Now"}</button>
                   <button class="shop-wardrobe-mini" type="button" data-route="character" title="Open My Wardrobe">👕 Closet</button>
                 </div>`
              : isCoins
              ? `<button class="club-button club-button-primary" type="button" data-shop-coin-slot="${h(item.slot)}" data-shop-coin-id="${h(item.id)}" data-shop-coin-cost="${item.coins}" data-shop-name="${h(item.name)}">◉ Buy · ${item.coins} Coins</button>`
              : `<button class="club-button club-button-primary" type="button" data-shop-buy-key="${h(item.productKey)}" data-shop-name="${h(item.name)}" data-shop-price="${h(item.usd)}">💳 Buy · ${h(item.usd)}</button>
                 ${isLocalHost() ? `<button class="club-button club-button-soft" style="margin-top:5px" type="button" data-shop-test-key="${h(item.productKey)}" data-shop-name="${h(item.name)}">🧪 Localhost Test Unlock</button>` : ""}`
            }
          </div>
        </article>`;
    }).join("");

    root.innerHTML = `
      <header class="club-heading" style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div>
          <p class="eyebrow"><span class="eyebrow-dot"></span> WORLDMATES BOUTIQUE · YOUR COINS: ◉ ${profile.coins || 0}</p>
          <h1 id="club-title">Fashion <em>Shop</em></h1>
          <p>Shop Shirts &amp; Tops, Pants &amp; Skirts, Sneakers, and 3D Gear separately from your personal closet. Every item you buy unlocks straight into <b>My Wardrobe</b>!</p>
        </div>
        <div class="shop-header-actions">
          <button type="button" class="shop-wardrobe-btn" data-route="character">👕 Open My Wardrobe</button>
          <button type="button" class="studio-back-game-btn" data-route="world">← Back to Game</button>
        </div>
      </header>
      ${status ? `<p class="store-message ${statusKind === "error" ? "is-error" : ""}" role="status">${h(status)}</p>` : ""}

      <section class="club-wardrobe" aria-labelledby="club-wardrobe-title">
        <div class="club-section-heading">
          <div>
            <p class="club-kicker">SHIRTS, PANTS, SHOES &amp; 3D GEAR · ${allShopItems.length} BOUTIQUE ITEMS</p>
            <h2 id="club-wardrobe-title">Browse by Category</h2>
            <p>Earn ◉ Coins free by studying Chinese or exploring Shanghai, or unlock designer pieces directly.</p>
          </div>
          <div class="shop-price-filter" role="group" aria-label="Filter by price">${priceTabsHtml}</div>
        </div>
        <div class="shop-category-tabs" role="tablist" aria-label="Fashion categories">${catTabsHtml}</div>
        <div class="club-outfit-grid">${shopCards || `<p class="shop-empty-note">No items match this filter.</p>`}</div>
      </section>

      <section class="club-plan-card" aria-labelledby="club-plan-title">
        <div class="club-plan-main">
          <span class="club-plan-mark">✦</span>
          <div class="club-plan-intro">
            <p class="club-kicker">WORLD BUILDING MEMBERSHIP</p>
            <h2 id="club-plan-title">Worldmates Club</h2>
            <p>Support Worldmates &amp; get monthly culture quests, mini-lessons, and member perks. Cancel anytime via Stripe.</p>
          </div>
          <div class="club-price"><b>US$5</b><span>per month</span></div>
        </div>
        ${isMember
          ? `<div class="club-member-state" role="status">✦ Your membership is ${h(membership.status)}${membership.current_period_end ? ` through ${h(new Date(membership.current_period_end).toLocaleDateString())}` : ""}.</div>`
          : `<button class="club-button club-button-primary" type="button" data-shop-buy-key="club-monthly" data-shop-name="Worldmates Club" data-shop-price="$5/month">${session ? "Join Worldmates Club · US$5/month" : "Sign in to join · US$5/month"}</button>`}
      </section>

      <section class="club-preview" aria-labelledby="club-preview-title">
        <div class="club-section-heading">
          <div>
            <p class="club-kicker">FREE SAMPLE · SHOPPING PHRASE</p>
            <h2 id="club-preview-title">Try a Mandarin shopping phrase</h2>
          </div>
          <button class="club-listen" type="button" data-speak="这件衣服多少钱？" aria-label="Listen to the Chinese sentence">🔊 Listen</button>
        </div>
        <div class="club-phrase"><b lang="zh">这件衣服多少钱？</b><span>Zhè jiàn yīfu duōshao qián?</span><small>How much is this piece of clothing?</small></div>
      </section>`;
  }

  async function loadCloudState() {
    if (!supabaseClient) { render(); return; }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) { render(); return; }
    session = data.session;
    if (session?.user) {
      const [subResult, entResult] = await Promise.all([
        supabaseClient.from("store_subscriptions").select("status,current_period_end").eq("user_id", session.user.id).maybeSingle(),
        supabaseClient.from("store_entitlements").select("product_key").eq("user_id", session.user.id).eq("active", true),
      ]);
      if (!subResult.error) membership = subResult.data;
      if (!entResult.error) cloudOwned = new Set((entResult.data || []).map(row => row.product_key));
    }
    render();
  }

  root.addEventListener("click", async event => {
    const listen = event.target.closest("[data-speak]");
    if (listen) { speak(listen.dataset.speak); return; }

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
      window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
      status = `✨ Now wearing ${name}! Open My Wardrobe to customize or jump straight into Social World.`;
      statusKind = "";
      showToast(`✨ Wearing ${name}!`, "success", 2400);
      render();
      return;
    }

    const coinBtn = event.target.closest("[data-shop-coin-id]");
    if (coinBtn) {
      const cost = Number(coinBtn.dataset.shopCoinCost) || 0;
      const p = getProfile();
      if ((p.coins || 0) < cost) {
        status = `Need ◉ ${cost} coins (you currently have ◉ ${p.coins || 0}). Study Chinese or collect stars in Shanghai!`;
        statusKind = "error";
        showToast(`🔒 ${status}`, "warning", 3200);
        render();
        return;
      }
      const key = `${coinBtn.dataset.shopCoinSlot}:${coinBtn.dataset.shopCoinId}`;
      updateProfile({ coins: (p.coins || 0) - cost, ownedItems: [...new Set([...(p.ownedItems || []), key])] });
      window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
      status = `✓ Bought ${coinBtn.dataset.shopName} for ◉ ${cost} Coins! Tap "✨ Wear Now" or open My Wardrobe.`;
      statusKind = "";
      showToast(status, "success", 3200);
      render();
      return;
    }

    const testBtn = event.target.closest("[data-shop-test-key]");
    if (testBtn && isLocalHost()) {
      const p = getProfile();
      updateProfile({ ownedItems: [...new Set([...(p.ownedItems || []), testBtn.dataset.shopTestKey])] });
      window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
      status = `🧪 Localhost Preview Unlocked: ${testBtn.dataset.shopName}! Tap "✨ Wear Now" or open My Wardrobe.`;
      statusKind = "";
      showToast(status, "success", 2800);
      render();
      return;
    }

    const buyBtn = event.target.closest("[data-shop-buy-key]");
    if (!buyBtn) return;
    const productKey = buyBtn.dataset.shopBuyKey;
    const name = buyBtn.dataset.shopName || productKey;
    const price = buyBtn.dataset.shopPrice || "";

    if (!paymentsEnabled || !supabaseClient) {
      status = `Stripe checkout ready for ${name} (${price}). Enable VITE_PAYMENTS_ENABLED=true & set STRIPE_SECRET_KEY in Supabase to accept live payments.`;
      statusKind = "";
      showToast(`💳 ${status}`, "info", 3800);
      render();
      return;
    }
    if (!session) {
      status = "Open your Player Profile and sign in first so your purchase saves permanently to your account.";
      statusKind = "error";
      showToast(`🔒 ${status}`, "warning", 3600);
      render();
      return;
    }
    buyBtn.disabled = true;
    buyBtn.textContent = "Opening Stripe…";
    try {
      const { data, error } = await supabaseClient.functions.invoke("create-checkout", { body: { product_key: productKey } });
      if (error) throw error;
      if (!data?.url || !data.url.startsWith("https://checkout.stripe.com/")) throw new Error("Stripe checkout URL was not returned.");
      window.location.assign(data.url);
    } catch (err) {
      status = `Checkout could not start: ${err.message || "Check Stripe configuration."}`;
      statusKind = "error";
      showToast(`⚠ ${status}`, "error", 3600);
      render();
    }
  });

  render();
  loadCloudState();
  window.addEventListener("worldmates:shop-category", e => {
    if (e.detail?.category) {
      activeCategory = e.detail.category;
      render();
    }
  });
  window.addEventListener("lantern:profile", () => render());
  window.addEventListener("worldmates:entitlements-refresh", () => loadCloudState());
  supabaseClient?.auth.onAuthStateChange((_event, nextSession) => {
    session = nextSession;
    membership = null;
    cloudOwned = new Set();
    loadCloudState();
  });
}
