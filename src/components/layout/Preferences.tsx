"use client";

import { createContext, useContext, useEffect } from "react";
import { REGIONS } from "@/lib/regions";
import type { Currency, Locale, RegionCode } from "@/lib/types";
import { useWishlist } from "@/stores/wishlist";

interface Prefs {
  locale: Locale;
  region: RegionCode;
  currency: Currency;
  userId: string | null;
  userEmail: string | null;
  isMember: boolean;
  isAdmin: boolean;
  supabaseReady: boolean;
}

const Ctx = createContext<Prefs | null>(null);

export function PreferencesProvider({ value, children }: { value: Omit<Prefs, "currency">; children: React.ReactNode }) {
  const sync = useWishlist((s) => s.sync);
  useEffect(() => {
    void sync(value.userId);
  }, [value.userId, sync]);
  return <Ctx.Provider value={{ ...value, currency: REGIONS[value.region].currency }}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PreferencesProvider");
  return v;
}
