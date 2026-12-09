import { createContext, useContext, useEffect } from "react";
import { useLocale } from "@/i18n";
import { stripLocale } from "@/i18n/navigation";
import { absoluteUrl, site } from "./site";

/**
 * Per-page <head>: title, description, canonical, hreflang, Open Graph,
 * Twitter card and JSON-LD. During prerender the values are collected and
 * written into the HTML; in the browser they're updated on every navigation.
 */
export interface HeadData {
  title: string;
  description: string;
  /** Path without language, e.g. "/shop". */
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "product" | "article";
  noindex?: boolean;
  jsonLd?: object[];
}

/** Collects the page's head during prerender (a plain object the build script reads afterwards). */
export class HeadStore {
  current: (HeadData & { locale: string }) | null = null;
  set(h: HeadData & { locale: string }) {
    this.current = h;
  }
}
export const HeadContext = createContext<HeadStore | null>(null);

export function Seo(props: HeadData) {
  const store = useContext(HeadContext);
  const locale = useLocale();
  store?.set({ ...props, locale });
  useEffect(() => applyHead({ ...props, locale }), [props, locale]);
  return null;
}

export function fullTitle(title: string) {
  return title.includes("VAYRO") ? title : `${title} — VAYRO`;
}

/** The tags for a page, as HTML (used by the prerender script). */
export function headHtml(h: HeadData & { locale: string }): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const p = h.path === "/" ? "" : h.path;
  const url = absoluteUrl(`/${h.locale}${p}`);
  const image = absoluteUrl(h.image ?? `/og/og-${h.locale}.jpg`);
  const tags = [
    `<title>${esc(fullTitle(h.title))}</title>`,
    `<meta name="description" content="${esc(h.description)}">`,
    h.noindex ? `<meta name="robots" content="noindex, nofollow">` : "",
    `<link rel="canonical" href="${url}">`,
    ...(h.noindex ? [] : ["en", "ar"].map((l) => `<link rel="alternate" hreflang="${l}" href="${absoluteUrl(`/${l}${p}`)}">`)),
    h.noindex ? "" : `<link rel="alternate" hreflang="x-default" href="${absoluteUrl(`/en${p}`)}">`,
    `<meta property="og:site_name" content="VAYRO">`,
    `<meta property="og:type" content="${h.type === "product" ? "product" : "website"}">`,
    `<meta property="og:title" content="${esc(fullTitle(h.title))}">`,
    `<meta property="og:description" content="${esc(h.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${image}">`,
    `<meta property="og:image:alt" content="${esc(h.imageAlt ?? site.tagline)}">`,
    `<meta property="og:locale" content="${h.locale === "ar" ? "ar_EG" : "en_US"}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ...(h.jsonLd ?? []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  ];
  return tags.filter(Boolean).join("\n    ");
}

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function applyHead(h: HeadData & { locale: string }) {
  const p = h.path === "/" ? "" : h.path;
  document.title = fullTitle(h.title);
  setMeta("name", "description", h.description);
  setMeta("property", "og:title", fullTitle(h.title));
  setMeta("property", "og:description", h.description);
  setMeta("property", "og:url", absoluteUrl(`/${h.locale}${p}`));
  setMeta("property", "og:image", absoluteUrl(h.image ?? `/og/og-${h.locale}.jpg`));
  const robots = document.head.querySelector('meta[name="robots"]');
  if (h.noindex) setMeta("name", "robots", "noindex, nofollow");
  else robots?.remove();
  const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = absoluteUrl(`/${h.locale}${p}`);
  document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]').forEach((l) => {
    const lang = l.hreflang === "x-default" ? "en" : l.hreflang;
    l.href = absoluteUrl(`/${lang}${stripLocale(p || "/") === "/" ? "" : p}`);
  });
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach((s) => s.remove());
  for (const j of h.jsonLd ?? []) {
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.text = JSON.stringify(j);
    document.head.appendChild(s);
  }
}
