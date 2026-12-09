import { useParams } from "react-router";
import { Star } from "@/components/brand/Logo";
import { WaitlistForm } from "@/components/forms/WaitlistForm";
import { usePrefs } from "@/components/layout/Preferences";
import { AddToCalendar } from "@/components/product/AddToCalendar";
import { Countdown } from "@/components/product/Countdown";
import { ProductCard } from "@/components/product/ProductCard";
import { Image } from "@/components/ui/Image";
import { useLocale, useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { accentText, formatDate, formatNumber, t as tr } from "@/lib/format";
import { Seo } from "@/lib/head";
import { absoluteUrl } from "@/lib/site";
import { dropPhase, earlyAccessStart } from "@/lib/stock";
import { useCatalog, useNow } from "@/lib/store-data";
import NotFoundPage from "./NotFound";

export default function DropPage() {
  const { slug } = useParams();
  const t = useTranslations("drops");
  const locale = useLocale();
  const catalog = useCatalog();
  const now = useNow();
  const { isMember, userId } = usePrefs();
  const d = catalog.drops.find((x) => x.slug === slug);
  if (!d) return <NotFoundPage />;

  const phase = dropPhase(d, catalog.products, now);
  const items = catalog.products.filter((p) => p.dropSlug === d.slug);
  const accent = catalog.collections.find((c) => c.slug === d.collection)?.accent ?? "#C9CBD1";
  const early = earlyAccessStart(d);
  const beforeRelease = phase === "upcoming" || phase === "early-access";
  const target = isMember ? early : d.releaseAt;

  return (
    <div className="pt-16">
      <Seo
        title={tr(d.name, locale)}
        description={tr(d.description, locale)}
        path={`/drops/${d.slug}`}
        image={items[0]?.images.front ?? d.image}
        imageAlt={tr(d.name, locale)}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Event",
            name: `VAYRO — ${d.name.en}`,
            startDate: d.releaseAt,
            eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
            eventStatus: "https://schema.org/EventScheduled",
            location: { "@type": "VirtualLocation", url: absoluteUrl(`/${locale}/drops/${d.slug}`) },
            organizer: { "@type": "Organization", name: "VAYRO" },
            description: d.description.en,
          },
        ]}
      />
      <section className="relative overflow-hidden border-b border-graphite">
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse 70% 90% at 80% 20%, ${accent}40, transparent 65%)` }} />
        <div className="relative mx-auto grid max-w-[1600px] gap-12 px-4 py-16 sm:px-8 lg:grid-cols-2 lg:py-24">
          <div className="flex flex-col justify-center">
            <p className="label flex items-center gap-3" style={{ color: accentText(accent) }}>
              <Star className="h-3 w-3" />
              {phase === "sold-out" ? t("soldOut") : phase === "live" ? t("live") : phase === "early-access" ? t("earlyAccess") : t("upcoming")}
            </p>
            <h1 className="display mt-4 text-3xl sm:text-5xl lg:text-6xl">{tr(d.name, locale)}</h1>
            <p className="mt-6 max-w-lg text-bone/80">{tr(d.description, locale)}</p>
            <p className="mt-4 text-xs text-mute">{t("releaseDate", { date: formatDate(d.releaseAt, locale, true) })}</p>
            {d.editionSize && <p className="mt-1 text-xs text-mute">{t("editionOf", { total: formatNumber(d.editionSize, locale) })}</p>}

            {beforeRelease && (
              <div className="mt-10 space-y-8">
                <Countdown target={phase === "early-access" ? d.releaseAt : target} size="lg" />
                <AddToCalendar title={`VAYRO — ${tr(d.name, locale)}`} start={target} path={`/${locale}/drops/${d.slug}`} details={tr(d.description, locale)} />
                <div className="max-w-md">
                  <p className="mb-2 text-sm">{t("notifyTitle")}</p>
                  <p className="mb-4 text-xs text-mute">{t("notifyText")}</p>
                  <WaitlistForm kind="drop" dropSlug={d.slug} cta={t("notify")} done={t("notifyDone")} />
                </div>
                <p className="text-sm text-silver">
                  {isMember ? (
                    t("youAreMember", { date: formatDate(early, locale, true) })
                  ) : (
                    <>
                      {t("memberOnly")}{" "}
                      <Link href={userId ? "/account#membership" : "/signup"} className="underline underline-offset-4">{t("becomeMember")}</Link>
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
          <div className="relative mx-auto aspect-[3/4] w-full max-w-md">
            <Image src={items[0]?.images.back ?? d.image} alt={tr(d.name, locale)} fill preload sizes="(min-width:1024px) 40vw, 90vw" className={`fade-edges object-cover ${phase === "sold-out" ? "opacity-70 grayscale" : ""}`} />
          </div>
        </div>
      </section>

      <section aria-labelledby="in-drop" className="mx-auto max-w-[1600px] px-4 pt-20 sm:px-8">
        <h2 id="in-drop" className="label">{t("piecesInDrop")}</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} locale={locale} />
          ))}
        </div>
      </section>
    </div>
  );
}
