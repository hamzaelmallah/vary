import Stripe from "stripe";
import { absoluteUrl, env } from "../env";
import { PaymentNotConfiguredError, type PaymentProvider } from "./types";

let client: Stripe | null = null;
function stripe(): Stripe {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new PaymentNotConfiguredError("stripe");
  // Fetch-based HTTP client so this also runs on Cloudflare Workers.
  client ??= new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
  return client;
}

const toCents = (n: number) => Math.round(n * 100);

/** Stripe Checkout for USD card payments. */
export const stripeProvider: PaymentProvider = {
  id: "stripe",
  label: "Card (Stripe)",
  currencies: ["USD"],
  methods: ["card"],
  isConfigured: () => Boolean(env().STRIPE_SECRET_KEY && env().STRIPE_WEBHOOK_SECRET),

  async createPayment(order, urls) {
    const currency = order.currency.toLowerCase();
    // A one-off Stripe coupon carries the promo-code discount, so Stripe charges exactly our total.
    const discounts =
      order.discount > 0
        ? [{ coupon: (await stripe().coupons.create({ amount_off: toCents(order.discount), currency, duration: "once", name: order.promoCode ?? "Discount", max_redemptions: 1 })).id }]
        : undefined;
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer_email: order.email,
      client_reference_id: order.id,
      metadata: { order_id: order.id, order_number: order.orderNumber },
      payment_intent_data: { metadata: { order_id: order.id } },
      locale: order.locale === "ar" ? "auto" : "en",
      line_items: order.lines.map((l) => ({
        quantity: l.quantity,
        price_data: {
          currency,
          unit_amount: toCents(l.unitPrice),
          product_data: {
            name: `${l.name} (${l.size})`,
            ...(l.image ? { images: [absoluteUrl(l.image)] } : {}),
          },
        },
      })),
      shipping_options: [
        {
          shipping_rate_data: {
            display_name: "Standard shipping",
            type: "fixed_amount",
            fixed_amount: { amount: toCents(order.shipping), currency },
          },
        },
      ],
      ...(discounts ? { discounts } : {}),
      success_url: urls.success,
      cancel_url: urls.cancel,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // stock is held for one hour
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { kind: "redirect", url: session.url, reference: session.id };
  },

  async parseWebhook(req) {
    const secret = env().STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new PaymentNotConfiguredError("stripe");
    const sig = req.headers.get("stripe-signature") ?? "";
    const body = await req.text();
    const event = await stripe().webhooks.constructEventAsync(
      body,
      sig,
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const s = event.data.object as Stripe.Checkout.Session;
      const orderId = s.metadata?.order_id ?? s.client_reference_id ?? "";
      if (s.payment_status === "paid") return { orderId, status: "paid", reference: s.id };
      return { orderId, status: "ignored" };
    }
    if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
      const s = event.data.object as Stripe.Checkout.Session;
      return { orderId: s.metadata?.order_id ?? s.client_reference_id ?? "", status: "failed", reference: s.id };
    }
    return { orderId: "", status: "ignored" };
  },
};
