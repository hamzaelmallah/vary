import { orderConfirmationEmail, sendEmail, shippedEmail } from "./email";
import { env } from "./env";
import type { OrderRecord } from "../../src/lib/orders-shared";
import { getAdminSupabase } from "./env";

export type { OrderRecord };

export async function getOrderById(id: string): Promise<OrderRecord | null> {
  const db = getAdminSupabase();
  if (!db) return null;
  const { data } = await db.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  return (data as OrderRecord) ?? null;
}

/** Send the confirmation email once per order. */
export async function sendOrderConfirmation(order: OrderRecord): Promise<void> {
  const db = getAdminSupabase();
  if (!db || order.confirmation_sent) return;
  const { subject, html } = orderConfirmationEmail({
    orderNumber: order.order_number,
    publicToken: order.public_token,
    locale: order.locale,
    currency: order.currency,
    fullName: order.full_name,
    email: order.email,
    method: order.payment_method,
    subtotal: Number(order.subtotal),
    shipping: Number(order.shipping),
    discount: Number(order.discount ?? 0),
    promoCode: order.promo_code,
    total: Number(order.total),
    lines: (order.order_items ?? []).map((i) => ({
      name: i.name,
      size: i.size,
      quantity: i.quantity,
      unitPrice: Number(i.unit_price),
      editionNumbers: i.edition_numbers,
    })),
  });
  const sent = await sendEmail({ to: order.email, subject, html });
  if (sent) await db.from("orders").update({ confirmation_sent: true }).eq("id", order.id);
}

export async function markOrderPaid(orderId: string, reference?: string): Promise<void> {
  const db = getAdminSupabase();
  if (!db || !orderId) return;
  const { data } = await db
    .from("orders")
    .update({ status: "paid", payment_reference: reference ?? null, paid_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("id");
  if (data?.length) {
    const order = await getOrderById(orderId);
    if (order) await sendOrderConfirmation(order);
    return;
  }
  // Paid after the order had already timed out (its stock was given back). Rare, but the
  // money is real: keep the order as paid and flag it so the owner checks stock or refunds.
  const { data: late } = await db
    .from("orders")
    .update({ status: "paid", payment_reference: reference ?? null, paid_at: new Date().toISOString(), notes: "PAID AFTER TIMEOUT: stock was released. Check stock, then fulfil or refund." })
    .eq("id", orderId)
    .eq("status", "cancelled")
    .eq("expired", true)
    .select("order_number");
  if (late?.length) {
    console.error("[orders] payment arrived after the order expired", orderId);
    const to = env().CONTACT_TO_EMAIL;
    if (to)
      await sendEmail({
        to,
        subject: `Action needed: ${late[0].order_number} was paid after it expired`,
        html: `<p>Order ${late[0].order_number} was paid after its 90-minute payment window, so its stock had already been released.</p><p>Open /admin/orders, check the pieces are still in stock, then fulfil it, or refund it in your payment dashboard.</p>`,
      });
    const order = await getOrderById(orderId);
    if (order) await sendOrderConfirmation(order);
  }
}

/** "Your order is on its way" (once per order). */
export async function sendShippedEmail(order: OrderRecord): Promise<boolean> {
  const db = getAdminSupabase();
  if (!db || order.shipped_email_sent) return false;
  const { subject, html } = shippedEmail({
    locale: order.locale,
    fullName: order.full_name,
    orderNumber: order.order_number,
    publicToken: order.public_token,
    trackingNumber: order.tracking_number,
    trackingUrl: order.tracking_url,
    method: order.payment_method,
    total: Number(order.total),
    currency: order.currency,
  });
  const sent = await sendEmail({ to: order.email, subject, html });
  if (sent) await db.from("orders").update({ shipped_email_sent: true }).eq("id", order.id);
  return sent;
}

/** Cancel an unpaid order and put its stock back. */
export async function cancelOrder(orderId: string): Promise<void> {
  const db = getAdminSupabase();
  if (!db || !orderId) return;
  const { data } = await db.from("orders").update({ status: "cancelled" }).eq("id", orderId).eq("status", "pending").select("id");
  if (data?.length) await db.rpc("release_order_stock", { p_order_id: orderId });
}
