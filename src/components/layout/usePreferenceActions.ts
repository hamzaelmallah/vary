import { useLocation } from "react-router";
import { useLocale } from "@/i18n";
import { stripLocale, useRouter } from "@/i18n/navigation";
import { GATE_COOKIE } from "@/lib/regions";
import type { Locale, RegionCode } from "@/lib/types";
import { setCookie, usePrefs } from "./Preferences";

export { setCookie };

/** Change language and/or region. Language changes the URL (/en ↔ /ar); region switches prices instantly. */
export function usePreferenceActions() {
  const router = useRouter();
  const location = useLocation();
  const current = useLocale();
  const { setRegion } = usePrefs();

  function apply({ locale, region, passGate }: { locale?: Locale; region?: RegionCode; passGate?: boolean }) {
    if (region) setRegion(region);
    if (passGate) {
      setCookie(GATE_COOKIE, "1");
      document.documentElement.dataset.gate = "done";
    }
    if (locale) {
      setCookie("vayro_locale", locale);
      try {
        localStorage.setItem("vayro_locale", locale);
      } catch {
        /* private mode */
      }
      if (locale !== current) router.replace(`${stripLocale(location.pathname)}${location.search}`, { locale });
    }
  }

  return { apply, pending: false, locale: current };
}
