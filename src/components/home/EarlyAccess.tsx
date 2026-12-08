import { getTranslations } from "next-intl/server";
import { SilverLines, Star } from "@/components/brand/Logo";
import { SignupForm } from "@/components/forms/SignupForm";

export async function EarlyAccess() {
  const t = await getTranslations("home");
  return (
    <section aria-labelledby="early" className="relative mx-4 overflow-hidden border border-graphite bg-charcoal sm:mx-8">
      <SilverLines className="absolute inset-0 h-full w-full opacity-40" />
      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-6 py-20 sm:px-12 lg:grid-cols-2 lg:items-center">
        <div>
          <Star className="h-5 w-5 text-silver" />
          <h2 id="early" className="display text-silver mt-6 text-3xl sm:text-5xl">{t("earlyTitle")}</h2>
          <p className="mt-5 max-w-md text-bone/80">{t("earlyText")}</p>
        </div>
        <SignupForm source="home-early-access" />
      </div>
    </section>
  );
}
