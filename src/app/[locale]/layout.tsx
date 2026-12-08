import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { EntryGate } from "@/components/layout/EntryGate";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PreferencesProvider } from "@/components/layout/Preferences";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { inter, michroma, plexArabic } from "@/fonts";
import { routing } from "@/i18n/routing";
import { getRegion, hasPassedGate } from "@/lib/preferences";
import { site } from "@/lib/site";
import { getViewer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import type { Locale } from "@/lib/types";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  colorScheme: "dark",
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(site.url),
    title: { default: t("title"), template: "%s — VAYRO" },
    description: t("description"),
    applicationName: "VAYRO",
    openGraph: {
      type: "website",
      siteName: "VAYRO",
      locale: locale === "ar" ? "ar_EG" : "en_US",
      title: t("title"),
      description: t("description"),
    },
    twitter: { card: "summary_large_image" },
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", ar: "/ar", "x-default": "/en" },
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [region, passed, viewer, t] = await Promise.all([
    getRegion(),
    hasPassedGate(),
    getViewer(),
    getTranslations({ locale, namespace: "common" }),
  ]);
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={dir} className={`${inter.variable} ${michroma.variable} ${plexArabic.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        <NextIntlClientProvider>
          <PreferencesProvider
            value={{
              locale: locale as Locale,
              region,
              userId: viewer.user?.id ?? null,
              userEmail: viewer.user?.email ?? null,
              isMember: viewer.isMember,
              isAdmin: viewer.isAdmin,
              supabaseReady: supabaseConfigured,
            }}
          >
            <MotionRoot>
              <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[200] focus:bg-bone focus:px-4 focus:py-2 focus:text-ink">
                {t("skip")}
              </a>
              <Header />
              <main id="main" tabIndex={-1} className="outline-none">
                {children}
              </main>
              <Footer />
              <CartDrawer />
              <CustomCursor />
              {!passed && <EntryGate initialRegion={region} />}
            </MotionRoot>
          </PreferencesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
