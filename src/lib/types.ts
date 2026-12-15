export type Locale = "en" | "ar";
export type Localized = { en: string; ar: string };

export type Currency = "EGP" | "USD";
export type RegionCode = "EG" | "US";

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type ApparelSize = (typeof SIZES)[number];
/** "OS" = one size (caps, beanies, bags, scarves). */
export type Size = ApparelSize | "OS";

export const CATEGORIES = [
  "tees",
  "training-shirts",
  "hoodies",
  "jackets",
  "pants",
  "shorts",
  "caps",
  "beanies",
  "bags",
  "scarves",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type Fit = "oversized" | "regular" | "one-size";

export interface ProductImages {
  front: string;
  back?: string;
  /** Close-ups and alternate angles, shown in the gallery and zoom. */
  details: string[];
}

export interface Product {
  id: string;
  slug: string;
  collection: string;
  category: Category;
  name: Localized;
  description: Localized;
  materials: Localized;
  colour: { name: Localized; hex: string };
  /** One price per currency. No live conversion: set every currency by hand. */
  prices: Record<Currency, number>;
  images: ProductImages;
  /** Units left per size. A size missing from this map is not made. */
  stock: Partial<Record<Size, number>>;
  fit: Fit;
  dropSlug?: string | null;
  /** Numbered limited edition: total pieces made ("1 of 150"). */
  editionSize?: number | null;
  featured?: boolean;
  /** Products that share a lookGroup are shown together in "Complete the look". */
  lookGroup?: string | null;
  sort: number;
  active: boolean;
  /** Approved reviews: average stars and how many. Absent until the first approved review. */
  rating?: { average: number; count: number } | null;
}

export interface Collection {
  slug: string;
  name: Localized;
  tagline: Localized;
  /** Main accent colour (lines, glow). */
  accent: string;
  /** Background tint used by the collections scroller. */
  tint: string;
  image: string;
  sort: number;
}

export interface Drop {
  slug: string;
  number: number;
  name: Localized;
  description: Localized;
  collection: string;
  /** ISO date-time of public release. */
  releaseAt: string;
  /** Members can buy this many hours before releaseAt. */
  earlyAccessHours: number;
  editionSize?: number | null;
  image: string;
}

export interface Catalog {
  products: Product[];
  collections: Collection[];
  drops: Drop[];
  source: "supabase" | "static";
}
