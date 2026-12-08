import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { loadCatalog } from "@/lib/catalog";
import { totalStock } from "@/lib/stock";
import { getServerSupabase } from "@/lib/supabase/server";

export default async function AdminProducts({ searchParams }: PageProps<"/[locale]/admin/products">) {
  const sp = await searchParams;
  const db = await getServerSupabase();
  const { products } = await loadCatalog(db, true);
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="display text-xl">Products</h1>
        <Link href="/admin/products/new" className="border border-silver px-5 py-2.5 text-xs tracking-[0.25em] uppercase hover:bg-silver hover:text-ink">New product</Link>
      </div>
      {sp.saved && <p role="status" className="mb-6 text-sm text-ok">Saved {String(sp.saved)}.</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-graphite text-xs text-mute">
              <th className="py-3 text-start font-normal" scope="col">Product</th>
              <th className="py-3 text-start font-normal" scope="col">Collection</th>
              <th className="py-3 text-start font-normal" scope="col">EGP</th>
              <th className="py-3 text-start font-normal" scope="col">USD</th>
              <th className="py-3 text-start font-normal" scope="col">Stock</th>
              <th className="py-3 text-start font-normal" scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-graphite/60">
                <td className="py-3">
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:text-silver">
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden bg-charcoal"><Image src={p.images.front} alt="" fill sizes="40px" className="object-cover" /></span>
                    {p.name.en}
                  </Link>
                </td>
                <td className="py-3 text-mute">{p.collection}</td>
                <td className="py-3 tabular-nums">{p.prices.EGP}</td>
                <td className="py-3 tabular-nums">{p.prices.USD}</td>
                <td className="py-3 tabular-nums">{totalStock(p)}</td>
                <td className="py-3 text-xs">{p.active ? "Active" : "Hidden"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
