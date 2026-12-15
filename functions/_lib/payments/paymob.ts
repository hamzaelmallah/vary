import { env as settings } from "../env";
import { PaymentNotConfiguredError, type PaymentProvider } from "./types";

/**
 * Paymob (Egypt, EGP) using the Intention API + Unified Checkout.
 * Docs: https://developers.paymob.com  — TODO(owner): confirm in Paymob test mode that the
 * transaction callback reaches /api/webhooks/paymob and marks the order paid.
 */
const base = () => (settings().PAYMOB_API_BASE ?? "https://accept.paymob.com").replace(/\/$/, "");
const toCents = (n: number) => Math.round(n * 100);

/**
 * Optional: more Paymob integrations shown on the same payment page, for example a
 * mobile-wallet or valU / installments integration. Set PAYMOB_EXTRA_INTEGRATION_IDS
 * to their ids, comma-separated. (Then set VITE_PAYMOB_WALLETS=1 so checkout says so.)
 */
function extraIntegrations(): number[] {
  return (settings().PAYMOB_EXTRA_INTEGRATION_IDS ?? "")
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

function keys() {
  const secret = settings().PAYMOB_SECRET_KEY;
  const publicKey = settings().PAYMOB_PUBLIC_KEY;
  const integrationId = settings().PAYMOB_CARD_INTEGRATION_ID;
  if (!secret || !publicKey || !integrationId) throw new PaymentNotConfiguredError("paymob");
  return { secret, publicKey, integrationId: Number(integrationId) };
}

/** Field order Paymob uses to compute the transaction HMAC. */
const HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order.id",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
];

function pick(obj: Record<string, unknown>, path: string): string {
  const v = path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
  return v === undefined || v === null ? "" : String(v);
}

async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export const paymobProvider: PaymentProvider = {
  id: "paymob",
  label: "Card (Paymob)",
  currencies: ["EGP"],
  methods: ["card"],
  isConfigured: () =>
    Boolean(
      settings().PAYMOB_SECRET_KEY &&
        settings().PAYMOB_PUBLIC_KEY &&
        settings().PAYMOB_CARD_INTEGRATION_ID &&
        settings().PAYMOB_HMAC_SECRET,
    ),

  async createPayment(order, urls) {
    const { secret, publicKey, integrationId } = keys();
    const [first, ...rest] = order.fullName.trim().split(/\s+/);
    const items = order.lines.map((l) => ({
      name: `${l.name} (${l.size})`.slice(0, 50),
      amount: toCents(l.unitPrice),
      quantity: l.quantity,
      description: l.size,
    }));
    if (order.shipping > 0) items.push({ name: "Shipping", amount: toCents(order.shipping), quantity: 1, description: "Shipping" });
    // Paymob wants the items to add up to the amount. With a promo code, send one line for the whole order.
    const lineItems = order.discount > 0 ? [{ name: `Order ${order.orderNumber}`, amount: toCents(order.total), quantity: 1, description: order.promoCode ?? "Discount" }] : items;

    const res = await fetch(`${base()}/v1/intention/`, {
      method: "POST",
      headers: { Authorization: `Token ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: toCents(order.total),
        currency: order.currency,
        payment_methods: [integrationId, ...extraIntegrations()],
        items: lineItems,
        billing_data: {
          first_name: first || "Customer",
          last_name: rest.join(" ") || "-",
          email: order.email,
          phone_number: order.phone,
          street: order.address.line1,
          city: order.address.city,
          state: order.address.area,
          country: order.address.country,
          apartment: "NA",
          building: "NA",
          floor: "NA",
        },
        special_reference: order.id,
        extras: { order_id: order.id, order_number: order.orderNumber },
        notification_url: urls.webhook,
        redirection_url: urls.success,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { client_secret?: string; id?: string; detail?: string };
    if (!res.ok || !data.client_secret) {
      throw new Error(`Paymob intention failed (${res.status}): ${JSON.stringify(data).slice(0, 300)}`);
    }
    const url = `${base()}/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`;
    return { kind: "redirect", url, reference: String(data.id ?? "") };
  },

  async parseWebhook(req) {
    const hmacSecret = settings().PAYMOB_HMAC_SECRET;
    if (!hmacSecret) throw new PaymentNotConfiguredError("paymob");
    const url = new URL(req.url);
    const received = url.searchParams.get("hmac") ?? "";
    const body = (await req.json()) as { type?: string; obj?: Record<string, unknown> };
    const obj = body.obj ?? {};
    if (body.type && body.type !== "TRANSACTION") return { orderId: "", status: "ignored" };

    const expected = await hmacSha512Hex(hmacSecret, HMAC_FIELDS.map((f) => pick(obj, f)).join(""));
    if (!received || !timingSafeEqual(expected, received.toLowerCase())) throw new Error("Invalid Paymob HMAC");

    const orderId =
      pick(obj, "order.merchant_order_id") ||
      pick(obj, "payment_key_claims.extra.order_id") ||
      pick(obj, "special_reference");
    const success = pick(obj, "success") === "true";
    const pending = pick(obj, "pending") === "true";
    if (pending) return { orderId, status: "ignored" };
    return { orderId, status: success ? "paid" : "failed", reference: pick(obj, "id") };
  },
};
