import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowIcon } from "@/components/brand/Icons";
import { Star } from "@/components/brand/Logo";
import { Reveal } from "@/components/motion/Reveal";
import { Countdown } from "@/components/product/Countdown";
import { Link } from "@/i18n/navigation";
import { getCatalog } from "@/lib/catalog";
import { formatDate, formatNumber, t as tr, accentText } from "@/lib/format";
import { alternates } from "@/lib/seo";
import { dropPhase, earlyAccessStart } from "@/lib/stock";
import type { Locale } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[locale]/drops">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("drops"), description: t("dropsDescription"), alternates: alternates(locale, "/drops") };
}

export default async function DropsPage({ params }: PageProps<"/[locale]/drops">) {
  const { locale: l } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const [t, catalog] = await Promise.all([getTranslations("drops"), getCatalog()]);
  const all = catalog.drops.map((d) => ({
    d,
    phase: dropPhase(d, catalog.products),
    items: catalog.products.filter((p) => p.dropSlug === d.slug),
    accent: catalog.collections.find((c) => c.slug === d.collection)?.accent ?? "#C9CBD1",
  }));
  const current = all.filter((x) => x.phase !== "sold-out").sort((a, b) => a.d.releaseAt.localeCompare(b.d.releaseAt));
  const archive = all.filter((x) => x.phase === "sold-out").sort((a, b) => b.d.releaseAt.localeCompare(a.d.releaseAt));

  return (
    <div className="pt-16">
      <section className="mx-auto max-w-[1600px] px-4 pb-16 pt-16 sm:px-8">
        <p className="label">{t("intro")}</p>
        <h1 className="display text-silver mt-3 text-4xl sm:text-6xl">{t("title")}</h1>
      </section>

      <div className="mx-auto max-w-[1600px] space-y-6 px-4 sm:px-8">
        {current.map(({ d, phase, items, accent }) => (
          <article key={d.slug} className="relative grid overflow-hidden border border-graphite brushed md:grid-cols-2">
            <div className="pointer-events-none absolute inset-0 opacity-30" style={{ background: `radial-gradient(ellipse 60% 80% at 0% 0%, ${accent}55, transparent 70%)` }} />
            <div className="relative flex flex-col justify-between gap-10 p-8 sm:p-12">
              <div>
                <p className="label flex items-center gap-3" style={{ color: accentText(accent) }}>
                  <Star className="h-3 w-3" /> {phase === "live" ? t("live") : phase === "early-access" ? t("earlyAccess") : t("upcoming")}
                </p>
                <h2 className="display mt-4 text-2xl sm:text-4xl">{tr(d.name, locale)}</h2>
                <p className="mt-4 max-w-md text-bone/80">{tr(d.description, locale)}</p>
                <p className="mt-4 text-xs text-mute">{t("releaseDate", { date: formatDate(d.releaseAt, locale, true) })}</p>
                {d.editionSize && <p className="mt-1 text-xs text-mute">{t("editionOf", { total: formatNumber(d.editionSize, locale) })}</p>}
              </div>
              {phase !== "live" && <Countdown target={phase === "upcoming" ? earlyAccessStart(d) : d.releaseAt} />}
              <Link href={`/drops/${d.slug}`} className="group inline-flex items-center gap-4 self-start border border-silver px-7 py-3.5 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">
                {t("viewDrop")} <ArrowIcon className="h-4 w-4" />
              </Link>
            </div>
            <div className="relative grid min-h-80 grid-cols-2">
              {items.slice(0, 2).map((p) => (
                <div key={p.id} className="relative">
                  <Image src={p.images.front} alt={tr(p.name, locale)} fill sizes="25vw" className="object-cover" />
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {archive.length > 0 && (
        <section aria-labelledby="archive" className="mx-auto mt-32 max-w-[1600px] px-4 sm:px-8">
          <div className="hairline mb-16" />
          <p className="label">{t("archiveIntro")}</p>
          <h2 id="archive" className="display mt-3 text-2xl sm:text-4xl">{t("archive")}</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {archive.map(({ d, items }) => {
              const pieces = (d.editionSize ?? 0) * items.length;
              return (
                <Reveal key={d.slug}>
                  <Link href={`/drops/${d.slug}`} className="group block" data-cursor="product">
                    <div className="relative aspect-[4/5] overflow-hidden bg-charcoal">
                      <Image src={items[0]?.images.front ?? d.image} alt={tr(d.name, locale)} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover opacity-60 grayscale transition-all duration-700 group-hover:opacity-80" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="border border-bone/80 px-5 py-2 font-display text-xs tracking-[0.4em] text-bone">{t("soldOut")}</span>
                      </span>
                    </div>
                    <p className="mt-4 text-sm">{tr(d.name, locale)}</p>
                    <p className="mt-1 text-xs text-mute">
                      {formatDate(d.releaseAt, locale)}{pieces > 0 ? ` · ${t("soldOutIn", { count: formatNumber(pieces, locale) })}` : ""}
                    </p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
