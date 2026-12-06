import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

interface VietQrProduct {
  amountVnd: number;
  coinsGrant: number;
  name: string;
}

const PRODUCTS: Record<string, VietQrProduct> = {
  "starter-pack":       { amountVnd: 49000,  coinsGrant: 50,  name: "Worldmates VIP Starter Bundle (50 Coins + 3D Wings + Crown)" },
  "coins-20":           { amountVnd: 25000,  coinsGrant: 20,  name: "Worldmates 20 Coins (Starter Pouch)" },
  "coins-70":           { amountVnd: 75000,  coinsGrant: 70,  name: "Worldmates 70 Coins (+17% Bonus)" },
  "coins-130":          { amountVnd: 125000, coinsGrant: 130, name: "Worldmates 130 Coins (+30% Bonus)" },
  "coins-300":          { amountVnd: 250000, coinsGrant: 300, name: "Worldmates 300 Coins (+50% Bonus)" },
  "club-monthly":       { amountVnd: 125000, coinsGrant: 0,   name: "Worldmates Club Pass (30 Days)" },
  "cert-a1":            { amountVnd: 125000, coinsGrant: 0,   name: "Worldmates A1 Chinese Certificate" },
  "cert-a2":            { amountVnd: 125000, coinsGrant: 0,   name: "Worldmates A2 Chinese Certificate" },
  "cert-b1":            { amountVnd: 125000, coinsGrant: 0,   name: "Worldmates B1 Chinese Certificate" },
  "pro-b2":             { amountVnd: 250000, coinsGrant: 0,   name: "Worldmates B2 Pro Practice & Cert" },
  "pro-c1":             { amountVnd: 250000, coinsGrant: 0,   name: "Worldmates C1 Pro Practice & Cert" },
  "pro-c2":             { amountVnd: 250000, coinsGrant: 0,   name: "Worldmates C2 Pro Practice & Cert" },
  "pro-b2-c2-bundle":   { amountVnd: 625000, coinsGrant: 0,   name: "Worldmates All B2-C2 Pro Bundle" },
  "fit-cyber-tech":     { amountVnd: 49000,  coinsGrant: 0,   name: "Cyber Neon Techwear Top" },
  "fit-crimson-dragon": { amountVnd: 49000,  coinsGrant: 0,   name: "Crimson Dragon Coat" },
  "fit-jade-qipao":     { amountVnd: 62000,  coinsGrant: 0,   name: "Jade Silk Qipao Coat" },
  "fit-hanfu-tang":     { amountVnd: 75000,  coinsGrant: 0,   name: "Imperial Tang Suit" },
  "fit-academy-blazer": { amountVnd: 75000,  coinsGrant: 0,   name: "Shanghai Prep Blazer" },
  "fit-shanghai-ceo":   { amountVnd: 75000,  coinsGrant: 0,   name: "Shanghai CEO Suit" },
  "fit-imperial-hanfu": { amountVnd: 89000,  coinsGrant: 0,   name: "Forbidden City Hanfu" },
  "fit-crimson-pants":  { amountVnd: 39000,  coinsGrant: 0,   name: "Crimson Tech Pants" },
  "fit-hanfu-trousers": { amountVnd: 49000,  coinsGrant: 0,   name: "Silk Hanfu Trousers" },
  "fit-cyber-cargo":    { amountVnd: 49000,  coinsGrant: 0,   name: "Cyber Neon Cargo" },
  "fit-dragon-kicks":   { amountVnd: 39000,  coinsGrant: 0,   name: "Dragon Red High-Tops" },
  "fit-cyber-kicks":    { amountVnd: 39000,  coinsGrant: 0,   name: "Cyber Neon Kicks" },
  "fit-silk-slippers":  { amountVnd: 49000,  coinsGrant: 0,   name: "Imperial Silk Slippers" },
  "gear-cyber-visor":   { amountVnd: 49000,  coinsGrant: 0,   name: "Cyber Neon Visor (3D)" },
  "gear-bamboo-hat":    { amountVnd: 49000,  coinsGrant: 0,   name: "Wuxia Bamboo Hat (3D)" },
  "gear-halo":          { amountVnd: 49000,  coinsGrant: 0,   name: "Glowing Angel Halo (3D)" },
  "gear-crown":         { amountVnd: 62000,  coinsGrant: 0,   name: "Golden Star Crown (3D)" },
  "gear-cyber-wings":   { amountVnd: 75000,  coinsGrant: 0,   name: "Cyber Holo-Wings (3D)" },
  "gear-angel-wings":   { amountVnd: 75000,  coinsGrant: 0,   name: "Glowing Angel Wings (3D)" },
  "gear-phoenix-wings": { amountVnd: 89000,  coinsGrant: 0,   name: "Golden Phoenix Wings (3D)" },
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers });
}

function makeOrderCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = "WM";
  for (const b of bytes) out += chars[b % chars.length];
  return out;
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return respond(405, { error: "Use POST." });

  const bankCode = Deno.env.get("VIETQR_BANK_CODE")?.trim().toUpperCase();
  const bankAccount = Deno.env.get("VIETQR_BANK_ACCOUNT")?.replace(/\s+/g, "");
  const accountName = Deno.env.get("VIETQR_ACCOUNT_NAME")?.trim() || "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!bankCode || !bankAccount || !supabaseUrl || !supabaseAnonKey || !serviceKey) {
    return respond(503, {
      error: "VietQR is almost ready! Add VIETQR_BANK_CODE, VIETQR_BANK_ACCOUNT, and SEPAY_API_KEY in Supabase Secrets.",
    });
  }

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return respond(401, { error: "Sign in to your Worldmates account before creating a VietQR order." });

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser(token);
  if (authError || !user) return respond(401, { error: "Your session expired. Sign in again." });

  let payload: { product_key?: string };
  try { payload = await request.json(); }
  catch { return respond(400, { error: "A product selection is required." }); }

  const productKey = String(payload.product_key || "");
  const spec = PRODUCTS[productKey];
  if (!spec) return respond(400, { error: "That item is not available for VietQR checkout yet." });

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const orderCode = makeOrderCode();
  const { error: insertError } = await admin.from("vietqr_orders").insert({
    order_code: orderCode,
    user_id: user.id,
    product_key: productKey,
    amount_vnd: spec.amountVnd,
    coins_grant: spec.coinsGrant,
    status: "pending",
  });

  if (insertError) {
    console.error("VietQR order insert failed:", insertError);
    return respond(500, { error: "Could not create VietQR order. Please try again." });
  }

  const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(bankAccount)}&bank=${encodeURIComponent(bankCode)}&amount=${spec.amountVnd}&des=${encodeURIComponent(orderCode)}&template=qronly`;

  return respond(200, {
    orderCode,
    productKey,
    productName: spec.name,
    amountVnd: spec.amountVnd,
    coinsGrant: spec.coinsGrant,
    qrUrl,
  });
});
