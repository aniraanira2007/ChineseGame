import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

interface ProductSpec {
  amountUsd: string;
  name: string;
  returnHash: string;
}

const PRODUCTS: Record<string, ProductSpec> = {
  // First-Time Welcome Starter Bundle (50 Coins + Angel Wings 3D + Golden Star Crown 3D)
  "starter-pack":       { amountUsd: "1.99",  name: "Worldmates VIP Starter Bundle (50 Coins + 3D Wings + Crown)", returnHash: "#club" },
  // In-Game Worldmates Coin Top-Up Packs ($1 = 20 Coins base + bonus)
  "coins-20":           { amountUsd: "1.00",  name: "Worldmates 20 Coins (Starter Pouch)", returnHash: "#club" },
  "coins-70":           { amountUsd: "2.99",  name: "Worldmates 70 Coins (+17% Bonus)",    returnHash: "#club" },
  "coins-130":          { amountUsd: "4.99",  name: "Worldmates 130 Coins (+30% Bonus)",   returnHash: "#club" },
  "coins-300":          { amountUsd: "9.99",  name: "Worldmates 300 Coins (+50% Bonus)",   returnHash: "#club" },
  // 30-Day Worldmates Club Pass
  "club-monthly":       { amountUsd: "5.00",  name: "Worldmates Club Pass (30 Days)",      returnHash: "#club" },
  // Chinese Certificates (A1-B1) & Pro Mastery (B2-C2)
  "cert-a1":            { amountUsd: "4.99",  name: "Worldmates A1 Chinese Certificate",   returnHash: "#exam" },
  "cert-a2":            { amountUsd: "4.99",  name: "Worldmates A2 Chinese Certificate",   returnHash: "#exam" },
  "cert-b1":            { amountUsd: "4.99",  name: "Worldmates B1 Chinese Certificate",   returnHash: "#exam" },
  "pro-b2":             { amountUsd: "9.99",  name: "Worldmates B2 Pro Practice & Cert",   returnHash: "#exam" },
  "pro-c1":             { amountUsd: "9.99",  name: "Worldmates C1 Pro Practice & Cert",   returnHash: "#exam" },
  "pro-c2":             { amountUsd: "9.99",  name: "Worldmates C2 Pro Practice & Cert",   returnHash: "#exam" },
  "pro-b2-c2-bundle":   { amountUsd: "24.99", name: "Worldmates All B2-C2 Pro Bundle",     returnHash: "#exam" },
  // Premium 3D Avatar Outfits & 3D Gear
  "fit-cyber-tech":     { amountUsd: "1.99",  name: "Cyber Neon Techwear Top",             returnHash: "#club" },
  "fit-crimson-dragon": { amountUsd: "1.99",  name: "Crimson Dragon Coat",                 returnHash: "#club" },
  "fit-jade-qipao":     { amountUsd: "2.49",  name: "Jade Silk Qipao Coat",                returnHash: "#club" },
  "fit-hanfu-tang":     { amountUsd: "2.99",  name: "Imperial Tang Suit",                  returnHash: "#club" },
  "fit-academy-blazer": { amountUsd: "2.99",  name: "Shanghai Prep Blazer",                returnHash: "#club" },
  "fit-shanghai-ceo":   { amountUsd: "2.99",  name: "Shanghai CEO Suit",                   returnHash: "#club" },
  "fit-imperial-hanfu": { amountUsd: "3.49",  name: "Forbidden City Hanfu",                returnHash: "#club" },
  "fit-crimson-pants":  { amountUsd: "1.49",  name: "Crimson Tech Pants",                  returnHash: "#club" },
  "fit-hanfu-trousers": { amountUsd: "1.99",  name: "Silk Hanfu Trousers",                 returnHash: "#club" },
  "fit-cyber-cargo":    { amountUsd: "1.99",  name: "Cyber Neon Cargo",                    returnHash: "#club" },
  "fit-dragon-kicks":   { amountUsd: "1.49",  name: "Dragon Red High-Tops",                returnHash: "#club" },
  "fit-cyber-kicks":    { amountUsd: "1.49",  name: "Cyber Neon Kicks",                    returnHash: "#club" },
  "fit-silk-slippers":  { amountUsd: "1.99",  name: "Imperial Silk Slippers",              returnHash: "#club" },
  "gear-cyber-visor":   { amountUsd: "1.99",  name: "Cyber Neon Visor (3D)",               returnHash: "#club" },
  "gear-bamboo-hat":    { amountUsd: "1.99",  name: "Wuxia Bamboo Hat (3D)",               returnHash: "#club" },
  "gear-halo":          { amountUsd: "1.99",  name: "Glowing Angel Halo (3D)",             returnHash: "#club" },
  "gear-crown":         { amountUsd: "2.49",  name: "Golden Star Crown (3D)",              returnHash: "#club" },
  "gear-cyber-wings":   { amountUsd: "2.99",  name: "Cyber Holo-Wings (3D)",               returnHash: "#club" },
  "gear-angel-wings":   { amountUsd: "2.99",  name: "Glowing Angel Wings (3D)",            returnHash: "#club" },
  "gear-phoenix-wings": { amountUsd: "3.49",  name: "Golden Phoenix Wings (3D)",           returnHash: "#club" },
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers });
}

async function fetchPayPalToken(baseUrl: string, clientId: string, clientSecret: string) {
  const auth = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, token: data.access_token as string | undefined, error: data.error };
}

async function getPayPalAuth(clientId: string, clientSecret: string, configuredMode: string) {
  const liveUrl = "https://api-m.paypal.com";
  const sandboxUrl = "https://api-m.sandbox.paypal.com";

  if (configuredMode === "sandbox") {
    const sb = await fetchPayPalToken(sandboxUrl, clientId, clientSecret);
    if (sb.ok && sb.token) return { baseUrl: sandboxUrl, token: sb.token, mode: "sandbox" };
    throw new Error(`PayPal Sandbox rejected keys (ID len ${clientId.length}, Secret len ${clientSecret.length}).`);
  }

  const live = await fetchPayPalToken(liveUrl, clientId, clientSecret);
  if (live.ok && live.token) return { baseUrl: liveUrl, token: live.token, mode: "live" };

  const sb = await fetchPayPalToken(sandboxUrl, clientId, clientSecret);
  if (sb.ok && sb.token) {
    if (configuredMode === "live") {
      throw new Error("Those are PayPal SANDBOX keys! In PayPal Developer Dashboard, switch the top toggle from Sandbox to LIVE, create a Live App, and paste those Live keys into Supabase.");
    }
    return { baseUrl: sandboxUrl, token: sb.token, mode: "sandbox" };
  }
  throw new Error(`PayPal rejected keys (ID: ${clientId.length} chars, Secret: ${clientSecret.length} chars). Make sure you used PayPal's Copy icon for both Client ID and Secret Key (and didn't swap them).`);
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return respond(405, { error: "Use POST." });

  const clientId = Deno.env.get("PAYPAL_CLIENT_ID")?.replace(/\s+/g, "");
  const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET")?.replace(/\s+/g, "");
  const configuredMode = (Deno.env.get("PAYPAL_MODE") || "").trim().toLowerCase();
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const appBaseUrl = (Deno.env.get("APP_BASE_URL") || "https://aniraanira2007.github.io/ChineseGame").replace(/\/$/, "");

  if (!clientId || !clientSecret || !supabaseUrl || !supabaseAnonKey) {
    return respond(503, { error: "PayPal is not connected yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in Supabase Secrets." });
  }

  let payload: { product_key?: string; flow?: string; action?: string };
  try { payload = await request.json(); }
  catch { payload = {}; }

  // Public client config so the browser can render embedded PayPal + Debit/Credit Card buttons
  if (payload.action === "config") {
    return respond(200, { clientId, mode: configuredMode || "live" });
  }

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return respond(401, { error: "Sign in to your Worldmates account before opening PayPal checkout." });

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) return respond(401, { error: "Your session expired. Sign in again." });

  const productKey = String(payload.product_key || "");
  const spec = PRODUCTS[productKey];
  if (!spec) return respond(400, { error: "That item is not available for checkout yet." });

  const isSdkFlow = payload.flow === "sdk";

  try {
    const pp = await getPayPalAuth(clientId, clientSecret, configuredMode);
    const orderBody: Record<string, unknown> = {
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: productKey,
        custom_id: `${user.id}|${productKey}`,
        description: spec.name,
        amount: {
          currency_code: "USD",
          value: spec.amountUsd,
        },
      }],
    };

    if (isSdkFlow) {
      // Clean order body so BOTH PayPal AND Debit/Credit Card buttons work inside the embedded SDK!
      orderBody.application_context = {
        brand_name: "Worldmates",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
      };
    } else {
      orderBody.payment_source = {
        paypal: {
          experience_context: {
            brand_name: "Worldmates",
            landing_page: "NO_PREFERENCE",
            shipping_preference: "NO_SHIPPING",
            user_action: "PAY_NOW",
            return_url: `${appBaseUrl}/?paypal=return&product=${encodeURIComponent(productKey)}${spec.returnHash}`,
            cancel_url: `${appBaseUrl}/?paypal=cancelled${spec.returnHash}`,
          },
        },
      };
    }

    const orderRes = await fetch(`${pp.baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pp.token}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(orderBody),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    const approveLink = Array.isArray(orderData.links)
      ? orderData.links.find((l: { rel?: string; href?: string }) => l.rel === "payer-action" || l.rel === "approve")?.href
      : null;

    if (!orderRes.ok || typeof orderData.id !== "string" || (!isSdkFlow && typeof approveLink !== "string")) {
      console.error("PayPal create order failed:", orderRes.status, orderData.name || orderData.message);
      return respond(502, { error: "PayPal could not start checkout. No payment was taken." });
    }

    return respond(200, { url: approveLink, orderId: orderData.id, mode: pp.mode });
  } catch (err) {
    console.error("PayPal create order error:", err);
    return respond(502, { error: err instanceof Error ? err.message : "PayPal checkout is temporarily unavailable." });
  }
});
