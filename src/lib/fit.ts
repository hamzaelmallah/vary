import { BOTTOMS_CM, TOPS_CM } from "./size-guide";
import type { Category, Product, Size } from "./types";

/**
 * Fit Finder: suggests a size from height, weight and how the shopper likes
 * clothes to sit. It's an estimate built on the size chart in size-guide.ts,
 * so it gets better automatically when the real spec sheet goes in there.
 */
export interface FitProfile {
  heightCm: number;
  weightKg: number;
  build: "slim" | "average" | "broad";
  pref: "snug" | "regular" | "roomy";
}

export interface FitResult {
  size: Size;
  /** The next size up when the shopper is right between two sizes. */
  alt?: Size;
}

const BOTTOM_CATEGORIES: Category[] = ["pants", "shorts"];
const BUILD_CHEST = { slim: -3, average: 0, broad: 5 } as const;
const BUILD_WAIST = { slim: -3, average: 0, broad: 3 } as const;
/** How much room (cm) the garment should have over the body. */
const EASE_TOP = { snug: 4, regular: 9, roomy: 15 } as const;
const EASE_BOTTOM = { snug: -4, regular: -1, roomy: 3 } as const; // waistbands stretch

export function validProfile(p: Partial<FitProfile> | null | undefined): p is FitProfile {
  return !!p && Number(p.heightCm) >= 140 && Number(p.heightCm) <= 215 && Number(p.weightKg) >= 35 && Number(p.weightKg) <= 180 && !!p.build && !!p.pref;
}

export function recommendSize(product: Pick<Product, "category" | "fit">, profile: FitProfile, available: Size[]): FitResult | null {
  if (product.fit === "one-size") return null;
  const { heightCm: h, weightKg: w, build, pref } = profile;
  const bottoms = BOTTOM_CATEGORIES.includes(product.category);
  // Rough body measurements from height + weight (adult averages).
  const body = bottoms ? 0.5 * w + 42 + (h - 175) * 0.05 + BUILD_WAIST[build] : 0.5 * w + 60 + (h - 175) * 0.12 + BUILD_CHEST[build];
  const need = body + (bottoms ? EASE_BOTTOM[pref] : EASE_TOP[pref]);
  const chart = bottoms ? BOTTOMS_CM.map((r) => ({ size: r.size as Size, cm: r.waist })) : TOPS_CM.map((r) => ({ size: r.size as Size, cm: r.chest }));
  const rows = chart.filter((r) => available.includes(r.size));
  if (!rows.length) return null;
  // Oversized pieces are cut roomy already: a "regular" preference needs no extra.
  const target = product.fit === "oversized" && !bottoms ? need - 4 : need;
  const i = rows.findIndex((r) => r.cm >= target);
  if (i === -1) return { size: rows[rows.length - 1].size };
  const pick = rows[i];
  const between = pick.cm - target < 1.5 && i + 1 < rows.length;
  return { size: pick.size, alt: between ? rows[i + 1].size : undefined };
}

const KEY = "vayro_fit";
export function loadFitProfile(): FitProfile | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return validProfile(p) ? p : null;
  } catch {
    return null;
  }
}
export function saveFitProfile(p: FitProfile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event("vayro-fit"));
}
