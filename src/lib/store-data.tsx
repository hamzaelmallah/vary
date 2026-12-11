import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { tryRead } from "@/lib/net";
import { getSupabase, supabaseConfigured } from "@/lib/supabase.js";
import { loadCatalog } from "./catalog";
import type { Catalog } from "./types";

/**
 * Catalogue data for every page.
 * - At build time the prerender script fetches it (from Supabase, or the
 *   sample data) and embeds it in each page, so HTML and first render match.
 * - In the browser it then refreshes once from Supabase, so stock and prices
 *   are always live even between deploys.
 */
const Ctx = createContext<Catalog | null>(null);

export function CatalogProvider({ initial, children }: { initial: Catalog; children: React.ReactNode }) {
  const [catalog, setCatalog] = useState(initial);
  useEffect(() => {
    if (!supabaseConfigured) return;
    let alive = true;
    const run = async () => {
      const read = await tryRead(async () => loadCatalog(await getSupabase()));
      if (alive && !read.failed && read.data.source === "supabase") setCatalog(read.data);
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 600));
    idle(() => void run());
    return () => {
      alive = false;
    };
  }, []);
  return <Ctx.Provider value={catalog}>{children}</Ctx.Provider>;
}

export function useCatalog(): Catalog {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCatalog must be used inside CatalogProvider");
  return c;
}

/* ---------- time: the build's clock until the page is interactive, then the real one ---------- */

const BuildTime = createContext<number>(0);
let clock = Date.now();
const listeners = new Set<() => void>();
let timer: number | undefined;

function subscribeClock(cb: () => void) {
  listeners.add(cb);
  clock = Date.now();
  if (timer === undefined) {
    timer = window.setInterval(() => {
      clock = Date.now();
      listeners.forEach((l) => l());
    }, 30_000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Keeps "now" identical between the prerendered HTML and the first browser render, then goes live. */
export function NowProvider({ buildTime, children }: { buildTime: number; children: React.ReactNode }) {
  return <BuildTime.Provider value={buildTime}>{children}</BuildTime.Provider>;
}

export function useNow(): number {
  const buildTime = useContext(BuildTime);
  return useSyncExternalStore(subscribeClock, () => clock, () => buildTime);
}

/** Force "now" to update immediately (e.g. when a countdown reaches zero). */
export function bumpClock() {
  clock = Date.now();
  listeners.forEach((l) => l());
}

/* A one-second ticker for countdowns. null until the page is interactive. */
let second = 0;
const secondListeners = new Set<() => void>();
let secondTimer: number | undefined;
function subscribeSecond(cb: () => void) {
  secondListeners.add(cb);
  second = Date.now();
  if (secondTimer === undefined) {
    secondTimer = window.setInterval(() => {
      second = Date.now();
      secondListeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    secondListeners.delete(cb);
    if (secondListeners.size === 0) {
      window.clearInterval(secondTimer);
      secondTimer = undefined;
    }
  };
}
export function useSecondTicker(): number | null {
  return useSyncExternalStore(
    subscribeSecond,
    () => {
      if (!second) second = Date.now();
      return second;
    },
    () => null,
  );
}

const noop = () => () => {};
/** False during prerender and the first browser render; true once the page is interactive. */
export function useMounted(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
