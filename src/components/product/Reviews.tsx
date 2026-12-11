import { useCallback, useEffect, useState } from "react";
import { StarIcon } from "@/components/brand/Icons";
import { usePrefs } from "@/components/layout/Preferences";
import { useLocale, useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import { tryRead } from "@/lib/net";
import { getSupabase } from "@/lib/supabase.js";
import type { Product, Size } from "@/lib/types";

interface Review {
  id: string;
  author_name: string;
  rating: number;
  fit: "small" | "true" | "large";
  size: string | null;
  title: string | null;
  body: string;
  verified: boolean;
  created_at: string;
}

function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="flex gap-0.5 text-silver" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => <StarIcon key={n} filled={n <= Math.round(value)} className={className} />)}
    </span>
  );
}

/** Reviews + "how does it fit?" summary for a product. Loaded in the browser so it's always current. */
export function Reviews({ product, sizes }: { product: Product; sizes: Size[] }) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const { supabaseReady, userId } = usePrefs();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [writing, setWriting] = useState(false);

  const load = useCallback(async () => {
    const read = await tryRead(async () => {
      const db = await getSupabase();
      if (!db) return [] as Review[];
      const { data, error } = await db
        .from("reviews")
        .select("id, author_name, rating, fit, size, title, body, verified, created_at")
        .eq("product_id", product.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      return (data as Review[]) ?? [];
    });
    if (read.failed) return setFailed(true);
    setReviews(read.data);
  }, [product.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (!supabaseReady) return null;
  const count = reviews?.length ?? 0;
  const avg = count ? reviews!.reduce((s, r) => s + r.rating, 0) / count : 0;
  const fitShare = (f: Review["fit"]) => (count ? Math.round((reviews!.filter((r) => r.fit === f).length / count) * 100) : 0);

  return (
    <section aria-labelledby="reviews" className="mx-auto mt-32 max-w-[1600px] px-4 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 id="reviews" className="display text-xl sm:text-2xl">{t("title")}</h2>
          {count > 0 && (
            <p className="mt-3 flex items-center gap-3 text-sm">
              <Stars value={avg} />
              <span>{t("summary", { avg: avg.toFixed(1), count })}</span>
            </p>
          )}
        </div>
        {!writing &&
          (userId ? (
            <button onClick={() => setWriting(true)} className="border border-silver px-6 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">
              {t("write")}
            </button>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(`/product/${product.slug}#reviews`)}`} className="text-xs tracking-[0.25em] uppercase underline underline-offset-4">
              {t("signInToWrite")}
            </Link>
          ))}
      </div>

      {writing && <ReviewForm product={product} sizes={sizes} onClose={() => setWriting(false)} />}

      {count > 0 && product.fit !== "one-size" && (
        <div className="mt-10 max-w-xl">
          <p className="label mb-3">{t("fitTitle")}</p>
          <div className="flex h-2 overflow-hidden bg-graphite" role="img" aria-label={t("fitAria", { small: fitShare("small"), true: fitShare("true"), large: fitShare("large") })}>
            <span className="bg-mute" style={{ width: `${fitShare("small")}%` }} />
            <span className="bg-silver" style={{ width: `${fitShare("true")}%` }} />
            <span className="bg-bone" style={{ width: `${fitShare("large")}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-mute">
            <span>{t("fit_small")} {fitShare("small")}%</span>
            <span>{t("fit_true")} {fitShare("true")}%</span>
            <span>{t("fit_large")} {fitShare("large")}%</span>
          </div>
        </div>
      )}

      <div className="mt-10" aria-live="polite">
        {failed && <p className="text-sm text-danger">{t("loadError")}</p>}
        {!reviews && !failed && <p role="status" className="text-sm text-mute">{t("loading")}</p>}
        {reviews?.length === 0 && <p className="text-sm text-mute">{t("empty")}</p>}
        <ul className="divide-y divide-graphite">
          {reviews?.map((r) => (
            <li key={r.id} className="grid gap-3 py-8 md:grid-cols-[220px_1fr]">
              <div className="text-sm">
                <p>{r.author_name}</p>
                {r.verified && <p className="mt-1 text-xs text-ok">{t("verified")}</p>}
                <p className="mt-1 text-xs text-mute">{formatDate(r.created_at, locale)}</p>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <Stars value={r.rating} />
                  <span className="sr-only">{t("stars", { n: r.rating })}</span>
                  {product.fit !== "one-size" && (
                    <span className="border border-graphite px-2 py-0.5 text-xs text-mute">
                      {t(`fit_${r.fit}`)}{r.size ? ` · ${t("wore", { size: r.size })}` : ""}
                    </span>
                  )}
                </div>
                {r.title && <p className="mt-3 font-medium">{r.title}</p>}
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-bone/85">{r.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const field = "w-full border border-graphite bg-transparent px-4 py-3 text-sm text-bone focus:border-silver focus:outline-none";

function ReviewForm({ product, sizes, onClose }: { product: Product; sizes: Size[]; onClose: () => void }) {
  const t = useTranslations("reviews");
  const tc = useTranslations("common");
  const [rating, setRating] = useState(0);
  const [fit, setFit] = useState<"small" | "true" | "large">("true");
  const [size, setSize] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "invalid" | "limited">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating || body.trim().length < 10) return setState("invalid");
    setState("sending");
    const db = await getSupabase();
    const { error } = (await db?.rpc("submit_review", { p_product_id: product.id, p_rating: rating, p_fit: fit, p_size: size, p_title: title.slice(0, 80), p_body: body.trim().slice(0, 1500) })) ?? { error: { message: "off" } };
    setState(!error ? "done" : error.message?.includes("rate_limited") ? "limited" : "error");
  }

  if (state === "done")
    return (
      <div role="status" className="mt-8 border border-graphite p-6 text-sm text-silver">
        {t("thanks")}
      </div>
    );

  return (
    <form onSubmit={submit} className="mt-8 max-w-2xl space-y-6 border border-graphite p-6" noValidate>
      <fieldset>
        <legend className="mb-3 text-xs text-mute">{t("rating")}</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-1 text-silver">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
              <StarIcon filled={n <= rating} className="h-7 w-7 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-silver" />
              <span className="sr-only">{t("stars", { n })}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {product.fit !== "one-size" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-2 text-xs text-mute">{t("howFit")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(["small", "true", "large"] as const).map((f) => (
                <label key={f} className={`cursor-pointer border py-2.5 text-center text-xs ${fit === f ? "border-silver bg-bone text-ink" : "border-graphite hover:border-silver"}`}>
                  <input type="radio" name="fit" value={f} checked={fit === f} onChange={() => setFit(f)} className="sr-only" />
                  {t(`fit_${f}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="rv-size" className="mb-2 block text-xs text-mute">{t("sizeBought")}</label>
            <select id="rv-size" value={size} onChange={(e) => setSize(e.target.value)} className={`${field} bg-ink`}>
              <option value="">—</option>
              {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      )}
      <div>
        <label htmlFor="rv-title" className="mb-2 block text-xs text-mute">{t("titleLabel")}</label>
        <input id="rv-title" maxLength={80} className={field} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label htmlFor="rv-body" className="mb-2 block text-xs text-mute">{t("body")}</label>
        <textarea id="rv-body" rows={5} maxLength={1500} className={field} value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={state === "invalid" && body.trim().length < 10} />
      </div>
      <div aria-live="polite">
        {state === "invalid" && <p role="alert" className="text-sm text-danger">{t("invalid")}</p>}
        {state === "limited" && <p role="alert" className="text-sm text-danger">{tc("tooMany")}</p>}
        {state === "error" && <p role="alert" className="text-sm text-danger">{tc("error")}</p>}
      </div>
      <div className="flex items-center gap-6">
        <button disabled={state === "sending"} className="bg-bone px-8 py-3.5 text-xs tracking-[0.3em] text-ink uppercase hover:bg-silver disabled:opacity-60">
          {state === "sending" ? tc("sending") : t("submit")}
        </button>
        <button type="button" onClick={onClose} className="text-xs text-mute underline underline-offset-4 hover:text-bone">{tc("cancel")}</button>
      </div>
      <p className="text-xs text-mute">{t("moderation")}</p>
    </form>
  );
}
