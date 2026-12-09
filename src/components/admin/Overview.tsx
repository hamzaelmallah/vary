import { Link } from "@/i18n/navigation";
import { LOW_STOCK_THRESHOLD, sizesOf } from "@/lib/stock";
import { ErrorNote, Loading, loadAdminCatalog, useAdminData } from "./shared";
import type { SupabaseClient } from "@supabase/supabase-js";

async function load(c: SupabaseClient) {
  const head = { count: "exact", head: true } as const;
  const [catalog, orders, signups, waitlist, messages] = await Promise.all([
    loadAdminCatalog(c),
    c.from("orders").select("status"),
    c.from("newsletter_signups").select("id", head),
    c.from("waitlist").select("id", head),
    c.from("contact_messages").select("id", head).eq("handled", false),
  ]);
  if (orders.error) throw new Error(orders.error.message);
  const byStatus = new Map<string, number>();
  (orders.data ?? []).forEach((o: { status: string }) => byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1));
  return { catalog, byStatus, signups: signups.count ?? 0, waitlist: waitlist.count ?? 0, messages: messages.count ?? 0 };
}

export function Overview() {
  const { data, error, reload } = useAdminData(load);
  if (error) return <ErrorNote error={error} retry={reload} />;
  if (!data) return <Loading />;
  const low = data.catalog.products.flatMap((p) =>
    sizesOf(p)
      .filter((s) => (p.stock[s] ?? 0) <= LOW_STOCK_THRESHOLD)
      .map((s) => ({ p, s, n: p.stock[s] ?? 0 })),
  );
  const stats = [
    { label: "Orders to ship", value: (data.byStatus.get("paid") ?? 0) + (data.byStatus.get("processing") ?? 0), href: "/admin/orders?status=paid" },
    { label: "Pending (COD / unpaid)", value: data.byStatus.get("pending") ?? 0, href: "/admin/orders?status=pending" },
    { label: "Unread messages", value: data.messages, href: "/admin/inbox" },
    { label: "Sign-ups", value: data.signups, href: "/admin/inbox?tab=signups" },
    { label: "Waitlist", value: data.waitlist, href: "/admin/inbox?tab=waitlist" },
  ];
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="border border-graphite p-6 hover:border-silver">
            <p className="label">{s.label}</p>
            <p className="mt-3 text-3xl tabular-nums">{s.value}</p>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="label mb-4">Low stock (≤ {LOW_STOCK_THRESHOLD})</h2>
        {low.length === 0 ? (
          <p className="text-sm text-mute">Nothing is running low.</p>
        ) : (
          <ul className="divide-y divide-graphite border-y border-graphite text-sm">
            {low.map(({ p, s, n }) => (
              <li key={`${p.id}-${s}`} className="flex justify-between py-3">
                <Link href={`/admin/products/${p.id}`} className="underline underline-offset-4">{p.name.en}</Link>
                <span className={n === 0 ? "text-danger" : "text-mute"}>{s}: {n}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
