import { expect, test } from "@playwright/test";
import { SHOP } from "./helpers";

test("site responses carry security headers (production build only)", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["strict-transport-security"]).toContain("max-age=");
});

test("a copied session token stops working after logout", async ({ request, playwright }) => {
  const headers = { "X-Requested-With": "XMLHttpRequest" };
  const api = `${SHOP}/api/v1/auth`;
  const data = { email: `logout${Date.now()}@example.com`, password: "Passw0rd!uat" };
  expect((await request.post(`${api}/register`, { headers, data })).status()).toBe(201);
  const thief = await playwright.request.newContext({ storageState: await request.storageState() });
  expect((await thief.get(`${api}/me`)).status()).toBe(200);
  expect((await request.post(`${api}/logout`, { headers })).status()).toBe(200);
  expect((await thief.get(`${api}/me`)).status()).toBe(401);
  await thief.dispose();
});
