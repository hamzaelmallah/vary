import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClearCart, RefreshWhilePending } from "@/components/checkout/SuccessClient";
import { Star } from "@/components/brand/Logo";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { OrderRecord } from "@/lib/orders";
import { getAdminSupabase } from "@/lib/supabase/server";
import type { Locale } from "@/lib/types";

export const metadata: Metadata = { robots: { index: false } };

export default async function SuccessPage({ params, searchParams }: PageProps<"/[locale]/checkout/success">) {
  const { locale: l } = await params;
  const locale = l as Locale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("success");
  const number = typeof sp.order === "string" ? sp.order : "";
  const token = typeof sp.token === "string" ? sp.token : "";

  const db = getAdminSupabase();
  let order: OrderRecord | null = null;
  if (db && number && /^[0-9a-f-]{36}$/i.test(token)) {
    const { data } = await db.from("orders").select("*, order_items(*)").eq("order_number", number).eq("public_token", token).maybeSingle();
    order = data as OrderRecord | null;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-40 text-center">
        <p className="text-mute">{t("notFound")}</p>
        <Link href="/shop" className="mt-8 inline-block border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase">{t("continue")}</Link>
      </div>
    );
  }

  const money = (n: number) => formatPrice(Number(n), order.currency, locale);
  const cod = order.payment_method === "cod";
  const failed = order.status === "cancelled";
  const message = failed
    ? t("failed", { number: order.order_number })
    : order.status === "pending" && !cod
      ? t("pending", { number: order.order_number })
      : cod
        ? t("placed", { number: order.order_number })
        : t("paid", { number: order.order_number });

  return (
    <div className="mx-auto max-w-2xl px-4 pb-10 pt-32">
      {!failed && <ClearCart />}
      {order.status === "pending" && !cod && <RefreshWhilePending />}
      <Star className="h-6 w-6 text-silver" />
      <h1 className="display text-silver mt-6 text-3xl sm:text-5xl">{t("title")}</h1>
      <p className="mt-6 text-lg" role="status">{message}</p>
      {cod && !failed && <p className="mt-2 text-bone/80">{t("cod", { total: money(order.total) })}</p>}
      {!failed && <p className="mt-2 text-sm text-mute">{t("email", { email: order.email })}</p>}

      <h2 className="label mt-14">{t("items")}</h2>
      <ul className="mt-4 divide-y divide-graphite border-y border-graphite">
        {(order.order_items ?? []).map((i) => (
          <li key={`${i.product_id}-${i.size}`} className="flex items-center gap-4 py-4">
            {i.image && (
              <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-charcoal">
                <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />
              </div>
            )}
            <div className="flex-1 text-sm">
              <p>{i.name} · {i.size} × {i.quantity}</p>
              {i.edition_numbers?.length ? <p className="text-xs text-silver">{t("edition", { numbers: i.edition_numbers.join(", ") })}</p> : null}
            </div>
            <p className="text-sm tabular-nums">{money(Number(i.unit_price) * i.quantity)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-end text-sm tabular-nums">{money(order.total)}</p>
      <Link href="/shop" className="mt-12 inline-block border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">{t("continue")}</Link>
    </div>
  );
}
