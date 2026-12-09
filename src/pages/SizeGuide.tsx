import { SizeGuideTable } from "@/components/product/SizeGuideTable";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";

export default function SizeGuidePage() {
  const t = useTranslations("sizeGuide");
  return (
    <div className="mx-auto max-w-3xl px-4 pt-32 sm:px-8">
      <Seo title={t("title")} description={t("oversized")} path="/size-guide" />
      {/* TODO(owner): replace the measurements in src/lib/size-guide.ts with your real spec sheet. */}
      <h1 className="display text-silver mb-12 text-3xl sm:text-5xl">{t("title")}</h1>
      <SizeGuideTable />
    </div>
  );
}
