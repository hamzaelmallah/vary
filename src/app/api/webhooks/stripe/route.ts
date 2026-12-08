import { NextResponse } from "next/server";
import { cancelOrder, markOrderPaid } from "@/lib/orders";
import { stripeProvider } from "@/lib/payments/stripe";

/** Stripe webhook. In the Stripe dashboard, send checkout.session.* events to /api/webhooks/stripe. */
export async function POST(req: Request) {
  try {
    const ev = await stripeProvider.parseWebhook!(req);
    if (ev.status === "paid") await markOrderPaid(ev.orderId, ev.reference);
    if (ev.status === "failed") await cancelOrder(ev.orderId);
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("[stripe webhook]", e);
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
}
