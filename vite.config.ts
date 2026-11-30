
// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

export default defineConfig({
  nitro: { preset: "node-server" },
  plugins: [
    {
      name: "validate-production-api-url",
      config(_config, { command, mode }) {
        if (command !== "build" || mode !== "production") return;

        const env = loadEnv(mode, process.cwd(), "");
        const apiUrl = process.env["VITE_API_URL"] || env["VITE_API_URL"];
        if (!apiUrl) {
          throw new Error("VITE_API_URL must be set before building for production.");
        }

        let parsed: URL;
        try {
          parsed = new URL(apiUrl);
        } catch {
          throw new Error("VITE_API_URL must be a valid absolute URL.");
        }
        if (
          parsed.protocol !== "https:" ||
          ["/api/v1", "/api/v1/"].includes(parsed.pathname) === false ||
          ["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(parsed.hostname)
        ) {
          throw new Error(
            "VITE_API_URL must be a public HTTPS URL ending in /api/v1 for production.",
          );
        }
      },
    },
  ],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
