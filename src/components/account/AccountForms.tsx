"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePrefs } from "@/components/layout/Preferences";
import { EG_GOVERNORATES, REGIONS, REGION_CODES, US_STATES } from "@/lib/regions";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { RegionCode } from "@/lib/types";
import type { SavedAddress } from "@/components/checkout/CheckoutForm";

const input = "w-full border border-graphite bg-transparent px-4 py-3 text-sm text-bone focus:border-silver focus:outline-none";
const btn = "border border-silver px-6 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink disabled:opacity-50";

export function ProfileForm({ userId, fullName, phone }: { userId: string; fullName: string; phone: string }) {
  const t = useTranslations("account");
  const tc = useTranslations("common");
  const router = useRouter();
  const [f, setF] = useState({ fullName, phone });
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    const { error } = (await getBrowserSupabase()?.from("profiles").update({ full_name: f.fullName, phone: f.phone }).eq("id", userId)) ?? { error: true };
    setState(error ? "error" : "saved");
    router.refresh();
  }
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="p-name" className="mb-2 block text-xs text-mute">{t("fullName")}</label>
        <input id="p-name" className={input} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="p-phone" className="mb-2 block text-xs text-mute">{t("phone")}</label>
        <input id="p-phone" className={input} dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button className={btn} disabled={state === "saving"}>{tc("save")}</button>
        <span role="status" className="text-xs text-mute">{state === "saved" ? tc("saved") : state === "error" ? tc("error") : ""}</span>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const tc = useTranslations("common");
  const ta = useTranslations("auth");
  const [pw, setPw] = useState("");
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = (await getBrowserSupabase()?.auth.updateUser({ password: pw })) ?? { error: true };
        setState(error ? "error" : "saved");
      }}
      className="flex flex-col gap-3 sm:flex-row"
    >
      <label htmlFor="new-pw" className="sr-only">{ta("password")}</label>
      <input id="new-pw" type="password" minLength={8} required className={input} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder={ta("password")} />
      <button className={btn}>{tc("save")}</button>
      <span role="status" className="self-center text-xs text-mute">{state === "saved" ? tc("saved") : state === "error" ? tc("error") : ""}</span>
    </form>
  );
}

export function MembershipToggle({ userId, active }: { userId: string; active: boolean }) {
  const t = useTranslations("account");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-sm text-bone/85">{active ? t("memberActive") : t("memberText")}</p>
      <button
        type="button"
        disabled={busy}
        className={active ? "text-xs text-mute underline underline-offset-4" : btn}
        onClick={async () => {
          setBusy(true);
          await getBrowserSupabase()?.from("profiles").update({ early_access: !active }).eq("id", userId);
          setBusy(false);
          router.refresh();
        }}
      >
        {active ? t("memberLeave") : t("memberJoin")}
      </button>
    </div>
  );
}

export function AddressBook({ userId, addresses }: { userId: string; addresses: SavedAddress[] }) {
  const t = useTranslations("account");
  const tco = useTranslations("checkout");
  const tc = useTranslations("common");
  const { locale, region } = usePrefs();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const empty = { label: "", full_name: "", phone: "", country: region as RegionCode, area: "", city: "", line1: "", line2: "", postal_code: "" };
  const [f, setF] = useState(empty);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await getBrowserSupabase()?.from("addresses").insert({ ...f, user_id: userId, line2: f.line2 || null, postal_code: f.postal_code || null, label: f.label || null });
    setF(empty);
    setOpen(false);
    router.refresh();
  }
  async function remove(id: string) {
    await getBrowserSupabase()?.from("addresses").delete().eq("id", id);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {addresses.length === 0 && <p className="text-sm text-mute">{t("noAddresses")}</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {addresses.map((a) => (
          <li key={a.id} className="border border-graphite p-5 text-sm">
            {a.label && <p className="label mb-2">{a.label}</p>}
            <p>{a.full_name}</p>
            <p className="text-mute">{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
            <p className="text-mute">{a.city}, {a.area} {a.postal_code ?? ""} · {REGIONS[a.country as RegionCode]?.name[locale] ?? a.country}</p>
            <p className="text-mute" dir="ltr">{a.phone}</p>
            <button type="button" onClick={() => remove(a.id)} className="mt-3 text-xs text-mute underline underline-offset-4 hover:text-bone">{tc("delete")}</button>
          </li>
        ))}
      </ul>
      {open ? (
        <form onSubmit={add} className="grid gap-4 border border-graphite p-5 sm:grid-cols-2">
          <input aria-label={t("label")} placeholder={t("label")} className={input} value={f.label} onChange={set("label")} />
          <select aria-label={tco("country")} className={`${input} bg-ink`} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value as RegionCode, area: "" })}>
            {REGION_CODES.map((c) => <option key={c} value={c}>{REGIONS[c].name[locale]}</option>)}
          </select>
          <input aria-label={tco("fullName")} placeholder={tco("fullName")} required className={input} value={f.full_name} onChange={set("full_name")} />
          <input aria-label={tco("phone")} placeholder={tco("phone")} required dir="ltr" className={input} value={f.phone} onChange={set("phone")} />
          <input aria-label={tco("line1")} placeholder={tco("line1")} required className={`${input} sm:col-span-2`} value={f.line1} onChange={set("line1")} />
          <input aria-label={tco("line2")} placeholder={tco("line2")} className={`${input} sm:col-span-2`} value={f.line2} onChange={set("line2")} />
          <input aria-label={tco("city")} placeholder={tco("city")} required className={input} value={f.city} onChange={set("city")} />
          <select aria-label={f.country === "EG" ? tco("governorate") : tco("state")} required className={`${input} bg-ink`} value={f.area} onChange={set("area")}>
            <option value="">{f.country === "EG" ? tco("selectGovernorate") : tco("selectState")}</option>
            {f.country === "EG"
              ? EG_GOVERNORATES.map((g) => <option key={g.value} value={g.value}>{locale === "ar" ? g.ar : g.value}</option>)
              : US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
          {f.country === "US" && <input aria-label={tco("zip")} placeholder={tco("zip")} required pattern="\d{5}(-\d{4})?" dir="ltr" className={input} value={f.postal_code} onChange={set("postal_code")} />}
          <div className="flex gap-4 sm:col-span-2">
            <button className={btn}>{tc("save")}</button>
            <button type="button" onClick={() => setOpen(false)} className="text-xs text-mute">{tc("cancel")}</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={btn}>{t("addAddress")}</button>
      )}
    </div>
  );
}
