import { z } from "zod";
import { getAdminSupabase, getViewer, init, json, type Env } from "../_lib/env";
import { getOrderById, sendShippedEmail } from "../_lib/orders";

const Body = z.object({ id: z.uuid() });

/**
 * POST /api/order-shipped {id}: the admin marked an order as shipped; email the customer now.
 * Only admins (checked from their session). Each order gets this email once; the scheduled
 * job (/api/cron) sends any that were missed.
 */
export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  const parsed = Body.safeParse(await ctx.request.json().catch(() => null));
  if (!parsed.success) return json({ error: "validation" }, 400);
  const db = getAdminSupabase();
  const viewer = await getViewer(ctx.request);
  if (!db || !viewer.id) return json({ error: "unauthorized" }, 401);
  const { data: me } = await db.from("profiles").select("is_admin").eq("id", viewer.id).maybeSingle();
  if (!me?.is_admin) return json({ error: "unauthorized" }, 403);
  const order = await getOrderById(parsed.data.id);
  if (!order || order.status !== "shipped") return json({ sent: false });
  return json({ sent: await sendShippedEmail(order) });
};
