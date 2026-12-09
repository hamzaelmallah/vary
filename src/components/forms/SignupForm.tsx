import { useTranslations } from "@/i18n";
import { useState } from "react";
import { Trap } from "@/components/forms/Trap";
import { usePrefs } from "@/components/layout/Preferences";
import { submitForm, type SubmitState } from "@/lib/forms";
import { isEmail, isPhone } from "@/lib/validate";

/** Early-access / newsletter signup by email or WhatsApp. Saved through the join_newsletter database function. */
export function SignupForm({ source, compact = false, cta }: { source: string; compact?: boolean; cta?: string }) {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const { locale, region } = usePrefs();
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [value, setValue] = useState("");
  const [state, setState] = useState<SubmitState | "invalid">("idle");
  const [trap, setTrap] = useState("");
  const id = `signup-${source}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!(channel === "email" ? isEmail(value) : isPhone(value))) return setState("invalid");
    setState("sending");
    setState(
      await submitForm("join_newsletter", {
        p_email: channel === "email" ? value.trim().toLowerCase() : null,
        p_whatsapp: channel === "whatsapp" ? value.replace(/[\s-]/g, "") : null,
        p_locale: locale,
        p_region: region,
        p_source: source.slice(0, 40),
        p_trap: trap,
      }),
    );
  }

  if (state === "done") return <p role="status" className="text-sm text-silver">{t("earlyDone")}</p>;

  return (
    <form onSubmit={submit} className="relative w-full" noValidate>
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
          maxLength={channel === "email" ? 254 : 20}
          aria-invalid={state === "invalid"}
          placeholder={channel === "email" ? t("earlyPlaceholderEmail") : t("earlyPlaceholderWhatsapp")}
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-bone placeholder:text-mute/70 focus:outline-none"
          dir="ltr"
        />
        <button type="submit" disabled={state === "sending"} className="shrink-0 ps-4 text-xs tracking-[0.3em] text-bone uppercase hover:text-silver disabled:opacity-50">
          {state === "sending" ? "…" : (cta ?? t("earlyCta"))}
        </button>
      </div>
      <Trap id={`${id}-trap`} value={trap} onChange={setTrap} />
      {!compact && <p className="mt-3 text-xs text-mute">{t("earlyConsent")}</p>}
      {state === "invalid" && <p role="alert" className="mt-2 text-xs text-danger">{channel === "email" ? tc("badEmail") : tc("badPhone")}</p>}
      {state === "limited" && <p role="alert" className="mt-2 text-xs text-danger">{tc("tooMany")}</p>}
      {state === "error" && <p role="alert" className="mt-2 text-xs text-danger">{tc("error")}</p>}
      {state === "off" && <p role="alert" className="mt-2 text-xs text-mute">{tc("notConfigured")}</p>}
    </form>
  );
}
