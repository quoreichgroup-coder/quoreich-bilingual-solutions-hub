import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SHOP, adminLogin, hydrated, watch } from "./helpers";

test("UAT: admin sells a product, customer orders it, admin ships it", async ({
  page,
  browser,
}) => {
  const name = `Produit UAT ${Date.now()}`;
  const problems = watch(page);
  await adminLogin(page, "/admin/products");
  await page
    .getByRole("button", { name: /Ajouter un produit|Nouveau produit/ })
    .first()
    .click();
  await page.locator("#product-name").fill(name);
  await page.locator("#product-price").fill("25.50");
  await page.locator("#product-price-xof").fill("15000");
  await page.locator("#product-stock").fill("3");
  await page.locator('button[form="product-form"]').click();
  await expect(page.getByText("Produit créé.")).toBeVisible();

  const shopContext = await browser.newContext({ locale: "fr-FR" });
  const shop = await shopContext.newPage();
  const shopProblems = watch(shop);
  await shop.goto(SHOP);
  const toFrench = shop.getByRole("button", { name: "Switch language" });
  if (await toFrench.count()) await toFrench.click();
  await shop.getByLabel("Rechercher des produits").fill(name);
  await shop
    .getByRole("button", { name: /Ajouter au panier/ })
    .first()
    .click();
  await shop.getByRole("button", { name: "Ouvrir le panier" }).click();
  await shop
    .getByRole("button", { name: /Se connecter/ })
    .last()
    .click();
  await shop.getByRole("button", { name: "Créer un compte" }).click();
  await shop.locator('.auth-form input[name="email"]').fill(`uat${Date.now()}@example.com`);
  await shop.locator('.auth-form input[name="password"]').fill("Passw0rd!uat");
  await shop.locator(".auth-form button.primary-button").click();
  await expect(shop.locator(".auth-form")).toHaveCount(0);
  if (!(await shop.locator(".checkout-form").count()))
    await shop.getByRole("button", { name: "Ouvrir le panier" }).click();
  for (const [field, value] of Object.entries({
    shippingName: "Client UAT",
    phone: "+22670000000",
    address: "Rue 1",
    city: "Ouagadougou",
    postalCode: "01",
  }))
    await shop.locator(`.checkout-form input[name="${field}"]`).fill(value);
  await shop.getByRole("button", { name: /Confirmer la commande/ }).click();
  await expect(shop.getByText(/Commande confirmée/)).toBeVisible();
  await expect(shop.getByRole("heading", { name: "Vos commandes" })).toBeVisible();

  await page.goto("/admin/orders");
  const row = page.getByRole("row").filter({ hasText: "Client UAT" }).first();
  await row.getByRole("combobox").click();
  await page.getByRole("option", { name: "Expédiée" }).click();
  await expect(row.getByRole("combobox")).toContainText("Expédiée");
  await expect(row).toContainText(/15\s000\s*F\s?CFA/);

  expect(problems.filter((p) => !p.includes("401"))).toEqual([]);
  expect(shopProblems.filter((p) => !p.includes("401"))).toEqual([]);
  await shopContext.close();
});

test("a customer account cannot enter the back office", async ({ page, request }) => {
  const email = `client${Date.now()}@example.com`;
  const api = await request.post(`${SHOP}/api/v1/auth/register`, {
    headers: { "X-Requested-With": "XMLHttpRequest" },
    data: { email, password: "Passw0rd!uat" },
  });
  expect(api.status()).toBe(201);
  await page.goto("/admin");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill("Passw0rd!uat");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("n’a pas les droits administrateur")).toBeVisible();
});

test("every admin section loads without errors", async ({ page }) => {
  const problems = watch(page);
  await adminLogin(page);
  for (const path of [
    "",
    "/products",
    "/solutions",
    "/trainings",
    "/orders",
    "/contact",
    "/users",
  ]) {
    await page.goto(`/admin${path}`);
    await page.getByRole("button", { name: "Se déconnecter" }).waitFor();
    await hydrated(page);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  expect(problems.filter((p) => !p.includes("401"))).toEqual([]);
});

test("storefront: mobile layout and accessibility", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(SHOP);
  await hydrated(page);
  expect
    .soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
    .toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect
    .soft(violations.map((v) => `${v.impact} ${v.id} x${v.nodes.length}: ${v.nodes[0]?.target}`))
    .toEqual([]);
});
