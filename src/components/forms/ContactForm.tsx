"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

const input = "w-full border border-graphite bg-transparent px-4 py-3.5 text-sm text-bone focus:border-silver focus:outline-none";

export function ContactForm() {
  const t = useTranslations("contact");
  const tc = useTranslations("common");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "off">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (res?.status === 503) return setState("off");
    setState(res?.ok ? "done" : "error");
  }

  if (state === "done") return <p role="status" className="self-center text-silver">{t("sent")}</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="c-name" className="mb-2 block text-xs text-mute">{t("name")}</label>
        <input id="c-name" name="name" required minLength={2} className={input} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="c-email" className="mb-2 block text-xs text-mute">{tc("email")}</label>
        <input id="c-email" name="email" type="email" required dir="ltr" className={input} autoComplete="email" />
      </div>
      <div>
        <label htmlFor="c-order" className="mb-2 block text-xs text-mute">{t("orderNumber")}</label>
        <input id="c-order" name="orderNumber" dir="ltr" className={input} />
      </div>
      <div>
        <label htmlFor="c-msg" className="mb-2 block text-xs text-mute">{t("message")}</label>
        <textarea id="c-msg" name="message" required minLength={5} rows={6} className={input} />
      </div>
      <div aria-hidden="true" className="hidden">
        <label htmlFor="c-company">Company</label>
        <input id="c-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <button disabled={state === "sending"} className="w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver disabled:opacity-60">
        {state === "sending" ? "…" : tc("send")}
      </button>
      {state === "error" && <p role="alert" className="text-sm text-danger">{tc("error")}</p>}
      {state === "off" && <p role="alert" className="text-sm text-mute">{tc("notConfigured")}</p>}
    </form>
  );
}
