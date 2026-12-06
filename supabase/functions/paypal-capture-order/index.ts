import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const COIN_PACK_GRANTS: Record<string, number> = {
  "coins-20": 20,
  "coins-70": 70,
  "coins-130": 130,
  "coins-300": 300,
};

const ONE_TIME_PRODUCTS = new Set([
  "cert-a1", "cert-a2", "cert-b1",
  "pro-b2", "pro-c1", "pro-c2", "pro-b2-c2-bundle",
  "fit-cyber-tech", "fit-crimson-dragon", "fit-jade-qipao", "fit-hanfu-tang", "fit-academy-blazer", "fit-shanghai-ceo", "fit-imperial-hanfu",
  "fit-crimson-pants", "fit-hanfu-trousers", "fit-cyber-cargo",
  "fit-dragon-kicks", "fit-cyber-kicks", "fit-silk-slippers",
  "gear-cyber-visor", "gear-bamboo-hat", "gear-halo", "gear-crown", "gear-cyber-wings", "gear-angel-wings", "gear-phoenix-wings",
]);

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
  return { ok: res.ok, token: data.access_token as string | undefined };
}

async function getPayPalAuth(clientId: string, clientSecret: string, configuredMode: string) {
  const liveUrl = "https://api-m.paypal.com";
  const sandboxUrl = "https://api-m.sandbox.paypal.com";

  if (configuredMode === "sandbox") {
    const sb = await fetchPayPalToken(sandboxUrl, clientId, clientSecret);
    if (sb.ok && sb.token) return { baseUrl: sandboxUrl, token: sb.token, mode: "sandbox" };
    throw new Error("PayPal Sandbox credentials were rejected.");
  }

  const live = await fetchPayPalToken(liveUrl, clientId, clientSecret);
  if (live.ok && live.token) return { baseUrl: liveUrl, token: live.token, mode: "live" };

  if (configuredMode !== "live") {
    const sb = await fetchPayPalToken(sandboxUrl, clientId, clientSecret);
    if (sb.ok && sb.token) return { baseUrl: sandboxUrl, token: sb.token, mode: "sandbox" };
  }
  throw new Error("PayPal credentials were rejected.");
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return respond(405, { error: "Use POST." });

  const clientId = Deno.env.get("PAYPAL_CLIENT_ID")?.replace(/\s+/g, "");
  const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET")?.replace(/\s+/g, "");
  const configuredMode = (Deno.env.get("PAYPAL_MODE") || "").trim().toLowerCase();
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!clientId || !clientSecret || !supabaseUrl || !supabaseAnonKey || !serviceKey) {
    return respond(503, { error: "PayPal capture service is not configured." });
  }

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return respond(401, { error: "Sign in to confirm your PayPal payment." });

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser(token);
  if (authError || !user) return respond(401, { error: "Your session expired. Sign in again to claim your purchase." });

  let payload: { order_id?: string };
  try { payload = await request.json(); }
  catch { return respond(400, { error: "Missing PayPal order ID." }); }

  const orderId = String(payload.order_id || "").trim();
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(orderId)) {
    return respond(400, { error: "Invalid PayPal order ID." });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const eventKey = `paypal:${orderId}`;
  const { data: alreadySeen } = await admin
    .from("store_stripe_events")
    .select("event_id")
    .eq("event_id", eventKey)
    .maybeSingle();
  if (alreadySeen) {
    return respond(200, { ok: true, duplicate: true });
  }

  try {
    const pp = await getPayPalAuth(clientId, clientSecret, configuredMode);
    const capRes = await fetch(`${pp.baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pp.token}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: "{}",
    });

    const capData = await capRes.json().catch(() => ({}));
    if (!capRes.ok) {
      console.error("PayPal capture failed:", capRes.status, capData.name || capData.message);
      return respond(502, { error: "Could not complete PayPal payment capture." });
    }

    const unit = capData?.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];
    const isCompleted = capData.status === "COMPLETED" || capture?.status === "COMPLETED";
    if (!isCompleted) {
      return respond(400, { error: `PayPal payment status is ${capData.status || "pending"}.` });
    }

    const customId = String(capture?.custom_id || unit?.custom_id || "");
    const [ownerUserId, productKey] = customId.split("|");
    if (!ownerUserId || !productKey || ownerUserId !== user.id) {
      return respond(403, { error: "This PayPal order does not belong to the signed-in account." });
    }

    // Lock event ID before granting rewards to guarantee idempotency
    const { error: lockError } = await admin
      .from("store_stripe_events")
      .insert({ event_id: eventKey, event_type: `paypal.capture.${productKey}` });
    if (lockError) {
      if (lockError.code === "23505") return respond(200, { ok: true, duplicate: true, productKey });
      throw lockError;
    }

    let coinsAdded = 0;
    let totalCoins: number | null = null;

    if (productKey === "starter-pack") {
      coinsAdded = 50;
      const { data: saveRow } = await admin.from("player_saves").select("profile").eq("user_id", user.id).maybeSingle();
      const prevProfile = saveRow?.profile && typeof saveRow.profile === "object" ? saveRow.profile : {};
      totalCoins = (Number(prevProfile.coins) || 0) + coinsAdded;
      const prevOwned = Array.isArray(prevProfile.ownedItems) ? prevProfile.ownedItems : [];
      const nextOwned = [...new Set([...prevOwned, "starter-pack", "gear-angel-wings", "backGearId:angel-wings", "gear-crown", "accessoryId:crown"])];
      const { error: coinError } = await admin.from("player_saves").upsert({
        user_id: user.id,
        profile: { ...prevProfile, coins: totalCoins, ownedItems: nextOwned },
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (coinError) throw coinError;

      const nowIso = new Date().toISOString();
      const { error: entError } = await admin.from("store_entitlements").upsert([
        { user_id: user.id, product_key: "starter-pack",     active: true, source: "paypal", expires_at: null, stripe_session_id: orderId, updated_at: nowIso },
        { user_id: user.id, product_key: "gear-angel-wings", active: true, source: "paypal", expires_at: null, stripe_session_id: orderId, updated_at: nowIso },
        { user_id: user.id, product_key: "gear-crown",       active: true, source: "paypal", expires_at: null, stripe_session_id: orderId, updated_at: nowIso },
      ], { onConflict: "user_id,product_key" });
      if (entError) throw entError;
    } else if (COIN_PACK_GRANTS[productKey]) {
      coinsAdded = COIN_PACK_GRANTS[productKey];
      const { data: saveRow } = await admin.from("player_saves").select("profile").eq("user_id", user.id).maybeSingle();
      const prevProfile = saveRow?.profile && typeof saveRow.profile === "object" ? saveRow.profile : {};
      totalCoins = (Number(prevProfile.coins) || 0) + coinsAdded;
      const { error: coinError } = await admin.from("player_saves").upsert({
        user_id: user.id,
        profile: { ...prevProfile, coins: totalCoins },
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (coinError) throw coinError;
    } else if (productKey === "club-monthly") {
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error: subError } = await admin.from("store_subscriptions").upsert({
        user_id: user.id,
        stripe_customer_id: String(capData?.payer?.payer_id || `paypal-${user.id.slice(0, 8)}`),
        stripe_subscription_id: `paypal-pass-${orderId}`,
        product_key: "club-monthly",
        status: "active",
        current_period_end: periodEnd,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (subError) throw subError;

      const { error: entError } = await admin.from("store_entitlements").upsert({
        user_id: user.id,
        product_key: "club-monthly",
        active: true,
        source: "paypal",
        expires_at: periodEnd,
        stripe_session_id: orderId,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,product_key" });
      if (entError) throw entError;
    } else if (ONE_TIME_PRODUCTS.has(productKey)) {
      const { error: entError } = await admin.from("store_entitlements").upsert({
        user_id: user.id,
        product_key: productKey,
        active: true,
        source: "paypal",
        expires_at: null,
        stripe_session_id: orderId,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,product_key" });
      if (entError) throw entError;
    }

    return respond(200, { ok: true, productKey, coinsAdded, totalCoins, mode: pp.mode });
  } catch (err) {
    console.error("PayPal capture error:", err);
    return respond(500, { error: err instanceof Error ? err.message : "Could not finalize PayPal purchase." });
  }
});
