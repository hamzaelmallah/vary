import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilters, SortSelect, type FilterOptions } from "@/components/shop/ShopFilters";
import { StoreNotice } from "@/components/layout/StoreNotice";
import { getCatalog } from "@/lib/catalog";
import { t as tr } from "@/lib/format";
import { getCurrency } from "@/lib/preferences";
import { alternates } from "@/lib/seo";
import { isSoldOut, sizesOf } from "@/lib/stock";
import { CATEGORIES, SIZES, type Locale } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("shop"), description: t("shopDescription"), alternates: alternates(locale, "/shop") };
}

const colourKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default async function ShopPage({ params, searchParams }: PageProps<"/[locale]/shop">) {
  const { locale: l } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const list = (k: string) => (get(k) ?? "").split(",").filter(Boolean);

  const [t, catalog, currency] = await Promise.all([getTranslations("shop"), getCatalog(), getCurrency()]);
  const all = catalog.products;
  const maxPrice = Math.max(...all.map((p) => p.prices[currency] ?? 0));

  const collection = get("collection");
  const cats = list("category");
  const sizes = list("size");
  const colours = list("colour");
  const max = Number(get("max") ?? maxPrice);
  const stockOnly = get("stock") === "1";
  const sort = get("sort") ?? "featured";

  let products = all.filter(
    (p) =>
      (!collection || p.collection === collection) &&
      (!cats.length || cats.includes(p.category)) &&
      (!sizes.length || sizes.some((s) => (p.stock[s as keyof typeof p.stock] ?? 0) > 0)) &&
      (!colours.length || colours.includes(colourKey(p.colour.name.en))) &&
      (p.prices[currency] ?? 0) <= max &&
      (!stockOnly || !isSoldOut(p)),
  );
  products = [...products].sort((a, b) => {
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
      <StoreNotice source={catalog.source} />
      <section className="relative mx-auto max-w-[1600px] px-4 pb-10 pt-16 sm:px-8">
        {active && <div className="pointer-events-none absolute inset-0 -z-10 opacity-30" style={{ background: `radial-gradient(ellipse 60% 100% at 20% 0%, ${active.accent}40, transparent 70%)` }} />}
        <p className="label">{active ? tr(active.tagline, locale) : "VAYRO"}</p>
        <h1 className="display mt-3 text-3xl sm:text-5xl">{active ? tr(active.name, locale) : t("title")}</h1>
      </section>
      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 sm:px-8 lg:grid-cols-[260px_1fr]">
        <Suspense>
          <ShopFilters o={options} />
        </Suspense>
        <div>
          <h2 className="sr-only">{t("results", { count: products.length })}</h2>
          <div className="mb-8 hidden items-center justify-between lg:flex">
            <p className="text-sm text-mute" aria-live="polite">{t("results", { count: products.length })}</p>
            <Suspense>
              <SortSelect />
            </Suspense>
          </div>
          <p className="mb-6 text-sm text-mute lg:hidden" aria-live="polite">{t("results", { count: products.length })}</p>
          {products.length === 0 ? (
            <p className="py-24 text-center text-mute">{t("empty")}</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 md:grid-cols-3">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} locale={locale} currency={currency} priority={i < 2} sizes="(min-width:1024px) 22vw, (min-width:768px) 33vw, 50vw" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
