"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "./env";

let browser: SupabaseClient | null = null;

/** Browser client (uses the visitor's session). Returns null until Supabase is configured. */
export function getBrowserSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  browser ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return browser;
}
