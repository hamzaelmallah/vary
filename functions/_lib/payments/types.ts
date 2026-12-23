import type { Currency, Locale } from "../../../src/lib/types";

export type PaymentMethod = "card" | "cod";

export interface OrderForPayment {
  id: string;
  orderNumber: string;
  publicToken: string;
  currency: Currency;
  locale: Locale;
  subtotal: number;
  shipping: number;
  /** Promo-code discount, already taken off total. */
  discount: number;
  promoCode?: string;
  total: number;
  email: string;
  phone: string;
  fullName: string;
  address: { line1: string; city: string; area: string; country: string; postalCode?: string };
  lines: { name: string; size: string; quantity: number; unitPrice: number; image?: string }[];
}

export interface PaymentUrls {
  /** Where the customer lands after paying (or after placing a COD order). */
  success: string;
  /** Where the customer lands if they cancel. */
  cancel: string;
  /** Webhook endpoint the provider calls. */
  webhook: string;
}

export type CreatePaymentResult =
  | { kind: "redirect"; url: string; reference: string }
  /** Nothing to pay online (cash on delivery): the order is placed. */
  | { kind: "placed" };

/** Result of verifying a provider callback. */
export interface PaymentEvent {
  orderId: string;
  status: "paid" | "failed" | "ignored";
  reference?: string;
}

/**
 * Every payment provider implements this. To swap or add one, write a new file
 * that exports a PaymentProvider and register it in ./index.ts.
 */
export interface PaymentProvider {
  id: "stripe" | "paymob" | "cod";
  label: string;
  currencies: Currency[];
  methods: PaymentMethod[];
  /** False when its keys are missing from the environment. */
  isConfigured(): boolean;
  createPayment(order: OrderForPayment, urls: PaymentUrls): Promise<CreatePaymentResult>;
  /** Verify and parse a webhook request. Throws on an invalid signature. */
  parseWebhook?(req: Request): Promise<PaymentEvent>;
}

export class PaymentNotConfiguredError extends Error {
  constructor(public provider: string) {
    super(`Payment provider "${provider}" is not configured. Add its keys to .env.local.`);
  }
}
