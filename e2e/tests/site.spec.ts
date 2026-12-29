import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { hydrated, watch } from "./helpers";

const pages = [
  "/",
  "/about",
  "/services",
  "/solutions",
  "/solutions/quoreich-eam",
  "/industries",
  "/training",
  "/needs-analysis",
  "/contact",
  "/privacy",
  "/terms",
];

for (const path of pages) {
  test(`page ${path}: loads without errors`, async ({ page }) => {
    const problems = watch(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await hydrated(page);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(problems).toEqual([]);
  });

  test(`page ${path}: no horizontal scroll on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    await hydrated(page);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra).toBeLessThanOrEqual(0);
  });

  test(`page ${path}: accessibility (WCAG A/AA)`, async ({ page }) => {
    await page.goto(path);
    await hydrated(page);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(
      violations.map((v) => `${v.impact} ${v.id} x${v.nodes.length}: ${v.nodes[0]?.target}`),
    ).toEqual([]);
  });
}

test("internal links all resolve", async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of ["/", "/services", "/solutions", "/industries"]) {
    await page.goto(path);
    for (const href of await page
      .locator('a[href^="/"]')
      .evaluateAll((a) => a.map((x) => x.getAttribute("href")!)))
      links.add(href);
  }
  const broken: string[] = [];
  for (const href of links) {
    const status = (await request.get(href)).status();
    if (status >= 400) broken.push(`${status} ${href}`);
  }
  expect(broken).toEqual([]);
});

test("unknown pages return 404", async ({ request }) => {
  expect((await request.get("/nope")).status()).toBe(404);
  expect((await request.get("/solutions/nope")).status()).toBe(404);
  expect((await request.get("/training/nope")).status()).toBe(404);
});

test("language: switch to English persists and updates <html lang>", async ({ page }) => {
  await page.goto("/");
  await hydrated(page);
  await page.getByRole("button", { name: /^en$/i }).first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("contact: an invalid ?type= does not break the page", async ({ page }) => {
  await page.goto("/contact?type=abc");
  await hydrated(page);
  await expect(page.locator("#fullName")).toBeVisible();
  await expect(page.locator('main a[href="mailto:quoreichgroup@gmail.com"]')).toBeVisible();
  await expect(page.locator('main a[href="tel:+22678704313"]')).toBeVisible();
});

test("UAT contact: validation errors, then a successful submission", async ({ page }) => {
  await page.goto("/contact?type=quote");
  await hydrated(page);
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.locator("#email-error")).toBeVisible();
  await page.locator("#fullName").fill("Client UAT");
  await page.locator("#company").fill("ACME");
  await page.locator("#email").fill("uat@example.com");
  await page.locator("#country").fill("Burkina Faso");
  await page.locator("#message").fill("Demande de devis pour un test UAT.");
  await page.locator("input[name=consent]").check();
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("status")).toContainText(/transmise|enregistrée/);
});

test("needs analysis: missing AI key gives a clear message", async ({ page }) => {
  await page.goto("/needs-analysis");
  await hydrated(page);
  await page.locator("#description").fill("Nous gérons 40 engins sur deux sites miniers.");
  await page.getByRole("button", { name: "Obtenir des recommandations" }).click();
  await expect(page.getByRole("alert")).toContainText("pas configuré");
});
