import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

/**
 * The site's public address, used for canonical links, sitemaps and share
 * images. Set VITE_SITE_URL when you have a domain; on Cloudflare Pages it
 * falls back to the project's *.pages.dev address.
 */
function siteUrl(env: Record<string, string>): string {
  if (env.VITE_SITE_URL) return env.VITE_SITE_URL;
  const cf = process.env.CF_PAGES_URL; // e.g. https://3f2a1b.vary.pages.dev
  if (cf) {
    const host = new URL(cf).hostname.split(".");
    return `https://${host.length > 3 ? host.slice(1).join(".") : host.join(".")}`;
  }
  return "http://localhost:5173";
}

export default defineConfig(({ mode }) => ({
  define: { __SITE_URL__: JSON.stringify(siteUrl(loadEnv(mode, process.cwd(), "VITE_"))) },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    target: "es2022",
    cssCodeSplit: true,
    // Lets the prerender script preload each page's own code.
    manifest: true,
    // Keep chunk names readable in the network tab.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react") || id.includes("node_modules/scheduler") || id.includes("node_modules/react-router")) return "react";
        },
      },
    },
  },
  ssr: {
    // Bundle these into the prerender build so Node can run it without extra setup.
    noExternal: ["framer-motion", "zustand"],
  },
  server: { port: 5173 },
}));
