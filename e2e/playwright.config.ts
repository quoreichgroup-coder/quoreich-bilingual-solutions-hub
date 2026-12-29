import { defineConfig } from "@playwright/test";

// Local servers only: these tests create accounts, products and orders.
export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: { timeout: 6_000 },
  workers: 1, // shared server: keep memory use low
  retries: 0,
  reporter: [["list"]],
  use: {
    actionTimeout: 6_000,
    channel: process.env.E2E_CHROME ? undefined : "chrome",
    launchOptions: { executablePath: process.env.E2E_CHROME },
    ignoreHTTPSErrors: true, // GitHub runs use a local certificate
    locale: "fr-FR",
    screenshot: "only-on-failure",
    baseURL: process.env.SITE_URL ?? "http://localhost:5173",
  },
});
