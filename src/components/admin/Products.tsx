import { useSearchParams } from "react-router";
import { Image } from "@/components/ui/Image";
import { Link } from "@/i18n/navigation";
import { totalStock } from "@/lib/stock";
import { btn, ErrorNote, Loading, loadAdminCatalog, useAdminData } from "./shared";

export function Products() {
  const [sp] = useSearchParams();
  const { data, error, reload } = useAdminData(loadAdminCatalog);
  if (error) return <ErrorNote error={error} retry={reload} />;
  if (!data) return <Loading />;
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="display text-xl">Products</h1>
        <Link href="/admin/products/new" className={btn}>New product</Link>
      </div>
      {sp.get("saved") && <p role="status" className="mb-6 text-sm text-ok">Saved {sp.get("saved")}. Shoppers see the change the next time a page loads.</p>}
      {data.products.length === 0 && <p className="text-sm text-mute">No products yet. Add your first one.</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-graphite text-xs text-mute">
              {["Product", "Collection", "EGP", "USD", "Stock", "Status"].map((h) => (
                <th key={h} className="py-3 text-start font-normal" scope="col">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.products.map((p) => (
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
                <td className={`py-3 tabular-nums ${totalStock(p) === 0 ? "text-danger" : ""}`}>{totalStock(p)}</td>
                <td className="py-3 text-xs">{p.active ? "Active" : "Hidden"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
