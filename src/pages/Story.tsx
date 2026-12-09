import { ContentPage } from "@/components/layout/ContentPage";
import { pages } from "@/content/pages";
import { useLocale } from "@/i18n";
import { Seo } from "@/lib/head";

const page = pages.story;

export default function StoryPage() {
  const locale = useLocale();
  return (
    <>
      <Seo title={page.title[locale]} description={page.intro[locale]} path="/story" />
      <ContentPage page={page} locale={locale} />
    </>
  );
}
