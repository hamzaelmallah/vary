import type { Drop, Product, Size } from "./types";
import { SIZES } from "./types";

/** At or below this many units in a size, show "Only N left". */
export const LOW_STOCK_THRESHOLD = 5;

/**
 * Numbered (limited edition) pieces: at most this many of one product per order,
 * so one buyer (or a bot) can't take a whole drop. Checked again by /api/checkout.
 */
export const EDITION_LIMIT_PER_ORDER = 2;

/** Most of this product and size one order may hold. */
export function maxPerOrder(p: Product, size: Size): number {
  const inStock = p.stock[size] ?? 0;
  return p.editionSize ? Math.min(inStock, EDITION_LIMIT_PER_ORDER) : inStock;
}

export function sizesOf(p: Product): Size[] {
  if (p.fit === "one-size") return ["OS"];
  return SIZES.filter((s) => s in p.stock);
}

export function totalStock(p: Product): number {
  return Object.values(p.stock).reduce((a, b) => a + (b ?? 0), 0);
}

export function isSoldOut(p: Product): boolean {
  return totalStock(p) <= 0;
}

export type DropPhase = "upcoming" | "early-access" | "live" | "sold-out";

export function dropPhase(drop: Drop, products: Product[], now = Date.now()): DropPhase {
  const release = new Date(drop.releaseAt).getTime();
  const early = release - drop.earlyAccessHours * 3600_000;
  const items = products.filter((p) => p.dropSlug === drop.slug);
  if (now >= early && items.length > 0 && items.every(isSoldOut)) return "sold-out";
  if (now < early) return "upcoming";
  if (now < release) return "early-access";
  return "live";
}

export function earlyAccessStart(drop: Drop): string {
  return new Date(new Date(drop.releaseAt).getTime() - drop.earlyAccessHours * 3600_000).toISOString();
}

/**
 * Can this visitor buy the product right now?
 * Members (early-access flag) can buy during the early-access window.
 */
export function purchasable(p: Product, drop: Drop | undefined, isMember: boolean, now = Date.now()): boolean {
  if (!p.active) return false;
  if (!drop) return true;
  const release = new Date(drop.releaseAt).getTime();
  if (now >= release) return true;
  const early = release - drop.earlyAccessHours * 3600_000;
  return isMember && now >= early;
}
