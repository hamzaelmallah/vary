"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePrefs } from "@/components/layout/Preferences";
import { Link } from "@/i18n/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";

const input = "w-full border border-graphite bg-transparent px-4 py-3.5 text-sm text-bone focus:border-silver focus:outline-none";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const { locale } = usePrefs();
  const router = useRouter();
  const db = getBrowserSupabase();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [member, setMember] = useState(true);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const dest = `/${locale}${next.startsWith("/") ? next : "/account"}`;
  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(dest)}`;

  if (!db) return <p className="border border-graphite p-6 text-sm text-mute">{tc("notConfigured")}</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    setBusy(true);
    setMsg(null);
    if (mode === "login") {
      const { error } = await db.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ kind: "error", text: t("invalid") });
      router.push(dest);
      router.refresh();
    } else {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callback(), data: { full_name: fullName, early_access: member, locale } },
      });
      setBusy(false);
      if (error) return setMsg({ kind: "error", text: error.message });
      if (data.session) {
        router.push(dest);
        router.refresh();
      } else setMsg({ kind: "info", text: t("checkEmail") });
    }
  }

  async function google() {
    await db?.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
  }

  async function forgot() {
    if (!db || !email) return setMsg({ kind: "error", text: tc("email") });
    await db.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/${locale}/account?reset=1`)}` });
    setMsg({ kind: "info", text: t("resetSent") });
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={google} className="flex w-full items-center justify-center gap-3 border border-silver py-3.5 text-sm hover:bg-silver hover:text-ink">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4ZM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Zm-5.6-8a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.3-2.5ZM12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6Z"/></svg>
        {t("google")}
      </button>
      <div className="flex items-center gap-4 text-xs text-mute"><span className="h-px flex-1 bg-graphite" />{t("or")}<span className="h-px flex-1 bg-graphite" /></div>
      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label htmlFor="a-name" className="mb-2 block text-xs text-mute">{t("fullName")}</label>
            <input id="a-name" className={input} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
          </div>
        )}
        <div>
          <label htmlFor="a-email" className="mb-2 block text-xs text-mute">{tc("email")}</label>
          <input id="a-email" type="email" dir="ltr" className={input} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <div>
          <label htmlFor="a-pass" className="mb-2 block text-xs text-mute">{t("password")}</label>
          <input
            id="a-pass"
            type="password"
            dir="ltr"
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            required
            aria-describedby={mode === "signup" ? "a-pass-hint" : undefined}
          />
          {mode === "signup" && <p id="a-pass-hint" className="mt-1 text-xs text-mute">{t("passwordHint")}</p>}
        </div>
        {mode === "signup" && (
          <label className="flex items-start gap-3 text-sm text-bone/85">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#C9CBD1]" checked={member} onChange={(e) => setMember(e.target.checked)} />
            {t("joinMembers")}
          </label>
        )}
        <button type="submit" disabled={busy} className="w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver disabled:opacity-60">
          {busy ? "…" : mode === "login" ? t("signInTitle") : t("signUpTitle")}
        </button>
        {mode === "login" && (
          <button type="button" onClick={forgot} className="text-xs text-mute underline underline-offset-4 hover:text-bone">{t("forgot")}</button>
        )}
        <div aria-live="polite">{msg && <p role={msg.kind === "error" ? "alert" : "status"} className={`text-sm ${msg.kind === "error" ? "text-danger" : "text-silver"}`}>{msg.text}</p>}</div>
      </form>
      <p className="text-sm text-mute">
        {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
        <Link href={mode === "login" ? `/signup?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`} className="text-bone underline underline-offset-4">
          {mode === "login" ? t("createOne") : t("signInLink")}
        </Link>
      </p>
    </div>
  );
}
