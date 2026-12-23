import { useTranslations } from "@/i18n";
import { useEffect, useRef, useState } from "react";
import { WaitlistForm } from "@/components/forms/WaitlistForm";
import { usePrefs } from "@/components/layout/Preferences";
import { Link } from "@/i18n/navigation";
import { Price } from "@/components/ui/Price";
import { formatDate, t as tr } from "@/lib/format";
import { EDITION_LIMIT_PER_ORDER, LOW_STOCK_THRESHOLD, maxPerOrder } from "@/lib/stock";
import { track } from "@/lib/analytics";
import { CashIcon, LockIcon, ReturnIcon } from "@/components/brand/Icons";
import type { Product, Size } from "@/lib/types";
import { useCart } from "@/stores/cart";
import { Countdown } from "./Countdown";
import { FitFinder } from "./FitFinder";
import { Modal } from "./Modal";
import { SizeGuideTable } from "./SizeGuideTable";
import { WishlistButton } from "./WishlistButton";

export interface PurchaseState {
  canBuy: boolean;
  phase: "none" | "upcoming" | "early-access" | "live" | "sold-out";
  releaseAt?: string;
  earlyAt?: string;
  dropSlug?: string;
}

export function PurchasePanel({ product: p, sizes, state }: { product: Product; sizes: Size[]; state: PurchaseState }) {
  const t = useTranslations("product");
  const ts = useTranslations("sizeGuide");
  const { locale, isMember, userId, region, currency } = usePrefs();
  const add = useCart((s) => s.add);
  const oneSize = p.fit === "one-size";
  const [size, setSize] = useState<Size | null>(oneSize ? "OS" : null);
  const [guide, setGuide] = useState(false);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const cta = useRef<HTMLDivElement>(null);
  const sizePicker = useRef<HTMLFieldSetElement>(null);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  // Phones: once you scroll PAST the main "Add to cart" button, a slim bar keeps it one tap away.
  // It must not appear before you reach that button, or it covers the product while you read it.
  useEffect(() => {
    const el = cta.current;
    const footer = document.querySelector("footer");
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === el) setScrolledPast(!e.isIntersecting && e.boundingClientRect.top < 0);
        else setFooterVisible(e.isIntersecting);
      }
    });
    io.observe(el);
    if (footer) io.observe(footer);
    return () => io.disconnect();
  }, []);

  const total = sizes.reduce((n, s) => n + (p.stock[s] ?? 0), 0);
  const soldOut = total <= 0;
  const qty = size ? (p.stock[size] ?? 0) : 0;
  const notReleased = !state.canBuy && (state.phase === "upcoming" || state.phase === "early-access");

  function addToCart() {
    if (!size) {
      setError(true);
      sizePicker.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      sizePicker.current?.querySelector<HTMLButtonElement>("[role=radio]")?.focus({ preventScroll: true });
      return;
    }
    add({ productId: p.id, slug: p.slug, size, name: p.name, image: p.images.front, prices: p.prices, maxQuantity: maxPerOrder(p, size) });
    track("add_to_cart", { productId: p.id, value: p.prices[currency], currency });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="space-y-8">
      {p.editionSize ? (
        <p className="text-xs tracking-[0.15em] text-silver uppercase">
          {soldOut ? t("edition", { total: p.editionSize }) : t("editionLeft", { left: total, total: p.editionSize })}
        </p>
      ) : null}

      {notReleased && state.releaseAt && (
        <div className="space-y-6 border border-graphite p-6">
          <p className="label">{t("releasesIn")}</p>
          <Countdown target={isMember && state.earlyAt ? state.earlyAt : state.releaseAt} />
          <p className="text-sm text-mute">
            {state.phase === "early-access" ? t("earlyAccessOpen") : t("memberEarly", { date: formatDate(state.earlyAt ?? state.releaseAt, locale, true) })}
          </p>
          <WaitlistForm kind="drop" productId={p.id} dropSlug={state.dropSlug} cta={t("notifyMe")} done={t("notifyDone")} />
          {!isMember && (
            <Link href={userId ? "/account#membership" : "/signup"} className="block text-center text-xs tracking-[0.25em] text-silver uppercase underline underline-offset-4">
              {t("memberCta")}
            </Link>
          )}
        </div>
      )}

      {!notReleased && soldOut && (
        <div className="space-y-4">
          <p className="inline-block bg-bone px-3 py-1.5 text-xs tracking-[0.25em] text-ink uppercase">{t("soldOut")}</p>
          <WaitlistForm kind="restock" productId={p.id} cta={t("restock")} done={t("restockDone")} />
        </div>
      )}

      {!notReleased && !soldOut && (
        <>
          {!oneSize && (
            <fieldset ref={sizePicker} className="scroll-mt-24">
              <div className="mb-4 flex items-center justify-between">
                <legend className="label">{t("size")}</legend>
                <button type="button" onClick={() => setGuide(true)} className="text-xs text-bone/80 underline underline-offset-4 hover:text-bone">
                  {t("sizeGuide")}
                </button>
              </div>
              <div className="mb-4">
                <FitFinder
                  product={p}
                  sizes={sizes}
                  onPick={(s) => {
                    setSize(s);
                    setError(false);
                  }}
                />
              </div>
              <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label={t("selectSize")}>
                {sizes.map((s) => {
                  const n = p.stock[s] ?? 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={size === s}
                      aria-label={n > 0 ? s : t("soldOutSize", { size: s })}
                      onClick={() => {
                        setSize(s);
                        setError(false);
                      }}
                      className={`relative py-3 text-xs transition-colors ${
                        size === s ? "bg-bone text-ink" : n > 0 ? "border border-graphite hover:border-silver" : "border border-graphite/60 text-mute/70 line-through"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div aria-live="polite" className="min-h-5 text-sm">
            {error && <p className="text-danger">{t("selectSize")}</p>}
            {!error && size && qty > 0 && qty <= LOW_STOCK_THRESHOLD && (
              <p className="flex items-center gap-2 text-bone">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffb74d]" aria-hidden="true" />
                {oneSize ? t("onlyLeftOne", { count: qty }) : t("onlyLeft", { count: qty, size })}
              </p>
            )}
            {!error && size && qty > LOW_STOCK_THRESHOLD && (
              <p className="flex items-center gap-2 text-mute">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> {t("inStock")}
              </p>
            )}
          </div>

          {size && qty === 0 ? (
            <WaitlistForm kind="restock" productId={p.id} size={size} cta={t("restock")} done={t("restockDone")} />
          ) : (
            <div className="flex gap-3" ref={cta}>
              <button
                type="button"
                onClick={addToCart}
                className="flex-1 bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase transition-colors hover:bg-silver"
              >
                {added ? t("added") : t("addToCart")}
              </button>
              <WishlistButton productId={p.id} className="border border-graphite px-4 hover:border-silver" />
            </div>
          )}
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-mute">
            {region === "EG" && (
              <li className="flex items-center gap-1.5"><CashIcon className="h-4 w-4 text-silver" /> {t("trustCod")}</li>
            )}
            <li className="flex items-center gap-1.5"><ReturnIcon className="h-4 w-4 text-silver" /> {t("trustReturns")}</li>
            <li className="flex items-center gap-1.5"><LockIcon className="h-4 w-4 text-silver" /> {t("trustSecure")}</li>
          </ul>
          {p.editionSize ? <p className="-mt-4 text-xs text-mute">{t("editionLimit", { count: EDITION_LIMIT_PER_ORDER })}</p> : null}
        </>
      )}
      {!notReleased && !soldOut && !(size && qty === 0) && (
        <div
          className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-graphite bg-ink/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md transition-transform duration-300 lg:hidden ${
            scrolledPast && !footerVisible ? "translate-y-0" : "pointer-events-none translate-y-full"
          }`}
          aria-hidden={!scrolledPast || footerVisible}
          inert={!scrolledPast || footerVisible}
        >
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate">{oneSize ? tr(p.name, locale) : t("stickySize", { size: size ?? "—" })}</p>
            <Price prices={p.prices} className="text-xs text-mute tabular-nums" />
          </div>
          <button type="button" onClick={addToCart} className="bg-bone px-6 py-3 text-xs font-medium tracking-[0.3em] text-ink uppercase">
            {added ? t("added") : size ? t("addToCart") : t("chooseSize")}
          </button>
        </div>
      )}
      {(notReleased || soldOut) && <WishlistButton productId={p.id} withLabel className="text-mute" />}

      <Modal open={guide} onClose={() => setGuide(false)} title={ts("title")}>
        <SizeGuideTable />
      </Modal>
    </div>
  );
}
