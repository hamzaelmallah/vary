import { ArrowIcon } from "@/components/brand/Icons";
import { ClosingCta } from "@/components/home/ClosingCta";
import { CollectionsScroller } from "@/components/home/CollectionsScroller";
import { Community } from "@/components/home/Community";
import { EarlyAccess } from "@/components/home/EarlyAccess";
import { FabricCloseups } from "@/components/home/FabricCloseups";
import { FeatureStrip } from "@/components/home/FeatureStrip";
import { Hero } from "@/components/home/Hero";
import { HomeFaq } from "@/components/home/HomeFaq";
import { HowDrops } from "@/components/home/HowDrops";
import { Manifesto } from "@/components/home/Manifesto";
import { NextDropBanner } from "@/components/home/NextDropBanner";
import { TrustRow } from "@/components/home/TrustRow";
import { StoreNotice } from "@/components/layout/StoreNotice";
import { SplitText } from "@/components/motion/SplitText";
import { ProductCard } from "@/components/product/ProductCard";
import { useLocale, useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { t as tr } from "@/lib/format";
import { Seo } from "@/lib/head";
import { absoluteUrl, site } from "@/lib/site";
import { dropPhase } from "@/lib/stock";
import { useCatalog, useNow } from "@/lib/store-data";
import { pages } from "@/content/pages";

export default function HomePage() {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const tm = useTranslations("meta");
  const locale = useLocale();
  const catalog = useCatalog();
  const now = useNow();

  const activeDrops = catalog.drops
    .map((d) => ({ d, phase: dropPhase(d, catalog.products, now) }))
    .filter((x) => x.phase !== "sold-out")
    .sort((a, b) => a.d.releaseAt.localeCompare(b.d.releaseAt));
  const next = activeDrops[0];
  const nextAccent = next ? (catalog.collections.find((c) => c.slug === next.d.collection)?.accent ?? "#C9CBD1") : "#C9CBD1";

  const featured = catalog.products.filter((p) => p.featured).slice(0, 8);
  // Pieces in the next drop's edition, for the "numbered edition" promise. Falls back to the whole catalogue.
  const dropPieces = (next ? catalog.products.filter((p) => p.dropSlug === next.d.slug) : catalog.products).reduce((n, p) => n + (p.editionSize ?? 0), 0);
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
      <Seo
        title={tm("title")}
        description={tm("description")}
        path="/"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "VAYRO",
            url: site.url,
            logo: absoluteUrl("/icon-512.png"),
            slogan: site.tagline,
            sameAs: [site.instagram, site.tiktok],
            contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: site.email, areaServed: ["EG", "US"], availableLanguage: ["en", "ar"] },
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "VAYRO",
            url: site.url,
            inLanguage: locale,
            potentialAction: { "@type": "SearchAction", target: absoluteUrl(`/${locale}/shop?q={query}`), "query-input": "required name=query" },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: pages.faq.sections.slice(0, 5).map((s) => ({
              "@type": "Question",
              name: tr(s.heading, locale),
              acceptedAnswer: { "@type": "Answer", text: s.body.map((b) => tr(b, locale)).join(" ") },
            })),
          },
        ]}
      />
      <Hero
        eyebrow={t("heroEyebrow")}
        title={t("heroTitle")}
        sub={t("heroSub")}
        cta={t("heroCta")}
        ctaHref={next ? `/drops/${next.d.slug}` : "/shop"}
        secondary={t("heroSecondary")}
        proof={t("heroProof")}
        scroll={t("scroll")}
        video={site.heroVideo}
        poster={site.heroPoster}
        sideLeft={{ src: "/products/storm-hoodie-indigo/front.jpg", alt: "Storm Hoodie — Indigo" }}
        sideRight={{ src: "/products/future-motion-training-shirt-midnight/front.jpg", alt: "Future Motion Training Shirt — Midnight" }}
      />

      <StoreNotice source={catalog.source} />

      {next && <NextDropBanner drop={next.d} phase={next.phase} locale={locale} accent={nextAccent} />}

      <CollectionsScroller panels={panels} eyebrow={t("collections")} title={t("collectionsTitle")} cta={t("exploreCollection")} rtl={locale === "ar"} />

      <HowDrops nextHref={next ? `/drops/${next.d.slug}` : "/drops"} />

      <FeatureStrip />

      <section aria-labelledby="featured" className="mx-auto max-w-[1600px] px-4 pb-28 sm:px-8">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="label">{t("featured")}</p>
            <SplitText as="h2" text={t("featuredTitle")} className="display mt-3 text-2xl sm:text-4xl" />
            <span id="featured" className="sr-only">{t("featuredTitle")}</span>
          </div>
          <Link href="/shop" className="group hidden items-center gap-3 text-xs tracking-[0.3em] uppercase sm:inline-flex">
            {tc("viewAll")} <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} locale={locale} />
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

      <TrustRow pieces={dropPieces} />

      <ClosingCta />

      <Manifesto eyebrow={t("manifestoEyebrow")} text={t("manifesto")} />

      <HomeFaq />

      <Community />

      <EarlyAccess />
    </>
  );
}
