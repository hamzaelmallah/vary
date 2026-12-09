import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { CheckoutForm, type SavedAddress } from "@/components/checkout/CheckoutForm";
import { usePrefs } from "@/components/layout/Preferences";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";
import { getSupabase } from "@/lib/supabase.js";

export default function CheckoutPage() {
  const t = useTranslations("checkout");
  const tm = useTranslations("meta");
  const [sp] = useSearchParams();
  const { userId, userEmail, fullName } = usePrefs();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    void getSupabase().then(async (db) => {
      const { data } = (await db?.from("addresses").select("*").order("is_default", { ascending: false })) ?? { data: null };
      if (alive) setAddresses((data as SavedAddress[]) ?? []);
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-28 pb-10 sm:px-8">
      <Seo title={tm("checkout")} description={tm("description")} path="/checkout" noindex />
      <h1 className="display mb-12 text-2xl sm:text-4xl">{t("title")}</h1>
      <CheckoutForm key={userId ?? "guest"} email={userEmail} fullName={fullName} addresses={addresses} cancelled={sp.get("cancelled") === "1"} />
    </div>
  );
}
