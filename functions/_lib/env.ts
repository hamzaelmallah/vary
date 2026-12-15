import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Settings for the Cloudflare Functions. Set them in Cloudflare →
 * your Pages project → Settings → Variables and Secrets (mark keys as "Secret").
 * They are never sent to the browser.
 */
export interface Env {
  VITE_SUPABASE_URL?: string;
  /** Supabase → Project Settings → API Keys → secret / service_role. SERVER ONLY. */
  SUPABASE_SERVICE_ROLE_KEY?: string;
  VITE_SITE_URL?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  PAYMOB_API_BASE?: string;
  PAYMOB_SECRET_KEY?: string;
  PAYMOB_PUBLIC_KEY?: string;
  PAYMOB_CARD_INTEGRATION_ID?: string;
  PAYMOB_HMAC_SECRET?: string;
  /** Optional: extra Paymob integration ids (wallets, installments), comma-separated. */
  PAYMOB_EXTRA_INTEGRATION_IDS?: string;
  /** Random string the scheduled job (/api/cron) must send. Without it, /api/cron is switched off. */
  CRON_SECRET?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  CONTACT_TO_EMAIL?: string;
  INSTAGRAM_ACCESS_TOKEN?: string;
  /** Random string shared with the Supabase webhook that emails you new contact messages. */
  NOTIFY_SECRET?: string;
}

// Cloudflare gives every request the same env object, so keeping it here is safe.
let current: Env = {};
let origin = "";

/** Call first thing in every Function. */
export function init(ctx: { env: Env; request: Request }) {
  current = ctx.env;
  origin = (ctx.env.VITE_SITE_URL || new URL(ctx.request.url).origin).replace(/\/$/, "");
}

export const env = () => current;

export function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}

let admin: SupabaseClient | null = null;
/** Supabase with the service-role key: bypasses Row Level Security, so only use it in Functions. */
export function getAdminSupabase(): SupabaseClient | null {
  const { VITE_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = current;
  if (!url || !key) return null;
  admin ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** Who is calling? Reads the "Authorization: Bearer <token>" the site sends for signed-in shoppers. */
export async function getViewer(req: Request): Promise<{ id: string | null; isMember: boolean }> {
  const token = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "")?.[1];
  const db = getAdminSupabase();
  if (!token || !db) return { id: null, isMember: false };
  const { data } = await db.auth.getUser(token);
  if (!data.user) return { id: null, isMember: false };
  const { data: p } = await db.from("profiles").select("early_access").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, isMember: Boolean(p?.early_access) };
}

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
