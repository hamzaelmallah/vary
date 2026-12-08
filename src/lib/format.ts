import type { Currency, Locale, Localized } from "./types";

export function formatPrice(amount: number, currency: Currency, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: currency === "EGP" ? "code" : "symbol",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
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
