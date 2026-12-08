"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { HeartIcon } from "@/components/brand/Icons";
import { useWishlist } from "@/stores/wishlist";

export function WishlistButton({ productId, className = "", withLabel = false }: { productId: string; className?: string; withLabel?: boolean }) {
  const t = useTranslations("product");
  const ids = useWishlist((s) => s.ids);
  const toggle = useWishlist((s) => s.toggle);
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- wishlist lives in localStorage
  useEffect(() => setMounted(true), []);
  const on = mounted && ids.includes(productId);
  const label = on ? t("wishlistRemove") : t("wishlistAdd");
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId);
      }}
      aria-pressed={on}
      aria-label={withLabel ? undefined : label}
      className={`inline-flex items-center gap-2 transition-colors ${on ? "text-bone" : "text-bone/70 hover:text-bone"} ${className}`}
    >
      <HeartIcon className="h-5 w-5" filled={on} />
      {withLabel && <span className="text-xs tracking-[0.25em] uppercase">{label}</span>}
    </button>
  );
}
