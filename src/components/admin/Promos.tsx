import { useCallback, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatDate } from "@/lib/format";
import { btn, db, ErrorNote, input, lbl, Loading, primary, useAdminData } from "./shared";

interface PromoRow {
  code: string;
  kind: "percent" | "amount" | "free_shipping";
  percent: number | null;
  amounts: Record<string, number>;
  min_subtotal: Record<string, number>;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  uses: number;
  active: boolean;
  note: string | null;
}

const describe = (p: PromoRow) =>
  p.kind === "percent"
    ? `${p.percent}% off`
    : p.kind === "free_shipping"
      ? "Free delivery"
      : Object.entries(p.amounts).map(([c, n]) => `${c} ${n} off`).join(" / ");

/** Promo codes: influencer codes, launch offers, free-delivery weekends. Checked again by the server at checkout. */
export function Promos() {
  const load = useCallback(async (c: SupabaseClient) => {
    const { data, error } = await c.from("promo_codes").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message.includes("promo_codes") ? "Promo codes need the December 2026 database update (supabase/migrations/20261215_store_improvements.sql)." : error.message);
    return (data as PromoRow[]) ?? [];
  }, []);
  const { data, error, reload } = useAdminData(load);
  const [kind, setKind] = useState<PromoRow["kind"]>("percent");
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => (String(f.get(k) ?? "").trim() === "" ? null : Number(f.get(k)));
    const money = (prefix: string) =>
      Object.fromEntries(["EGP", "USD"].map((c) => [c, n(`${prefix}_${c}`)]).filter(([, v]) => v != null && Number(v) > 0));
    const row = {
      code: String(f.get("code") ?? "").trim().toUpperCase().replace(/\s+/g, ""),
      kind,
      percent: kind === "percent" ? n("percent") : null,
      amounts: kind === "amount" ? money("amount") : {},
      min_subtotal: money("min"),
      starts_at: f.get("starts_at") ? new Date(String(f.get("starts_at"))).toISOString() : null,
      ends_at: f.get("ends_at") ? new Date(String(f.get("ends_at"))).toISOString() : null,
      max_uses: n("max_uses"),
      note: String(f.get("note") ?? "").trim() || null,
    };
    if (!/^[A-Z0-9_-]{3,30}$/.test(row.code)) return setState({ busy: false, error: "Codes are 3–30 letters, numbers, - or _." });
    if (kind === "amount" && Object.keys(row.amounts).length === 0) return setState({ busy: false, error: "Enter the amount off in at least one currency." });
    setState({ busy: true, error: null });
    const { error: err } = await (await db()).from("promo_codes").insert(row);
    setState({ busy: false, error: err ? (err.code === "23505" ? "That code already exists." : err.message) : null });
    if (!err) {
      (e.target as HTMLFormElement).reset();
      void reload();
    }
  }

  async function toggle(p: PromoRow) {
    await (await db()).from("promo_codes").update({ active: !p.active }).eq("code", p.code);
    void reload();
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
      <div>
        <h1 className="display mb-6 text-xl">Promo codes</h1>
        {error && <ErrorNote error={error} retry={reload} />}
        {!data && !error && <Loading />}
        {data?.length === 0 && <p className="text-sm text-mute">No codes yet. Create one on the right.</p>}
        <ul className="divide-y divide-graphite border-y border-graphite text-sm">
          {data?.map((p) => (
            <li key={p.code} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <p className={`font-medium ${p.active ? "" : "text-mute line-through"}`} dir="ltr">{p.code}</p>
                <p className="text-xs text-mute">
                  {describe(p)}
                  {Object.keys(p.min_subtotal).length > 0 && ` · min ${Object.entries(p.min_subtotal).map(([c, v]) => `${c} ${v}`).join(" / ")}`}
                  {` · used ${p.uses}${p.max_uses ? ` of ${p.max_uses}` : ""}`}
                  {p.ends_at && ` · ends ${formatDate(p.ends_at, "en")}`}
                  {p.note && ` · ${p.note}`}
                </p>
              </div>
              <button onClick={() => toggle(p)} className={btn}>{p.active ? "Turn off" : "Turn on"}</button>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={create} className="space-y-4 border border-graphite p-6">
        <h2 className="label">New code</h2>
        <div>
          <label htmlFor="code" className={lbl}>Code (what customers type)</label>
          <input id="code" name="code" className={`${input} uppercase`} placeholder="LAUNCH10" dir="ltr" required />
        </div>
        <fieldset>
          <legend className={lbl}>Gives</legend>
          <div className="flex flex-wrap gap-2 text-xs">
            {(["percent", "amount", "free_shipping"] as const).map((k) => (
              <label key={k} className={`cursor-pointer border px-3 py-2 ${kind === k ? "border-silver bg-silver text-ink" : "border-graphite"}`}>
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                {k === "percent" ? "% off" : k === "amount" ? "Amount off" : "Free delivery"}
              </label>
            ))}
          </div>
        </fieldset>
        {kind === "percent" && (
          <div>
            <label htmlFor="percent" className={lbl}>Percent off (1–90)</label>
            <input id="percent" name="percent" type="number" min={1} max={90} className={input} required />
          </div>
        )}
        {kind === "amount" && (
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="amount_EGP" className={lbl}>EGP off</label><input id="amount_EGP" name="amount_EGP" type="number" min={1} className={input} /></div>
            <div><label htmlFor="amount_USD" className={lbl}>USD off</label><input id="amount_USD" name="amount_USD" type="number" min={1} className={input} /></div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="min_EGP" className={lbl}>Minimum order EGP (optional)</label><input id="min_EGP" name="min_EGP" type="number" min={0} className={input} /></div>
          <div><label htmlFor="min_USD" className={lbl}>Minimum order USD (optional)</label><input id="min_USD" name="min_USD" type="number" min={0} className={input} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="starts_at" className={lbl}>Starts (optional)</label><input id="starts_at" name="starts_at" type="datetime-local" className={input} /></div>
          <div><label htmlFor="ends_at" className={lbl}>Ends (optional)</label><input id="ends_at" name="ends_at" type="datetime-local" className={input} /></div>
        </div>
        <div>
          <label htmlFor="max_uses" className={lbl}>Total uses allowed (optional)</label>
          <input id="max_uses" name="max_uses" type="number" min={1} className={input} />
        </div>
        <div>
          <label htmlFor="note" className={lbl}>Note for you (e.g. which influencer)</label>
          <input id="note" name="note" className={input} maxLength={200} />
        </div>
        {state.error && <p role="alert" className="text-xs text-danger">{state.error}</p>}
        <button type="submit" disabled={state.busy} className={`${primary} w-full`}>{state.busy ? "Saving…" : "Create code"}</button>
      </form>
    </div>
  );
}
