import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { AddressBook, MembershipToggle, PasswordForm, ProfileForm } from "@/components/account/AccountForms";
import { RequireAuth } from "@/components/account/RequireAuth";
import { WishlistGrid } from "@/components/account/WishlistGrid";
import type { SavedAddress } from "@/components/checkout/CheckoutForm";
import { usePrefs } from "@/components/layout/Preferences";
import { useLocale, useTranslations } from "@/i18n";
import { Link, useRouter } from "@/i18n/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import { Seo } from "@/lib/head";
import type { OrderRecord } from "@/lib/orders-shared";
import { useCatalog } from "@/lib/store-data";
import { tryRead } from "@/lib/net";
import { getSupabase } from "@/lib/supabase.js";

type OrderRow = Pick<OrderRecord, "id" | "order_number" | "created_at" | "status" | "total" | "currency" | "public_token">;
interface AccountData {
  profile: { full_name: string | null; phone: string | null; early_access: boolean } | null;
  addresses: SavedAddress[];
  orders: OrderRow[];
}

export default function AccountPage() {
  const tm = useTranslations("meta");
  return (
    <>
      <Seo title={tm("account")} description={tm("description")} path="/account" noindex />
      <RequireAuth>
        <Dashboard />
      </RequireAuth>
    </>
  );
}

function Dashboard() {
  const t = useTranslations("account");
  const tc = useTranslations("common");
  const locale = useLocale();
  const catalog = useCatalog();
  const router = useRouter();
  const [sp] = useSearchParams();
  const { userId, userEmail, isMember } = usePrefs();
  const [data, setData] = useState<AccountData | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const read = await tryRead(async () => {
      const db = await getSupabase();
      if (!db || !userId) return null;
      const [profile, addresses, orders] = await Promise.all([
        db.from("profiles").select("full_name, phone, early_access").eq("id", userId).maybeSingle(),
        db.from("addresses").select("*").order("created_at"),
        db.from("orders").select("id, order_number, created_at, status, total, currency, public_token").order("created_at", { ascending: false }).limit(50),
      ]);
      if (profile.error || addresses.error || orders.error) throw new Error(profile.error?.message ?? addresses.error?.message ?? orders.error?.message);
      return { profile: profile.data, addresses: (addresses.data as SavedAddress[]) ?? [], orders: (orders.data as OrderRow[]) ?? [] } satisfies AccountData;
    });
    if (read.failed) return setFailed(true);
    setFailed(false);
    if (read.data) setData(read.data);
  }, [userId]);

  useEffect(() => {
    // Fetching on mount is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function signOut() {
    const db = await getSupabase();
    await db?.auth.signOut();
    router.replace("/");
  }

  if (failed)
    return (
      <div role="alert" className="mx-auto max-w-xl px-4 pt-40 text-center">
        <p className="text-danger">{tc("error")}</p>
        <button onClick={() => void load()} className="mt-6 border border-silver px-6 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">{tc("retry")}</button>
      </div>
    );
  if (!data || !userId)
    return (
      <div role="status" className="mx-auto max-w-5xl animate-pulse space-y-6 px-4 pt-32 sm:px-8">
        <span className="sr-only">{tc("loading")}</span>
        <div className="h-4 w-32 bg-charcoal" />
        <div className="h-8 w-72 bg-charcoal" />
        <div className="h-40 bg-charcoal" />
      </div>
    );

  const name = data.profile?.full_name || userEmail || "";
  const section = "border-t border-graphite py-12";

  return (
    <div className="mx-auto max-w-5xl px-4 pt-32 sm:px-8">
      {sp.get("password") === "updated" && <p role="status" className="mb-8 border border-ok/50 p-4 text-sm text-ok">{t("passwordUpdated")}</p>}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="label">{t("title")}</p>
          <h1 className="display mt-3 text-2xl sm:text-3xl">{t("welcome", { name })}</h1>
        </div>
        <button onClick={signOut} className="text-xs tracking-[0.3em] text-mute uppercase underline underline-offset-4 hover:text-bone">
          {tc("signOut")}
        </button>
      </div>

      <nav aria-label={t("title")} className="mt-10 flex flex-wrap gap-6 text-xs tracking-[0.25em] text-bone/80 uppercase">
        {(["orders", "wishlist", "membership", "addresses", "profile"] as const).map((k) => (
          <a key={k} href={`#${k}`} className="hover:text-bone">{t(k)}</a>
        ))}
      </nav>

      <section id="orders" aria-labelledby="h-orders" className={`${section} mt-10`}>
        <h2 id="h-orders" className="label mb-6">{t("orders")}</h2>
        {!data.orders.length ? (
          <div className="border border-dashed border-graphite p-8 text-center">
            <p className="text-sm text-mute">{t("noOrders")}</p>
            <Link href="/shop" className="mt-4 inline-block text-xs tracking-[0.3em] uppercase underline underline-offset-4">{t("startShopping")}</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-graphite text-xs text-mute">
                  <th scope="col" className="py-3 text-start font-normal">{t("order")}</th>
                  <th scope="col" className="py-3 text-start font-normal">{t("date")}</th>
                  <th scope="col" className="py-3 text-start font-normal">{t("status")}</th>
                  <th scope="col" className="py-3 text-end font-normal">{t("total")}</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id} className="border-b border-graphite/60">
                    <td className="py-4">
                      <Link href={`/checkout/success?order=${o.order_number}&token=${o.public_token}`} className="underline underline-offset-4">{o.order_number}</Link>
                    </td>
                    <td className="py-4 text-mute">{formatDate(o.created_at, locale)}</td>
                    <td className="py-4"><span className="border border-graphite px-2 py-1 text-xs">{t(`statuses.${o.status}`)}</span></td>
                    <td className="py-4 text-end tabular-nums">{formatPrice(Number(o.total), o.currency, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="wishlist" aria-labelledby="h-wish" className={section}>
        <h2 id="h-wish" className="label mb-6">{t("wishlist")}</h2>
        <WishlistGrid products={catalog.products} empty={t("emptyWishlist")} />
      </section>

      <section id="membership" aria-labelledby="h-member" className={section}>
        <h2 id="h-member" className="label mb-2">{t("membership")}</h2>
        <p className="display mb-6 text-lg">{t("memberTitle")}</p>
        <MembershipToggle userId={userId} active={isMember} />
      </section>

      <section id="addresses" aria-labelledby="h-addr" className={section}>
        <h2 id="h-addr" className="label mb-6">{t("addresses")}</h2>
        <AddressBook userId={userId} addresses={data.addresses} onChange={() => void load()} />
      </section>

      <section id="profile" aria-labelledby="h-profile" className={section}>
        <h2 id="h-profile" className="label mb-6">{t("profile")}</h2>
        <ProfileForm key={data.profile?.full_name ?? ""} userId={userId} fullName={data.profile?.full_name ?? ""} phone={data.profile?.phone ?? ""} onSaved={() => void load()} />
        <div className="mt-10">
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
