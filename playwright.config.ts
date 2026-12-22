import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests against the built site, served exactly as Cloudflare serves it
 * (`wrangler pages dev dist`), so redirects, headers and the /functions code are real.
 *
 * `npm run test:e2e` builds first, then runs these.
 */
const PORT = 8788;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["list"]] : [["list"]],
  timeout: 45_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    // Skip the language/region gate: it is covered by its own test.
    storageState: { cookies: [{ name: "vayro_gate", value: "1", domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }], origins: [] },
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npx wrangler pages dev dist --compatibility-date=2026-12-01 --port ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
