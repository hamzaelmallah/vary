import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm, type SavedAddress } from "@/components/checkout/CheckoutForm";
import { getServerSupabase, getViewer } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("checkout"), robots: { index: false } };
}

export default async function CheckoutPage({ params, searchParams }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const [t, viewer] = await Promise.all([getTranslations("checkout"), getViewer()]);
  let addresses: SavedAddress[] = [];
  if (viewer.user) {
    const db = await getServerSupabase();
    const { data } = (await db?.from("addresses").select("*").order("is_default", { ascending: false })) ?? { data: null };
    addresses = (data as SavedAddress[]) ?? [];
  }
  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-28 sm:px-8">
      <h1 className="display mb-12 text-2xl sm:text-4xl">{t("title")}</h1>
      <CheckoutForm email={viewer.user?.email ?? null} fullName={viewer.fullName} addresses={addresses} cancelled={sp.cancelled === "1"} />
    </div>
  );
}
