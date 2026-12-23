import { useLocale, useTranslations } from "@/i18n";
import { formatNumber } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Stars } from "./Stars";

/** "★★★★☆ (12)" from approved reviews. Shows nothing before the first one. */
export function RatingBadge({ product, size = "sm" }: { product: Product; size?: "sm" | "md" }) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const r = product.rating;
  if (!r || r.count === 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-mute">
      <Stars value={r.average} className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      <span aria-hidden="true">({formatNumber(r.count, locale)})</span>
      <span className="sr-only">{t("summary", { avg: r.average.toFixed(1), count: r.count })}</span>
    </span>
  );
}
