import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContentPage } from "@/components/layout/ContentPage";
import { pages } from "@/content/pages";
import { alternates } from "@/lib/seo";
import type { Locale } from "@/lib/types";

const page = pages.privacy;

export async function generateMetadata({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  const l = locale as Locale;
  return { title: page.title[l], description: page.intro[l], alternates: alternates(locale, "/privacy") };
}

export default async function Page({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ContentPage page={page} locale={locale as Locale} />;
}
