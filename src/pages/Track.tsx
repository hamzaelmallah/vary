import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";
import { getSupabase, supabaseConfigured } from "@/lib/supabase.js";

const input = "w-full border border-graphite bg-transparent px-4 py-3.5 text-sm text-bone focus:border-silver focus:outline-none";

/** Guests find their order with its number and the email they used, then land on the order page. */
export default function TrackPage() {
  const t = useTranslations("track");
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "notFound" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!number.trim() || !email.trim()) return;
    setState("busy");
    const db = await getSupabase();
    const { data, error } = (await db?.rpc("track_order", { p_number: number, p_email: email })) ?? { data: null, error: null };
    const found = data as { order_number: string; public_token: string } | null;
    if (found) router.push(`/checkout/success?order=${encodeURIComponent(found.order_number)}&token=${found.public_token}`);
    else setState(error ? "error" : "notFound");
  }

  return (
    <div className="mx-auto max-w-xl px-4 pt-36 pb-10 sm:px-8">
      <Seo title={t("title")} description={t("intro")} path="/track" />
      <h1 className="display text-silver text-3xl sm:text-5xl">{t("title")}</h1>
      <p className="mt-6 text-bone/80">{t("intro")}</p>
      <form onSubmit={submit} className="mt-10 space-y-4" noValidate>
        <div>
          <label htmlFor="tr-number" className="mb-2 block text-xs text-mute">{t("number")}</label>
          <input id="tr-number" className={`${input} uppercase`} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="VY-1001" dir="ltr" autoComplete="off" required />
        </div>
        <div>
          <label htmlFor="tr-email" className="mb-2 block text-xs text-mute">{t("email")}</label>
          <input id="tr-email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" autoComplete="email" required />
        </div>
        <button type="submit" disabled={state === "busy" || !supabaseConfigured} className="w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver disabled:opacity-60">
          {t("submit")}
        </button>
        <p aria-live="polite" className="text-sm text-danger">
          {state === "notFound" && t("notFound")}
          {state === "error" && t("error")}
        </p>
      </form>
    </div>
  );
}
