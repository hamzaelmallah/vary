import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WishlistGrid } from "@/components/account/WishlistGrid";
import { getCatalog } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[locale]/wishlist">): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "meta" }))("wishlist"), robots: { index: false } };
}

export default async function WishlistPage({ params }: PageProps<"/[locale]/wishlist">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, catalog] = await Promise.all([getTranslations("account"), getCatalog()]);
  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-32 sm:px-8">
      <h1 className="display mb-12 text-2xl sm:text-4xl">{t("wishlist")}</h1>
      <WishlistGrid products={catalog.products} empty={t("emptyWishlist")} />
    </div>
  );
}
