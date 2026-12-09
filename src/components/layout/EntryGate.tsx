import { m } from "framer-motion";
import { useTranslations } from "@/i18n";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { V_PATHS } from "@/components/brand/Logo";
import { lockScroll } from "@/components/motion/MotionRoot";
import { REGIONS, REGION_CODES } from "@/lib/regions";
import type { Locale, RegionCode } from "@/lib/types";
import { usePrefs } from "./Preferences";
import { usePreferenceActions } from "./usePreferenceActions";

// The boot script marks <html data-gate="done"> for returning visitors, so the
// prerendered gate is hidden by CSS before anything paints.
const passedGate = () => document.documentElement.dataset.gate === "done";
const noopSubscribe = () => () => {};

/** Full-screen first-visit gate: logo draws in, pick language + region, ENTER. */
export function EntryGate() {
  const t = useTranslations("gate");
  const { apply, locale: current } = usePreferenceActions();
  const { region: initialRegion } = usePrefs();
  const passed = useSyncExternalStore(noopSubscribe, passedGate, () => false);
  const [closed, setClosed] = useState(false);
  const open = !passed && !closed;
  const [locale, setLocale] = useState<Locale>(current);
  const [region, setRegion] = useState<RegionCode>(initialRegion);
  const dialog = useRef<HTMLDivElement>(null);
  const enterBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    lockScroll(open);
    if (open) enterBtn.current?.focus({ preventScroll: true });
    return () => lockScroll(false);
  }, [open]);

  function enter() {
    setClosed(true);
    apply({ locale, region, passGate: true });
  }

  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !dialog.current) return;
    const f = dialog.current.querySelectorAll<HTMLElement>("button");
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  if (!open) return null;
  const opt = (active: boolean) =>
    `min-w-36 border px-5 py-3 text-sm transition-colors ${active ? "border-silver bg-silver/10 text-bone" : "border-graphite text-mute hover:border-steel hover:text-bone"}`;

  return (
    <div
      ref={dialog}
      id="gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      onKeyDown={trap}
      className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-ink grain"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#24242a_0%,#0a0a0b_60%)]" />
      <div className="relative flex w-full max-w-xl flex-col items-center px-6 py-16 text-center">
        <svg viewBox="-2 -2 124 84" className="h-20 w-28 sm:h-24 sm:w-36" aria-hidden="true">
          {V_PATHS.map((d, i) => (
            <m.path
              key={d}
              d={d}
              fill="none"
              stroke="#C9CBD1"
              strokeWidth={1.2}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.6, delay: i * 0.25, ease: [0.65, 0, 0.35, 1] }}
            />
          ))}
          {V_PATHS.map((d, i) => (
            <m.path
              key={`f${d}`}
              d={d}
              fill="#C9CBD1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
              transition={{ duration: 0.8, delay: 1.6 + i * 0.1 }}
            />
          ))}
        </svg>
        <p className="mt-6 font-display text-xl keep-tracking tracking-[0.5em] text-silver" dir="ltr">VAYRO</p>
        <p className="label mt-2">{locale === "ar" ? "أقوى معاً" : "Stronger Together"}</p>
        <h1 id="gate-title" className="sr-only">{t("title")}</h1>

        <div className="mt-12 w-full">
          <p className="label mb-4" id="gate-lang">{locale === "ar" ? "اختر لغتك" : "Choose your language"}</p>
          <div role="radiogroup" aria-labelledby="gate-lang" className="flex flex-wrap justify-center gap-3">
            <button type="button" role="radio" aria-checked={locale === "en"} className={opt(locale === "en")} onClick={() => setLocale("en")} lang="en">
              English
            </button>
            <button type="button" role="radio" aria-checked={locale === "ar"} className={`${opt(locale === "ar")} font-arabic`} onClick={() => setLocale("ar")} lang="ar">
              العربية
            </button>
          </div>
        </div>

        <div className="mt-10 w-full">
          <p className="label mb-4" id="gate-region">{locale === "ar" ? "اختر منطقتك" : "Choose your region"}</p>
          <div role="radiogroup" aria-labelledby="gate-region" className="flex flex-wrap justify-center gap-3">
            {REGION_CODES.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={region === c} className={opt(region === c)} onClick={() => setRegion(c)}>
                {REGIONS[c].name[locale]} <span className="text-mute">({REGIONS[c].currency})</span>
              </button>
            ))}
          </div>
        </div>

        <button
          ref={enterBtn}
          type="button"
          onClick={enter}
          className="group relative mt-14 overflow-hidden border border-silver px-16 py-4 font-display text-sm keep-tracking tracking-[0.5em] text-bone transition-colors hover:bg-silver hover:text-ink"
        >
          <span className="relative z-10">{locale === "ar" ? "ادخل" : "ENTER"}</span>
          <span aria-hidden="true" className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-sweep" />
        </button>
        <p className="mt-6 text-xs text-mute">
          {locale === "ar" ? "يمكنك تغيير ذلك في أي وقت من القائمة." : "You can change this any time from the menu."}
        </p>
      </div>
    </div>
  );
}
