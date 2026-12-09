/**
 * Step 3 of `npm run build`: turns the built app into static pages.
 *
 *  - Every public page is rendered to real HTML for each language (fast first
 *    paint, works for search engines and link previews), then React "hydrates" it.
 *  - Private pages (account, checkout, admin…) get a light shell that renders in the browser.
 *  - Writes 404.html, sitemap.xml, robots.txt, and the security-header hash for _headers.
 *
 * The product catalogue comes from Supabase when VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are set, otherwise from the sample data in data/products.ts.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "vite";

const root = process.cwd();
const dist = join(root, "dist");
const env = loadEnv("production", root, "VITE_");
const ssr = await import(pathToFileURL(join(root, "dist-ssr/entry-server.js")).href);
const { render, ROUTES, loadCatalog, staticCatalog, siteUrl } = ssr;
const LOCALES = ["en", "ar"];

/* ---------- data ---------- */
let catalog = staticCatalog;
if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
  const client = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  catalog = await loadCatalog(client);
}
console.log(`[prerender] catalogue: ${catalog.source} (${catalog.products.length} products, ${catalog.drops.length} drops)`);
const data = { catalog, buildTime: Date.now() };
const dataTag = `<script type="application/json" id="vayro-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

/* ---------- template + per-page preloads ---------- */
const template = await readFile(join(dist, "index.html"), "utf8");
const manifest = JSON.parse(await readFile(join(dist, ".vite/manifest.json"), "utf8"));
const pageFiles = {
  home: "Home", shop: "Shop", product: "Product", drops: "Drops", drop: "Drop", checkout: "Checkout", success: "Success",
  login: "Login", signup: "Signup", reset: "ResetPassword", authCallback: "AuthCallback", account: "Account", wishlist: "Wishlist",
  story: "Story", sizeGuide: "SizeGuide", shipping: "ShippingReturns", faq: "Faq", contact: "Contact", privacy: "Privacy",
  terms: "Terms", admin: "admin/Admin", notFound: "NotFound",
};
function chunkFiles(key, seen = new Set()) {
  const c = manifest[key];
  if (!c || seen.has(c.file)) return seen;
  seen.add(c.file);
  for (const i of c.imports ?? []) chunkFiles(i, seen);
  return seen;
}
const entryFiles = chunkFiles("index.html");
function preloads(page, locale) {
  const files = new Set([...chunkFiles(`src/pages/${pageFiles[page]}.tsx`), ...chunkFiles(`src/i18n/messages/${locale}.json`)]);
  const fonts = locale === "ar" ? ["plex-arabic-400", "michroma"] : ["inter-var", "michroma"];
  return [
    ...fonts.map((f) => `<link rel="preload" href="/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`),
    ...[...files].filter((f) => !entryFiles.has(f) && f.endsWith(".js")).map((f) => `<link rel="modulepreload" href="/${f}">`),
  ].join("\n    ");
}

function page({ locale, head, html, page: name, hydrate }) {
  return template
    .replace('<html lang="en" dir="ltr">', `<html lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}">`)
    .replace("<!--preload-->", preloads(name, locale))
    .replace("<!--head-->", head)
    .replace('<div id="root"><!--app--></div>', hydrate ? `<div id="root" data-prerendered="1">${html}</div>` : `<div id="root">${shell(locale)}</div>`)
    .replace("<!--data-->", dataTag);
}
/** What private pages show for the split second before the app takes over. */
const shell = (locale) =>
  `<div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;color:#a0a2a9;font:14px system-ui">${locale === "ar" ? "جارٍ التحميل…" : "Loading…"}</div>`;

async function write(file, content) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

/* ---------- pages ---------- */
const urls = []; // for the sitemap
let count = 0;
for (const locale of LOCALES) {
  const jobs = [];
  for (const r of ROUTES) {
    if (r.path.includes(":")) continue;
    const path = r.path.replace("/*", "");
    jobs.push({ path, hydrate: Boolean(r.static), index: Boolean(r.static) });
  }
  for (const p of catalog.products) jobs.push({ path: `product/${p.slug}`, hydrate: true, index: true });
  for (const d of catalog.drops) jobs.push({ path: `drops/${d.slug}`, hydrate: true, index: true });

  for (const job of jobs) {
    const url = `/${locale}${job.path ? `/${job.path}` : ""}`;
    const out = await render(url, data);
    const file = join(dist, `${url}.html`); // /en/shop → dist/en/shop.html (served at /en/shop, no trailing slash)
    await write(file, page({ locale, ...out, hydrate: job.hydrate }));
    if (job.index && locale === "en") urls.push(job.path);
    count++;
  }
}

// 404: an app shell, so the browser can still show pages added after this build (new products, admin sub-pages).
const nf = await render("/en/__not-found__", data);
await write(join(dist, "404.html"), page({ locale: "en", ...nf, hydrate: false }));

// "/" is normally redirected by functions/index.ts; this is the fallback.
await write(
  join(dist, "index.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>VAYRO</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=/en"><link rel="canonical" href="${siteUrl}/en"></head><body><a href="/en">VAYRO — English</a> · <a href="/ar">العربية</a></body></html>`,
);

/* ---------- sitemap + robots ---------- */
const today = new Date().toISOString().slice(0, 10);
const loc = (l, p) => `${siteUrl}/${l}${p ? `/${p}` : ""}`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .flatMap((p) =>
    LOCALES.map(
      (l) => `  <url>
    <loc>${loc(l, p)}</loc>
    <lastmod>${today}</lastmod>
${LOCALES.map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${loc(a, p)}"/>`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${loc("en", p)}"/>
  </url>`,
    ),
  )
  .join("\n")}
</urlset>
`;
await write(join(dist, "sitemap.xml"), sitemap);
await write(
  join(dist, "robots.txt"),
  `User-agent: *
Allow: /
${LOCALES.flatMap((l) => ["account", "checkout", "admin", "login", "signup", "wishlist", "reset-password", "auth"].map((p) => `Disallow: /${l}/${p}`)).join("\n")}
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml
`,
);

/* ---------- security headers: allow exactly our one inline script ---------- */
const boot = /<!--boot-->\s*<script>([\s\S]*?)<\/script>/.exec(template)?.[1];
if (!boot) throw new Error("[prerender] boot script not found in index.html");
const hash = createHash("sha256").update(boot).digest("base64");
const supabaseOrigin = env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL).origin : "https://*.supabase.co";
const headersFile = join(dist, "_headers");
if (existsSync(headersFile)) {
  const h = (await readFile(headersFile, "utf8"))
    .replaceAll("{{BOOT_HASH}}", `'sha256-${hash}'`)
    .replaceAll("{{SUPABASE}}", `${supabaseOrigin} ${supabaseOrigin.replace("https://", "wss://")}`);
  await writeFile(headersFile, h);
}

/* ---------- tidy up ---------- */
await rm(join(dist, ".vite"), { recursive: true, force: true });
await rm(join(root, "dist-ssr"), { recursive: true, force: true });
console.log(`[prerender] wrote ${count} pages, 404.html, sitemap.xml (${urls.length * LOCALES.length} URLs), robots.txt`);
