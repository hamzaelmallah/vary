import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocale } from "@/i18n";
import { getSupabase, supabaseConfigured } from "@/lib/supabase.js";
import { DEFAULT_REGION, REGION_COOKIE, REGIONS, isRegion } from "@/lib/regions";
import type { Currency, Locale, RegionCode } from "@/lib/types";
import { useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";

export interface Profile {
  fullName: string | null;
  isMember: boolean;
  isAdmin: boolean;
}

interface Prefs extends Profile {
  locale: Locale;
  region: RegionCode;
  currency: Currency;
  userId: string | null;
  userEmail: string | null;
  supabaseReady: boolean;
  /** True once we know whether someone is signed in. */
  authReady: boolean;
  setRegion: (r: RegionCode) => void;
  refreshProfile: () => Promise<void>;
}

const Ctx = createContext<Prefs | null>(null);

/* Region lives in a cookie (set by the gate / switchers). The tiny inline boot
   script copies it to <html data-region> before the page paints, so prices in
   the right currency show instantly, even before JavaScript runs. */
const YEAR = 60 * 60 * 24 * 365;
export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${YEAR}; samesite=lax`;
}
const regionListeners = new Set<() => void>();
function readRegion(): RegionCode {
  const v = document.documentElement.dataset.region;
  return isRegion(v) ? v : DEFAULT_REGION;
}
function writeRegion(r: RegionCode) {
  setCookie(REGION_COOKIE, r);
  document.documentElement.dataset.region = r;
  regionListeners.forEach((l) => l());
}
const subscribeRegion = (cb: () => void) => {
  regionListeners.add(cb);
  return () => regionListeners.delete(cb);
};

const EMPTY: Profile = { fullName: null, isMember: false, isAdmin: false };

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const region = useSyncExternalStore(subscribeRegion, readRegion, () => DEFAULT_REGION);
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null);
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const syncWishlist = useWishlist((s) => s.sync);

  // Saved cart + wishlist come from this device's storage, after hydration.
  useEffect(() => {
    void useCart.persist.rehydrate();
    void useWishlist.persist.rehydrate();
  }, []);

  const loadProfile = useCallback(async (id: string | null) => {
    if (!id) return setProfile(EMPTY);
    const db = await getSupabase();
    const { data } = (await db?.from("profiles").select("full_name, early_access, is_admin").eq("id", id).maybeSingle()) ?? { data: null };
    setProfile({ fullName: data?.full_name ?? null, isMember: Boolean(data?.early_access), isAdmin: Boolean(data?.is_admin) });
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    let unsub: (() => void) | undefined;
    let alive = true;
    void getSupabase().then(async (db) => {
      if (!db || !alive) return;
      const { data } = await db.auth.getSession();
      const u = data.session?.user;
      setUser(u ? { id: u.id, email: u.email ?? null } : null);
      await loadProfile(u?.id ?? null);
      setAuthReady(true);
      const sub = db.auth.onAuthStateChange((_e, session) => {
        const su = session?.user;
        setUser(su ? { id: su.id, email: su.email ?? null } : null);
        void loadProfile(su?.id ?? null);
      });
      unsub = () => sub.data.subscription.unsubscribe();
    });
    return () => {
      alive = false;
      unsub?.();
    };
  }, [loadProfile]);

  useEffect(() => {
    void syncWishlist(user?.id ?? null);
  }, [user?.id, syncWishlist]);

  const value = useMemo<Prefs>(
    () => ({
      locale,
      region,
      currency: REGIONS[region].currency,
      userId: user?.id ?? null,
      userEmail: user?.email ?? null,
      ...profile,
      supabaseReady: supabaseConfigured,
      authReady,
      setRegion: writeRegion,
      refreshProfile: () => loadProfile(user?.id ?? null),
    }),
    [locale, region, user, profile, authReady, loadProfile],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PreferencesProvider");
  return v;
}
