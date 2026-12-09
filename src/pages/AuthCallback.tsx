import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { safeNext } from "@/components/account/AuthForm";
import { useTranslations } from "@/i18n";
import { useRouter } from "@/i18n/navigation";
import { Seo } from "@/lib/head";
import { getSupabase } from "@/lib/supabase.js";

/** Landing page for magic links, Google sign-in and email confirmation. */
export default function AuthCallbackPage() {
  const tc = useTranslations("common");
  const [sp] = useSearchParams();
  const router = useRouter();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const next = safeNext(sp.get("next"));
    void (async () => {
      const db = await getSupabase();
      if (!db) return router.replace("/login?error=1");
      const code = sp.get("code");
      // supabase-js usually exchanges ?code= automatically (detectSessionInUrl); do it here if it hasn't yet.
      let { data } = await db.auth.getSession();
      if (!data.session && code) {
        await db.auth.exchangeCodeForSession(code).catch(() => null);
        ({ data } = await db.auth.getSession());
      }
      router.replace(data.session ? next : "/login?error=1");
    })();
  }, [sp, router]);

  return (
    <div role="status" className="flex min-h-[70dvh] items-center justify-center pt-16 text-sm text-mute">
      <Seo title={tc("loading")} description="" path="/auth/callback" noindex />
      {tc("loading")}
    </div>
  );
}
