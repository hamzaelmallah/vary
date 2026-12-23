import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { Seo } from "@/lib/head";
import { getSupabase } from "@/lib/supabase.js";

/** One-click unsubscribe from the link at the bottom of our emails. */
export default function UnsubscribePage() {
  const t = useTranslations("unsubscribe");
  const [sp] = useSearchParams();
  const token = sp.get("t") ?? "";
  const [state, setState] = useState<"working" | "done" | "failed">("working");

  useEffect(() => {
    let alive = true;
    void (async () => {
      if (!/^[0-9a-f-]{36}$/i.test(token)) return alive && setState("failed");
      const db = await getSupabase();
      const { error } = (await db?.rpc("unsubscribe", { p_token: token })) ?? { error: true };
      // "Not found" usually means they already unsubscribed: that's still done.
      if (alive) setState(error ? "failed" : "done");
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  return (
    <div className="mx-auto max-w-xl px-4 pt-36 pb-10 text-center sm:px-8">
      <Seo title={t("title")} description={t("title")} path="/unsubscribe" noindex />
      <h1 className="display text-2xl sm:text-4xl">{t("title")}</h1>
      <p className="mt-6 text-bone/80" role="status">
        {state === "working" ? t("working") : state === "done" ? t("done") : t("failed")}
      </p>
      <Link href="/shop" className="mt-10 inline-block border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">{t("back")}</Link>
    </div>
  );
}
