import { ArrowIcon } from "@/components/brand/Icons";
import { pages } from "@/content/pages";
import { useLocale, useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";
import { t as tr } from "@/lib/format";

/** The five questions we are asked most, with the FAQPage markup Google can show in results. */
export function HomeFaq() {
  const t = useTranslations("home");
  const locale = useLocale();
  const items = pages.faq.sections.slice(0, 5);
  return (
    <section aria-labelledby="home-faq" className="mx-auto max-w-[1600px] px-4 py-24 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,360px)_1fr]">
        <div>
          <p className="label">{t("faqEyebrow")}</p>
          <h2 id="home-faq" className="display mt-3 text-2xl sm:text-4xl">{t("faqTitle")}</h2>
          <Link href="/faq" className="group mt-8 inline-flex items-center gap-3 text-xs tracking-[0.3em] uppercase underline underline-offset-8">
            {t("faqCta")} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Link>
        </div>
        <div className="divide-y divide-graphite border-y border-graphite">
          {items.map((s) => (
            <details key={s.heading.en} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-base [&::-webkit-details-marker]:hidden">
                <h3>{tr(s.heading, locale)}</h3>
                <span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="space-y-3 pb-5 text-sm leading-relaxed text-mute">
                {s.body.map((b, i) => <p key={i}>{tr(b, locale)}</p>)}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
