import type { Product } from "./types";

/** The text a product is found by, in both languages. Used by the header search and the Shop page, so both agree. */
export const searchText = (p: Product) =>
  `${p.name.en} ${p.name.ar} ${p.colour.name.en} ${p.colour.name.ar} ${p.category} ${p.category.replace(/-/g, " ")} ${p.collection}`.toLowerCase();
