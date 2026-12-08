import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "./env";

/** Server client acting as the signed-in visitor (Row Level Security applies). */
export async function getServerSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Service-role client. Bypasses Row Level Security, so only use it in server code
 * for trusted work (creating orders, webhooks). Never import it into a client component.
 */
export function getAdminSupabase(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseConfigured || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface Viewer {
  user: User | null;
  isMember: boolean;
  isAdmin: boolean;
  fullName: string | null;
}

/** The signed-in visitor and their profile flags (memoised per request). */
export const getViewer = cache(async (): Promise<Viewer> => {
  const none: Viewer = { user: null, isMember: false, isAdmin: false, fullName: null };
  const supabase = await getServerSupabase();
  if (!supabase) return none;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return none;
  const { data: profile } = await supabase
    .from("profiles")
    .select("early_access, is_admin, full_name")
    .eq("id", data.user.id)
    .maybeSingle();
  return {
    user: data.user,
    isMember: Boolean(profile?.early_access),
    isAdmin: Boolean(profile?.is_admin),
    fullName: profile?.full_name ?? null,
  };
});
