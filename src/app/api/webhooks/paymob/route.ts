import { NextResponse } from "next/server";
import { cancelOrder, markOrderPaid } from "@/lib/orders";
import { paymobProvider } from "@/lib/payments/paymob";

/** Paymob "transaction processed" callback (HMAC-verified). */
export async function POST(req: Request) {
  try {
    const ev = await paymobProvider.parseWebhook!(req);
    if (ev.status === "paid") await markOrderPaid(ev.orderId, ev.reference);
    if (ev.status === "failed") await cancelOrder(ev.orderId);
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("[paymob webhook]", e);
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
}
