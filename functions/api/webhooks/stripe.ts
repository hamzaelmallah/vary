import { init, json, type Env } from "../../_lib/env";
import { cancelOrder, markOrderPaid } from "../../_lib/orders";
import { stripeProvider } from "../../_lib/payments/stripe";

/** Stripe payment webhook (signature-verified). Point Stripe at https://YOUR-SITE/api/webhooks/stripe. */
export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  try {
    const ev = await stripeProvider.parseWebhook!(ctx.request);
    if (ev.status === "paid") await markOrderPaid(ev.orderId, ev.reference);
    if (ev.status === "failed") await cancelOrder(ev.orderId);
    return json({ received: true });
  } catch (e) {
    console.error("[stripe webhook]", e);
    return json({ error: "invalid" }, 400);
  }
};
