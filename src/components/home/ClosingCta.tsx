import { ArrowIcon } from "@/components/brand/Icons";
import { VMark } from "@/components/brand/Logo";
import { useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";

/** Mid-page call to action: shop what's in stock, or jump to the drop list at the end of the page. */
export function ClosingCta() {
  const t = useTranslations("home");
  return (
    <section aria-labelledby="closing" className="relative overflow-hidden border-y border-graphite bg-charcoal/40">
      <VMark className="pointer-events-none absolute -end-10 -top-10 h-72 w-96 opacity-[0.05]" title={null} />
      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-8 px-4 py-20 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="closing" className="display text-silver text-2xl sm:text-4xl">{t("ctaTitle")}</h2>
          <p className="mt-4 max-w-lg text-bone/80">{t("ctaText")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/shop" className="group inline-flex items-center gap-4 bg-bone px-8 py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase hover:bg-silver">
            {t("ctaSecondary")}
            <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Link>
          <a href="#early" className="text-xs tracking-[0.3em] uppercase underline underline-offset-8 hover:text-silver">
            {t("ctaButton")}
          </a>
        </div>
      </div>
    </section>
  );
}
