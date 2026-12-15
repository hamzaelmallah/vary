import type { RegionCode } from "./types";

/** Digits only, keeping a leading +. */
export const cleanPhone = (v: string) => v.trim().replace(/(?!^\+)[^\d]/g, "");

/**
 * Egypt: mobile numbers (010/011/012/015 + 8 digits), with or without +20 / 0020.
 * USA: 10 digits, with or without +1. Couriers call these numbers, so they must be real.
 */
export function validPhone(region: RegionCode, v: string): boolean {
  const p = cleanPhone(v).replace(/^\+/, "").replace(/^00/, "");
  if (region === "EG") return /^(20)?0?1[0125]\d{8}$/.test(p);
  return /^1?\d{10}$/.test(p);
}

/** International form for WhatsApp links: 01001234567 → 201001234567. */
export function waNumber(v: string, region: RegionCode | string = "EG"): string {
  const p = cleanPhone(v).replace(/^\+/, "").replace(/^00/, "");
  if (region === "EG" && /^01\d{9}$/.test(p)) return `2${p}`;
  if (region === "US" && /^\d{10}$/.test(p)) return `1${p}`;
  return p;
}
