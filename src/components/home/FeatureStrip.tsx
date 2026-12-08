import { getTranslations } from "next-intl/server";
import { BreathIcon, FeatherIcon, StretchIcon } from "@/components/brand/Icons";
import { Reveal } from "@/components/motion/Reveal";
import { SplitText } from "@/components/motion/SplitText";

export async function FeatureStrip() {
  const t = await getTranslations("home");
  const items = [
    { Icon: BreathIcon, title: t("featureBreathable"), text: t("featureBreathableText") },
    { Icon: FeatherIcon, title: t("featureLight"), text: t("featureLightText") },
    { Icon: StretchIcon, title: t("featureStretch"), text: t("featureStretchText") },
  ];
  return (
    <section aria-labelledby="features" className="mx-auto max-w-[1600px] px-4 py-28 sm:px-8 sm:py-36">
      <SplitText as="h2" text={t("featuresTitle")} className="display text-silver max-w-4xl text-3xl sm:text-5xl lg:text-6xl" />
      <span id="features" className="sr-only">{t("featuresTitle")}</span>
      <div className="mt-16 grid gap-px bg-graphite sm:grid-cols-3">
        {items.map(({ Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 120} className="bg-ink p-8 sm:p-10">
            <Icon className="h-10 w-10 text-silver" />
            <h3 className="mt-8 text-sm tracking-[0.3em] uppercase">{title}</h3>
            <p className="mt-3 text-sm text-mute">{text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
