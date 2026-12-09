import { CashIcon, ReturnIcon, TagIcon, TruckIcon } from "@/components/brand/Icons";
import { Reveal } from "@/components/motion/Reveal";
import { useTranslations } from "@/i18n";

/** The four things people ask before a first order: speed, payment, returns, and what "numbered" means. */
export function TrustRow({ pieces }: { pieces: number }) {
  const t = useTranslations("home");
  const items = [
    { Icon: TruckIcon, title: t("trustDelivery"), text: t("trustDeliveryText") },
    { Icon: CashIcon, title: t("trustCod"), text: t("trustCodText") },
    { Icon: ReturnIcon, title: t("trustReturns"), text: t("trustReturnsText") },
    { Icon: TagIcon, title: t("trustNumbered"), text: t("trustNumberedText", { pieces }) },
  ];
  return (
    <section aria-labelledby="trust" className="mx-auto max-w-[1600px] px-4 py-24 sm:px-8">
      <p className="label">{t("proofEyebrow")}</p>
      <h2 id="trust" className="display mt-3 text-2xl sm:text-4xl">{t("proofTitle")}</h2>
      <div className="mt-12 grid gap-px bg-graphite sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 80} className="bg-ink p-8">
            <Icon className="h-8 w-8 text-silver" />
            <h3 className="mt-6 text-sm tracking-[0.2em] uppercase">{title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-mute">{text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
