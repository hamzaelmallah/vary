/**
 * The ONE Supabase client for the browser.
 *
 * Reads two public values from the environment (see .env.example):
 *   VITE_SUPABASE_URL       Project Settings → API → Project URL
 *   VITE_SUPABASE_ANON_KEY  Project Settings → API → anon / publishable key
 *
 * The anon key is safe in the browser: Row Level Security in
 * supabase/schema.sql decides what it may read or write.
 * NEVER put the service_role / secret key here.
 *
 * The library (~50 KB) is loaded on demand, so pages stay fast for
 * visitors who never log in or submit a form.
 */

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** True when both keys are set. Without them the site runs in preview mode. */
export const supabaseConfigured = Boolean(url && anonKey);

/** @type {Promise<import("@supabase/supabase-js").SupabaseClient> | null} */
let clientPromise = null;

/**
 * Get the shared Supabase client, or null when the keys are missing.
 * @returns {Promise<import("@supabase/supabase-js").SupabaseClient | null>}
 */
export function getSupabase() {
  if (!supabaseConfigured || typeof window === "undefined") return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(url, anonKey, {
        auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      }),
    );
  }
  return clientPromise;
}
