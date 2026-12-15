import type { Currency, Locale, Localized } from "./types";

/**
 * "EGP 2,100" / "$55" in English; "٢٬١٠٠ ج.م." / "٥٥ $" in Arabic, so Arabic prices
 * never mix Latin letters with Arabic digits.
 */
export function formatPrice(amount: number, currency: Currency, locale: Locale): string {
  const digits = Number.isInteger(amount) ? 0 : 2;
  if (locale === "ar") {
    // Built by hand: browsers and Node disagree on Arabic currency symbols, and the
    // prerendered HTML must match what the browser renders.
    const n = new Intl.NumberFormat("ar-EG", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
    return `${n}\u00a0${currency === "EGP" ? "ج.م." : "$"}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: currency === "EGP" ? "code" : "symbol",
    maximumFractionDigits: digits,
  }).format(amount);
}

export function formatNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US").format(n);
}

export function formatDate(iso: string, locale: Locale, withTime = false): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Cairo", timeZoneName: "short" } : {}),
  }).format(new Date(iso));
}

export function t(value: Localized, locale: Locale): string {
  return value[locale] || value.en;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** Spread a label out with spaces, e.g. "TRAINING" → "T R A I N I N G". Latin only. */
export function spaced(label: string): string {
  return label.toUpperCase().split("").join(" ");
}

/** Lighten an accent colour so small text on the dark background keeps AA contrast. */
export function accentText(hex: string): string {
  return `color-mix(in srgb, ${hex} 65%, #EDEDED)`;
}
