import { Link } from "@/i18n/navigation";
import { LOW_STOCK_THRESHOLD, sizesOf } from "@/lib/stock";
import { ErrorNote, Loading, loadAdminCatalog, useAdminData } from "./shared";
import type { SupabaseClient } from "@supabase/supabase-js";

async function load(c: SupabaseClient) {
  const head = { count: "exact", head: true } as const;
  const [catalog, orders, signups, waitlist, messages, analytics, bags] = await Promise.all([
    loadAdminCatalog(c),
    c.from("orders").select("status"),
    c.from("newsletter_signups").select("id", head),
    c.from("waitlist").select("id", head),
    c.from("contact_messages").select("id", head).eq("handled", false),
    c.rpc("analytics_summary", { p_days: 30 }),
    c.from("checkout_drafts").select("id", head).is("converted_at", null),
  ]);
  if (orders.error) throw new Error(orders.error.message);
  const byStatus = new Map<string, number>();
  (orders.data ?? []).forEach((o: { status: string }) => byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1));
  return {
    catalog,
    byStatus,
    signups: signups.count ?? 0,
    waitlist: waitlist.count ?? 0,
    messages: messages.count ?? 0,
    // Older databases without the December 2026 migration: no analytics, no saved bags.
    analytics: analytics.error ? null : (analytics.data as Analytics | null),
    bags: bags.error ? null : (bags.count ?? 0),
  };
}

interface Analytics {
  visitors: number;
  funnel: Partial<Record<"page_view" | "product_view" | "add_to_cart" | "begin_checkout" | "purchase", number>>;
  top_products: { name: string; views: number; adds: number }[];
  referrers: { referrer: string; visitors: number }[];
}

function Funnel({ a }: { a: Analytics }) {
  const steps = [
    ["Visitors", a.visitors],
    ["Viewed a product", a.funnel.product_view ?? 0],
    ["Added to cart", a.funnel.add_to_cart ?? 0],
    ["Started checkout", a.funnel.begin_checkout ?? 0],
    ["Bought", a.funnel.purchase ?? 0],
  ] as const;
  const top = Math.max(1, a.visitors);
  return (
    <section>
      <h2 className="label mb-4">Last 30 days: where shoppers drop off</h2>
      <ul className="space-y-3 text-sm">
        {steps.map(([label, n], i) => (
          <li key={label} className="grid grid-cols-[160px_1fr_90px] items-center gap-4">
            <span>{label}</span>
            <span className="h-2 bg-graphite"><span className="block h-2 bg-silver" style={{ width: `${(n / top) * 100}%` }} /></span>
            <span className="text-end tabular-nums">
              {n}
              {i > 0 && steps[i - 1][1] > 0 && <span className="ms-2 text-xs text-mute">{Math.round((n / steps[i - 1][1]) * 100)}%</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="label mb-3">Most viewed</h3>
          {a.top_products.length === 0 ? <p className="text-sm text-mute">No data yet.</p> : (
            <ul className="divide-y divide-graphite border-y border-graphite text-sm">
              {a.top_products.map((p) => (
                <li key={p.name} className="flex justify-between py-2"><span>{p.name}</span><span className="text-mute tabular-nums">{p.views} views · {p.adds} adds</span></li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="label mb-3">Where visitors came from</h3>
          {a.referrers.length === 0 ? <p className="text-sm text-mute">No data yet. Tip: add ?utm_source=instagram to links you post.</p> : (
            <ul className="divide-y divide-graphite border-y border-graphite text-sm">
              {a.referrers.map((r) => (
                <li key={r.referrer} className="flex justify-between py-2"><span>{r.referrer}</span><span className="text-mute tabular-nums">{r.visitors}</span></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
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
    ...(data.bags !== null ? [{ label: "Unfinished checkouts", value: data.bags, href: "/admin" }] : []),
  ];
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="border border-graphite p-6 hover:border-silver">
            <p className="label">{s.label}</p>
            <p className="mt-3 text-3xl tabular-nums">{s.value}</p>
          </Link>
        ))}
      </div>
      {data.analytics && <Funnel a={data.analytics} />}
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
