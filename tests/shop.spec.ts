import { expect, test } from "@playwright/test";

/** Browsing and buying: the path that earns money. */

test("home page loads in both languages, with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/favicon/.test(m.text()) && errors.push(m.text()));

  await page.goto("/en");
  // The hero splits the words into separate spans, so match without the space.
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/stronger\s*together/i);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(errors).toEqual([]);
});

test("/ sends visitors to a language", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  expect(page.url()).toMatch(/\/(en|ar)$/);
});

test("the shop lists products and a product page opens", async ({ page }) => {
  await page.goto("/en/shop");
  const cards = page.locator("main a[href*='/product/']");
  expect(await cards.count()).toBeGreaterThan(5);
  await cards.first().click();
  await expect(page).toHaveURL(/\/en\/product\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("search finds a product in English and Arabic", async ({ page }) => {
  for (const [locale, term, expected] of [
    ["en", "hood", /results for/i],
    ["ar", "هودي", /نتائج/],
  ] as const) {
    await page.goto(`/${locale}/shop`);
    await page.getByRole("button", { name: locale === "en" ? "Search" : "بحث" }).click();
    await page.locator("#site-search").fill(term);
    await expect(page.locator("[role=dialog] li")).not.toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(expected);
    expect(await page.locator("main a[href*='/product/']").count()).toBeGreaterThan(0);
  }
});

test("a search query cannot inject markup", async ({ page }) => {
  let alerted = false;
  page.on("dialog", async (d) => {
    alerted = true;
    await d.dismiss();
  });
  await page.goto(`/en/shop?q=${encodeURIComponent('<img src=x onerror=alert(1)>')}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("<img src=x onerror=alert(1)>");
  expect(alerted).toBe(false);
});

test("add to cart, change the quantity, then reach checkout", async ({ page }) => {
  await page.goto("/en/product/training-tee-black-silver");
  await page.locator("[role=radio]", { hasText: /^M$/ }).click();
  await page.locator("main").getByRole("button", { name: /^add to cart$/i }).first().click();

  const cart = page.getByRole("dialog").filter({ hasText: /your cart/i });
  await expect(cart).toBeVisible();
  await expect(cart).toContainText(/EGP/);

  await cart.getByRole("link", { name: /checkout/i }).click();
  await expect(page).toHaveURL(/\/en\/checkout/);
});

test("checkout refuses an empty form and never invents a payment", async ({ page }) => {
  await page.goto("/en/product/training-tee-black-silver");
  await page.locator("[role=radio]", { hasText: /^M$/ }).click();
  await page.locator("main").getByRole("button", { name: /^add to cart$/i }).first().click();
  await page.goto("/en/checkout");

  await page.getByRole("button", { name: /place order|pay/i }).first().click();
  await expect(page.locator("[role=alert]").first()).toBeVisible();

  await page.fill("#co-email", "test@example.com");
  await page.fill("#co-fullName", "Hamza Test");
  await page.fill("#co-phone", "01001234567");
  await page.fill("#co-line1", "12 Road 9, Maadi");
  await page.fill("#co-city", "Maadi");
  await page.selectOption("#co-area", { index: 1 });
  await page.getByRole("button", { name: /place order|pay/i }).first().click();

  // Without payment keys the store says so plainly instead of pretending.
  await expect(page.locator("[role=alert], [role=status]").first()).toContainText(/not switched on|owner/i);
});

test("an unknown address returns a real 404", async ({ page }) => {
  const response = await page.goto("/en/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /shop/i }).first()).toBeVisible();
});
