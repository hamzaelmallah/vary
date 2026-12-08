"use client";

import { useLocale } from "next-intl";
import { useRouter as useNextRouter } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { GATE_COOKIE, REGION_COOKIE } from "@/lib/regions";
import type { Locale, RegionCode } from "@/lib/types";

const YEAR = 60 * 60 * 24 * 365;
export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${YEAR}; samesite=lax`;
}

/** Change language and/or region, then re-render with the new prices and direction. */
export function usePreferenceActions() {
  const router = useRouter();
  const nextRouter = useNextRouter();
  const pathname = usePathname();
  const current = useLocale() as Locale;
  const [pending, start] = useTransition();

  function apply({ locale, region, passGate }: { locale?: Locale; region?: RegionCode; passGate?: boolean }) {
    if (region) setCookie(REGION_COOKIE, region);
    if (passGate) setCookie(GATE_COOKIE, "1");
    if (locale) setCookie("NEXT_LOCALE", locale);
    start(() => {
      if (locale && locale !== current) {
        const search = typeof window !== "undefined" ? window.location.search : "";
        router.replace(`${pathname}${search}`, { locale });
      } else {
        nextRouter.refresh();
      }
    });
  }

  return { apply, pending, locale: current };
}
