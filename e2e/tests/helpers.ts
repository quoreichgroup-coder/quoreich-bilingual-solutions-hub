import type { Page } from "@playwright/test";

export const SHOP = process.env.SHOP_URL ?? "http://localhost:5174";
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "";

for (const url of [SHOP, process.env.SITE_URL ?? "http://localhost:5173"]) {
  const { hostname } = new URL(url);
  if (!["localhost", "127.0.0.1"].includes(hostname) && !hostname.endsWith(".test")) {
    throw new Error("These tests write data: run them against local servers only.");
  }
}

/** Collects console errors, page crashes and 5xx responses. */
export function watch(page: Page) {
  const problems: string[] = [];
  page.on(
    "console",
    (m) => m.type() === "error" && problems.push(`console: ${m.text().slice(0, 300)}`),
  );
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  page.on("response", (r) => r.status() >= 500 && problems.push(`${r.status()} ${r.url()}`));
  return problems;
}

/** SSR renders forms before React is attached; wait so submits are not lost. */
export async function hydrated(page: Page) {
  await page.waitForLoadState("networkidle");
}

export async function adminLogin(page: Page, path = "/admin") {
  await page.goto(path);
  await page.getByLabel("Adresse e-mail").fill(ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).waitFor();
}
