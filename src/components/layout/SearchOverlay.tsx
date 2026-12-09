import { AnimatePresence, m } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "@/components/brand/Icons";
import { lockScroll } from "@/components/motion/MotionRoot";
import { Image } from "@/components/ui/Image";
import { Price } from "@/components/ui/Price";
import { useLocale, useTranslations } from "@/i18n";
import { Link, useRouter } from "@/i18n/navigation";
import { t as tr } from "@/lib/format";
import { useCatalog } from "@/lib/store-data";
import { isSoldOut } from "@/lib/stock";
import { searchText } from "@/lib/search";


/** Instant product search. Enter (or "See all") opens the shop filtered by the query. */
export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("search");
  const tc = useTranslations("common");
  const ts = useTranslations("shop");
  const locale = useLocale();
  const router = useRouter();
  const { products } = useCatalog();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    lockScroll(open);
    if (open) requestAnimationFrame(() => input.current?.focus());
  }, [open]);

  const term = q.trim().toLowerCase();
  const hits = useMemo(
    () => (term ? products.filter((p) => p.active && searchText(p).includes(term)).sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b))).slice(0, 6) : []),
    [products, term],
  );
  const suggestions = useMemo(() => [...new Set(products.filter((p) => p.active).map((p) => p.category))].slice(0, 5), [products]);

  function go(e: React.FormEvent) {
    e.preventDefault();
    if (!term) return;
    onClose();
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label={t("label")}
          className="fixed inset-0 z-[70] bg-ink/95 backdrop-blur-md"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
        >
          <div className="mx-auto flex h-full max-w-3xl flex-col px-4 pt-6 sm:px-8 sm:pt-16">
            <form role="search" onSubmit={go} className="flex items-center gap-3 border-b border-graphite pb-3 transition-colors focus-within:border-bone">
              <SearchIcon className="h-5 w-5 shrink-0 text-mute" />
              <label htmlFor="site-search" className="sr-only">{t("label")}</label>
              <input
                ref={input}
                id="site-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("placeholder")}
                aria-controls={listId}
                className="min-w-0 flex-1 bg-transparent py-2 text-xl text-bone placeholder:text-mute focus:outline-none focus-visible:outline-none sm:text-3xl [&::-webkit-search-cancel-button]:hidden"
              />
              <button type="button" onClick={onClose} className="p-2 text-bone/80 hover:text-bone" aria-label={tc("close")}>
                <CloseIcon className="h-6 w-6" />
              </button>
            </form>

            <div className="flex-1 overflow-y-auto py-8" id={listId} aria-live="polite">
              {!term && (
                <div>
                  <p className="label mb-4">{t("popular")}</p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((c) => (
                      <button key={c} type="button" onClick={() => setQ(c)} className="border border-graphite px-4 py-2 text-xs tracking-[0.2em] uppercase hover:border-silver">
                        {ts.has(`categories.${c}`) ? ts(`categories.${c}`) : c}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {term && hits.length === 0 && <p className="text-sm text-mute">{t("none", { q: q.trim() })}</p>}
              {hits.length > 0 && (
                <>
                  <ul className="divide-y divide-graphite/70">
                    {hits.map((p) => (
                      <li key={p.id}>
                        <Link href={`/product/${p.slug}`} onClick={onClose} className="flex items-center gap-4 py-3 hover:bg-charcoal/60">
                          <span className="relative h-16 w-12 shrink-0 overflow-hidden bg-charcoal">
                            <Image src={p.images.front} alt="" fill sizes="48px" className="object-cover" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{tr(p.name, locale)}</span>
                            <span className="block text-xs text-mute">{tr(p.colour.name, locale)}{isSoldOut(p) ? ` · ${t("soldOut")}` : ""}</span>
                          </span>
                          <Price prices={p.prices} className="text-sm" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <button onClick={go} className="mt-6 text-xs tracking-[0.25em] uppercase underline underline-offset-4">
                    {t("seeAll", { q: q.trim() })}
                  </button>
                </>
              )}
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
