import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { App, preloadMessages, type AppData } from "@/App";
import { isLocale } from "@/i18n";
import { headHtml, HeadStore } from "@/lib/head";
import { site } from "@/lib/site";
import { loadPage, matchPage, ROUTES } from "@/router/pages";

export { ROUTES };
export { loadCatalog, staticCatalog } from "@/lib/catalog";
export const siteUrl = site.url;

/** Render one URL to HTML (used only by scripts/prerender.mjs at build time). */
export async function render(url: string, data: AppData): Promise<{ html: string; head: string; page: string }> {
  const path = url.split("?")[0];
  const locale = path.split("/")[1];
  const { page } = matchPage(path);
  await Promise.all([isLocale(locale) ? preloadMessages(locale) : null, loadPage(page)]);

  const store = new HeadStore();
  // Everything the page needs is loaded above, so a plain synchronous render is enough
  // (and it adds no inline scripts, which keeps the Content-Security-Policy strict).
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App data={data} head={store} />
      </StaticRouter>
    </StrictMode>,
  );
  if (html.includes("<!--$!") || html.includes("<template")) throw new Error(`[render] ${url} suspended during prerender`);
  return { html, head: store.current ? headHtml(store.current) : "", page };
}
