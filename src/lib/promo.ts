import type { Currency } from "./types";

/** A promo code as check_promo() returns it (and as the server reads it from promo_codes). */
export interface Promo {
  code: string;
  kind: "percent" | "amount" | "free_shipping";
  percent?: number | null;
  /** kind = amount: the amount off, in the order's currency. */
  amount?: number | null;
  /** Minimum subtotal in the order's currency, if any. */
  minimum?: number | null;
}

const round = (n: number, currency: Currency) => (currency === "EGP" ? Math.round(n) : Math.round(n * 100) / 100);

/**
 * What a code takes off. Used by the checkout page (to show it) and by
 * /api/checkout (to charge it), so both always agree.
 */
export function applyPromo(promo: Promo | null, currency: Currency, subtotal: number, shipping: number): { discount: number; shipping: number } {
  if (!promo || (promo.minimum != null && subtotal < promo.minimum)) return { discount: 0, shipping };
  if (promo.kind === "free_shipping") return { discount: 0, shipping: 0 };
  const off = promo.kind === "percent" ? (subtotal * (promo.percent ?? 0)) / 100 : (promo.amount ?? 0);
  return { discount: Math.min(subtotal, Math.max(0, round(off, currency))), shipping };
}

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");
