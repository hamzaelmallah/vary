import { getSupabase, supabaseConfigured } from "@/lib/supabase.js";
import type { Currency, Locale } from "./types";

/**
 * Anonymous shop analytics: what people look at, add and buy, so the admin
 * Overview can show where shoppers drop off. No cookies and no personal data:
 * a random id for this browser tab's visit, the page, and the product.
 *
 * Every event is also pushed to window.dataLayer, so a tag manager or ad pixel
 * added later picks the same events up without code changes.
 */
export type EventName = "page_view" | "product_view" | "add_to_cart" | "begin_checkout" | "purchase" | "search" | "signup";

interface EventData {
  productId?: string;
  value?: number;
  currency?: Currency;
  locale?: Locale;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

function session(): string {
  try {
    let s = sessionStorage.getItem("vayro_sid");
    if (!s) {
      s = crypto.randomUUID().replace(/-/g, "").slice(0, 20);
      sessionStorage.setItem("vayro_sid", s);
    }
    return s;
  } catch {
    return "nostorage0";
  }
}

/** The site that sent this visit (instagram.com, google.com…), once per visit. */
function referrer(): string | null {
  try {
    if (sessionStorage.getItem("vayro_ref_sent")) return null;
    sessionStorage.setItem("vayro_ref_sent", "1");
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, "") : "";
    const utm = new URLSearchParams(location.search).get("utm_source");
    return utm || (host && host !== location.hostname ? host : null);
  } catch {
    return null;
  }
}

export function track(name: EventName, data: EventData = {}): void {
  if (typeof window === "undefined") return;
  // Respect "Do Not Track" / Global Privacy Control.
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
  (window.dataLayer ??= []).push({ event: name, ...data });
  if (!supabaseConfigured) return;
  const send = async () => {
    const db = await getSupabase();
    await db?.rpc("track_event", {
      p_name: name,
      p_session: session(),
      p_path: location.pathname.slice(0, 200),
      p_product_id: data.productId ?? null,
      p_value: data.value ?? null,
      p_currency: data.currency ?? null,
      p_locale: data.locale ?? (document.documentElement.lang === "ar" ? "ar" : "en"),
      p_referrer: referrer(),
    });
  };
  const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
  idle(() => void send().catch(() => {}));
}
