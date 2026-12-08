import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowIcon } from "@/components/brand/Icons";
import { CollectionsScroller } from "@/components/home/CollectionsScroller";
import { Community } from "@/components/home/Community";
import { EarlyAccess } from "@/components/home/EarlyAccess";
import { FabricCloseups } from "@/components/home/FabricCloseups";
import { FeatureStrip } from "@/components/home/FeatureStrip";
import { Hero } from "@/components/home/Hero";
import { Manifesto } from "@/components/home/Manifesto";
import { NextDropBanner } from "@/components/home/NextDropBanner";
import { SplitText } from "@/components/motion/SplitText";
import { ProductCard } from "@/components/product/ProductCard";
import { StoreNotice } from "@/components/layout/StoreNotice";
import { Link } from "@/i18n/navigation";
import { getCatalog } from "@/lib/catalog";
import { t as tr } from "@/lib/format";
import { getCurrency } from "@/lib/preferences";
import { site } from "@/lib/site";
import { dropPhase } from "@/lib/stock";
import type { Locale } from "@/lib/types";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale: l } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const [t, catalog, currency] = await Promise.all([getTranslations("home"), getCatalog(), getCurrency()]);

  const activeDrops = catalog.drops
    .map((d) => ({ d, phase: dropPhase(d, catalog.products) }))
    .filter((x) => x.phase !== "sold-out")
    .sort((a, b) => a.d.releaseAt.localeCompare(b.d.releaseAt));
  const next = activeDrops[0];
  const nextAccent = next ? (catalog.collections.find((c) => c.slug === next.d.collection)?.accent ?? "#C9CBD1") : "#C9CBD1";

  const featured = catalog.products.filter((p) => p.featured).slice(0, 8);
  const panels = catalog.collections.map((c) => ({
    slug: c.slug,
    name: tr(c.name, locale),
    tagline: tr(c.tagline, locale),
    accent: c.accent,
    tint: c.tint,
    image: c.image,
    count: t("pieces", { count: catalog.products.filter((p) => p.collection === c.slug).length }),
    href: `/shop?collection=${c.slug}`,
  }));

  return (
    <>
      <Hero
        eyebrow={t("heroEyebrow")}
        title={t("heroTitle")}
        sub={t("heroSub")}
        cta={t("heroCta")}
        ctaHref={next ? `/drops/${next.d.slug}` : "/shop"}
        secondary={t("heroSecondary")}
        scroll={t("scroll")}
        video={site.heroVideo}
        poster={site.heroPoster}
        sideLeft={{ src: "/products/storm-hoodie-indigo/front.jpg", alt: "Storm Hoodie — Indigo" }}
        sideRight={{ src: "/products/future-motion-training-shirt-midnight/front.jpg", alt: "Future Motion Training Shirt — Midnight" }}
      />

      <StoreNotice source={catalog.source} />

      {next && <NextDropBanner drop={next.d} phase={next.phase} locale={locale} accent={nextAccent} />}

      <CollectionsScroller
        panels={panels}
        eyebrow={t("collections")}
        title={t("collectionsTitle")}
        cta={t("exploreCollection")}
        rtl={locale === "ar"}
      />

      <FeatureStrip />

      <section aria-labelledby="featured" className="mx-auto max-w-[1600px] px-4 pb-28 sm:px-8">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="label">{t("featured")}</p>
            <SplitText as="h2" text={t("featuredTitle")} className="display mt-3 text-2xl sm:text-4xl" />
            <span id="featured" className="sr-only">{t("featuredTitle")}</span>
          </div>
          <Link href="/shop" className="group hidden items-center gap-3 text-xs tracking-[0.3em] uppercase sm:inline-flex">
            {(await getTranslations("common"))("viewAll")} <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} locale={locale} currency={currency} />
          ))}
        </div>
      </section>

      <FabricCloseups
        eyebrow={t("fabric")}
        title={t("fabricTitle")}
        items={[
          { src: "/editorial/fabric-logo.jpg", caption: t("fabric1") },
          { src: "/editorial/fabric-panel.jpg", caption: t("fabric2") },
          { src: "/editorial/fabric-mesh.jpg", caption: t("fabric3") },
          { src: "/editorial/fabric-storm.jpg", caption: t("fabric4") },
        ]}
      />

      <Manifesto eyebrow={t("manifestoEyebrow")} text={t("manifesto")} />

      <Community />

      <EarlyAccess />
    </>
  );
}
