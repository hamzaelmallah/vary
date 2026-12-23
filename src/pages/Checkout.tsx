import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { CheckoutForm, type SavedAddress } from "@/components/checkout/CheckoutForm";
import { usePrefs } from "@/components/layout/Preferences";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";
import { getSupabase } from "@/lib/supabase.js";
import { maxPerOrder } from "@/lib/stock";
import { useCatalog } from "@/lib/store-data";
import type { Size } from "@/lib/types";
import { useCart } from "@/stores/cart";

export default function CheckoutPage() {
  const t = useTranslations("checkout");
  const tm = useTranslations("meta");
  const [sp] = useSearchParams();
  const { userId, userEmail, fullName } = usePrefs();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const catalog = useCatalog();
  const restore = sp.get("restore");

  // "Finish your order" link from the reminder email: put that bag back.
  useEffect(() => {
    if (!restore || !/^[0-9a-f-]{36}$/i.test(restore)) return;
    let alive = true;
    void (async () => {
      await useCart.persist.rehydrate();
      const db = await getSupabase();
      const { data } = (await db?.rpc("get_checkout_draft", { p_token: restore })) ?? { data: null };
      const saved = (data as { items?: { productId: string; size: Size; quantity: number }[] } | null)?.items ?? [];
      if (!alive || saved.length === 0) return;
      const items = [...useCart.getState().items];
      for (const s of saved) {
        const p = catalog.products.find((x) => x.id === s.productId);
        const max = p ? maxPerOrder(p, s.size) : 0;
        if (!p || max <= 0 || items.some((i) => i.productId === p.id && i.size === s.size)) continue;
        items.push({ productId: p.id, slug: p.slug, size: s.size, name: p.name, image: p.images.front, prices: p.prices, maxQuantity: max, quantity: Math.min(s.quantity, max) });
      }
      useCart.setState({ items });
    })();
    return () => {
      alive = false;
    };
  }, [restore, catalog]);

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
