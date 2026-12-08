"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { usePrefs } from "@/components/layout/Preferences";

/** Early-access / newsletter signup by email or WhatsApp. Posts to /api/newsletter. */
export function SignupForm({ source, compact = false }: { source: string; compact?: boolean }) {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const { locale, region } = usePrefs();
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "off">("idle");
  const id = `signup-${source}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [channel]: value, locale, region, source }),
    }).catch(() => null);
    if (res?.status === 503) return setState("off");
    setState(res?.ok ? "done" : "error");
  }

  if (state === "done") return <p role="status" className="text-sm text-silver">{t("earlyDone")}</p>;

  return (
    <form onSubmit={submit} className="w-full" noValidate={false}>
      {!compact && (
        <div className="mb-4 flex gap-6" role="tablist" aria-label="Signup method">
          {(["email", "whatsapp"] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={channel === c}
              onClick={() => {
                setChannel(c);
                setValue("");
              }}
              className={`pb-1 text-xs tracking-[0.3em] uppercase transition-colors ${channel === c ? "border-b border-silver text-bone" : "text-mute hover:text-bone"}`}
            >
              {c === "email" ? t("earlyEmail") : t("earlyWhatsapp")}
            </button>
          ))}
        </div>
      )}
      <div className="flex border-b border-steel focus-within:border-silver">
        <label htmlFor={id} className="sr-only">
          {channel === "email" ? tc("email") : tc("whatsapp")}
        </label>
        <input
          id={id}
          type={channel === "email" ? "email" : "tel"}
          inputMode={channel === "email" ? "email" : "tel"}
          autoComplete={channel === "email" ? "email" : "tel"}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={channel === "email" ? t("earlyPlaceholderEmail") : t("earlyPlaceholderWhatsapp")}
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-bone placeholder:text-mute/70 focus:outline-none"
          dir="ltr"
        />
        <button type="submit" disabled={state === "sending"} className="shrink-0 ps-4 text-xs tracking-[0.3em] text-bone uppercase hover:text-silver disabled:opacity-50">
          {state === "sending" ? "…" : t("earlyCta")}
        </button>
      </div>
      {!compact && <p className="mt-3 text-xs text-mute">{t("earlyConsent")}</p>}
      {state === "error" && <p role="alert" className="mt-2 text-xs text-danger">{tc("error")}</p>}
      {state === "off" && <p role="alert" className="mt-2 text-xs text-mute">{tc("notConfigured")}</p>}
    </form>
  );
}
