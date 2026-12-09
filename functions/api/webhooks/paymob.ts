import { init, json, type Env } from "../../_lib/env";
import { cancelOrder, markOrderPaid } from "../../_lib/orders";
import { paymobProvider } from "../../_lib/payments/paymob";

/** Paymob payment webhook (signature-verified). Point Paymob at https://YOUR-SITE/api/webhooks/paymob. */
export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  try {
    const ev = await paymobProvider.parseWebhook!(ctx.request);
    if (ev.status === "paid") await markOrderPaid(ev.orderId, ev.reference);
    if (ev.status === "failed") await cancelOrder(ev.orderId);
    return json({ received: true });
  } catch (e) {
    console.error("[paymob webhook]", e);
    return json({ error: "invalid" }, 400);
  }
};
