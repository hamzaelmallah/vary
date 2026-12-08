import { getTranslations } from "next-intl/server";
import { Star } from "@/components/brand/Logo";
import { ArrowIcon } from "@/components/brand/Icons";
import { Countdown } from "@/components/product/Countdown";
import { Link } from "@/i18n/navigation";
import { formatDate, t as tr } from "@/lib/format";
import { earlyAccessStart, type DropPhase } from "@/lib/stock";
import type { Drop, Locale } from "@/lib/types";

export async function NextDropBanner({ drop, phase, locale, accent }: { drop: Drop; phase: DropPhase; locale: Locale; accent: string }) {
  const t = await getTranslations("home");
  const td = await getTranslations("drops");
  const live = phase === "live";
  const target = phase === "upcoming" ? earlyAccessStart(drop) : drop.releaseAt;
  return (
    <section aria-labelledby="next-drop" className="relative overflow-hidden border-y border-graphite brushed">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: `radial-gradient(ellipse 50% 120% at 85% 50%, ${accent}33, transparent 70%)` }} />
      <div className="relative mx-auto flex max-w-[1600px] flex-col gap-8 px-4 py-10 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="label flex items-center gap-3">
            <Star className="h-3 w-3" /> {live ? t("liveNow") : phase === "early-access" ? td("earlyAccess") : t("nextDrop")}
          </p>
          <h2 id="next-drop" className="display mt-3 text-xl sm:text-2xl">{tr(drop.name, locale)}</h2>
          <p className="mt-2 text-xs text-mute">{td("releaseDate", { date: formatDate(drop.releaseAt, locale, true) })}</p>
        </div>
        {!live && <Countdown target={target} />}
        <Link
          href={`/drops/${drop.slug}`}
          className="group inline-flex items-center gap-4 self-start border border-silver px-7 py-3.5 text-xs tracking-[0.3em] uppercase transition-colors hover:bg-silver hover:text-ink lg:self-auto"
        >
          {live ? t("shopNow") : t("nextDropCta")}
          <ArrowIcon className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
