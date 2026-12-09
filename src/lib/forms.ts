import { getSupabase } from "@/lib/supabase.js";

export type SubmitState = "idle" | "sending" | "done" | "error" | "off" | "limited";

/**
 * Calls one of the public "submit_*" database functions (see supabase/schema.sql).
 * They check the input again, ignore bot submissions (honeypot) and rate-limit
 * per visitor, so the tables themselves stay closed to the public.
 */
export async function submitForm(
  fn: "submit_contact" | "join_newsletter" | "join_waitlist",
  args: Record<string, unknown>,
  onDone?: (data: unknown) => void,
): Promise<SubmitState> {
  const db = await getSupabase();
  if (!db) return "off";
  const { data, error } = await db.rpc(fn, args);
  if (!error) {
    onDone?.(data);
    return "done";
  }
  if (error.message?.includes("rate_limited")) return "limited";
  if (import.meta.env.DEV) console.warn(`[${fn}]`, error.message);
  return "error";
}
