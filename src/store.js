import { supabaseClient, paymentsEnabled } from "./supabaseClient.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { getProfile, updateProfile } from "./profile.js";
import { getAllWardrobeItems, renderWardrobeThumbSvg } from "./utils/modularWardrobe.js";
import { showToast } from "./utils/toast.js";

const h = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const isLocalHost = () => ["localhost", "127.0.0.1"].includes(window.location.hostname);

export function mountClubStore(root) {
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = "true";
  let session = null;
  let membership = null;
  let cloudOwned = new Set();
  let status = "";
  let statusKind = "";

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

  function render() {
    const profile = getProfile();
    const isMember = membership?.status === "active" || membership?.status === "trialing";
    const shopItems = getAllWardrobeItems().filter(item => item.priceType !== "free");

    const shopCards = shopItems.map(item => {
      const owned = isOwned(item);
      const isCoins = item.priceType === "coins";
      return `
        <article class="club-outfit-card ${owned ? "is-owned" : ""}">
          <div class="club-outfit-art" style="background:linear-gradient(145deg,#f8fafc,#eef2ff)" aria-hidden="true">
            ${renderWardrobeThumbSvg(item.slot, item)}
          </div>
          <div class="club-outfit-copy">
            <h3>${h(item.name)}</h3>
            <p>${h(item.category)} · ${isCoins ? "Unlock with Study Coins" : "Premium 3D Item"}</p>
            <small>${owned ? "✓ Owned — Ready in Character Studio" : isCoins ? `Price: ◉ ${item.coins} Coins` : `Price: ${h(item.usd)} USD (One-time)`}</small>
            ${owned
              ? `<button class="club-button club-button-soft" type="button" data-route="character">Wear in Studio →</button>`
              : isCoins
              ? `<button class="club-button club-button-primary" type="button" data-shop-coin-slot="${h(item.slot)}" data-shop-coin-id="${h(item.id)}" data-shop-coin-cost="${item.coins}" data-shop-name="${h(item.name)}">◉ Unlock · ${item.coins} Coins</button>`
              : `<button class="club-button club-button-primary" type="button" data-shop-buy-key="${h(item.productKey)}" data-shop-name="${h(item.name)}" data-shop-price="${h(item.usd)}">💳 Buy · ${h(item.usd)}</button>
                 ${isLocalHost() ? `<button class="club-button club-button-soft" style="margin-top:5px" type="button" data-shop-test-key="${h(item.productKey)}" data-shop-name="${h(item.name)}">🧪 Localhost Test Unlock</button>` : ""}`
            }
          </div>
        </article>`;
    }).join("");

    root.innerHTML = `
      <header class="club-heading" style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div>
          <p class="eyebrow"><span class="eyebrow-dot"></span> WORLDMATES SHOP · YOUR COINS: ◉ ${profile.coins || 0}</p>
          <h1 id="club-title">Club &amp; <em>Outfit Shop</em></h1>
          <p>Core Chinese study (A1–B1), Social World, and starter fits stay free. Unlock extra 3D outfits &amp; wings with study Coins or real-money Stripe Checkout.</p>
        </div>
        <button type="button" class="studio-back-game-btn" data-route="world">← Back to Game</button>
      </header>
      ${status ? `<p class="store-message ${statusKind === "error" ? "is-error" : ""}" role="status">${h(status)}</p>` : ""}

      <section class="club-wardrobe" aria-labelledby="club-wardrobe-title">
        <div class="club-section-heading">
          <div>
            <p class="club-kicker">3D AVATAR SHOP · INSTANTLY WEARABLE</p>
            <h2 id="club-wardrobe-title">Outfits, Sneakers &amp; 3D Gear</h2>
            <p>Every item you unlock here immediately appears as <b>OWNED ✓</b> inside Character Studio so you can wear it in Social World.</p>
          </div>
        </div>
        <div class="club-outfit-grid">${shopCards}</div>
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
            <p class="club-kicker">FREE SAMPLE · ORDERING COFFEE</p>
            <h2 id="club-preview-title">Try a Mandarin phrase</h2>
          </div>
          <button class="club-listen" type="button" data-speak="我想要一杯咖啡。" aria-label="Listen to the Chinese sentence">🔊 Listen</button>
        </div>
        <div class="club-phrase"><b lang="zh">我想要一杯咖啡。</b><span>Wǒ xiǎng yào yì bēi kāfēi.</span><small>I’d like a cup of coffee.</small></div>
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

    const coinBtn = event.target.closest("[data-shop-coin-id]");
    if (coinBtn) {
      const cost = Number(coinBtn.dataset.shopCoinCost) || 0;
      const p = getProfile();
      if ((p.coins || 0) < cost) {
        status = `Need ◉ ${cost} coins (you currently have ◉ ${p.coins || 0}). Study Chinese or collect stars in the plaza!`;
        statusKind = "error";
        showToast(`🔒 ${status}`, "warning", 3200);
        render();
        return;
      }
      const key = `${coinBtn.dataset.shopCoinSlot}:${coinBtn.dataset.shopCoinId}`;
      updateProfile({ coins: (p.coins || 0) - cost, ownedItems: [...new Set([...(p.ownedItems || []), key])] });
      status = `✓ Unlocked ${coinBtn.dataset.shopName} with ◉ ${cost} Coins! Equip it now in Character Studio.`;
      statusKind = "";
      showToast(status, "success", 3200);
      render();
      return;
    }

    const testBtn = event.target.closest("[data-shop-test-key]");
    if (testBtn && isLocalHost()) {
      const p = getProfile();
      updateProfile({ ownedItems: [...new Set([...(p.ownedItems || []), testBtn.dataset.shopTestKey])] });
      status = `🧪 Localhost Preview Unlocked: ${testBtn.dataset.shopName}!`;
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
  window.addEventListener("lantern:profile", () => render());
  window.addEventListener("worldmates:entitlements-refresh", () => loadCloudState());
  supabaseClient?.auth.onAuthStateChange((_event, nextSession) => {
    session = nextSession;
    membership = null;
    cloudOwned = new Set();
    loadCloudState();
  });
}
