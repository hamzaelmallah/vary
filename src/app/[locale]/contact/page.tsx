import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WhatsAppIcon } from "@/components/brand/Icons";
import { ContactForm } from "@/components/forms/ContactForm";
import { alternates } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title"), description: t("intro"), alternates: alternates(locale, "/contact") };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  return (
    <div className="mx-auto grid max-w-5xl gap-16 px-4 pt-32 sm:px-8 lg:grid-cols-2">
      <div>
        <h1 className="display text-silver text-3xl sm:text-5xl">{t("title")}</h1>
        <p className="mt-6 text-bone/80">{t("intro")}</p>
        <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener" className="mt-10 inline-flex items-center gap-3 border border-silver px-6 py-4 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">
          <WhatsAppIcon className="h-5 w-5" /> {t("whatsapp")}
        </a>
        <p className="mt-8 text-sm text-mute">
          <a href={`mailto:${site.email}`} className="underline underline-offset-4" dir="ltr">{site.email}</a>
        </p>
      </div>
      <ContactForm />
    </div>
  );
}
