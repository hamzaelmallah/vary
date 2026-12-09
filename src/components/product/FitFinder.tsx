import { useEffect, useState, useSyncExternalStore } from "react";
import { usePrefs } from "@/components/layout/Preferences";
import { useTranslations } from "@/i18n";
import { loadFitProfile, recommendSize, saveFitProfile, validProfile, type FitProfile } from "@/lib/fit";
import { getSupabase } from "@/lib/supabase.js";
import type { Product, Size } from "@/lib/types";
import { Modal } from "./Modal";

/* The saved profile lives in this device's storage (and the shopper's account when signed in). */
let cached: FitProfile | null | undefined;
const subscribe = (cb: () => void) => {
  const on = () => {
    cached = loadFitProfile();
    cb();
  };
  window.addEventListener("vayro-fit", on);
  window.addEventListener("storage", on);
  return () => {
    window.removeEventListener("vayro-fit", on);
    window.removeEventListener("storage", on);
  };
};
const snapshot = () => (cached === undefined ? (cached = loadFitProfile()) : cached);

export function useFitProfile(): FitProfile | null {
  const { userId } = usePrefs();
  const profile = useSyncExternalStore(subscribe, snapshot, () => null);
  // Signed in on a new device: bring the saved profile over from the account.
  useEffect(() => {
    if (!userId || profile) return;
    void getSupabase().then(async (db) => {
      const { data } = (await db?.from("profiles").select("fit_profile").eq("id", userId).maybeSingle()) ?? { data: null };
      if (validProfile(data?.fit_profile)) saveFitProfile(data.fit_profile);
    });
  }, [userId, profile]);
  return profile;
}

const field = "w-full border border-graphite bg-transparent px-4 py-3 text-sm text-bone focus:border-silver focus:outline-none";

/** "Find my size" link + chip with the suggestion, for the product page. */
export function FitFinder({ product, sizes, onPick }: { product: Product; sizes: Size[]; onPick: (s: Size) => void }) {
  const t = useTranslations("fit");
  const profile = useFitProfile();
  const [open, setOpen] = useState(false);
  const inStock = sizes.filter((s) => (product.stock[s] ?? 0) > 0);
  const result = profile ? recommendSize(product, profile, inStock.length ? inStock : sizes) : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {result ? (
          <>
            <button type="button" onClick={() => onPick(result.size)} className="border border-silver px-3 py-1.5 tracking-[0.15em] uppercase hover:bg-silver hover:text-ink">
              {t("yourSize", { size: result.size })}
            </button>
            {result.alt && <span className="text-mute">{t("between", { size: result.size, alt: result.alt })}</span>}
            <button type="button" onClick={() => setOpen(true)} className="text-mute underline underline-offset-4 hover:text-bone">
              {t("edit")}
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="text-bone/80 underline underline-offset-4 hover:text-bone">
            {t("cta")}
          </button>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={t("title")}>
        <FitForm
          initial={profile}
          onDone={(p) => {
            const r = recommendSize(product, p, inStock.length ? inStock : sizes);
            if (r) onPick(r.size);
            setOpen(false);
          }}
        />
      </Modal>
    </>
  );
}

function FitForm({ initial, onDone }: { initial: FitProfile | null; onDone: (p: FitProfile) => void }) {
  const t = useTranslations("fit");
  const { userId } = usePrefs();
  const [p, setP] = useState<Partial<FitProfile>>(initial ?? { build: "average", pref: "regular" });
  const [error, setError] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const profile = { ...p, heightCm: Number(p.heightCm), weightKg: Number(p.weightKg) };
    if (!validProfile(profile)) return setError(true);
    saveFitProfile(profile);
    if (userId) void getSupabase().then((db) => db?.from("profiles").update({ fit_profile: profile }).eq("id", userId));
    onDone(profile);
  }

  const choice = <K extends "build" | "pref">(k: K, options: FitProfile[K][]) => (
    <fieldset>
      <legend className="mb-2 text-xs text-mute">{t(k)}</legend>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => (
          <label key={o} className={`cursor-pointer border py-2.5 text-center text-xs ${p[k] === o ? "border-silver bg-bone text-ink" : "border-graphite hover:border-silver"}`}>
            <input type="radio" name={k} value={o} checked={p[k] === o} onChange={() => setP({ ...p, [k]: o })} className="sr-only" />
            {t(`${k}_${o}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <p className="text-sm text-bone/80">{t("intro")}</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="fit-h" className="mb-2 block text-xs text-mute">{t("height")}</label>
          <input id="fit-h" type="number" inputMode="numeric" min={140} max={215} dir="ltr" className={field} value={p.heightCm ?? ""} onChange={(e) => setP({ ...p, heightCm: Number(e.target.value) || undefined })} />
        </div>
        <div>
          <label htmlFor="fit-w" className="mb-2 block text-xs text-mute">{t("weight")}</label>
          <input id="fit-w" type="number" inputMode="numeric" min={35} max={180} dir="ltr" className={field} value={p.weightKg ?? ""} onChange={(e) => setP({ ...p, weightKg: Number(e.target.value) || undefined })} />
        </div>
      </div>
      {choice("build", ["slim", "average", "broad"])}
      {choice("pref", ["snug", "regular", "roomy"])}
      {error && <p role="alert" className="text-sm text-danger">{t("error")}</p>}
      <button className="w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver">{t("submit")}</button>
      <p className="text-xs text-mute">{t("note")}</p>
    </form>
  );
}
