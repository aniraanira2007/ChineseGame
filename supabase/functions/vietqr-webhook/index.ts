import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers });
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i++) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return respond(405, { error: "Use POST." });

  const expectedApiKey = Deno.env.get("SEPAY_API_KEY")?.trim();
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!expectedApiKey || !supabaseUrl || !serviceKey) {
    return respond(503, { error: "VietQR webhook is not configured yet." });
  }

  // SePay sends: Authorization: Apikey <YOUR_SEPAY_API_KEY>
  const authHeader = request.headers.get("Authorization") || "";
  const receivedKey = authHeader.replace(/^(Apikey|Bearer)\s+/i, "").trim();
  if (!receivedKey || !constantTimeEqual(receivedKey, expectedApiKey)) {
    return respond(401, { error: "Unauthorized SePay webhook." });
  }

  let body: any;
  try { body = await request.json(); }
  catch { return respond(400, { error: "Invalid JSON payload." }); }

  // Only process incoming bank transfers
  if (body?.transferType && String(body.transferType).toLowerCase() !== "in") {
    return respond(200, { success: true, ignored: "outgoing_transfer" });
  }

  const transferAmount = Number(body?.transferAmount) || 0;
  const content = String(body?.content || body?.description || "").toUpperCase();
  const txId = String(body?.id || body?.referenceCode || `sepay-${Date.now()}`);

  const codeMatch = content.match(/\b(WM[A-Z0-9]{8})\b/);
  if (!codeMatch) {
    return respond(200, { success: true, ignored: "no_worldmates_order_code" });
  }

  const orderCode = codeMatch[1];
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: order, error: orderErr } = await admin
    .from("vietqr_orders")
    .select("*")
    .eq("order_code", orderCode)
    .maybeSingle();

  if (orderErr || !order) {
    return respond(200, { success: true, ignored: "order_not_found" });
  }
  if (order.status === "paid") {
    return respond(200, { success: true, duplicate: true });
  }
  if (transferAmount < Number(order.amount_vnd)) {
    return respond(200, { success: true, ignored: "underpaid", expected: order.amount_vnd, received: transferAmount });
  }

  // Atomically mark order paid (prevents double-crediting on duplicate webhook delivery)
  const { data: updated, error: updateErr } = await admin
    .from("vietqr_orders")
    .update({ status: "paid", sepay_tx_id: txId, paid_at: new Date().toISOString() })
    .eq("order_code", orderCode)
    .eq("status", "pending")
    .select()
    .maybeSingle();

  if (updateErr || !updated) {
    return respond(200, { success: true, duplicate: true });
  }

  try {
    const userId = order.user_id;
    const productKey = order.product_key;

    if (productKey === "starter-pack") {
      const grant = Number(order.coins_grant) || 50;
      const { data: saveRow } = await admin.from("player_saves").select("profile").eq("user_id", userId).maybeSingle();
      const prevProfile = saveRow?.profile && typeof saveRow.profile === "object" ? saveRow.profile : {};
      const nextCoins = (Number(prevProfile.coins) || 0) + grant;
      const prevOwned = Array.isArray(prevProfile.ownedItems) ? prevProfile.ownedItems : [];
      const nextOwned = [...new Set([...prevOwned, "starter-pack", "gear-angel-wings", "backGearId:angel-wings", "gear-crown", "accessoryId:crown"])];
      const { error: coinError } = await admin.from("player_saves").upsert({
        user_id: userId,
        profile: { ...prevProfile, coins: nextCoins, ownedItems: nextOwned },
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (coinError) throw coinError;

      const nowIso = new Date().toISOString();
      await admin.from("store_entitlements").upsert([
        { user_id: userId, product_key: "starter-pack",     active: true, source: "vietqr", expires_at: null, stripe_session_id: orderCode, updated_at: nowIso },
        { user_id: userId, product_key: "gear-angel-wings", active: true, source: "vietqr", expires_at: null, stripe_session_id: orderCode, updated_at: nowIso },
        { user_id: userId, product_key: "gear-crown",       active: true, source: "vietqr", expires_at: null, stripe_session_id: orderCode, updated_at: nowIso },
      ], { onConflict: "user_id,product_key" });
    } else if (Number(order.coins_grant) > 0) {
      const { data: saveRow } = await admin.from("player_saves").select("profile").eq("user_id", userId).maybeSingle();
      const prevProfile = saveRow?.profile && typeof saveRow.profile === "object" ? saveRow.profile : {};
      const nextCoins = (Number(prevProfile.coins) || 0) + Number(order.coins_grant);
      const { error: coinError } = await admin.from("player_saves").upsert({
        user_id: userId,
        profile: { ...prevProfile, coins: nextCoins },
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (coinError) throw coinError;
    } else if (productKey === "club-monthly") {
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      await admin.from("store_subscriptions").upsert({
        user_id: userId,
        stripe_customer_id: `vietqr-${userId.slice(0, 8)}`,
        stripe_subscription_id: `vietqr-pass-${orderCode}`,
        product_key: "club-monthly",
        status: "active",
        current_period_end: periodEnd,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      await admin.from("store_entitlements").upsert({
        user_id: userId,
        product_key: "club-monthly",
        active: true,
        source: "vietqr",
        expires_at: periodEnd,
        stripe_session_id: orderCode,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,product_key" });
    } else {
      await admin.from("store_entitlements").upsert({
        user_id: userId,
        product_key: productKey,
        active: true,
        source: "vietqr",
        expires_at: null,
        stripe_session_id: orderCode,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,product_key" });
    }

    return respond(200, { success: true, orderCode, credited: true });
  } catch (err) {
    console.error("VietQR credit failed:", err);
    return respond(500, { error: "Failed to credit player account." });
  }
});
