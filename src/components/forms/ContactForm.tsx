import { useState } from "react";
import { Trap } from "@/components/forms/Trap";
import { useTranslations } from "@/i18n";
import { submitForm, type SubmitState } from "@/lib/forms";
import { isEmail } from "@/lib/validate";

const input = "w-full border border-graphite bg-transparent px-4 py-3.5 text-sm text-bone focus:border-silver focus:outline-none aria-[invalid=true]:border-danger";

type Errors = Partial<Record<"name" | "email" | "message", string>>;

/** Contact form. Saved to Supabase (contact_messages) through the submit_contact database function. */
export function ContactForm() {
  const t = useTranslations("contact");
  const tc = useTranslations("common");
  const [state, setState] = useState<SubmitState>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [trap, setTrap] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const name = f.name.trim();
    const email = f.email.trim().toLowerCase();
    const message = f.message.trim();
    const errs: Errors = {};
    if (name.length < 2) errs.name = t("errName");
    if (!isEmail(email)) errs.email = tc("badEmail");
    if (message.length < 10) errs.message = t("errMessage");
    setErrors(errs);
    if (Object.keys(errs).length) {
      e.currentTarget.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setState("sending");
    setState(
      await submitForm("submit_contact", {
        p_name: name.slice(0, 100),
        p_email: email,
        p_order_number: f.orderNumber.trim().slice(0, 40) || null,
        p_message: message.slice(0, 4000),
        p_trap: trap,
      },
      // Ask the server to email the owner about it (only works once per message).
      (id) => {
        if (typeof id === "string") void fetch("/api/notify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {});
      }),
    );
  }

  if (state === "done")
    return (
      <div role="status" className="self-center border border-graphite p-8">
        <p className="font-display text-sm tracking-[0.3em] text-bone uppercase">{t("sentTitle")}</p>
        <p className="mt-3 text-sm text-silver">{t("sent")}</p>
      </div>
    );

  const err = (k: keyof Errors) => errors[k] && <p id={`c-${k}-err`} className="mt-1 text-xs text-danger">{errors[k]}</p>;
  return (
    <form onSubmit={submit} className="relative space-y-4" noValidate>
      <div>
        <label htmlFor="c-name" className="mb-2 block text-xs text-mute">{t("name")}</label>
        <input id="c-name" name="name" maxLength={100} className={input} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "c-name-err" : undefined} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="c-email" className="mb-2 block text-xs text-mute">{tc("email")}</label>
        <input id="c-email" name="email" type="email" maxLength={254} dir="ltr" className={input} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "c-email-err" : undefined} />
        {err("email")}
      </div>
      <div>
        <label htmlFor="c-order" className="mb-2 block text-xs text-mute">{t("orderNumber")}</label>
        <input id="c-order" name="orderNumber" maxLength={40} dir="ltr" className={input} />
      </div>
      <div>
        <label htmlFor="c-msg" className="mb-2 block text-xs text-mute">{t("message")}</label>
        <textarea id="c-msg" name="message" maxLength={4000} rows={6} className={input} aria-invalid={!!errors.message} aria-describedby={errors.message ? "c-message-err" : undefined} />
        {err("message")}
      </div>
      <Trap id="c-company" value={trap} onChange={setTrap} />
      <button disabled={state === "sending"} className="w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver disabled:opacity-60">
        {state === "sending" ? tc("sending") : tc("send")}
      </button>
      <div aria-live="polite">
        {state === "error" && <p role="alert" className="text-sm text-danger">{tc("error")}</p>}
        {state === "limited" && <p role="alert" className="text-sm text-danger">{tc("tooMany")}</p>}
        {state === "off" && <p role="alert" className="text-sm text-mute">{tc("notConfigured")}</p>}
      </div>
    </form>
  );
}
