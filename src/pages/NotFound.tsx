import { VMark } from "@/components/brand/Logo";
import { useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { Seo } from "@/lib/head";

export default function NotFoundPage() {
  const t = useTranslations("notFound");
  const tm = useTranslations("meta");
  return (
    <section className="relative flex min-h-[85dvh] flex-col items-center justify-center gap-6 overflow-hidden px-6 pt-16 text-center">
      <Seo title={tm("notFound")} description={t("text")} path="/404" noindex />
      <p aria-hidden="true" className="display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-[38vw] leading-none text-charcoal select-none">404</p>
      <VMark className="relative h-12 w-20 opacity-70" title={null} />
      <p className="label relative">{t("eyebrow")}</p>
      <h1 className="display relative max-w-xl text-3xl sm:text-4xl">{t("title")}</h1>
      <p className="relative max-w-md text-mute">{t("text")}</p>
      <div className="relative mt-4 flex flex-wrap justify-center gap-4">
        <Link href="/shop" className="bg-bone px-8 py-3.5 text-xs tracking-[0.3em] text-ink uppercase hover:bg-silver">{t("cta")}</Link>
        <Link href="/" className="border border-silver px-8 py-3.5 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">{t("home")}</Link>
      </div>
    </section>
  );
}
