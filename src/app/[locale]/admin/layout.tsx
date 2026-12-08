import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { supabaseConfigured } from "@/lib/supabase/env";
import { getViewer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-36">
        <h1 className="display text-2xl">Admin</h1>
        <p className="mt-6 text-mute">Connect Supabase first (see README, step 1). The admin area edits products, stock, drops and orders in your database.</p>
      </div>
    );
  }
  const viewer = await getViewer();
  if (!viewer.user) return redirect({ href: "/login?next=/admin", locale });
  if (!viewer.isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-36">
        <h1 className="display text-2xl">Admin</h1>
        <p className="mt-6 text-mute">Your account ({viewer.user.email}) is not an admin. See README → &quot;Make yourself an admin&quot;.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-28 sm:px-8">
      <div className="mb-10 flex flex-wrap items-center gap-8 border-b border-graphite pb-4">
        <p className="display text-sm text-silver">Admin</p>
        <nav aria-label="Admin" className="flex gap-6 text-xs tracking-[0.25em] uppercase">
          <Link href="/admin" className="hover:text-silver">Overview</Link>
          <Link href="/admin/products" className="hover:text-silver">Products</Link>
          <Link href="/admin/orders" className="hover:text-silver">Orders</Link>
          <Link href="/admin/drops" className="hover:text-silver">Drops</Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
