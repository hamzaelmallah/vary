import { Suspense, use, useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PreferencesProvider } from "@/components/layout/Preferences";
import { WelcomeBanner } from "@/components/layout/WelcomeBanner";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { PageTransition } from "@/components/motion/PageTransition";
import { DEFAULT_LOCALE, I18nProvider, isLocale, loadMessages, useTranslations, type Messages } from "@/i18n";
import { track } from "@/lib/analytics";
import { HeadContext, type HeadStore } from "@/lib/head";
import { CatalogProvider, NowProvider } from "@/lib/store-data";
import type { Catalog, Locale } from "@/lib/types";
import { loadedPage, loadPage, ROUTES, type PageName } from "@/router/pages";

/** What the prerender script embeds in every page (and the browser reads back). */
export interface AppData {
  catalog: Catalog;
  buildTime: number;
}

/* ---------- language files: cached so a page that was prerendered hydrates without waiting ---------- */
const messageCache = new Map<Locale, Messages>();
const messagePromises = new Map<Locale, Promise<Messages>>();

export function preloadMessages(locale: Locale): Promise<Messages> {
  let p = messagePromises.get(locale);
  if (!p) {
    p = loadMessages(locale).then((m) => (messageCache.set(locale, m), m));
    messagePromises.set(locale, p);
  }
  return p;
}

function useMessages(locale: Locale): Messages {
  return messageCache.get(locale) ?? use(preloadMessages(locale));
}

/* ---------- pages ---------- */
function PageOutlet({ name }: { name: PageName }) {
  const Page = loadedPage(name) ?? use(loadPage(name));
  // Page components come from a fixed list (router/pages.ts); they are not created during render.
  // eslint-disable-next-line react-hooks/static-components
  return <Page />;
}

/** Scroll to the top and move keyboard focus to the new page (not on first load, not for ?filter changes). */
function NavigationEffects() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    track("page_view");
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

function Layout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("common");
  return (
    <>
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
      <WelcomeBanner />
      <NavigationEffects />
    </>
  );
}

function LocaleShell() {
  const { locale: raw } = useParams();
  const locale: Locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const messages = useMessages(locale);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  return (
    <I18nProvider locale={locale} messages={messages}>
      <PreferencesProvider>
        <MotionRoot>
          <Layout>
            {isLocale(raw) ? (
              <Suspense fallback={<PageLoading />}>
                <Routes>
                  {ROUTES.map((r) => (
                    <Route key={r.path} path={r.path} element={<PageTransition key={r.page}><PageOutlet name={r.page} /></PageTransition>} />
                  ))}
                  <Route path="*" element={<PageOutlet name="notFound" />} />
                </Routes>
              </Suspense>
            ) : (
              <Suspense fallback={<PageLoading />}>
                <PageOutlet name="notFound" />
              </Suspense>
            )}
          </Layout>
        </MotionRoot>
      </PreferencesProvider>
    </I18nProvider>
  );
}

function PageLoading() {
  return (
    <div className="flex min-h-[70dvh] items-center justify-center" role="status" aria-live="polite">
      <span className="h-px w-24 animate-pulse bg-gradient-to-r from-transparent via-silver to-transparent" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** "/" → the visitor's saved language, else their browser language. (On Cloudflare a tiny Function does this before the page loads.) */
function RootRedirect() {
  let to: Locale = DEFAULT_LOCALE;
  if (typeof window !== "undefined") {
    const saved = /(?:^|; )vayro_locale=(en|ar)/.exec(document.cookie)?.[1];
    to = saved === "ar" || (!saved && navigator.language?.startsWith("ar")) ? "ar" : "en";
  }
  return <Navigate to={`/${to}`} replace />;
}

export function App({ data, head }: { data: AppData; head?: HeadStore }) {
  return (
    <HeadContext.Provider value={head ?? null}>
      <NowProvider buildTime={data.buildTime}>
        <CatalogProvider initial={data.catalog}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/:locale/*" element={<LocaleShell />} />
          </Routes>
        </CatalogProvider>
      </NowProvider>
    </HeadContext.Provider>
  );
}
