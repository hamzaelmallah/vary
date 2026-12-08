import "server-only";

import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import * as seed from "../../data/products";
import { getAdminSupabase, getServerSupabase } from "./supabase/server";
import type { Catalog, Category, Collection, Currency, Drop, Fit, Product, Size } from "./types";

/* ---------- database row shapes (see supabase/schema.sql) ---------- */

export interface ProductRow {
  id: string;
  slug: string;
  collection_slug: string;
  category: Category;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  materials_en: string;
  materials_ar: string;
  colour_name_en: string;
  colour_name_ar: string;
  colour_hex: string;
  prices: Record<Currency, number>;
  images: { front: string; back?: string; details?: string[] };
  fit: Fit;
  drop_slug: string | null;
  edition_size: number | null;
  featured: boolean;
  look_group: string | null;
  sort: number;
  active: boolean;
  product_stock?: { size: Size; quantity: number }[];
}

export interface CollectionRow {
  slug: string;
  name_en: string;
  name_ar: string;
  tagline_en: string;
  tagline_ar: string;
  accent: string;
  tint: string;
  image: string;
  sort: number;
}

export interface DropRow {
  slug: string;
  number: number;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  collection_slug: string;
  release_at: string;
  early_access_hours: number;
  edition_size: number | null;
  image: string;
}

export function productFromRow(r: ProductRow): Product {
  const stock: Partial<Record<Size, number>> = {};
  for (const s of r.product_stock ?? []) stock[s.size] = s.quantity;
  return {
    id: r.id,
    slug: r.slug,
    collection: r.collection_slug,
    category: r.category,
    name: { en: r.name_en, ar: r.name_ar },
    description: { en: r.description_en, ar: r.description_ar },
    materials: { en: r.materials_en, ar: r.materials_ar },
    colour: { name: { en: r.colour_name_en, ar: r.colour_name_ar }, hex: r.colour_hex },
    prices: r.prices,
    images: { front: r.images.front, back: r.images.back, details: r.images.details ?? [] },
    stock,
    fit: r.fit,
    dropSlug: r.drop_slug,
    editionSize: r.edition_size,
    featured: r.featured,
    lookGroup: r.look_group,
    sort: r.sort,
    active: r.active,
  };
}

function collectionFromRow(r: CollectionRow): Collection {
  return {
    slug: r.slug,
    name: { en: r.name_en, ar: r.name_ar },
    tagline: { en: r.tagline_en, ar: r.tagline_ar },
    accent: r.accent,
    tint: r.tint,
    image: r.image,
    sort: r.sort,
  };
}

export function dropFromRow(r: DropRow): Drop {
  return {
    slug: r.slug,
    number: r.number,
    name: { en: r.name_en, ar: r.name_ar },
    description: { en: r.description_en, ar: r.description_ar },
    collection: r.collection_slug,
    releaseAt: r.release_at,
    earlyAccessHours: r.early_access_hours,
    editionSize: r.edition_size,
    image: r.image,
  };
}

const staticCatalog: Catalog = {
  products: seed.products,
  collections: seed.collections,
  drops: seed.drops,
  source: "static",
};

export async function loadCatalog(client: SupabaseClient | null, includeInactive = false): Promise<Catalog> {
  if (!client) return staticCatalog;
  let productQuery = client.from("products").select("*, product_stock(size, quantity)").order("sort");
  if (!includeInactive) productQuery = productQuery.eq("active", true);
  const [p, c, d] = await Promise.all([
    productQuery,
    client.from("collections").select("*").order("sort"),
    client.from("drops").select("*").order("release_at"),
  ]);
  if (p.error || c.error || d.error) {
    console.error("[catalog] Supabase read failed, using the static catalogue.", p.error ?? c.error ?? d.error);
    return staticCatalog;
  }
  return {
    products: (p.data as ProductRow[]).map(productFromRow),
    collections: (c.data as CollectionRow[]).map(collectionFromRow),
    drops: (d.data as DropRow[]).map(dropFromRow),
    source: "supabase",
  };
}

/** Public catalogue for rendering pages (memoised per request). */
export const getCatalog = cache(async (): Promise<Catalog> => loadCatalog(await getServerSupabase()));

/** Fresh catalogue read with the service role, for checkout and webhooks. */
export async function getCatalogForCheckout(): Promise<Catalog> {
  return loadCatalog(getAdminSupabase());
}

export async function getProduct(slug: string) {
  const c = await getCatalog();
  return c.products.find((p) => p.slug === slug) ?? null;
}

export function dropFor(catalog: Catalog, p: Product): Drop | undefined {
  return p.dropSlug ? catalog.drops.find((d) => d.slug === p.dropSlug) : undefined;
}

export function collectionFor(catalog: Catalog, slug: string): Collection | undefined {
  return catalog.collections.find((c) => c.slug === slug);
}
