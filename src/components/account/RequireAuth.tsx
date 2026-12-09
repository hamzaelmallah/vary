import { useEffect } from "react";
import { useLocation } from "react-router";
import { usePrefs } from "@/components/layout/Preferences";
import { useTranslations } from "@/i18n";
import { stripLocale, useRouter } from "@/i18n/navigation";

/** Protected page: waits for the session, sends signed-out visitors to /login and brings them back after. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { userId, authReady, supabaseReady } = usePrefs();
  const tc = useTranslations("common");
  const router = useRouter();
  const location = useLocation();
  const signedOut = authReady && supabaseReady && !userId;

  useEffect(() => {
    if (signedOut) router.replace(`/login?next=${encodeURIComponent(stripLocale(location.pathname) + location.search)}`);
  }, [signedOut, router, location.pathname, location.search]);

  if (!supabaseReady) return <p className="mx-auto max-w-xl px-4 pt-40 text-center text-mute">{tc("notConfigured")}</p>;
  if (!authReady || !userId)
    return (
      <div role="status" className="flex min-h-[60dvh] items-center justify-center pt-16 text-sm text-mute">
        {tc("loading")}
      </div>
    );
  return <>{children}</>;
}
