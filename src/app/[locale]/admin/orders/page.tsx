import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, type OrderRecord } from "@/lib/orders";
import { getServerSupabase } from "@/lib/supabase/server";
import { updateOrderStatus } from "../actions";

export default async function AdminOrders({ searchParams }: PageProps<"/[locale]/admin/orders">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const db = (await getServerSupabase())!;
  let q = db.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(100);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  const orders = (data as OrderRecord[]) ?? [];
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-xl">Orders</h1>
        <nav className="flex flex-wrap gap-3 text-xs" aria-label="Filter by status">
          <a href="?" className={!status ? "text-silver underline" : "text-mute"}>All</a>
          {ORDER_STATUSES.map((s) => (
            <a key={s} href={`?status=${s}`} className={status === s ? "text-silver underline" : "text-mute"}>{s}</a>
          ))}
        </nav>
      </div>
      {orders.length === 0 && <p className="text-mute">No orders yet.</p>}
      <ul className="space-y-4">
        {orders.map((o) => (
          <li key={o.id} className="border border-graphite p-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-medium">{o.order_number} · {formatPrice(Number(o.total), o.currency, "en")}</p>
                <p className="text-xs text-mute">{formatDate(o.created_at, "en", true)} · {o.payment_method.toUpperCase()} via {o.payment_provider}</p>
                <p className="mt-2">{o.full_name} · <span dir="ltr">{o.phone}</span> · {o.email}</p>
                <p className="text-mute">{[o.shipping_address.line1, o.shipping_address.line2, o.shipping_address.city, o.shipping_address.area, o.shipping_address.postalCode, o.region].filter(Boolean).join(", ")}</p>
              </div>
              <form action={updateOrderStatus} className="flex items-center gap-2">
                <input type="hidden" name="id" value={o.id} />
                <label htmlFor={`st-${o.id}`} className="sr-only">Status</label>
                <select id={`st-${o.id}`} name="status" defaultValue={o.status} className="border border-graphite bg-ink px-3 py-2 text-xs">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button className="border border-silver px-3 py-2 text-xs hover:bg-silver hover:text-ink">Update</button>
              </form>
            </div>
            <ul className="mt-3 space-y-1 border-t border-graphite pt-3 text-xs text-mute">
              {(o.order_items ?? []).map((i) => (
                <li key={`${i.product_id}-${i.size}`}>
                  {i.quantity} × {i.name} ({i.size}){i.edition_numbers?.length ? ` — edition #${i.edition_numbers.join(", #")}` : ""}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
