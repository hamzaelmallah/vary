import { matchPath } from "react-router";
import type { ComponentType } from "react";

/**
 * Every page, loaded on demand (code splitting). The route list below is the
 * single source of truth for the router, the prerender script and the sitemap.
 */
export const pageLoaders = {
  home: () => import("@/pages/Home"),
  shop: () => import("@/pages/Shop"),
  product: () => import("@/pages/Product"),
  drops: () => import("@/pages/Drops"),
  drop: () => import("@/pages/Drop"),
  checkout: () => import("@/pages/Checkout"),
  success: () => import("@/pages/Success"),
  login: () => import("@/pages/Login"),
  signup: () => import("@/pages/Signup"),
  reset: () => import("@/pages/ResetPassword"),
  authCallback: () => import("@/pages/AuthCallback"),
  account: () => import("@/pages/Account"),
  wishlist: () => import("@/pages/Wishlist"),
  story: () => import("@/pages/Story"),
  sizeGuide: () => import("@/pages/SizeGuide"),
  shipping: () => import("@/pages/ShippingReturns"),
  faq: () => import("@/pages/Faq"),
  contact: () => import("@/pages/Contact"),
  privacy: () => import("@/pages/Privacy"),
  terms: () => import("@/pages/Terms"),
  track: () => import("@/pages/Track"),
  unsubscribe: () => import("@/pages/Unsubscribe"),
  admin: () => import("@/pages/admin/Admin"),
  notFound: () => import("@/pages/NotFound"),
} satisfies Record<string, () => Promise<{ default: ComponentType }>>;

export type PageName = keyof typeof pageLoaders;

export interface RouteDef {
  path: string;
  page: PageName;
  /** Prerendered to static HTML and listed in the sitemap. */
  static?: boolean;
  /** Keep out of search engines. */
  noindex?: boolean;
}

export const ROUTES: RouteDef[] = [
  { path: "", page: "home", static: true },
  { path: "shop", page: "shop", static: true },
  { path: "product/:slug", page: "product" },
  { path: "drops", page: "drops", static: true },
  { path: "drops/:slug", page: "drop" },
  { path: "checkout", page: "checkout", noindex: true },
  { path: "checkout/success", page: "success", noindex: true },
  { path: "login", page: "login", noindex: true },
  { path: "signup", page: "signup", noindex: true },
  { path: "reset-password", page: "reset", noindex: true },
  { path: "auth/callback", page: "authCallback", noindex: true },
  { path: "account", page: "account", noindex: true },
  { path: "wishlist", page: "wishlist", noindex: true },
  { path: "story", page: "story", static: true },
  { path: "size-guide", page: "sizeGuide", static: true },
  { path: "shipping-returns", page: "shipping", static: true },
  { path: "faq", page: "faq", static: true },
  { path: "contact", page: "contact", static: true },
  { path: "privacy", page: "privacy", static: true },
  { path: "terms", page: "terms", static: true },
  { path: "track", page: "track", static: true },
  { path: "unsubscribe", page: "unsubscribe", noindex: true },
  { path: "admin/*", page: "admin", noindex: true },
];

/** Which page does a full URL path ("/ar/product/x") show? */
export function matchPage(pathname: string): { page: PageName; params: Record<string, string | undefined> } {
  for (const r of ROUTES) {
    const m = matchPath({ path: `/:locale/${r.path}`, end: true }, pathname);
    if (m && (m.params.locale === "en" || m.params.locale === "ar")) return { page: r.page, params: m.params };
  }
  return { page: "notFound", params: {} };
}

const loaded = new Map<PageName, ComponentType>();
const pending = new Map<PageName, Promise<ComponentType>>();

export function loadPage(name: PageName): Promise<ComponentType> {
  let p = pending.get(name);
  if (!p) {
    p = pageLoaders[name]().then((m) => {
      loaded.set(name, m.default);
      return m.default;
    });
    pending.set(name, p);
  }
  return p;
}

export function loadedPage(name: PageName): ComponentType | undefined {
  return loaded.get(name);
}

/** Warm the code for a link the visitor is about to click. */
export function preloadPath(path: string) {
  if (typeof window === "undefined") return;
  void loadPage(matchPage(path.split(/[?#]/)[0]).page).catch(() => {});
}
