import { WishlistGrid } from "@/components/account/WishlistGrid";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";
import { useCatalog } from "@/lib/store-data";

export default function WishlistPage() {
  const t = useTranslations("account");
  const tm = useTranslations("meta");
  const catalog = useCatalog();
  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-32 sm:px-8">
      <Seo title={tm("wishlist")} description={tm("description")} path="/wishlist" noindex />
      <h1 className="display mb-12 text-2xl sm:text-4xl">{t("wishlist")}</h1>
      <WishlistGrid products={catalog.products} empty={t("emptyWishlist")} />
    </div>
  );
}
