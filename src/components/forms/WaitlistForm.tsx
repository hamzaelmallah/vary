import { useTranslations } from "@/i18n";
import { useState } from "react";
import { usePrefs } from "@/components/layout/Preferences";
import { Trap } from "@/components/forms/Trap";
import { submitForm, type SubmitState } from "@/lib/forms";
import { isEmail } from "@/lib/validate";

/** "Notify me" (drop) or "restock" waitlist. Saved through the join_waitlist database function. */
export function WaitlistForm({
  kind,
  productId,
  dropSlug,
  size,
  cta,
  done,
}: {
  kind: "drop" | "restock";
  productId?: string;
  dropSlug?: string;
  size?: string;
  cta: string;
  done: string;
}) {
  const tc = useTranslations("common");
  const { userEmail, locale } = usePrefs();
  const [email, setEmail] = useState(userEmail ?? "");
  const [state, setState] = useState<SubmitState | "invalid">("idle");
  const [trap, setTrap] = useState("");
  const id = `wl-${kind}-${productId ?? dropSlug}-${size ?? ""}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isEmail(email)) return setState("invalid");
    setState("sending");
    setState(
      await submitForm("join_waitlist", {
        p_kind: kind,
        p_email: email.trim().toLowerCase(),
        p_product_id: productId ?? null,
        p_drop_slug: dropSlug ?? null,
        p_size: size ?? null,
        p_locale: locale,
        p_trap: trap,
      }),
    );
  }

  if (state === "done") return <p role="status" className="border border-graphite p-4 text-sm text-silver">{done}</p>;
  return (
    <form onSubmit={submit} className="relative space-y-3" noValidate>
      <label htmlFor={id} className="sr-only">{tc("email")}</label>
      <input
        id={id}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        maxLength={254}
        aria-invalid={state === "invalid"}
        placeholder="you@example.com"
        dir="ltr"
        className="w-full border border-graphite bg-transparent px-4 py-3.5 text-sm placeholder:text-mute/70 focus:border-silver focus:outline-none"
      />
      <button type="submit" disabled={state === "sending"} className="w-full border border-silver py-4 text-xs tracking-[0.3em] uppercase transition-colors hover:bg-silver hover:text-ink disabled:opacity-50">
        {state === "sending" ? "…" : cta}
      </button>
      <Trap id={`${id}-trap`} value={trap} onChange={setTrap} />
      {state === "invalid" && <p role="alert" className="text-xs text-danger">{tc("badEmail")}</p>}
      {state === "limited" && <p role="alert" className="text-xs text-danger">{tc("tooMany")}</p>}
      {state === "error" && <p role="alert" className="text-xs text-danger">{tc("error")}</p>}
      {state === "off" && <p role="alert" className="text-xs text-mute">{tc("notConfigured")}</p>}
    </form>
  );
}
