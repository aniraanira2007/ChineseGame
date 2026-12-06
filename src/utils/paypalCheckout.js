import { supabaseClient, paymentsEnabled } from "../supabaseClient.js";
import { getProfile, updateProfile } from "../profile.js";
import { showToast } from "./toast.js";
import { openQuickAuthModal } from "./quickAuthModal.js";

function isValidPayPalUrl(url) {
  return typeof url === "string" && (
    url.startsWith("https://www.paypal.com/") ||
    url.startsWith("https://www.sandbox.paypal.com/")
  );
}

async function extractFunctionError(error, fallback) {
  if (!error) return fallback;
  try {
    if (error.context && typeof error.context.json === "function") {
      const body = await error.context.json();
      if (body?.error) return body.error;
    }
  } catch { /* ignore JSON parse issues */ }
  return error.message || fallback;
}

let sdkLoadPromise = null;

export async function loadPayPalSdk() {
  if (window.paypal?.Buttons) return window.paypal;
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = (async () => {
    if (!supabaseClient) throw new Error("Supabase is not connected.");
    const { data, error } = await supabaseClient.functions.invoke("paypal-create-order", {
      body: { action: "config" },
    });
    if (error || !data?.clientId) {
      throw new Error(await extractFunctionError(error, "Could not load PayPal SDK config."));
    }

    const src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(data.clientId)}&currency=USD&intent=capture&enable-funding=card`;
    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-wm-paypal-sdk="1"]');
      if (existing && window.paypal?.Buttons) { resolve(); return; }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.dataset.wmPaypalSdk = "1";
      script.onload = () => (window.paypal?.Buttons ? resolve() : reject(new Error("PayPal SDK loaded without Buttons.")));
      script.onerror = () => reject(new Error("Could not load PayPal payment buttons."));
      document.head.appendChild(script);
    });
    return window.paypal;
  })().catch(err => {
    sdkLoadPromise = null;
    throw err;
  });

  return sdkLoadPromise;
}

export async function createSdkOrder(productKey) {
  if (!supabaseClient) throw new Error("Supabase is not connected.");
  const { data, error } = await supabaseClient.functions.invoke("paypal-create-order", {
    body: { product_key: productKey, flow: "sdk" },
  });
  if (error || !data?.orderId) {
    throw new Error(await extractFunctionError(error, "Could not start payment order."));
  }
  return data.orderId;
}

export async function capturePayPalOrder(orderId) {
  if (!supabaseClient) throw new Error("Supabase is not connected.");
  const { data, error } = await supabaseClient.functions.invoke("paypal-capture-order", {
    body: { order_id: orderId },
  });
  if (error || !data?.ok) {
    throw new Error(await extractFunctionError(error, data?.error || "Could not confirm payment."));
  }

  if (data.productKey === "starter-pack") {
    const p = getProfile();
    const nextCoins = Number.isFinite(data.totalCoins) ? data.totalCoins : (Number(p.coins) || 0) + 50;
    const nextOwned = [...new Set([...(p.ownedItems || []), "starter-pack", "gear-angel-wings", "backGearId:angel-wings", "gear-crown", "accessoryId:crown"])];
    updateProfile({ coins: nextCoins, ownedItems: nextOwned });
    showToast("👑 VIP Starter Bundle unlocked! +◉ 50 Coins + 3D Angel Wings + 3D Star Crown!", "success", 5600);
  } else if (data.coinsAdded > 0) {
    const nextCoins = Number.isFinite(data.totalCoins)
      ? data.totalCoins
      : (Number(getProfile().coins) || 0) + data.coinsAdded;
    updateProfile({ coins: nextCoins });
    showToast(`🎉 Payment complete! +◉ ${data.coinsAdded} Coins added instantly!`, "success", 5000);
  } else if (data.duplicate) {
    showToast("✓ This purchase is already unlocked on your account!", "success", 3600);
  } else {
    showToast("🎉 Payment complete! Your new unlock is active!", "success", 5000);
  }

  window.dispatchEvent(new CustomEvent("worldmates:entitlements-refresh"));
  window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
  return data;
}

// Inline Roblox-style Payment Sheet Modal (2 Tabs: VietQR/MoMo/Bank VND + Visa/Mastercard/PayPal USD!)
let sheetEl = null;
let vietQrPollTimer = 0;

function stopVietQrPolling() {
  if (vietQrPollTimer) {
    clearInterval(vietQrPollTimer);
    vietQrPollTimer = 0;
  }
}

function ensurePaymentSheet() {
  if (sheetEl) return sheetEl;
  sheetEl = document.createElement("div");
  sheetEl.id = "wm-inline-pay-sheet";
  sheetEl.className = "wm-coin-upsell-backdrop";
  sheetEl.style.zIndex = "10080";
  sheetEl.hidden = true;
  sheetEl.addEventListener("click", e => {
    if (e.target === sheetEl || e.target.closest("[data-paysheet-close]")) {
      stopVietQrPolling();
      sheetEl.hidden = true;
    }
  });
  document.body.appendChild(sheetEl);
  return sheetEl;
}

function formatVnd(amount) {
  return `${Number(amount || 0).toLocaleString("vi-VN")}đ`;
}

export function isVietnamPlayer() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz === "Asia/Ho_Chi_Minh" || tz === "Asia/Saigon") return true;
  } catch { /* ignore */ }
  const lang = (navigator.language || "").toLowerCase();
  if (lang.startsWith("vi")) return true;
  if ((getProfile()?.country || "").toLowerCase() === "vietnam") return true;
  return false;
}

export async function startPayPalCheckout(productKey, { label = productKey, price = "", forceRedirect = false } = {}) {
  if (!paymentsEnabled || !supabaseClient) {
    return {
      ok: false,
      needsAuth: false,
      message: `Checkout ready for ${label} (${price}). Connect Supabase & payment keys to accept payments.`,
    };
  }

  const { data: sess } = await supabaseClient.auth.getSession();
  if (!sess?.session) {
    openQuickAuthModal({
      title: `Quick Sign-In for ${label}`,
      subtitle: "Sign in 1 time (Email & Password only) — payment opens automatically right after and you stay logged in forever!",
      onSuccess: () => {
        startPayPalCheckout(productKey, { label, price, forceRedirect });
      },
    });
    return {
      ok: false,
      needsAuth: true,
      message: "Sign in once in the popup — payment will open automatically!",
    };
  }

  // Fallback full-page PayPal redirect if requested
  if (forceRedirect) {
    const { data, error } = await supabaseClient.functions.invoke("paypal-create-order", {
      body: { product_key: productKey },
    });
    if (error) {
      return { ok: false, needsAuth: false, message: await extractFunctionError(error, "PayPal checkout is not configured yet.") };
    }
    if (!isValidPayPalUrl(data?.url)) {
      return { ok: false, needsAuth: false, message: data?.error || "PayPal checkout link was not returned." };
    }
    window.location.assign(data.url);
    return { ok: true };
  }

  stopVietQrPolling();
  const el = ensurePaymentSheet();
  const showVietQr = isVietnamPlayer();
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  el.innerHTML = `
    <section class="wm-coin-upsell-card" style="max-width:450px" role="dialog" aria-modal="true" aria-labelledby="wm-paysheet-title">
      <button type="button" class="wm-coin-upsell-close" data-paysheet-close aria-label="Close">×</button>
      <p class="wm-coin-upsell-kicker">🔒 WORLDMATES SECURE CHECKOUT</p>
      <h2 id="wm-paysheet-title">${esc(label)}</h2>
      <div class="wm-coin-upsell-shortfall" style="margin-bottom:12px">
        <div>
          <b>Total: ${esc(price || "USD")}</b>
          <small>${showVietQr
            ? "Scan <b>VietQR / MoMo / Bank</b> (no Visa needed) or pay by <b>Card / PayPal</b> — instant Coins!"
            : "Pay by <b>Debit/Credit Card</b> (no PayPal account needed) or <b>PayPal</b> — instant delivery!"}</small>
        </div>
      </div>

      ${showVietQr ? `
      <div class="wm-pay-tabs" role="tablist">
        <button type="button" class="wm-pay-tab is-active" data-pay-tab="vietqr">🇻🇳 VietQR / MoMo</button>
        <button type="button" class="wm-pay-tab" data-pay-tab="paypal">💳 Card / PayPal</button>
      </div>` : ""}

      <p class="wm-coin-upsell-status" id="wm-paysheet-status" role="status">${showVietQr ? "Creating your Worldmates VietQR code…" : "Loading instant Card & PayPal buttons…"}</p>

      <div id="wm-vietqr-pane" ${showVietQr ? "" : "hidden"}></div>
      <div id="wm-paypal-pane" ${showVietQr ? "hidden" : ""}>
        <div id="wm-paypal-sdk-mount" style="min-height:110px"></div>
      </div>

      <div class="wm-coin-upsell-footer" style="margin-top:12px">
        <button type="button" class="wm-coin-upsell-shop-btn" id="wm-paysheet-fallback" style="display:none">↗ Open PayPal Full Page</button>
        <button type="button" class="wm-coin-upsell-cancel-btn" data-paysheet-close>Cancel</button>
      </div>
    </section>`;
  el.hidden = false;

  const statusEl = el.querySelector("#wm-paysheet-status");
  const vietQrPane = el.querySelector("#wm-vietqr-pane");
  const paypalPane = el.querySelector("#wm-paypal-pane");
  const mountEl = el.querySelector("#wm-paypal-sdk-mount");
  const fallbackBtn = el.querySelector("#wm-paysheet-fallback");

  let paypalMounted = false;
  let vietQrLoaded = false;

  fallbackBtn?.addEventListener("click", () => {
    fallbackBtn.disabled = true;
    fallbackBtn.textContent = "Opening PayPal…";
    startPayPalCheckout(productKey, { label, price, forceRedirect: true });
  });

  async function mountVietQrTab() {
    if (vietQrLoaded) return;
    statusEl.hidden = false;
    statusEl.className = "wm-coin-upsell-status";
    statusEl.textContent = "Generating Worldmates VietQR code…";
    vietQrPane.innerHTML = "";

    const { data, error } = await supabaseClient.functions.invoke("vietqr-create-order", {
      body: { product_key: productKey },
    });

    if (error || !data?.qrUrl) {
      const msg = await extractFunctionError(error, data?.error || "VietQR is not configured yet.");
      statusEl.hidden = false;
      statusEl.className = "wm-coin-upsell-status is-error";
      statusEl.textContent = msg;
      vietQrPane.innerHTML = `
        <div class="wm-vietqr-box">
          <p style="margin:0;font-size:12px;color:#475569">You can still pay right now using the <b>💳 Card / PayPal</b> tab above!</p>
        </div>`;
      return;
    }

    vietQrLoaded = true;
    statusEl.hidden = true;
    // Hide personal bank owner name & account number from the game UI — keep it clean & branded as Worldmates Store!
    vietQrPane.innerHTML = `
      <div class="wm-vietqr-box">
        <img class="wm-vietqr-img" src="${esc(data.qrUrl)}" alt="Worldmates VietQR payment code" />
        <div class="wm-vietqr-pulse">⏳ Scan with any VN Bank app, MoMo or ZaloPay — Coins arrive in ~3 seconds!</div>
        <div class="wm-vietqr-meta">
          <div class="wm-vietqr-row"><span>Store</span><b>Worldmates Official Store</b></div>
          <div class="wm-vietqr-row"><span>Amount</span><b>${esc(formatVnd(data.amountVnd))}</b></div>
          <div class="wm-vietqr-row"><span>Order ID</span><b>${esc(data.orderCode)}</b><button type="button" class="wm-vietqr-copy" data-copy-text="${esc(data.orderCode)}">Copy</button></div>
        </div>
      </div>`;

    vietQrPane.querySelectorAll("[data-copy-text]").forEach(btn => {
      btn.addEventListener("click", () => {
        navigator.clipboard?.writeText(btn.dataset.copyText || "").catch(() => {});
        btn.textContent = "✓ Copied";
        setTimeout(() => { btn.textContent = "Copy"; }, 1400);
      });
    });

    // Auto-poll Supabase every 2.5s until SePay webhook marks the order paid!
    stopVietQrPolling();
    vietQrPollTimer = window.setInterval(async () => {
      if (el.hidden || !vietQrPane.isConnected) { stopVietQrPolling(); return; }
      const { data: row } = await supabaseClient
        .from("vietqr_orders")
        .select("status,coins_grant")
        .eq("order_code", data.orderCode)
        .maybeSingle();

      if (row?.status === "paid") {
        stopVietQrPolling();
        const { data: saveRow } = await supabaseClient
          .from("player_saves")
          .select("profile")
          .eq("user_id", sess.session.user.id)
          .maybeSingle();
        const cloudCoins = Number(saveRow?.profile?.coins);
        if (productKey === "starter-pack") {
          const p = getProfile();
          const nextCoins = Number.isFinite(cloudCoins) ? cloudCoins : (Number(p.coins) || 0) + 50;
          const nextOwned = [...new Set([...(p.ownedItems || []), "starter-pack", "gear-angel-wings", "backGearId:angel-wings", "gear-crown", "accessoryId:crown"])];
          updateProfile({ coins: nextCoins, ownedItems: nextOwned });
          showToast("👑 VIP Starter Bundle unlocked! +◉ 50 Coins + 3D Angel Wings + 3D Star Crown!", "success", 5600);
        } else if (Number(row.coins_grant) > 0) {
          const nextCoins = Number.isFinite(cloudCoins)
            ? cloudCoins
            : (Number(getProfile().coins) || 0) + Number(row.coins_grant);
          updateProfile({ coins: nextCoins });
          showToast(`🎉 Payment confirmed! +◉ ${row.coins_grant} Coins added instantly!`, "success", 5200);
        } else {
          showToast("🎉 Payment confirmed! Your unlock is active!", "success", 5200);
        }
        window.dispatchEvent(new CustomEvent("worldmates:entitlements-refresh"));
        window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
        el.hidden = true;
        const upsell = document.querySelector("#wm-coin-upsell-modal");
        if (upsell) upsell.hidden = true;
      }
    }, 2500);
  }

  async function mountPayPalTab() {
    if (paypalMounted) { statusEl.hidden = true; return; }
    statusEl.hidden = false;
    statusEl.className = "wm-coin-upsell-status";
    statusEl.textContent = "Loading instant Card & PayPal buttons…";
    try {
      const paypal = await loadPayPalSdk();
      if (!mountEl.isConnected || el.hidden) return;
      statusEl.hidden = true;
      paypalMounted = true;

      await paypal.Buttons({
        style: { layout: "vertical", shape: "rect", label: "pay", height: 44 },
        createOrder: async () => {
          statusEl.hidden = true;
          return await createSdkOrder(productKey);
        },
        onApprove: async data => {
          statusEl.hidden = false;
          statusEl.className = "wm-coin-upsell-status";
          statusEl.textContent = "⏳ Confirming payment & adding to your account…";
          try {
            await capturePayPalOrder(data.orderID);
            stopVietQrPolling();
            el.hidden = true;
            const upsell = document.querySelector("#wm-coin-upsell-modal");
            if (upsell) upsell.hidden = true;
          } catch (err) {
            statusEl.hidden = false;
            statusEl.className = "wm-coin-upsell-status is-error";
            statusEl.textContent = err?.message || "Payment capture failed.";
            showToast(`⚠ ${statusEl.textContent}`, "error", 4200);
          }
        },
        onCancel: () => {
          showToast("Checkout cancelled — no payment was taken.", "info", 2600);
        },
        onError: err => {
          statusEl.hidden = false;
          statusEl.className = "wm-coin-upsell-status is-error";
          statusEl.textContent = err?.message || "Payment could not be completed. (Note: PayPal blocks paying your own seller account.)";
          if (fallbackBtn) fallbackBtn.style.display = "inline-flex";
        },
      }).render(mountEl);
    } catch (err) {
      statusEl.hidden = false;
      statusEl.className = "wm-coin-upsell-status is-error";
      statusEl.textContent = err?.message || "Could not load embedded buttons — use the button below.";
      if (fallbackBtn) fallbackBtn.style.display = "inline-flex";
    }
  }

  el.querySelectorAll("[data-pay-tab]").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {
      const mode = tabBtn.dataset.payTab;
      el.querySelectorAll("[data-pay-tab]").forEach(b => b.classList.toggle("is-active", b === tabBtn));
      const isQr = mode === "vietqr";
      vietQrPane.hidden = !isQr;
      paypalPane.hidden = isQr;
      if (fallbackBtn) fallbackBtn.style.display = "none";
      if (isQr) mountVietQrTab();
      else mountPayPalTab();
    });
  });

  if (showVietQr) {
    mountVietQrTab();
  } else {
    mountPayPalTab();
  }

  return { ok: true };
}

export async function handlePayPalReturn() {
  const params = new URLSearchParams(window.location.search);
  const ppState = params.get("paypal");
  if (!ppState) return;

  const orderId = params.get("token");
  const cleanUrl = `${window.location.pathname}${window.location.hash || "#club"}`;

  if (ppState === "cancelled") {
    showToast("PayPal checkout was cancelled. No payment was taken.", "info", 3200);
    history.replaceState(null, "", cleanUrl);
    return;
  }

  if (ppState === "return" && orderId && supabaseClient) {
    history.replaceState(null, "", cleanUrl);
    showToast("⏳ Confirming your PayPal payment…", "info", 3500);

    let session = null;
    for (let i = 0; i < 8; i++) {
      const { data } = await supabaseClient.auth.getSession();
      if (data?.session) { session = data.session; break; }
      await new Promise(r => setTimeout(r, 350));
    }

    if (!session) {
      showToast("🔒 Sign in to finish claiming your PayPal purchase.", "warning", 4500);
      return;
    }

    try {
      await capturePayPalOrder(orderId);
    } catch (err) {
      showToast(`⚠ ${err?.message || "Could not confirm PayPal payment."}`, "error", 4800);
    }
  }
}
