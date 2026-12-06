import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

interface ProductSpec {
  mode: "subscription" | "payment";
  envKey: string;
  amountCents: number;
  name: string;
  returnHash: string;
}

const PRODUCTS: Record<string, ProductSpec> = {
  // In-Game Worldmates Coin Top-Up Packs ($1 = 20 Coins base + escalating bonus!)
  "coins-20":           { mode: "payment",      envKey: "STRIPE_PRICE_COINS_20",       amountCents: 100,  name: "Worldmates 20 Coins (Starter Pouch)", returnHash: "#club" },
  "coins-70":           { mode: "payment",      envKey: "STRIPE_PRICE_COINS_70",       amountCents: 299,  name: "Worldmates 70 Coins (+17% Bonus)",    returnHash: "#club" },
  "coins-130":          { mode: "payment",      envKey: "STRIPE_PRICE_COINS_130",      amountCents: 499,  name: "Worldmates 130 Coins (+30% Bonus)",   returnHash: "#club" },
  "coins-300":          { mode: "payment",      envKey: "STRIPE_PRICE_COINS_300",      amountCents: 999,  name: "Worldmates 300 Coins (+50% Bonus)",   returnHash: "#club" },
  // Club Subscription
  "club-monthly":       { mode: "subscription", envKey: "STRIPE_PRICE_CLUB_MONTHLY",   amountCents: 500,  name: "Worldmates Club Monthly",           returnHash: "#club" },
  // Chinese Certificates (A1-B1) & Pro Mastery (B2-C2)
  "cert-a1":            { mode: "payment",      envKey: "STRIPE_PRICE_CERT_A1",        amountCents: 499,  name: "Worldmates A1 Chinese Certificate", returnHash: "#exam" },
  "cert-a2":            { mode: "payment",      envKey: "STRIPE_PRICE_CERT_A2",        amountCents: 499,  name: "Worldmates A2 Chinese Certificate", returnHash: "#exam" },
  "cert-b1":            { mode: "payment",      envKey: "STRIPE_PRICE_CERT_B1",        amountCents: 499,  name: "Worldmates B1 Chinese Certificate", returnHash: "#exam" },
  "pro-b2":             { mode: "payment",      envKey: "STRIPE_PRICE_PRO_B2",         amountCents: 999,  name: "Worldmates B2 Pro Practice & Cert", returnHash: "#exam" },
  "pro-c1":             { mode: "payment",      envKey: "STRIPE_PRICE_PRO_C1",         amountCents: 999,  name: "Worldmates C1 Pro Practice & Cert", returnHash: "#exam" },
  "pro-c2":             { mode: "payment",      envKey: "STRIPE_PRICE_PRO_C2",         amountCents: 999,  name: "Worldmates C2 Pro Practice & Cert", returnHash: "#exam" },
  "pro-b2-c2-bundle":   { mode: "payment",      envKey: "STRIPE_PRICE_PRO_B2_C2",      amountCents: 2499, name: "Worldmates All B2-C2 Pro Bundle",   returnHash: "#exam" },
  // Premium 3D Avatar Outfits & 3D Gear (Character Studio & Outfit Shop)
  "fit-cyber-tech":     { mode: "payment",      envKey: "STRIPE_PRICE_FIT_CYBER",      amountCents: 199,  name: "Cyber Neon Techwear Top",           returnHash: "#club" },
  "fit-crimson-dragon": { mode: "payment",      envKey: "STRIPE_PRICE_FIT_DRAGON",     amountCents: 199,  name: "Crimson Dragon Coat",               returnHash: "#club" },
  "fit-jade-qipao":     { mode: "payment",      envKey: "STRIPE_PRICE_FIT_QIPAO",      amountCents: 249,  name: "Jade Silk Qipao Coat",              returnHash: "#club" },
  "fit-hanfu-tang":     { mode: "payment",      envKey: "STRIPE_PRICE_FIT_HANFU",      amountCents: 299,  name: "Imperial Tang Suit",                returnHash: "#club" },
  "fit-academy-blazer": { mode: "payment",      envKey: "STRIPE_PRICE_FIT_BLAZER",     amountCents: 299,  name: "Shanghai Prep Blazer",              returnHash: "#club" },
  "fit-shanghai-ceo":   { mode: "payment",      envKey: "STRIPE_PRICE_FIT_CEO",        amountCents: 299,  name: "Shanghai CEO Suit",                 returnHash: "#club" },
  "fit-imperial-hanfu": { mode: "payment",      envKey: "STRIPE_PRICE_FIT_IMPERIAL",   amountCents: 349,  name: "Forbidden City Hanfu",              returnHash: "#club" },
  "fit-crimson-pants":  { mode: "payment",      envKey: "STRIPE_PRICE_FIT_PANTS",      amountCents: 149,  name: "Crimson Tech Pants",                returnHash: "#club" },
  "fit-hanfu-trousers": { mode: "payment",      envKey: "STRIPE_PRICE_FIT_HTROUSERS",  amountCents: 199,  name: "Silk Hanfu Trousers",               returnHash: "#club" },
  "fit-cyber-cargo":    { mode: "payment",      envKey: "STRIPE_PRICE_FIT_CCARGO",     amountCents: 199,  name: "Cyber Neon Cargo",                  returnHash: "#club" },
  "fit-dragon-kicks":   { mode: "payment",      envKey: "STRIPE_PRICE_FIT_DKICKS",     amountCents: 149,  name: "Dragon Red High-Tops",              returnHash: "#club" },
  "fit-cyber-kicks":    { mode: "payment",      envKey: "STRIPE_PRICE_FIT_CKICKS",     amountCents: 149,  name: "Cyber Neon Kicks",                  returnHash: "#club" },
  "fit-silk-slippers":  { mode: "payment",      envKey: "STRIPE_PRICE_FIT_SLIPPERS",   amountCents: 199,  name: "Imperial Silk Slippers",            returnHash: "#club" },
  "gear-cyber-visor":   { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_VISOR",     amountCents: 199,  name: "Cyber Neon Visor (3D)",             returnHash: "#club" },
  "gear-bamboo-hat":    { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_BAMBOO",    amountCents: 199,  name: "Wuxia Bamboo Hat (3D)",             returnHash: "#club" },
  "gear-halo":          { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_HALO",      amountCents: 199,  name: "Glowing Angel Halo (3D)",           returnHash: "#club" },
  "gear-crown":         { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_CROWN",     amountCents: 249,  name: "Golden Star Crown (3D)",            returnHash: "#club" },
  "gear-cyber-wings":   { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_CWINGS",    amountCents: 299,  name: "Cyber Holo-Wings (3D)",             returnHash: "#club" },
  "gear-angel-wings":   { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_AWINGS",    amountCents: 299,  name: "Glowing Angel Wings (3D)",          returnHash: "#club" },
  "gear-phoenix-wings": { mode: "payment",      envKey: "STRIPE_PRICE_GEAR_PWINGS",    amountCents: 349,  name: "Golden Phoenix Wings (3D)",         returnHash: "#club" },
};

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return respond(405, { error: "Use POST." });

  const stripeSecret = Deno.env.get("STRIPE_SECRET_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const appBaseUrl = (Deno.env.get("APP_BASE_URL") || "https://aniraanira2007.github.io/ChineseGame/").replace(/\/$/, "");
  if (!stripeSecret || !supabaseUrl || !supabaseAnonKey) {
    return respond(503, { error: "Secure checkout is not configured. No payment was created." });
  }

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return respond(401, { error: "Sign in before opening checkout." });

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) return respond(401, { error: "Your session expired. Sign in again." });

  let payload: { product_key?: string };
  try { payload = await request.json(); }
  catch { return respond(400, { error: "A product selection is required." }); }

  const productKey = String(payload.product_key || "");
  const spec = PRODUCTS[productKey];
  if (!spec) {
    return respond(400, { error: "That item is not available for checkout yet." });
  }

  const priceId = Deno.env.get(spec.envKey);
  const fields = new URLSearchParams({
    mode: spec.mode,
    success_url: `${appBaseUrl}/?checkout=success&product=${encodeURIComponent(productKey)}${spec.returnHash}`,
    cancel_url: `${appBaseUrl}/?checkout=cancelled${spec.returnHash}`,
    client_reference_id: user.id,
    customer_email: user.email || "",
    "metadata[user_id]": user.id,
    "metadata[product_key]": productKey,
  });

  if (spec.mode === "subscription") {
    if (priceId) {
      fields.set("line_items[0][price]", priceId);
    } else {
      fields.set("line_items[0][price_data][currency]", "usd");
      fields.set("line_items[0][price_data][unit_amount]", String(spec.amountCents));
      fields.set("line_items[0][price_data][recurring][interval]", "month");
      fields.set("line_items[0][price_data][product_data][name]", spec.name);
    }
    fields.set("line_items[0][quantity]", "1");
    fields.set("subscription_data[metadata][user_id]", user.id);
    fields.set("subscription_data[metadata][product_key]", productKey);
  } else if (priceId) {
    fields.set("line_items[0][price]", priceId);
    fields.set("line_items[0][quantity]", "1");
  } else {
    // Dynamic one-time Stripe price_data fallback so A1-C2 checkout works immediately once STRIPE_SECRET_KEY is set!
    fields.set("line_items[0][price_data][currency]", "usd");
    fields.set("line_items[0][price_data][unit_amount]", String(spec.amountCents));
    fields.set("line_items[0][price_data][product_data][name]", spec.name);
    fields.set("line_items[0][quantity]", "1");
  }

  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${stripeSecret}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: fields,
    });
    const result = await response.json();
    if (!response.ok || typeof result.url !== "string") {
      console.error("Stripe checkout could not be created:", result.error?.type || response.status);
      return respond(502, { error: "Stripe could not start checkout. No payment was taken." });
    }
    return respond(200, { url: result.url });
  } catch (error) {
    console.error("Checkout request failed:", error);
    return respond(502, { error: "Secure checkout is temporarily unavailable. No payment was taken." });
  }
});
