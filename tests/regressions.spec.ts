import { expect, test } from "@playwright/test";

/**
 * Bugs that reached the site once. Each test fails if the bug comes back.
 */

test.describe("sticky add-to-cart bar on phones", () => {
  test.skip(({ isMobile }) => !isMobile, "only shown on phones");

  // It used to appear immediately on load, covering the product before the
  // customer had scrolled anywhere near the real button.
  test("stays hidden until you scroll past the real button, and hides again at the footer", async ({ page }) => {
    await page.goto("/en/product/training-tee-black-silver");
    const bar = page.locator("div.fixed.bottom-0").filter({ hasText: "Size:" });

    await expect(bar).toHaveAttribute("aria-hidden", "true");

    await page.evaluate(() => {
      const button = [...document.querySelectorAll("main button")].find((b) => /^add to cart$/i.test(b.textContent ?? ""));
      button?.scrollIntoView({ block: "center" });
    });
    await expect(bar).toHaveAttribute("aria-hidden", "true");

    await page.evaluate(() => window.scrollBy(0, 700));
    await expect(bar).toHaveAttribute("aria-hidden", "false");

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(bar).toHaveAttribute("aria-hidden", "true");
  });
});

// Reviews, the account page and the confirmation page used to spin on "Loading…"
// forever when a request failed. Every read now times out and says something.
test("the reviews section never spins forever", async ({ page }) => {
  await page.route("**/rest/v1/reviews*", (route) => route.abort());
  await page.goto("/en/product/training-tee-black-silver");
  const reviews = page.locator("section[aria-labelledby=reviews]");
  if (await reviews.count()) await expect(reviews).not.toContainText(/loading/i, { timeout: 20_000 });
});

// A US visitor briefly saw Egyptian pounds before the price corrected itself.
// Every price is rendered in both currencies and CSS shows only the visitor's,
// so the dollar one must be the visible one from the very first paint.
test("a US visitor is never shown an Egyptian price", async ({ page, context }) => {
  await context.addCookies([{ name: "vayro_region", value: "US", domain: "localhost", path: "/" }]);
  await page.goto("/en/product/training-tee-black-silver");
  await expect(page.locator("main [data-cur=USD]").first()).toBeVisible();
  await expect(page.locator("main [data-cur=EGP]").first()).toBeHidden();
});

// The delivery estimate used to promise dates for pieces that are not released yet.
test("no delivery estimate on a product that has not dropped", async ({ page }) => {
  await page.goto("/en/product/storm-hoodie-indigo");
  await expect(page.getByText(/releases in/i).first()).toBeVisible();
  await expect(page.getByText(/^arrives/i)).toHaveCount(0);
});

// Arabic pages once scrolled sideways because a hidden form field sat off-screen.
test("no sideways scrolling in either language", async ({ page }) => {
  for (const path of ["/en", "/ar", "/en/shop", "/ar/contact", "/ar/product/storm-hoodie-indigo"]) {
    await page.goto(path);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, `${path} scrolls sideways`).toBeLessThanOrEqual(clientWidth + 1);
  }
});

test.describe("a first-time visitor", () => {
  // No cookies at all, unlike the rest of the suite.
  test.use({ storageState: { cookies: [], origins: [] } });

  // The full-screen gate blocked the shop on a first visit. It is now a small
  // bar that never covers the page, and remembers the answer.
  test("sees the welcome bar instead of a full-screen gate, and can dismiss it", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("#gate")).toHaveCount(0);
    const bar = page.getByRole("region", { name: /language and region/i });
    await expect(bar).toBeVisible();
    await bar.getByRole("button", { name: /^looks good$/i }).click();
    await expect(bar).toBeHidden();
    await page.reload();
    await expect(page.getByRole("region", { name: /language and region/i })).toHaveCount(0);
  });
});

test("security headers are served", async ({ page }) => {
  const response = await page.goto("/en");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});
