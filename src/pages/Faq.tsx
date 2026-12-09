import { ContentPage } from "@/components/layout/ContentPage";
import { pages } from "@/content/pages";
import { useLocale } from "@/i18n";
import { t as tr } from "@/lib/format";
import { Seo } from "@/lib/head";

const page = pages.faq;

export default function FaqPage() {
  const locale = useLocale();
  return (
    <>
      <Seo
        title={page.title[locale]}
        description={page.intro[locale]}
        path="/faq"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: page.sections.map((s) => ({
              "@type": "Question",
              name: tr(s.heading, locale),
              acceptedAnswer: { "@type": "Answer", text: s.body.map((b) => tr(b, locale)).join(" ") },
            })),
          },
        ]}
      />
      <ContentPage page={page} locale={locale} faq />
    </>
  );
}
