import { createClient } from "@supabase/supabase-js";

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

// A single client keeps account sign-in and the store on the same persistent
// Supabase session so players sign in ONCE and stay logged in automatically.
export const supabaseClient = projectUrl && publicKey
  ? createClient(projectUrl, publicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// PayPal checkout Edge Functions are live on Supabase; enable checkout whenever Supabase is connected.
export const paymentsEnabled = Boolean(supabaseClient);
