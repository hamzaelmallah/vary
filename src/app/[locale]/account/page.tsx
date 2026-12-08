import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AddressBook, MembershipToggle, PasswordForm, ProfileForm } from "@/components/account/AccountForms";
import { WishlistGrid } from "@/components/account/WishlistGrid";
import type { SavedAddress } from "@/components/checkout/CheckoutForm";
import { redirect } from "@/i18n/navigation";
import { getCatalog } from "@/lib/catalog";
import { formatDate, formatPrice } from "@/lib/format";
import type { OrderRecord } from "@/lib/orders";
import { getServerSupabase, getViewer } from "@/lib/supabase/server";
import type { Locale } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("account"), robots: { index: false } };
}

export default async function AccountPage({ params, searchParams }: PageProps<"/[locale]/account">) {
  const { locale: l } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const viewer = await getViewer();
  if (!viewer.user) return redirect({ href: "/login?next=/account", locale });

  const db = (await getServerSupabase())!;
  const [t, tc, catalog, profile, addresses, orders] = await Promise.all([
    getTranslations("account"),
    getTranslations("common"),
    getCatalog(),
    db.from("profiles").select("full_name, phone, early_access").eq("id", viewer.user.id).maybeSingle(),
    db.from("addresses").select("*").order("created_at"),
    db.from("orders").select("id, order_number, created_at, status, total, currency, public_token").order("created_at", { ascending: false }).limit(50),
  ]);
  const name = profile.data?.full_name || viewer.user.email || "";
  const section = "border-t border-graphite py-12";

  return (
    <div className="mx-auto max-w-5xl px-4 pt-32 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="label">{t("title")}</p>
          <h1 className="display mt-3 text-2xl sm:text-3xl">{t("welcome", { name })}</h1>
        </div>
        <form action={`/auth/signout?locale=${locale}`} method="post">
          <button className="text-xs tracking-[0.3em] text-mute uppercase underline underline-offset-4 hover:text-bone">{tc("signOut")}</button>
        </form>
      </div>

      <nav aria-label={t("title")} className="mt-10 flex flex-wrap gap-6 text-xs tracking-[0.25em] uppercase text-bone/80">
        {(["orders", "wishlist", "membership", "addresses", "profile"] as const).map((k) => (
          <a key={k} href={`#${k}`} className="hover:text-bone">{t(k)}</a>
        ))}
      </nav>

      <section id="orders" aria-labelledby="h-orders" className={`${section} mt-10`}>
        <h2 id="h-orders" className="label mb-6">{t("orders")}</h2>
        {!orders.data?.length ? (
          <p className="text-sm text-mute">{t("noOrders")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-graphite text-start text-xs text-mute">
                  <th scope="col" className="py-3 text-start font-normal">{t("order")}</th>
                  <th scope="col" className="py-3 text-start font-normal">{t("date")}</th>
                  <th scope="col" className="py-3 text-start font-normal">{t("status")}</th>
                  <th scope="col" className="py-3 text-end font-normal">{t("total")}</th>
                </tr>
              </thead>
              <tbody>
                {(orders.data as OrderRecord[]).map((o) => (
                  <tr key={o.id} className="border-b border-graphite/60">
                    <td className="py-4">
                      <a href={`/${locale}/checkout/success?order=${o.order_number}&token=${o.public_token}`} className="underline underline-offset-4">{o.order_number}</a>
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
        <MembershipToggle userId={viewer.user.id} active={Boolean(profile.data?.early_access)} />
      </section>

      <section id="addresses" aria-labelledby="h-addr" className={section}>
        <h2 id="h-addr" className="label mb-6">{t("addresses")}</h2>
        <AddressBook userId={viewer.user.id} addresses={(addresses.data as SavedAddress[]) ?? []} />
      </section>

      <section id="profile" aria-labelledby="h-profile" className={section}>
        <h2 id="h-profile" className="label mb-6">{t("profile")}</h2>
        <ProfileForm userId={viewer.user.id} fullName={profile.data?.full_name ?? ""} phone={profile.data?.phone ?? ""} />
        <div className={`mt-10 ${sp.reset ? "border border-silver p-5" : ""}`}>
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
