import { useState } from "react";
import { WhatsAppIcon } from "@/components/brand/Icons";
import { usePrefs } from "@/components/layout/Preferences";
import { useTranslations } from "@/i18n";
import { addBusinessDays, deliveryDays, EG_GOVERNORATES, REGIONS, SAME_DAY_CUTOFF_HOUR } from "@/lib/regions";
import { absoluteUrl, site } from "@/lib/site";
import { useMounted, useNow } from "@/lib/store-data";

const AREA_KEY = "vayro_area";
const readArea = () => {
  try {
    return localStorage.getItem(AREA_KEY) ?? "Cairo";
  } catch {
    return "Cairo";
  }
};

/** "Arrives Tue 16 – Thu 18 Dec" for the shopper's area, plus a WhatsApp question link. */
export function DeliveryEstimate({ productName, path }: { productName: string; path: string }) {
  const t = useTranslations("delivery");
  const { region, locale } = usePrefs();
  const mounted = useMounted();
  const now = useNow();
  const [area, setArea] = useState<string | null>(null);
  const current = area ?? (mounted ? readArea() : "Cairo");

  const start = new Date(now);
  const shipsToday = start.getHours() < SAME_DAY_CUTOFF_HOUR;
  const [min, max] = deliveryDays(region, region === "EG" ? current : undefined);
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
  const from = addBusinessDays(start, min + (shipsToday ? 0 : 1), region);
  const to = addBusinessDays(start, max + (shipsToday ? 0 : 1), region);
  const r = REGIONS[region];
  const ask = encodeURIComponent(t("whatsappText", { product: productName, url: absoluteUrl(path) }));

  return (
    <div className="space-y-4 border border-graphite p-5 text-sm">
      {/* Dates depend on today and where you are, so they appear once the page is running in your browser. */}
      <p className="min-h-5 text-bone">
        {mounted ? t("arrives", { from: fmt.format(from), to: fmt.format(to) }) : t("arrivesIn", { eta: r.shipping.eta[locale] })}
      </p>
      {region === "EG" && (
        <label className="flex items-center gap-3 text-xs text-mute">
          {t("to")}
          <select
            value={current}
            onChange={(e) => {
              setArea(e.target.value);
              try {
                localStorage.setItem(AREA_KEY, e.target.value);
              } catch {
                /* private mode */
              }
            }}
            className="border border-graphite bg-ink px-2 py-1.5 text-bone"
          >
            {EG_GOVERNORATES.map((g) => (
              <option key={g.value} value={g.value}>{locale === "ar" ? g.ar : g.value}</option>
            ))}
          </select>
        </label>
      )}
      <p className="text-xs text-mute">{shipsToday ? t("cutoff", { hour: SAME_DAY_CUTOFF_HOUR }) : t("tomorrow")}</p>
      <a href={`https://wa.me/${site.whatsapp}?text=${ask}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs text-bone underline underline-offset-4 hover:text-silver">
        <WhatsAppIcon className="h-4 w-4" /> {t("whatsapp")}
      </a>
    </div>
  );
}
