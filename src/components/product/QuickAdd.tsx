import { useState } from "react";
import { PlusIcon } from "@/components/brand/Icons";
import { usePrefs } from "@/components/layout/Preferences";
import { Price } from "@/components/ui/Price";
import { useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics";
import { dropFor } from "@/lib/catalog";
import { t as tr } from "@/lib/format";
import { isSoldOut, maxPerOrder, purchasable, sizesOf } from "@/lib/stock";
import { useCatalog, useNow } from "@/lib/store-data";
import type { Product } from "@/lib/types";
import { useCart } from "@/stores/cart";
import { Modal } from "./Modal";

/**
 * "+" on a product tile: pick a size and add to cart without leaving the list.
 * One-size pieces go straight into the cart. Hidden for pieces that can't be bought yet.
 */
export function QuickAdd({ product: p }: { product: Product }) {
  const t = useTranslations("product");
  const catalog = useCatalog();
  const now = useNow();
  const { locale, isMember, currency } = usePrefs();
  const add = useCart((s) => s.add);
  const [open, setOpen] = useState(false);
  if (isSoldOut(p) || !purchasable(p, dropFor(catalog, p), isMember, now)) return null;

  const put = (size: ReturnType<typeof sizesOf>[number]) => {
    add({ productId: p.id, slug: p.slug, size, name: p.name, image: p.images.front, prices: p.prices, maxQuantity: maxPerOrder(p, size) });
    track("add_to_cart", { productId: p.id, value: p.prices[currency], currency });
    setOpen(false);
  };
  const sizes = sizesOf(p);

  return (
    <>
      <button
        type="button"
        onClick={() => (p.fit === "one-size" ? put("OS") : setOpen(true))}
        className="absolute end-2 bottom-2 z-10 flex h-9 w-9 md:bottom-14 items-center justify-center border border-silver/40 bg-ink/80 text-bone backdrop-blur transition-colors hover:bg-bone hover:text-ink md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        aria-label={`${t("quickAdd")}: ${tr(p.name, locale)}`}
      >
        <PlusIcon className="h-4 w-4" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("quickAddTitle")}>
        <p className="label">{t("quickAddTitle")}</p>
        <p className="mt-3 text-base">{tr(p.name, locale)}</p>
        <Price prices={p.prices} className="mt-1 block text-sm text-mute tabular-nums" />
        <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {sizes.map((s) => {
            const n = p.stock[s] ?? 0;
            return (
              <button
                key={s}
                type="button"
                disabled={n <= 0}
                onClick={() => put(s)}
                aria-label={n > 0 ? s : t("soldOutSize", { size: s })}
                className="border border-graphite py-3 text-sm hover:border-silver hover:bg-bone hover:text-ink disabled:text-mute/60 disabled:line-through disabled:hover:bg-transparent"
              >
                {s}
              </button>
            );
          })}
        </div>
        <Link href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="mt-6 inline-block text-xs text-mute underline underline-offset-4 hover:text-bone">
          {t("viewDetails")}
        </Link>
      </Modal>
    </>
  );
}
