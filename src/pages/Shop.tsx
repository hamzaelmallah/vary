import { useSearchParams } from "react-router";
import { usePrefs } from "@/components/layout/Preferences";
import { StoreNotice } from "@/components/layout/StoreNotice";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilters, SortSelect, type FilterOptions } from "@/components/shop/ShopFilters";
import { useLocale, useTranslations } from "@/i18n";
import { t as tr } from "@/lib/format";
import { Seo } from "@/lib/head";
import { isSoldOut, sizesOf } from "@/lib/stock";
import { useCatalog, useMounted } from "@/lib/store-data";
import { CATEGORIES, SIZES } from "@/lib/types";

const colourKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function ShopPage() {
  const t = useTranslations("shop");
  const tm = useTranslations("meta");
  const locale = useLocale();
  const { currency } = usePrefs();
  const catalog = useCatalog();
  const [sp] = useSearchParams();
  // The prerendered page shows everything; filters from the URL apply once the page is interactive.
  const mounted = useMounted();
  const get = (k: string) => (mounted ? (sp.get(k) ?? undefined) : undefined);
  const list = (k: string) => (get(k) ?? "").split(",").filter(Boolean);
  const q = (get("q") ?? "").trim().toLowerCase();

  const all = catalog.products;
  const maxPrice = Math.max(0, ...all.map((p) => p.prices[currency] ?? 0));
  const collection = get("collection");
  const cats = list("category");
  const sizes = list("size");
  const colours = list("colour");
  const max = Number(get("max") ?? maxPrice);
  const stockOnly = get("stock") === "1";
  const sort = get("sort") ?? "featured";

  const products = all
    .filter(
      (p) =>
        (!collection || p.collection === collection) &&
        (!cats.length || cats.includes(p.category)) &&
        (!sizes.length || sizes.some((s) => (p.stock[s as keyof typeof p.stock] ?? 0) > 0)) &&
        (!colours.length || colours.includes(colourKey(p.colour.name.en))) &&
        (p.prices[currency] ?? 0) <= max &&
        (!stockOnly || !isSoldOut(p)) &&
        (!q || `${p.name.en} ${p.name.ar} ${p.colour.name.en} ${p.category} ${p.collection}`.toLowerCase().includes(q)),
    )
    .sort((a, b) => {
      if (sort === "price-asc") return a.prices[currency] - b.prices[currency];
      if (sort === "price-desc") return b.prices[currency] - a.prices[currency];
      if (sort === "new") return b.sort - a.sort;
      // featured: in-stock first, then featured, then catalogue order
      return Number(isSoldOut(a)) - Number(isSoldOut(b)) || Number(!!b.featured) - Number(!!a.featured) || a.sort - b.sort;
    });

  const colourMap = new Map<string, FilterOptions["colours"][number]>();
  all.forEach((p) => colourMap.set(colourKey(p.colour.name.en), { value: colourKey(p.colour.name.en), label: tr(p.colour.name, locale), hex: p.colour.hex }));
  const sizeSet = new Set(all.flatMap(sizesOf));
  const options: FilterOptions = {
    collections: catalog.collections.map((c) => ({ value: c.slug, label: tr(c.name, locale) })),
    categories: CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`), count: all.filter((p) => p.category === c).length })),
    sizes: [...SIZES.filter((s) => sizeSet.has(s)), ...(sizeSet.has("OS") ? ["OS"] : [])],
    colours: [...colourMap.values()],
    maxPrice,
    currency,
    locale,
    total: products.length,
  };
  const active = catalog.collections.find((c) => c.slug === collection);

  return (
    <div className="pt-16">
      <Seo
        title={tm("shop")}
        description={tm("shopDescription")}
        path="/shop"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: all.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name.en, url: `/${locale}/product/${p.slug}` })),
          },
        ]}
      />
      <StoreNotice source={catalog.source} />
      <section className="relative mx-auto max-w-[1600px] px-4 pt-16 pb-10 sm:px-8">
        {active && <div className="pointer-events-none absolute inset-0 -z-10 opacity-30" style={{ background: `radial-gradient(ellipse 60% 100% at 20% 0%, ${active.accent}40, transparent 70%)` }} />}
        <p className="label">{active ? tr(active.tagline, locale) : "VAYRO"}</p>
        <h1 className="display mt-3 text-3xl sm:text-5xl">{active ? tr(active.name, locale) : q ? t("searchTitle", { q }) : t("title")}</h1>
      </section>
      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 sm:px-8 lg:grid-cols-[260px_1fr]">
        <ShopFilters o={options} />
        <div>
          <h2 className="sr-only">{t("results", { count: products.length })}</h2>
          <div className="mb-8 hidden items-center justify-between lg:flex">
            <p className="text-sm text-mute" aria-live="polite">{t("results", { count: products.length })}</p>
            <SortSelect />
          </div>
          <p className="mb-6 text-sm text-mute lg:hidden" aria-live="polite">{t("results", { count: products.length })}</p>
          {products.length === 0 ? (
            <p className="py-24 text-center text-mute">{t("empty")}</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 md:grid-cols-3">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} locale={locale} priority={i < 2} sizes="(min-width:1024px) 22vw, (min-width:768px) 33vw, 50vw" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
