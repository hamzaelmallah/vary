/**
 * Writes supabase/seed.sql from data/products.ts.
 * Run with:  npm run seed:sql
 */
import { writeFileSync } from "node:fs";
import { collections, drops, products } from "../data/products.ts";

const q = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};
const row = (vals: unknown[]) => `  (${vals.map(q).join(", ")})`;

const out: string[] = [
  "-- ============================================================================",
  "-- VAYRO seed data — generated from data/products.ts by `npm run seed:sql`.",
  "-- TODO(owner): prices, stock, edition sizes and drop dates are placeholders.",
  "-- Run after schema.sql (Supabase → SQL Editor). Re-running replaces the catalogue.",
  "-- ============================================================================",
  "",
  "begin;",
  "delete from public.product_stock;",
  "delete from public.products;",
  "delete from public.drops;",
  "delete from public.collections;",
  "",
  "insert into public.collections (slug, name_en, name_ar, tagline_en, tagline_ar, accent, tint, image, sort) values",
  collections.map((c) => row([c.slug, c.name.en, c.name.ar, c.tagline.en, c.tagline.ar, c.accent, c.tint, c.image, c.sort])).join(",\n") + ";",
  "",
  "insert into public.drops (slug, number, name_en, name_ar, description_en, description_ar, collection_slug, release_at, early_access_hours, edition_size, image) values",
  drops
    .map((d) => row([d.slug, d.number, d.name.en, d.name.ar, d.description.en, d.description.ar, d.collection, d.releaseAt, d.earlyAccessHours, d.editionSize ?? null, d.image]))
    .join(",\n") + ";",
  "",
  "insert into public.products (id, slug, collection_slug, category, name_en, name_ar, description_en, description_ar, materials_en, materials_ar, colour_name_en, colour_name_ar, colour_hex, prices, images, fit, drop_slug, edition_size, editions_claimed, featured, look_group, sort, active) values",
  products
    .map((p) => {
      const total = Object.values(p.stock).reduce((a, b) => a + (b ?? 0), 0);
      // For numbered editions, pieces already sold = edition size - stock left.
      const claimed = p.editionSize ? Math.max(0, p.editionSize - total) : 0;
      return row([
        p.id, p.slug, p.collection, p.category, p.name.en, p.name.ar, p.description.en, p.description.ar,
        p.materials.en, p.materials.ar, p.colour.name.en, p.colour.name.ar, p.colour.hex, p.prices, p.images,
        p.fit, p.dropSlug ?? null, p.editionSize ?? null, claimed, Boolean(p.featured), p.lookGroup ?? null, p.sort, p.active,
      ]);
    })
    .join(",\n") + ";",
  "",
  "insert into public.product_stock (product_id, size, quantity) values",
  products.flatMap((p) => Object.entries(p.stock).map(([size, qty]) => row([p.id, size, qty ?? 0]))).join(",\n") + ";",
  "",
  "commit;",
  "",
];

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out.join("\n"));
console.log(`Wrote supabase/seed.sql (${products.length} products, ${drops.length} drops, ${collections.length} collections).`);
