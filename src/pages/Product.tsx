import { useParams } from "react-router";
import { usePrefs } from "@/components/layout/Preferences";
import { DeliveryEstimate } from "@/components/product/DeliveryEstimate";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery, type GalleryImage } from "@/components/product/ProductGallery";
import { PurchasePanel, type PurchaseState } from "@/components/product/PurchasePanel";
import { RatingBadge } from "@/components/product/RatingBadge";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { Reviews } from "@/components/product/Reviews";
import { ShareButton } from "@/components/product/ShareButton";
import { Price } from "@/components/ui/Price";
import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { rememberViewed } from "@/lib/recent";
import { useLocale, useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { collectionFor, dropFor } from "@/lib/catalog";
import { accentText, formatPrice, t as tr } from "@/lib/format";
import { Seo } from "@/lib/head";
import { REGIONS } from "@/lib/regions";
import { absoluteUrl } from "@/lib/site";
import { dropPhase, earlyAccessStart, isSoldOut, purchasable, sizesOf } from "@/lib/stock";
import { useCatalog, useNow } from "@/lib/store-data";
import NotFoundPage from "./NotFound";

export default function ProductPage() {
  const { slug } = useParams();
  const t = useTranslations("product");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const catalog = useCatalog();
  const now = useNow();
  const { region, isMember } = usePrefs();
  const p = catalog.products.find((x) => x.slug === slug);
  const productId = p?.id;
  useEffect(() => {
    if (!slug || !productId) return;
    rememberViewed(slug);
    track("product_view", { productId });
  }, [slug, productId]);
  if (!p) return <NotFoundPage />;

  const name = tr(p.name, locale);
  const drop = dropFor(catalog, p);
  const collection = collectionFor(catalog, p.collection);
  const phase = drop ? dropPhase(drop, catalog.products, now) : "none";
  const state: PurchaseState = {
    canBuy: purchasable(p, drop, isMember, now),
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
  const url = absoluteUrl(`/${locale}/product/${p.slug}`);

  const jsonLd = [
    {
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
        url,
        itemCondition: "https://schema.org/NewCondition",
      })),
      ...(p.rating && p.rating.count > 0
        ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.average, reviewCount: p.rating.count, bestRating: 5, worstRating: 1 } }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: tn("shop"), item: absoluteUrl(`/${locale}/shop`) },
        ...(collection ? [{ "@type": "ListItem", position: 2, name: tr(collection.name, locale), item: absoluteUrl(`/${locale}/shop?collection=${collection.slug}`) }] : []),
        { "@type": "ListItem", position: collection ? 3 : 2, name, item: url },
      ],
    },
  ];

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
          <Link href="/shipping-returns" className="mt-2 inline-block underline underline-offset-4">{t("readPolicy")}</Link>
        </>
      ),
    },
  ];

  return (
    <div className="pt-16">
      <Seo title={name} description={tr(p.description, locale)} path={`/product/${p.slug}`} image={p.images.front} imageAlt={name} type="product" jsonLd={jsonLd} />
      <nav aria-label={t("breadcrumb")} className="mx-auto hidden max-w-[1600px] px-4 pt-8 text-xs text-mute sm:block sm:px-8">
        <ol className="flex flex-wrap gap-2">
          <li><Link href="/shop" className="hover:text-bone">{tn("shop")}</Link> /</li>
          {collection && (
            <li><Link href={`/shop?collection=${collection.slug}`} className="hover:text-bone">{tr(collection.name, locale)}</Link> /</li>
          )}
          <li aria-current="page" className="text-bone/80">{name}</li>
        </ol>
      </nav>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-4 pt-4 sm:gap-10 sm:px-8 sm:pt-6 lg:grid-cols-12 lg:gap-16">
        <div className="min-w-0 lg:col-span-7">
          <ProductGallery images={images} soldOut={soldOut} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="flex items-start justify-between gap-4">
              {collection ? (
                <p className="label" style={{ color: collection.accent === "#C9CBD1" ? undefined : accentText(collection.accent) }}>
                  {tr(collection.name, locale)}
                </p>
              ) : <span />}
              <div className="-mt-2 -me-2">
                <ShareButton title={name} url={url} />
              </div>
            </div>
            <h1 className="display mt-2 text-2xl sm:mt-3 sm:text-3xl">{name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Price prices={p.prices} className={`text-xl tabular-nums ${soldOut ? "text-mute line-through" : ""}`} />
              {p.rating && p.rating.count > 0 && (
                <a href="#reviews" className="hover:text-bone" aria-label={t("seeReviews")}>
                  <RatingBadge product={p} size="md" />
                </a>
              )}
            </div>
            <div className="mt-6 flex items-center gap-4">
              <p className="label shrink-0">
                {t("colour")}: <span className="text-bone normal-case tracking-normal">{tr(p.colour.name, locale)}</span>
              </p>
              <ul className="flex gap-2">
                {colourways.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/product/${c.slug}`}
                      aria-label={tr(c.colour.name, locale)}
                      aria-current={c.id === p.id ? "page" : undefined}
                      className={`block h-8 w-8 rounded-full border ${c.id === p.id ? "border-silver ring-1 ring-silver ring-offset-2 ring-offset-ink" : "border-steel"}`}
                      style={{ background: c.colour.hex }}
                    />
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 sm:mt-8">
              <PurchasePanel product={p} sizes={sizesOf(p)} state={state} />
            </div>
            {state.canBuy && !soldOut && (
              <div className="mt-6">
                <DeliveryEstimate productName={name} path={`/${locale}/product/${p.slug}`} />
              </div>
            )}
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

      <Reviews product={p} sizes={sizesOf(p)} />

      {look.length > 0 && (
        <section aria-labelledby="look" className="mx-auto mt-32 max-w-[1600px] px-4 sm:px-8">
          <h2 id="look" className="display text-xl sm:text-2xl">{t("completeTheLook")}</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {look.map((x) => (
              <ProductCard key={x.id} product={x} locale={locale} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed exclude={p.slug} />
    </div>
  );
}
