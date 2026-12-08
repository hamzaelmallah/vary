"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { usePrefs } from "@/components/layout/Preferences";

/** "Notify me" (drop) or "restock" waitlist. Posts to /api/waitlist. */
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
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "off">("idle");
  const id = `wl-${kind}-${productId ?? dropSlug}-${size ?? ""}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, email, productId, dropSlug, size, locale }),
    }).catch(() => null);
    if (res?.status === 503) return setState("off");
    setState(res?.ok ? "done" : "error");
  }

  if (state === "done") return <p role="status" className="border border-graphite p-4 text-sm text-silver">{done}</p>;
  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor={id} className="sr-only">{tc("email")}</label>
      <input
        id={id}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        dir="ltr"
        className="w-full border border-graphite bg-transparent px-4 py-3.5 text-sm placeholder:text-mute/70 focus:border-silver focus:outline-none"
      />
      <button type="submit" disabled={state === "sending"} className="w-full border border-silver py-4 text-xs tracking-[0.3em] uppercase transition-colors hover:bg-silver hover:text-ink disabled:opacity-50">
        {state === "sending" ? "…" : cta}
      </button>
      {state === "error" && <p role="alert" className="text-xs text-danger">{tc("error")}</p>}
      {state === "off" && <p role="alert" className="text-xs text-mute">{tc("notConfigured")}</p>}
    </form>
  );
}
