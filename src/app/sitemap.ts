import type { MetadataRoute } from "next";
import { loadCatalog } from "@/lib/catalog";
import { site } from "@/lib/site";
import { getAdminSupabase } from "@/lib/supabase/server";

const STATIC = ["", "/shop", "/drops", "/story", "/size-guide", "/shipping-returns", "/faq", "/contact", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await loadCatalog(getAdminSupabase());
  const paths = [
    ...STATIC,
    ...catalog.products.map((p) => `/product/${p.slug}`),
    ...catalog.drops.map((d) => `/drops/${d.slug}`),
  ];
  return paths.flatMap((p) =>
    (["en", "ar"] as const).map((locale) => ({
      url: `${site.url}/${locale}${p}`,
      changeFrequency: p.startsWith("/product") || p.startsWith("/drops") ? ("daily" as const) : ("weekly" as const),
      priority: p === "" ? 1 : p.startsWith("/product") ? 0.8 : 0.6,
      alternates: { languages: { en: `${site.url}/en${p}`, ar: `${site.url}/ar${p}` } },
    })),
  );
}
export const revalidate = 3600;
