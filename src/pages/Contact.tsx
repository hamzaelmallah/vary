import { WhatsAppIcon } from "@/components/brand/Icons";
import { ContactForm } from "@/components/forms/ContactForm";
import { useTranslations } from "@/i18n";
import { Seo } from "@/lib/head";
import { site, whatsappLink } from "@/lib/site";

export default function ContactPage() {
  const t = useTranslations("contact");
  return (
    <div className="mx-auto grid max-w-5xl gap-16 px-4 pt-32 sm:px-8 lg:grid-cols-2">
      <Seo title={t("title")} description={t("intro")} path="/contact" />
      <div>
        <h1 className="display text-silver text-3xl sm:text-5xl">{t("title")}</h1>
        <p className="mt-6 text-bone/80">{t("intro")}</p>
        {site.whatsappSet && (
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex items-center gap-3 border border-silver px-6 py-4 text-xs tracking-[0.3em] uppercase hover:bg-silver hover:text-ink">
            <WhatsAppIcon className="h-5 w-5" /> {t("whatsapp")}
          </a>
        )}
        <p className="mt-8 text-sm text-mute">
          <a href={`mailto:${site.email}`} className="underline underline-offset-4" dir="ltr">{site.email}</a>
        </p>
      </div>
      <ContactForm />
    </div>
  );
}
