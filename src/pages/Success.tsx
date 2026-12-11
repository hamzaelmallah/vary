import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Star } from "@/components/brand/Logo";
import { ClearCart, RefreshWhilePending } from "@/components/checkout/SuccessClient";
import { Image } from "@/components/ui/Image";
import { useLocale, useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import { Seo } from "@/lib/head";
import type { OrderRecord } from "@/lib/orders-shared";
import { tryRead } from "@/lib/net";
import { getSupabase } from "@/lib/supabase.js";

/** Order confirmation. Reads the order through get_order_public (needs the secret token from the link). */
export default function SuccessPage() {
  const t = useTranslations("success");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [sp] = useSearchParams();
  const number = sp.get("order") ?? "";
  const token = sp.get("token") ?? "";
  const [order, setOrder] = useState<OrderRecord | null | undefined>(undefined);

  const load = useCallback(async () => {
    const read = await tryRead(async () => {
      const db = await getSupabase();
      if (!db || !number || !/^[0-9a-f-]{36}$/i.test(token)) return null;
      const { data, error } = await db.rpc("get_order_public", { p_number: number, p_token: token });
      if (error) throw new Error(error.message);
      return (data as OrderRecord | null) ?? null;
    });
    // A failed read shows the "we couldn't find that order" page, which offers help:
    // never an endless spinner after someone has just paid.
    setOrder(read.failed ? null : read.data);
  }, [number, token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const seo = <Seo title={t("title")} description={t("title")} path="/checkout/success" noindex />;

  if (order === undefined)
    return (
      <div role="status" className="mx-auto max-w-2xl px-4 pt-40 text-center text-sm text-mute">
        {seo}
        {tc("loading")}
      </div>
    );

  if (!order)
    return (
      <div className="mx-auto max-w-2xl px-4 pt-40 text-center">
        {seo}
        <p className="text-mute">{t("notFound")}</p>
        <Link href="/shop" className="mt-8 inline-block border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase">{t("continue")}</Link>
      </div>
    );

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
    <div className="mx-auto max-w-2xl px-4 pt-32 pb-10">
      {seo}
      {!failed && <ClearCart />}
      {order.status === "pending" && !cod && <RefreshWhilePending reload={load} />}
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
