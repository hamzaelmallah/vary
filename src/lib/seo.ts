import type { Metadata } from "next";

/** Canonical + hreflang alternates for a path that exists in both languages. */
export function alternates(locale: string, path: string): Metadata["alternates"] {
  const p = path === "/" ? "" : path;
  return {
    canonical: `/${locale}${p}`,
    languages: { en: `/en${p}`, ar: `/ar${p}`, "x-default": `/en${p}` },
  };
}
