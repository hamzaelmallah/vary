import "server-only";

import { orderConfirmationEmail, sendEmail } from "./email";
import { getAdminSupabase } from "./supabase/server";
import type { Currency, Locale } from "./types";

export const ORDER_STATUSES = ["pending", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderRecord {
  id: string;
  order_number: string;
  public_token: string;
  user_id: string | null;
  email: string;
  phone: string;
  full_name: string;
  region: string;
  currency: Currency;
  locale: Locale;
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  payment_provider: string;
  payment_method: string;
  payment_reference: string | null;
  shipping_address: Record<string, string>;
  confirmation_sent: boolean;
  created_at: string;
  order_items?: {
    product_id: string;
    product_slug: string;
    name: string;
    size: string;
    quantity: number;
    unit_price: number;
    image: string | null;
    edition_numbers: number[] | null;
  }[];
}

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
  }
}

/** Cancel an unpaid order and put its stock back. */
export async function cancelOrder(orderId: string): Promise<void> {
  const db = getAdminSupabase();
  if (!db || !orderId) return;
  const { data } = await db.from("orders").update({ status: "cancelled" }).eq("id", orderId).eq("status", "pending").select("id");
  if (data?.length) await db.rpc("release_order_stock", { p_order_id: orderId });
}
