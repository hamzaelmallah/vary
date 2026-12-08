import { getTranslations } from "next-intl/server";
import { VMark } from "@/components/brand/Logo";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="flex min-h-[80dvh] flex-col items-center justify-center gap-6 px-6 pt-16 text-center">
      <VMark className="h-12 w-20 opacity-60" title={null} />
      <h1 className="display text-3xl">{t("title")}</h1>
      <p className="text-mute">{t("text")}</p>
      <Link href="/" className="border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">
        {t("cta")}
      </Link>
    </section>
  );
}
