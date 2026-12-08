"use client";

import { useTranslations } from "next-intl";
import { REGIONS, REGION_CODES } from "@/lib/regions";
import type { Locale, RegionCode } from "@/lib/types";
import { usePrefs } from "./Preferences";
import { usePreferenceActions } from "./usePreferenceActions";

/** Language + region selects, used in the header menu and footer. */
export function PreferenceSwitcher({ compact = false, idPrefix }: { compact?: boolean; idPrefix: string }) {
  const t = useTranslations("common");
  const { region, locale } = usePrefs();
  const { apply, pending } = usePreferenceActions();
  const select =
    "bg-transparent border border-graphite text-bone text-xs py-2 ps-3 pe-8 rounded-none focus:border-silver appearance-none bg-[length:10px] bg-no-repeat bg-[position:right_10px_center] rtl:bg-[position:left_10px_center]";
  const chevron = {
    backgroundImage:
      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'><path d='M0 0l5 6 5-6' fill='%23C9CBD1'/></svg>\")",
  };
  return (
    <div className={`flex ${compact ? "gap-2" : "gap-3 flex-wrap"} items-center`} aria-busy={pending}>
      <label className="sr-only" htmlFor={`${idPrefix}-lang`}>{t("language")}</label>
      <select
        id={`${idPrefix}-lang`}
        className={select}
        style={chevron}
        value={locale}
        onChange={(e) => apply({ locale: e.target.value as Locale })}
      >
        <option value="en">English</option>
        <option value="ar">العربية</option>
      </select>
      <label className="sr-only" htmlFor={`${idPrefix}-region`}>{t("region")}</label>
      <select
        id={`${idPrefix}-region`}
        className={select}
        style={chevron}
        value={region}
        onChange={(e) => apply({ region: e.target.value as RegionCode })}
      >
        {REGION_CODES.map((c) => (
          <option key={c} value={c}>
            {REGIONS[c].name[locale]} ({REGIONS[c].currency})
          </option>
        ))}
      </select>
    </div>
  );
}
