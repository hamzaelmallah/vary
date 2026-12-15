import { useCallback, useState } from "react";
import { useSearchParams } from "react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Link } from "@/i18n/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, type OrderRecord, type OrderStatus } from "@/lib/orders-shared";
import { waNumber } from "@/lib/phone";
import { getSupabase } from "@/lib/supabase.js";
import { btn, db, ErrorNote, input, Loading, useAdminData } from "./shared";

export function Orders() {
  const [sp] = useSearchParams();
  const status = sp.get("status") ?? "";
  const load = useCallback(async (c: SupabaseClient) => {
    let q = c.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(100);
    if (status) q = q.eq("status", status);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data as OrderRecord[]) ?? [];
  }, [status]);
  const { data: orders, error, reload } = useAdminData(load);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-xl">Orders</h1>
        <nav className="flex flex-wrap gap-3 text-xs" aria-label="Filter by status">
          <Link href="/admin/orders" className={!status ? "text-silver underline" : "text-mute"}>All</Link>
          {ORDER_STATUSES.map((s) => (
            <Link key={s} href={`/admin/orders?status=${s}`} className={status === s ? "text-silver underline" : "text-mute"}>{s}</Link>
          ))}
        </nav>
      </div>
      {error && <ErrorNote error={error} retry={reload} />}
      {!orders && !error && <Loading />}
      {orders?.length === 0 && <p className="text-mute">No orders{status ? ` with status “${status}”` : " yet"}.</p>}
      <ul className="space-y-4">
        {orders?.map((o) => <OrderItem key={o.id} o={o} onChange={reload} />)}
      </ul>
    </div>
  );
}

/** Message the customer on WhatsApp to confirm a cash-on-delivery order (cuts refused deliveries). */
function confirmText(o: OrderRecord) {
  const total = formatPrice(Number(o.total), o.currency, o.locale);
  const items = (o.order_items ?? []).map((i) => `${i.quantity} × ${i.name} (${i.size})`).join(", ");
  return o.locale === "ar"
    ? `أهلاً ${o.full_name.split(" ")[0]}، معك VAYRO. نؤكد طلبك ${o.order_number}: ${items}. الإجمالي ${total} دفع عند الاستلام. هل نشحنه؟`
    : `Hi ${o.full_name.split(" ")[0]}, it's VAYRO. Confirming your order ${o.order_number}: ${items}. Total ${total}, cash on delivery. Shall we ship it?`;
}

function OrderItem({ o, onChange }: { o: OrderRecord; onChange: () => void }) {
  const [status, setStatus] = useState<OrderStatus>(o.status);
  const [trackingNumber, setTrackingNumber] = useState(o.tracking_number ?? "");
  const [trackingUrl, setTrackingUrl] = useState(o.tracking_url ?? "");
  const [state, setState] = useState<"idle" | "saving" | "error" | "emailed">("idle");
  const changed = status !== o.status || trackingNumber !== (o.tracking_number ?? "") || trackingUrl !== (o.tracking_url ?? "");
  async function update() {
    setState("saving");
    const c = await db();
    if (trackingUrl && !/^https:\/\//i.test(trackingUrl)) return setState("error");
    const tracking = await c.from("orders").update({ tracking_number: trackingNumber.trim() || null, tracking_url: trackingUrl.trim() || null }).eq("id", o.id);
    // set_order_status also puts stock back when an order is cancelled.
    const { error } = status !== o.status ? await c.rpc("set_order_status", { p_order_id: o.id, p_status: status }) : { error: tracking.error };
    if (error) return setState("error");
    // Shipped: email the customer now (with the tracking number).
    if (status === "shipped" && !o.shipped_email_sent) {
      const session = (await (await getSupabase())?.auth.getSession())?.data.session;
      const res = await fetch("/api/order-shipped", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ id: o.id }),
      }).catch(() => null);
      const sent = ((await res?.json().catch(() => null)) as { sent?: boolean } | null)?.sent;
      setState(sent ? "emailed" : "idle");
    } else setState("idle");
    onChange();
  }
  const a = o.shipping_address ?? {};
  return (
    <li className="border border-graphite p-5 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-medium">{o.order_number} · {formatPrice(Number(o.total), o.currency, "en")}</p>
          <p className="text-xs text-mute">{formatDate(o.created_at, "en", true)} · {o.payment_method.toUpperCase()} via {o.payment_provider}</p>
          <p className="mt-2">{o.full_name} · <a href={`tel:${o.phone}`} dir="ltr" className="underline">{o.phone}</a> · <a href={`mailto:${o.email}`} className="underline">{o.email}</a></p>
          <p className="text-mute">{[a.line1, a.line2, a.city, a.area, a.postalCode, o.region].filter(Boolean).join(", ")}</p>
          {o.promo_code && <p className="mt-1 text-xs text-mute">Promo {o.promo_code}: −{formatPrice(Number(o.discount ?? 0), o.currency, "en")}</p>}
          {o.notes && <p className={`mt-1 text-xs ${o.notes.startsWith("PAID AFTER TIMEOUT") ? "text-danger" : "text-mute"}`}>Note: {o.notes}</p>}
          {o.payment_method === "cod" && o.status === "pending" && (
            <a
              href={`https://wa.me/${waNumber(o.phone, o.region)}?text=${encodeURIComponent(confirmText(o))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-xs text-ok underline underline-offset-4"
            >
              Confirm on WhatsApp
            </a>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={`st-${o.id}`} className="sr-only">Status</label>
          <select id={`st-${o.id}`} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="border border-graphite bg-ink px-3 py-2 text-xs">
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={update} disabled={state === "saving" || !changed} className={btn}>{state === "saving" ? "…" : "Update"}</button>
        </div>
      </div>
      {(status === "shipped" || o.tracking_number) && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input aria-label="Tracking number" placeholder="Tracking number" className={input} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} dir="ltr" maxLength={80} />
          <input aria-label="Tracking link" placeholder="Tracking link (https://…)" className={input} value={trackingUrl} onChange={(e) => setTrackingUrl(e.target.value)} dir="ltr" />
        </div>
      )}
      {state === "error" && <p role="alert" className="mt-2 text-xs text-danger">Could not update. Check the tracking link starts with https:// and try again.</p>}
      {state === "emailed" && <p role="status" className="mt-2 text-xs text-ok">Saved. The customer got a “your order is on its way” email.</p>}
      <ul className="mt-3 space-y-1 border-t border-graphite pt-3 text-xs text-mute">
        {(o.order_items ?? []).map((i) => (
          <li key={`${i.product_id}-${i.size}`}>
            {i.quantity} × {i.name} ({i.size}){i.edition_numbers?.length ? ` — edition #${i.edition_numbers.join(", #")}` : ""}
          </li>
        ))}
      </ul>
    </li>
  );
}
