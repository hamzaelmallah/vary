import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery, type GalleryImage } from "@/components/product/ProductGallery";
import { PurchasePanel, type PurchaseState } from "@/components/product/PurchasePanel";
import { Link } from "@/i18n/navigation";
import { collectionFor, dropFor, getCatalog } from "@/lib/catalog";
import { formatPrice, t as tr, accentText } from "@/lib/format";
import { getCurrency, getRegion } from "@/lib/preferences";
import { REGIONS } from "@/lib/regions";
import { alternates } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";
import { dropPhase, earlyAccessStart, isSoldOut, purchasable, sizesOf } from "@/lib/stock";
import { getViewer } from "@/lib/supabase/server";
import type { Locale } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const catalog = await getCatalog();
  const p = catalog.products.find((x) => x.slug === slug);
  if (!p) return {};
  const l = locale as Locale;
  return {
    title: tr(p.name, l),
    description: tr(p.description, l),
    alternates: alternates(locale, `/product/${slug}`),
    openGraph: { title: tr(p.name, l), description: tr(p.description, l), images: [{ url: p.images.front }], type: "website" },
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const { locale: l, slug } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const [catalog, currency, region, viewer, t] = await Promise.all([getCatalog(), getCurrency(), getRegion(), getViewer(), getTranslations("product")]);
  const p = catalog.products.find((x) => x.slug === slug);
  if (!p) notFound();

  const name = tr(p.name, locale);
  const drop = dropFor(catalog, p);
  const collection = collectionFor(catalog, p.collection);
  const phase = drop ? dropPhase(drop, catalog.products) : "none";
  const state: PurchaseState = {
    canBuy: purchasable(p, drop, viewer.isMember),
    phase,
    releaseAt: drop?.releaseAt,
    earlyAt: drop ? earlyAccessStart(drop) : undefined,
    dropSlug: drop?.slug,
  };
  const soldOut = isSoldOut(p);

  const images: GalleryImage[] = [
    { src: p.images.front, alt: `${name} — ${t("front")}`, label: t("front") },
    ...(p.images.back ? [{ src: p.images.back, alt: `${name} — ${t("back")}`, label: t("back") }] : []),
    ...p.images.details.map((src, i) => ({ src, alt: `${name} — ${t("detail")} ${i + 1}`, label: `${t("detail")} ${i + 1}` })),
  ];

  // Other colourways = same style name before the "—".
  const style = p.name.en.split("—")[0].trim();
  const colourways = catalog.products.filter((x) => x.name.en.split("—")[0].trim() === style);
  const look = p.lookGroup ? catalog.products.filter((x) => x.lookGroup === p.lookGroup && x.id !== p.id).slice(0, 4) : [];
  const r = REGIONS[region];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name.en,
    description: p.description.en,
    sku: p.slug,
    brand: { "@type": "Brand", name: "VAYRO" },
    color: p.colour.name.en,
    image: images.map((i) => absoluteUrl(i.src)),
    offers: (["EGP", "USD"] as const).map((c) => ({
      "@type": "Offer",
      priceCurrency: c,
      price: p.prices[c],
      availability: soldOut ? "https://schema.org/SoldOut" : state.canBuy ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
      url: absoluteUrl(`/${locale}/product/${p.slug}`),
      itemCondition: "https://schema.org/NewCondition",
    })),
  };

  const fitText = p.fit === "oversized" ? t("fitOversized") : p.fit === "regular" ? t("fitRegular") : t("fitOneSize");
  const sections = [
    { title: t("description"), body: <p>{tr(p.description, locale)}</p>, open: true },
    { title: t("fit"), body: <p>{fitText}</p> },
    { title: t("details"), body: (<><p>{tr(p.materials, locale)}</p><p className="mt-2">{t("care")}</p></>) },
    {
      title: t("shippingReturns"),
      body: (
        <>
          <p>{t("shippingText", { region: r.name[locale], eta: r.shipping.eta[locale], free: formatPrice(r.shipping.freeOver, r.currency, locale) })}</p>
          <p className="mt-2">{t("returnsText")}</p>
          <Link href="/shipping-returns" className="mt-2 inline-block underline underline-offset-4">→</Link>
        </>
      ),
    },
  ];

  return (
    <div className="pt-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mx-auto max-w-[1600px] px-4 pt-8 text-xs text-mute sm:px-8">
        <ol className="flex flex-wrap gap-2">
          <li><Link href="/shop" className="hover:text-bone">{(await getTranslations("nav"))("shop")}</Link> /</li>
          {collection && (
            <li><Link href={`/shop?collection=${collection.slug}`} className="hover:text-bone">{tr(collection.name, locale)}</Link> /</li>
          )}
          <li aria-current="page" className="text-bone/80">{name}</li>
        </ol>
      </nav>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-10 px-4 pt-6 sm:px-8 lg:grid-cols-12 lg:gap-16">
        <div className="min-w-0 lg:col-span-7">
          <ProductGallery images={images} soldOut={soldOut} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            {collection && (
              <p className="label" style={{ color: collection.accent === "#C9CBD1" ? undefined : accentText(collection.accent) }}>
                {tr(collection.name, locale)}
              </p>
            )}
            <h1 className="display mt-3 text-2xl sm:text-3xl">{name}</h1>
            <div className="mt-6">
              <p className="label mb-3">{t("colour")}: <span className="text-bone normal-case tracking-normal">{tr(p.colour.name, locale)}</span></p>
              <ul className="flex gap-2">
                {colourways.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/product/${c.slug}`}
                      aria-label={tr(c.colour.name, locale)}
                      aria-current={c.id === p.id}
                      className={`block h-8 w-8 rounded-full border ${c.id === p.id ? "border-silver ring-1 ring-silver ring-offset-2 ring-offset-ink" : "border-steel"}`}
                      style={{ background: c.colour.hex }}
                    />
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8">
              <PurchasePanel product={p} sizes={sizesOf(p)} state={state} />
            </div>
            <div className="mt-10 divide-y divide-graphite border-y border-graphite">
              {sections.map((s) => (
                <details key={s.title} open={s.open} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-xs tracking-[0.3em] uppercase [&::-webkit-details-marker]:hidden">
                    {s.title}
                    <span aria-hidden="true" className="text-lg transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <div className="pb-6 text-sm leading-relaxed text-bone/80">{s.body}</div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>

      {look.length > 0 && (
        <section aria-labelledby="look" className="mx-auto mt-32 max-w-[1600px] px-4 sm:px-8">
          <h2 id="look" className="display text-xl sm:text-2xl">{t("completeTheLook")}</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {look.map((x) => (
              <ProductCard key={x.id} product={x} locale={locale} currency={currency} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
