"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { usePrefs } from "@/components/layout/Preferences";
import { Link } from "@/i18n/navigation";
import { formatPrice, t as tr } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useWishlist } from "@/stores/wishlist";

export function WishlistGrid({ products, empty }: { products: Product[]; empty: string }) {
  const t = useTranslations("product");
  const { locale, currency } = usePrefs();
  const ids = useWishlist((s) => s.ids);
  const toggle = useWishlist((s) => s.toggle);
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- wishlist lives in localStorage
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  const list = products.filter((p) => ids.includes(p.id));
  if (!list.length) return <p className="text-sm text-mute">{empty}</p>;
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 md:grid-cols-4">
      {list.map((p) => (
        <li key={p.id}>
          <Link href={`/product/${p.slug}`} className="block" data-cursor="product">
            <div className="relative aspect-[4/5] overflow-hidden bg-charcoal">
              <Image src={p.images.front} alt={tr(p.name, locale)} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover" />
            </div>
            <p className="mt-3 text-sm">{tr(p.name, locale)}</p>
            <p className="text-sm text-mute tabular-nums">{formatPrice(p.prices[currency], currency, locale)}</p>
          </Link>
          <button type="button" onClick={() => toggle(p.id)} className="mt-2 text-xs text-mute underline underline-offset-4 hover:text-bone">
            {t("wishlistRemove")}
          </button>
        </li>
      ))}
    </ul>
  );
}
