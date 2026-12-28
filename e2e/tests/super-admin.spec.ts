import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, SHOP, adminLogin } from "./helpers";

// The E2E admin account must be created with `create-admin.mjs --super`.
const headers = { "X-Requested-With": "XMLHttpRequest" };
const api = `${SHOP}/api/v1`;

test("the super administrator cannot be locked out by another administrator", async ({
  page,
  playwright,
}) => {
  const email = `admin${Date.now()}@example.com`;
  const password = "Passw0rd!uat";
  const root = await playwright.request.newContext({ extraHTTPHeaders: headers });
  const other = await playwright.request.newContext({ extraHTTPHeaders: headers });

  const login = await root.post(`${api}/auth/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  expect(login.ok()).toBe(true);
  const me = await (await root.get(`${api}/auth/me`)).json();
  expect(me.role).toBe("SUPER_ADMIN");
  const rootUrl = `${api}/admin/users/${me.userId ?? me.id}`;

  const registered = await other.post(`${api}/auth/register`, { data: { email, password } });
  const { user } = await registered.json();
  const otherUrl = `${api}/admin/users/${user.id}`;
  const setRole = (role: string) => root.patch(`${otherUrl}/role`, { data: { role } });
  expect((await setRole("SUPER_ADMIN")).status()).toBe(400);
  expect((await setRole("ADMIN")).status()).toBe(200);

  for (const actor of [other, root]) {
    expect((await actor.delete(rootUrl)).status()).toBe(403);
    expect((await actor.patch(`${rootUrl}/status`, { data: { active: false } })).status()).toBe(
      403,
    );
    expect((await actor.patch(`${rootUrl}/role`, { data: { role: "CLIENT" } })).status()).toBe(403);
  }

  await adminLogin(page, "/admin/users");
  const row = page.getByRole("row").filter({ hasText: ADMIN_EMAIL });
  await expect(row).toContainText("Super administrateur");
  await expect(row.getByRole("button", { name: `Supprimer ${ADMIN_EMAIL}` })).toBeDisabled();
  await expect(row.getByRole("button", { name: "Suspendre" })).toBeDisabled();

  expect((await root.delete(otherUrl)).ok()).toBe(true);
  await root.dispose();
  await other.dispose();
});
