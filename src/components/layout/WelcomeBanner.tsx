import { useState, useSyncExternalStore } from "react";
import { CloseIcon } from "@/components/brand/Icons";
import { useTranslations } from "@/i18n";
import { REGIONS, REGION_CODES } from "@/lib/regions";
import { useMounted } from "@/lib/store-data";
import type { Locale } from "@/lib/types";
import { usePrefs } from "./Preferences";
import { usePreferenceActions } from "./usePreferenceActions";

// The boot script marks <html data-gate="done"> for returning visitors.
const passedBefore = () => document.documentElement.dataset.gate === "done";
const noopSubscribe = () => () => {};

/**
 * First visit only: a small bar at the bottom that says which language and
 * region we picked (from the browser's language and time zone) and lets the
 * visitor change them. It never blocks the page, so someone arriving from an
 * Instagram link sees the product straight away.
 */
export function WelcomeBanner() {
  const t = useTranslations("welcome");
  const mounted = useMounted();
  const passed = useSyncExternalStore(noopSubscribe, passedBefore, () => true);
  const { locale, region } = usePrefs();
  const { apply } = usePreferenceActions();
  const [closed, setClosed] = useState(false);
  const [editing, setEditing] = useState(false);

  if (!mounted || passed || closed) return null;

  const done = () => {
    setClosed(true);
    apply({ passGate: true });
  };
  const other: Locale = locale === "ar" ? "en" : "ar";
  const chip = (on: boolean) =>
    `border px-3 py-2 text-xs transition-colors ${on ? "border-silver bg-silver text-ink" : "border-graphite text-bone/85 hover:border-steel"}`;

  return (
    <section
      aria-label={t("label")}
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl border border-graphite bg-charcoal/95 p-4 text-sm shadow-2xl backdrop-blur-md sm:inset-x-6 sm:bottom-6"
    >
      <div className="flex items-start gap-3">
        <p className="flex-1 text-bone/90">
          {t("summary", { language: locale === "ar" ? "العربية" : "English", region: REGIONS[region].name[locale], currency: REGIONS[region].currency })}
        </p>
        <button type="button" onClick={done} className="-m-1 p-1 text-mute hover:text-bone" aria-label={t("close")}>
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
      {editing ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("language")}>
            <button type="button" className={chip(locale === "en")} aria-pressed={locale === "en"} onClick={() => apply({ locale: "en" })} lang="en">English</button>
            <button type="button" className={`${chip(locale === "ar")} font-arabic`} aria-pressed={locale === "ar"} onClick={() => apply({ locale: "ar" })} lang="ar">العربية</button>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("region")}>
            {REGION_CODES.map((c) => (
              <button key={c} type="button" className={chip(region === c)} aria-pressed={region === c} onClick={() => apply({ region: c })}>
                {REGIONS[c].name[locale]} ({REGIONS[c].currency})
              </button>
            ))}
          </div>
          <button type="button" onClick={done} className="w-full bg-bone py-3 text-xs font-medium tracking-[0.3em] text-ink uppercase hover:bg-silver">
            {t("done")}
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <button type="button" onClick={done} className="bg-bone px-5 py-2.5 font-medium tracking-[0.2em] text-ink uppercase hover:bg-silver">
            {t("ok")}
          </button>
          <button type="button" onClick={() => setEditing(true)} className="text-bone underline underline-offset-4">
            {t("change")}
          </button>
          <button type="button" onClick={() => apply({ locale: other })} className={`text-mute underline underline-offset-4 hover:text-bone ${other === "ar" ? "font-arabic" : ""}`} lang={other}>
            {other === "ar" ? "العربية" : "English"}
          </button>
        </div>
      )}
    </section>
  );
}
