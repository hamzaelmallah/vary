import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SizeGuideTable } from "@/components/product/SizeGuideTable";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/size-guide">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "sizeGuide" });
  return { title: t("title"), description: t("oversized"), alternates: alternates(locale, "/size-guide") };
}

export default async function SizeGuidePage({ params }: PageProps<"/[locale]/size-guide">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sizeGuide");
  return (
    <div className="mx-auto max-w-3xl px-4 pt-32 sm:px-8">
      {/* TODO(owner): replace the measurements in src/lib/size-guide.ts with your real spec sheet. */}
      <h1 className="display text-silver mb-12 text-3xl sm:text-5xl">{t("title")}</h1>
      <SizeGuideTable />
    </div>
  );
}
