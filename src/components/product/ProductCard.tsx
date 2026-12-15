import { Image } from "@/components/ui/Image";
import { useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { Price } from "@/components/ui/Price";
import { t as tr } from "@/lib/format";
import { LOW_STOCK_THRESHOLD, isSoldOut, sizesOf, totalStock } from "@/lib/stock";
import type { Currency, Locale, Product } from "@/lib/types";
import { QuickAdd } from "./QuickAdd";
import { RatingBadge } from "./RatingBadge";
import { WishlistButton } from "./WishlistButton";

/**
 * Product tile. On hover/focus the image swaps to the back view and the sizes in stock appear.
 */
export function ProductCard({
  product: p,
  locale,
  priority = false,
  sizes = "(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw",
}: {
  product: Product;
  locale: Locale;
  /** @deprecated prices show in every currency; CSS picks the visitor's. */
  currency?: Currency;
  priority?: boolean;
  sizes?: string;
}) {
  const t = useTranslations("product");
  const soldOut = isSoldOut(p);
  const left = totalStock(p);
  const name = tr(p.name, locale);
  const sizeList = sizesOf(p);
  return (
    <article className="group relative" data-cursor="product">
      {/* No aria-label: the link’s own text (name, colour, price) is the better label. */}
      <Link href={`/product/${p.slug}`} className="block">
        <div className={`relative aspect-[4/5] overflow-hidden bg-charcoal ${soldOut ? "grayscale" : ""}`}>
          <Image
            src={p.images.front}
            alt={`${name} — ${t("front")}`}
            fill
            sizes={sizes}
            preload={priority}
            className={`object-cover transition-all duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03] ${p.images.back ? "group-hover:opacity-0 group-focus-within:opacity-0" : ""} ${soldOut ? "opacity-50" : ""}`}
          />
          {p.images.back && (
            <Image
              src={p.images.back}
              alt=""
              fill
              sizes={sizes}
              className={`object-cover opacity-0 transition-opacity duration-700 ${soldOut ? "group-hover:opacity-50" : "group-hover:opacity-100 group-focus-within:opacity-100"}`}
            />
          )}
          <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
            {soldOut && <span className="bg-bone px-2 py-1 text-[10px] tracking-[0.2em] text-ink uppercase">{t("soldOut")}</span>}
            {!soldOut && left <= LOW_STOCK_THRESHOLD && (
              <span className="border border-silver/60 bg-ink/70 px-2 py-1 text-[10px] tracking-[0.15em] text-bone uppercase">
                {t("onlyLeftOne", { count: left })}
              </span>
            )}
            {p.editionSize && (
              <span className="bg-ink/70 px-2 py-1 text-[10px] tracking-[0.15em] text-silver uppercase">{t("edition", { total: p.editionSize })}</span>
            )}
          </div>
          {!soldOut && p.fit !== "one-size" && (
            <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-ink/80 px-3 py-3 backdrop-blur transition-transform duration-500 group-hover:translate-y-0 group-focus-within:translate-y-0 md:block">
              <p className="sr-only">{t("available")}</p>
              <ul className="flex justify-center gap-3 text-[11px] tracking-widest">
                {sizeList.map((s) => (
                  <li key={s} className={(p.stock[s] ?? 0) > 0 ? "text-bone" : "text-mute/60 line-through"}>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div>
            <h3 className="text-sm leading-snug text-bone">{name}</h3>
            <p className="mt-1 text-xs text-mute">{tr(p.colour.name, locale)}</p>
            {p.rating && p.rating.count > 0 && (
              <p className="mt-1.5">
                <RatingBadge product={p} />
              </p>
            )}
          </div>
          <Price prices={p.prices} className={`shrink-0 text-sm tabular-nums ${soldOut ? "text-mute" : ""}`} />
        </div>
      </Link>
      <WishlistButton productId={p.id} className="absolute end-2 top-2 p-2" />
      {/* Sits over the bottom corner of the photo (the photo is 4:5, so its bottom is at 125% of the width). */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5] [&>*]:pointer-events-auto">
        <QuickAdd product={p} />
      </div>
    </article>
  );
}
