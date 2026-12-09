import { z } from "zod";
import { env, getAdminSupabase, init, json, type Env } from "../_lib/env";
import { sendEmail } from "../_lib/email";

const Body = z.object({ id: z.uuid() });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * POST /api/notify {id}: emails the owner about a new contact message.
 * Safe to call from the browser: it only reads a message that is really in
 * the database, and each message is emailed at most once (the "notified" flag).
 */
export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  const parsed = Body.safeParse(await ctx.request.json().catch(() => null));
  if (!parsed.success) return json({ error: "validation" }, 400);
  const db = getAdminSupabase();
  const to = env().CONTACT_TO_EMAIL;
  if (!db || !to) return json({ skipped: true });
  // Claim the message first so two calls can never send twice.
  const { data } = await db
    .from("contact_messages")
    .update({ notified: true })
    .eq("id", parsed.data.id)
    .eq("notified", false)
    .select("name, email, order_number, message")
    .maybeSingle();
  if (!data) return json({ skipped: true });
  ctx.waitUntil(
    sendEmail({
      to,
      replyTo: data.email,
      subject: `VAYRO contact: ${data.name}${data.order_number ? ` (${data.order_number})` : ""}`,
      html: `<p><b>${esc(data.name)}</b> &lt;${esc(data.email)}&gt;</p><p>Order: ${esc(data.order_number || "-")}</p><p style="white-space:pre-wrap">${esc(data.message)}</p>`,
    }).then(() => undefined),
  );
  return json({ ok: true });
};
