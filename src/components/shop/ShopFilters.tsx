import { useTranslations } from "@/i18n";
import { useSearchParams } from "react-router";
import { useState, useTransition } from "react";
import { CloseIcon } from "@/components/brand/Icons";
import { usePathname, useRouter } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { Currency, Locale } from "@/lib/types";

export interface FilterOptions {
  collections: { value: string; label: string }[];
  categories: { value: string; label: string; count: number }[];
  sizes: string[];
  colours: { value: string; label: string; hex: string }[];
  maxPrice: number;
  currency: Currency;
  locale: Locale;
  total: number;
}

type MultiKey = "category" | "size" | "colour";

export function ShopFilters({ o }: { o: FilterOptions }) {
  const t = useTranslations("shop");
  const router = useRouter();
  const pathname = usePathname();
  const [params] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function update(mutate: (p: URLSearchParams) => void) {
    const p = new URLSearchParams(params.toString());
    mutate(p);
    const qs = p.toString();
    start(() => router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { preventScrollReset: true }));
  }

  const list = (k: string) => (params.get(k) ?? "").split(",").filter(Boolean);
  const toggle = (k: MultiKey, v: string) =>
    update((p) => {
      const cur = list(k);
      const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
      if (next.length) p.set(k, next.join(","));
      else p.delete(k);
    });

  const max = Number(params.get("max") ?? o.maxPrice);
  // How many filters are on, shown on the phone "Filters" button.
  const activeCount =
    (["category", "size", "colour"] as const).reduce((n, k) => n + list(k).length, 0) +
    (params.get("collection") ? 1 : 0) +
    (params.get("max") ? 1 : 0) +
    (params.get("stock") === "1" ? 1 : 0);
  const chip = (on: boolean) =>
    `border px-3 py-2 text-xs transition-colors ${on ? "border-silver bg-silver text-ink" : "border-graphite text-bone/80 hover:border-steel"}`;

  const body = (
    <div className="space-y-10">
      <fieldset>
        <legend className="label mb-4">{t("collection")}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(!params.get("collection"))} aria-pressed={!params.get("collection")} onClick={() => update((p) => p.delete("collection"))}>
            {t("all")}
          </button>
          {o.collections.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-pressed={params.get("collection") === c.value}
              className={chip(params.get("collection") === c.value)}
              onClick={() => update((p) => p.set("collection", c.value))}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label mb-4">{t("category")}</legend>
        <ul className="space-y-2.5">
          {o.categories.map((c) => (
            <li key={c.value}>
              <label className={`flex cursor-pointer items-center gap-3 text-sm ${c.count === 0 ? "text-mute/70" : "text-bone/85"}`}>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#C9CBD1]"
                  checked={list("category").includes(c.value)}
                  onChange={() => toggle("category", c.value)}
                />
                <span className="flex-1">{c.label}</span>
                <span className="text-xs text-mute tabular-nums">{c.count}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="label mb-4">{t("size")}</legend>
        <div className="flex flex-wrap gap-2">
          {o.sizes.map((s) => (
            <button key={s} type="button" aria-pressed={list("size").includes(s)} className={`${chip(list("size").includes(s))} min-w-12`} onClick={() => toggle("size", s)}>
              {s === "OS" ? "One size" : s}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label mb-4">{t("colour")}</legend>
        <div className="flex flex-wrap gap-2">
          {o.colours.map((c) => (
            <button key={c.value} type="button" aria-pressed={list("colour").includes(c.value)} className={`${chip(list("colour").includes(c.value))} inline-flex items-center gap-2`} onClick={() => toggle("colour", c.value)}>
              <span className="h-3 w-3 rounded-full border border-steel" style={{ background: c.hex }} aria-hidden="true" />
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label mb-4">{t("price")}</legend>
        <label htmlFor="price-max" className="mb-3 block text-sm text-bone/85">
          {t("priceMax", { price: formatPrice(max, o.currency, o.locale) })}
        </label>
        <input
          id="price-max"
          type="range"
          min={0}
          max={o.maxPrice}
          step={o.currency === "EGP" ? 100 : 5}
          defaultValue={max}
          onPointerUp={(e) => update((p) => p.set("max", (e.target as HTMLInputElement).value))}
          onKeyUp={(e) => update((p) => p.set("max", (e.target as HTMLInputElement).value))}
          className="w-full accent-[#C9CBD1]"
        />
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 text-sm text-bone/85">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[#C9CBD1]"
          checked={params.get("stock") === "1"}
          onChange={(e) => update((p) => (e.target.checked ? p.set("stock", "1") : p.delete("stock")))}
        />
        {t("inStockOnly")}
      </label>

      <button type="button" onClick={() => start(() => router.replace(pathname, { preventScrollReset: true }))} className="text-xs tracking-[0.25em] text-mute uppercase underline underline-offset-4 hover:text-bone">
        {t("clear")}
      </button>
    </div>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-4 border-y border-graphite py-3 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 text-xs tracking-[0.3em] uppercase" aria-expanded={open} aria-controls="filters-drawer">
          {t("filters")}
          {activeCount > 0 && <span className="bg-silver px-1.5 py-0.5 text-[10px] tracking-normal text-ink tabular-nums">{activeCount}</span>}
        </button>
        <SortSelect />
      </div>
      <aside className="hidden lg:block" aria-label={t("filters")} aria-busy={pending}>
        {body}
      </aside>
      {open && (
        <div id="filters-drawer" role="dialog" aria-modal="true" aria-label={t("filters")} className="fixed inset-0 z-[70] flex flex-col bg-ink lg:hidden" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="flex items-center justify-between border-b border-graphite px-5 py-4">
            <p className="display text-sm">{t("filters")}</p>
            <button type="button" onClick={() => setOpen(false)} className="p-2" aria-label="Close" autoFocus>
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-8" data-lenis-prevent>{body}</div>
          <div className="border-t border-graphite p-5">
            <button type="button" onClick={() => setOpen(false)} className="w-full bg-bone py-4 text-xs tracking-[0.3em] text-ink uppercase">
              {t("show")} ({o.total})
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function SortSelect() {
  const t = useTranslations("shop");
  const router = useRouter();
  const pathname = usePathname();
  const [params] = useSearchParams();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor="sort" className="label">{t("sort")}</label>
      <select
        id="sort"
        value={params.get("sort") ?? "featured"}
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          if (e.target.value === "featured") p.delete("sort");
          else p.set("sort", e.target.value);
          router.replace(`${pathname}?${p.toString()}`, { preventScrollReset: true });
        }}
        className="border border-graphite bg-ink px-3 py-2 text-xs text-bone"
      >
        <option value="featured">{t("sortFeatured")}</option>
        <option value="new">{t("sortNew")}</option>
        <option value="price-asc">{t("sortPriceAsc")}</option>
        <option value="price-desc">{t("sortPriceDesc")}</option>
      </select>
    </div>
  );
}
