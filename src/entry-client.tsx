import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App, preloadMessages, type AppData } from "@/App";
import { isLocale } from "@/i18n";
import { staticCatalog } from "@/lib/catalog";
import { loadPage, matchPage } from "@/router/pages";
import "@/styles/globals.css";

async function start() {
  const el = document.getElementById("root")!;
  const embedded = document.getElementById("vayro-data")?.textContent;
  const data: AppData = embedded ? JSON.parse(embedded) : { catalog: staticCatalog, buildTime: Date.now() };

  // Load this page's code and language before React starts, so hydration never waits.
  const path = window.location.pathname;
  const locale = path.split("/")[1];
  await Promise.all([
    isLocale(locale) ? preloadMessages(locale) : null,
    loadPage(matchPage(path).page).catch(() => null),
  ]);

  const app = (
    <StrictMode>
      <BrowserRouter>
        <App data={data} />
      </BrowserRouter>
    </StrictMode>
  );
  // Prerendered pages are "hydrated" (React takes over the existing HTML); app shells are rendered fresh.
  if (el.dataset.prerendered === "1") hydrateRoot(el, app);
  else createRoot(el).render(app);
}

void start();
