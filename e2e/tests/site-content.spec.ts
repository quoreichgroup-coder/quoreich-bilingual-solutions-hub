import { expect, test } from "@playwright/test";
import { SHOP, adminLogin, hydrated, watch } from "./helpers";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test("UAT: team, clients and settings are edited in the admin and shown on the site", async ({
  page,
  browser,
}) => {
  const stamp = Date.now();
  const member = `Membre ${stamp}`;
  const client = `Client ${stamp}`;
  const problems = watch(page);

  await adminLogin(page, "/admin/team");
  await page.getByRole("button", { name: "Ajouter un membre" }).click();
  await page.locator("#content-name").fill(member);
  await page.locator("#content-roleFr").fill("Directeur technique");
  await page.locator("#content-roleEn").fill("Chief Technology Officer");
  await page
    .locator("#content-image")
    .setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByAltText("Aperçu")).toBeVisible();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: member });
  await expect(row).toContainText("Masqué");

  const visitorContext = await browser.newContext({ locale: "fr-FR" });
  const visitor = await visitorContext.newPage();
  const visitorProblems = watch(visitor);
  await visitor.goto("/about");
  await expect(visitor.getByText(member)).toHaveCount(0);

  await page.getByRole("button", { name: `Modifier ${member}` }).click();
  await page.getByLabel("Visible sur le site").check();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(row).toContainText("Visible");

  await page.goto("/admin/clients");
  await page.getByRole("button", { name: "Ajouter un client" }).click();
  await page.locator("#content-name").fill(client);
  await page.locator("#content-projectFr").fill("Suivi de maintenance de 40 engins.");
  await page.getByLabel("Visible sur le site").check();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: client })).toContainText("Visible");

  await page.goto("/admin/settings");
  await page.locator("#settings-whatsapp").fill("+226 70 00 00 01");
  await page.locator("#settings-eam").selectOption("PILOT");
  await page.getByRole("button", { name: "Enregistrer les réglages" }).click();
  await expect(page.getByText("Le site est à jour.")).toBeVisible();

  await visitor.goto("/about");
  await expect(visitor.getByRole("heading", { name: member })).toBeVisible();
  await expect(visitor.getByText("Directeur technique")).toBeVisible();
  const whatsapp = visitor.getByRole("link", { name: "Nous écrire sur WhatsApp" });
  await expect(whatsapp).toHaveAttribute("href", "https://wa.me/22670000001");
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { name: client })).toBeVisible();
  await expect(visitor.getByText("Pilote").first()).toBeVisible();
  await visitor.goto(SHOP);
  await hydrated(visitor);
  await expect(visitor.locator("footer").getByRole("link", { name: "WhatsApp" })).toBeVisible();

  // Leave the shared database as it was found.
  await page.locator("#settings-whatsapp").fill("");
  await page.locator("#settings-eam").selectOption("IN_DEVELOPMENT");
  await page.getByRole("button", { name: "Enregistrer les réglages" }).click();
  await expect(page.getByText("Le site est à jour.")).toBeVisible();
  for (const [path, name] of [
    ["team", member],
    ["clients", client],
  ] as const) {
    await page.goto(`/admin/${path}`);
    await page.getByRole("button", { name: `Supprimer ${name}` }).click();
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await expect(page.getByRole("row").filter({ hasText: name })).toHaveCount(0);
  }

  expect(problems.filter((p) => !p.includes("401"))).toEqual([]);
  expect(visitorProblems.filter((p) => !p.includes("401"))).toEqual([]);
  await visitorContext.close();
});

test("site content cannot be edited without an administrator session", async ({ request }) => {
  const headers = { "X-Requested-With": "XMLHttpRequest" };
  const base = `${SHOP}/api/v1/admin/site-content`;
  expect((await request.get(`${base}/team`)).status()).toBe(401);
  expect((await request.post(`${base}/clients`, { headers, data: {} })).status()).toBe(401);
  expect((await request.put(`${base}/settings`, { headers, data: {} })).status()).toBe(401);
});
