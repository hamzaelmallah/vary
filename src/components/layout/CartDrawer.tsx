"use client";

import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { CloseIcon, MinusIcon, PlusIcon } from "@/components/brand/Icons";
import { lockScroll } from "@/components/motion/MotionRoot";
import { Link } from "@/i18n/navigation";
import { formatPrice, t as tr } from "@/lib/format";
import { REGIONS } from "@/lib/regions";
import type { Locale } from "@/lib/types";
import { cartSubtotal, useCart } from "@/stores/cart";
import { usePrefs } from "./Preferences";

export function CartDrawer() {
  const t = useTranslations("cart");
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const { currency, region } = usePrefs();
  const { items, open, setOpen, setQuantity, remove } = useCart();
  const panel = useRef<HTMLDivElement>(null);
  const rtl = locale === "ar";

  useEffect(() => {
    lockScroll(open);
    if (open) panel.current?.focus();
  }, [open]);

  const subtotal = cartSubtotal(items, currency);
  const free = REGIONS[region].shipping.freeOver;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <m.div
            className="absolute inset-0 bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <m.aside
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            className="absolute inset-y-0 end-0 flex w-full max-w-md flex-col border-s border-graphite bg-charcoal outline-none"
            initial={{ x: rtl ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: rtl ? "-100%" : "100%" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between border-b border-graphite px-6 py-5">
              <h2 id="cart-title" className="display text-sm">{t("title")}</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-2" aria-label={tc("close")}>
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
                <p className="text-mute">{t("empty")}</p>
                <Link href="/shop" onClick={() => setOpen(false)} className="border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">
                  {t("emptyCta")}
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-graphite overflow-y-auto px-6" data-lenis-prevent>
                  {items.map((i) => (
                    <li key={`${i.productId}-${i.size}`} className="flex gap-4 py-5">
                      <Link href={`/product/${i.slug}`} onClick={() => setOpen(false)} className="relative h-28 w-22 shrink-0 overflow-hidden bg-graphite">
                        <Image src={i.image} alt={tr(i.name, locale)} fill sizes="88px" className="object-cover" />
                      </Link>
                      <div className="flex flex-1 flex-col">
                        <div className="flex justify-between gap-3">
                          <p className="text-sm leading-snug">{tr(i.name, locale)}</p>
                          <p className="text-sm tabular-nums">{formatPrice((i.prices[currency] ?? 0) * i.quantity, currency, locale)}</p>
                        </div>
                        <p className="mt-1 text-xs text-mute">{i.size === "OS" ? "One size" : i.size}</p>
                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex items-center border border-graphite">
                            <button type="button" className="p-2" onClick={() => setQuantity(i.productId, i.size, i.quantity - 1)} aria-label={t("decrease")}>
                              <MinusIcon className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">{i.quantity}</span>
                            <button
                              type="button"
                              className="p-2 disabled:opacity-30"
                              disabled={i.quantity >= i.maxQuantity}
                              onClick={() => setQuantity(i.productId, i.size, i.quantity + 1)}
                              aria-label={t("increase")}
                            >
                              <PlusIcon className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button type="button" onClick={() => remove(i.productId, i.size)} className="text-xs text-mute underline underline-offset-4 hover:text-bone">
                            {t("remove")}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-graphite px-6 py-6">
                  {subtotal < free && (
                    <div className="mb-5">
                      <div className="h-px w-full bg-graphite">
                        <div className="h-px bg-silver transition-all" style={{ width: `${Math.min(100, (subtotal / free) * 100)}%` }} />
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span>{t("subtotal")}</span>
                    <span className="tabular-nums">{formatPrice(subtotal, currency, locale)}</span>
                  </div>
                  <p className="mt-1 text-xs text-mute">{t("shippingNote")}</p>
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    className="mt-5 block bg-bone py-4 text-center text-xs font-medium tracking-[0.35em] text-ink uppercase transition-colors hover:bg-silver"
                  >
                    {t("checkout")}
                  </Link>
                </div>
              </>
            )}
          </m.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
