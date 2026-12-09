import { useCallback, useState } from "react";
import { useSearchParams } from "react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Link } from "@/i18n/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, type OrderRecord, type OrderStatus } from "@/lib/orders-shared";
import { btn, db, ErrorNote, Loading, useAdminData } from "./shared";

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

function OrderItem({ o, onChange }: { o: OrderRecord; onChange: () => void }) {
  const [status, setStatus] = useState<OrderStatus>(o.status);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  async function update() {
    setState("saving");
    const c = await db();
    // set_order_status also puts stock back when an order is cancelled.
    const { error } = await c.rpc("set_order_status", { p_order_id: o.id, p_status: status });
    setState(error ? "error" : "idle");
    if (!error) onChange();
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
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={`st-${o.id}`} className="sr-only">Status</label>
          <select id={`st-${o.id}`} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="border border-graphite bg-ink px-3 py-2 text-xs">
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={update} disabled={state === "saving" || status === o.status} className={btn}>{state === "saving" ? "…" : "Update"}</button>
        </div>
      </div>
      {state === "error" && <p role="alert" className="mt-2 text-xs text-danger">Could not update. Try again.</p>}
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
