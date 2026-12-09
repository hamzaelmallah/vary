import { useEffect, useState } from "react";
import { VMark } from "@/components/brand/Logo";
import { usePrefs } from "@/components/layout/Preferences";
import { useTranslations } from "@/i18n";
import { Link, useRouter } from "@/i18n/navigation";
import { Seo } from "@/lib/head";
import { getSupabase } from "@/lib/supabase.js";

const input = "w-full border border-graphite bg-transparent px-4 py-3.5 text-sm text-bone focus:border-silver focus:outline-none";

/** Opened from the "reset your password" email: choose a new password. */
export default function ResetPasswordPage() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const { userId, authReady } = usePrefs();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "error" | "mismatch" | "short">("idle");
  const [waited, setWaited] = useState(false);

  // The link signs the visitor in a moment after the page opens; give it a few seconds.
  useEffect(() => {
    const id = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(id);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setState("short");
    if (pw !== pw2) return setState("mismatch");
    setState("saving");
    const db = await getSupabase();
    const { error } = (await db?.auth.updateUser({ password: pw })) ?? { error: new Error("off") };
    if (error) return setState("error");
    router.replace("/account?password=updated");
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-36">
      <Seo title={t("resetTitle")} description={t("resetTitle")} path="/reset-password" noindex />
      <VMark className="h-8 w-12" title={null} />
      <h1 className="display mt-8 mb-10 text-2xl">{t("resetTitle")}</h1>
      {!userId ? (
        authReady && waited ? (
          <p className="text-sm text-mute">
            {t("resetExpired")}{" "}
            <Link href="/login" className="text-bone underline underline-offset-4">{t("signInLink")}</Link>
          </p>
        ) : (
          <p role="status" className="text-sm text-mute">{tc("loading")}</p>
        )
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="r-pass" className="mb-2 block text-xs text-mute">{t("newPassword")}</label>
            <input id="r-pass" type="password" dir="ltr" autoComplete="new-password" minLength={8} required className={input} value={pw} onChange={(e) => setPw(e.target.value)} aria-describedby="r-hint" />
            <p id="r-hint" className="mt-1 text-xs text-mute">{t("passwordHint")}</p>
          </div>
          <div>
            <label htmlFor="r-pass2" className="mb-2 block text-xs text-mute">{t("confirmPassword")}</label>
            <input id="r-pass2" type="password" dir="ltr" autoComplete="new-password" required className={input} value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </div>
          <button disabled={state === "saving"} className="w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver disabled:opacity-60">
            {state === "saving" ? t("working") : tc("save")}
          </button>
          <div aria-live="polite">
            {state === "short" && <p role="alert" className="text-sm text-danger">{t("passwordHint")}</p>}
            {state === "mismatch" && <p role="alert" className="text-sm text-danger">{t("mismatch")}</p>}
            {state === "error" && <p role="alert" className="text-sm text-danger">{tc("error")}</p>}
          </div>
        </form>
      )}
    </div>
  );
}
