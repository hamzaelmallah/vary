import { ArrowIcon } from "@/components/brand/Icons";
import { Reveal } from "@/components/motion/Reveal";
import { SplitText } from "@/components/motion/SplitText";
import { useTranslations } from "@/i18n";
import { Link } from "@/i18n/navigation";

/** Explains the drop model, which is the one thing a first-time visitor has to understand. */
export function HowDrops({ nextHref }: { nextHref: string }) {
  const t = useTranslations("home");
  const steps = [1, 2, 3, 4] as const;
  return (
    <section aria-labelledby="how" className="border-y border-graphite bg-charcoal/40">
      <div className="mx-auto max-w-[1600px] px-4 py-24 sm:px-8 sm:py-32">
        <p className="label">{t("howEyebrow")}</p>
        <SplitText as="h2" text={t("howTitle")} className="display mt-3 max-w-3xl text-2xl sm:text-4xl" />
        <span id="how" className="sr-only">{t("howTitle")}</span>
        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((n, i) => (
            <Reveal key={n} delay={i * 100}>
              <li>
                <p className="font-display text-silver text-sm" dir="ltr">0{n}</p>
                <div className="hairline my-5" />
                <h3 className="text-sm tracking-[0.25em] uppercase">{t(`how${n}`)}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mute">{t(`how${n}Text`)}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <Link href={nextHref} className="group mt-14 inline-flex items-center gap-3 text-xs tracking-[0.3em] uppercase underline underline-offset-8">
          {t("howCta")} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
