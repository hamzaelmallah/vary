import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "@/i18n";
import { readRecent } from "@/lib/recent";
import { useCatalog } from "@/lib/store-data";
import { ProductCard } from "./ProductCard";

/** The last few products this browser looked at (not the one on screen). Shows nothing on a first visit. */
export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const t = useTranslations("product");
  const locale = useLocale();
  const catalog = useCatalog();
  const [slugs, setSlugs] = useState<string[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the list lives in this browser's storage
  useEffect(() => setSlugs(readRecent()), [exclude]);
  const products = slugs
    .filter((s) => s !== exclude)
    .map((s) => catalog.products.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="recent" className="mx-auto mt-32 max-w-[1600px] px-4 sm:px-8">
      <h2 id="recent" className="display text-xl sm:text-2xl">{t("recentlyViewed")}</h2>
      <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} locale={locale} />
        ))}
      </div>
    </section>
  );
}
