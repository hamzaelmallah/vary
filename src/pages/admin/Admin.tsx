import { Route, Routes } from "react-router";
import { RequireAuth } from "@/components/account/RequireAuth";
import { Drops } from "@/components/admin/Drops";
import { Inbox } from "@/components/admin/Inbox";
import { Orders } from "@/components/admin/Orders";
import { Overview } from "@/components/admin/Overview";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { Products } from "@/components/admin/Products";
import { Promos } from "@/components/admin/Promos";
import { usePrefs } from "@/components/layout/Preferences";
import { Link, usePathname } from "@/i18n/navigation";
import { Seo } from "@/lib/head";

const NAV = [
  ["/admin", "Overview"],
  ["/admin/products", "Products"],
  ["/admin/orders", "Orders"],
  ["/admin/drops", "Drops"],
  ["/admin/promos", "Promo codes"],
  ["/admin/inbox", "Inbox"],
] as const;

/**
 * Store admin. Everything here runs in the browser with the signed-in admin's
 * session; the database's Row Level Security rules are what actually protect
 * the data (a non-admin gets nothing back even if they open this page).
 */
export default function AdminPage() {
  return (
    <>
      <Seo title="Admin" description="VAYRO store admin" path="/admin" noindex />
      <RequireAuth>
        <AdminGate />
      </RequireAuth>
    </>
  );
}

function AdminGate() {
  const { isAdmin, userEmail } = usePrefs();
  const path = usePathname();
  if (!isAdmin)
    return (
      <div className="mx-auto max-w-2xl px-4 pt-36">
        <h1 className="display text-2xl">Admin</h1>
        <p className="mt-6 text-mute">Your account ({userEmail}) is not an admin. See README → “Make yourself an admin”.</p>
      </div>
    );
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-28 sm:px-8">
      <div className="mb-10 flex flex-wrap items-center gap-8 border-b border-graphite pb-4">
        <p className="display text-sm text-silver">Admin</p>
        <nav aria-label="Admin" className="flex flex-wrap gap-6 text-xs tracking-[0.25em] uppercase">
          {NAV.map(([href, label]) => {
            const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? "text-silver" : "hover:text-silver"}>
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:id" element={<ProductEditor />} />
        <Route path="orders" element={<Orders />} />
        <Route path="drops" element={<Drops />} />
        <Route path="promos" element={<Promos />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="*" element={<p className="text-mute">Not found.</p>} />
      </Routes>
    </div>
  );
}
