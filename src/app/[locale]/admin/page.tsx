import { Link } from "@/i18n/navigation";
import { loadCatalog } from "@/lib/catalog";
import { LOW_STOCK_THRESHOLD, sizesOf } from "@/lib/stock";
import { getServerSupabase } from "@/lib/supabase/server";

export default async function AdminHome() {
  const db = await getServerSupabase();
  if (!db) return null;
  const [catalog, orders, signups, waitlist] = await Promise.all([
    loadCatalog(db, true),
    db.from("orders").select("status"),
    db.from("newsletter_signups").select("id", { count: "exact", head: true }),
    db.from("waitlist").select("id", { count: "exact", head: true }),
  ]);
  const byStatus = new Map<string, number>();
  (orders.data ?? []).forEach((o: { status: string }) => byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1));
  const low = catalog.products.flatMap((p) =>
    sizesOf(p)
      .filter((s) => (p.stock[s] ?? 0) <= LOW_STOCK_THRESHOLD)
      .map((s) => ({ p, s, n: p.stock[s] ?? 0 })),
  );
  const stat = "border border-graphite p-6";
  return (
    <div className="space-y-12">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className={stat}><p className="label">Orders to ship</p><p className="mt-3 text-3xl">{(byStatus.get("paid") ?? 0) + (byStatus.get("processing") ?? 0)}</p></div>
        <div className={stat}><p className="label">Pending (COD / unpaid)</p><p className="mt-3 text-3xl">{byStatus.get("pending") ?? 0}</p></div>
        <div className={stat}><p className="label">Signups</p><p className="mt-3 text-3xl">{signups.count ?? 0}</p></div>
        <div className={stat}><p className="label">Waitlist</p><p className="mt-3 text-3xl">{waitlist.count ?? 0}</p></div>
      </div>
      <section>
        <h2 className="label mb-4">Low stock (≤ {LOW_STOCK_THRESHOLD})</h2>
        <ul className="divide-y divide-graphite border-y border-graphite text-sm">
          {low.map(({ p, s, n }) => (
            <li key={`${p.id}-${s}`} className="flex justify-between py-3">
              <Link href={`/admin/products/${p.id}`} className="underline underline-offset-4">{p.name.en}</Link>
              <span className={n === 0 ? "text-danger" : "text-mute"}>{s}: {n}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
