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

export async function startPayPalCheckout(productKey, { label = productKey, price = "" } = {}) {
  if (!paymentsEnabled || !supabaseClient) {
    return {
      ok: false,
      needsAuth: false,
      message: `PayPal checkout ready for ${label} (${price}). Connect Supabase & PayPal keys to accept payments.`,
    };
  }

  const { data: sess } = await supabaseClient.auth.getSession();
  if (!sess?.session) {
    openQuickAuthModal({
      title: `Quick Sign-In for ${label}`,
      subtitle: "Sign in 1 time (Email & Password only) — we'll open PayPal automatically right after and keep you logged in forever!",
      onSuccess: () => {
        showToast(`💳 Continuing to PayPal for ${label}…`, "info", 2600);
        startPayPalCheckout(productKey, { label, price });
      },
    });
    return {
      ok: false,
      needsAuth: true,
      message: "Sign in once in the popup — your PayPal checkout will open automatically!",
    };
  }

  const { data, error } = await supabaseClient.functions.invoke("paypal-create-order", {
    body: { product_key: productKey },
  });
  if (error) {
    const msg = await extractFunctionError(error, "PayPal checkout is not configured yet.");
    return { ok: false, needsAuth: false, message: msg };
  }
  if (!isValidPayPalUrl(data?.url)) {
    return { ok: false, needsAuth: false, message: data?.error || "PayPal checkout link was not returned." };
  }

  window.location.assign(data.url);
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

    // Wait briefly for Supabase auth session to restore after redirect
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

    const { data, error } = await supabaseClient.functions.invoke("paypal-capture-order", {
      body: { order_id: orderId },
    });

    if (error || !data?.ok) {
      const msg = await extractFunctionError(error, data?.error || "Could not confirm PayPal payment.");
      showToast(`⚠ ${msg}`, "error", 4800);
      return;
    }

    if (data.coinsAdded > 0) {
      const nextCoins = Number.isFinite(data.totalCoins)
        ? data.totalCoins
        : (Number(getProfile().coins) || 0) + data.coinsAdded;
      updateProfile({ coins: nextCoins });
      showToast(`🎉 PayPal payment complete! +◉ ${data.coinsAdded} Coins added!`, "success", 4800);
    } else if (data.duplicate) {
      showToast("✓ This PayPal purchase is already unlocked on your account!", "success", 3600);
    } else {
      showToast("🎉 PayPal payment complete! Your new unlock is active!", "success", 4800);
    }

    window.dispatchEvent(new CustomEvent("worldmates:entitlements-refresh"));
    window.dispatchEvent(new CustomEvent("worldmates:wardrobe-updated"));
  }
}
