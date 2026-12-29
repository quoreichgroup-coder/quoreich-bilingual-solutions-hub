# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Repository layout

Three independent npm applications, each with its own `package.json`, lockfile and `node_modules` (no workspaces):

| Path         | What it is                                                                    | Stack                                                 | Dev port |
| ------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------- | -------- |
| `/` (`src/`) | Public bilingual site **and** the admin back office (`/admin`)                | TanStack Start (SSR), React 19, Tailwind 4, shadcn/ui | 5173     |
| `backend/`   | API for both frontends, under `/api/v1`                                       | NestJS 12, Prisma 5, PostgreSQL, MinIO                | 3000     |
| `frontend/`  | Customer storefront only (despite the package name `quoreich-admin-frontend`) | Vite SPA, React 18, axios, plain CSS                  | 5174     |

## Commands

Run `npm ci` in each project you touch. CI (`.github/workflows/backend.yml`, Node 22) uses npm; the root also has a `bun.lock`.

```sh
# Root site/admin
npm run dev -- --host 127.0.0.1 --port 5173
npm run lint
npm run typecheck
npm test
VITE_API_URL=https://api.ci.invalid/api/v1 npm run build   # production build requires a public HTTPS URL ending in /api/v1

# Backend (from backend/)
npx prisma migrate deploy && npx prisma generate            # generate is needed before build/test on a fresh install
npm run start:dev                                           # Swagger at /api/v1/docs (non-production)
npm run lint && npm test && npm run build
node prisma/create-admin.mjs <email> [password] [--super]   # create or promote an admin; resets the password if the user exists

# Storefront (from frontend/)
npm run dev -- --host 127.0.0.1 --port 5174
npm run lint && npm test && npm run build

# Single test (Vitest in all three projects)
npx vitest run src/lib/contact-schema.test.ts
npx vitest run -t "test name"
```

Backend unit tests are `*.spec.ts` beside the source. `backend/README.md` still contains Nest boilerplate: `start:prod`, `test:e2e` and `test:cov` do not exist, and `backend/test/app.e2e-spec.ts` is not run by any script.

The backend's `postinstall` script copies `stream-json`'s `parser.js` to `Parser.js`: `minio` requires the capitalised name, which the overridden `stream-json` 3.x no longer ships. Without it the API crashes at startup on Linux, so do not install with `--ignore-scripts`.

### GitHub end-to-end run

`.github/workflows/e2e.yml` runs the whole Playwright suite on each pull request, behind Caddy on `*.quoreich.test`. Prefer it to running the suite on the VPS.

### Deployment images

`.github/workflows/images.yml` builds the three images on every push to `main` and keeps them as artifacts for 5 days. Download them with `gh run download` and `docker load` them on the VPS: building there has starved the other applications of memory.

### End-to-end tests

`e2e/` is a separate npm project (Playwright + axe) covering the site, the admin and the storefront. Start all three servers against a disposable database first: the tests create accounts, products and orders, and refuse non-local URLs. They also need an existing admin account.

```sh
cd e2e && npm ci
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test                  # all
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test -g "UAT contact"  # one test
```

### Local services

- Copy `backend/.env.example` → `backend/.env`, `.env.example` → `.env.minio`, `.env.website.example` → `.env`. The MinIO root credentials must match `MINIO_ACCESS_KEY`/`MINIO_SECRET_KEY`.
- `docker compose up -d minio` starts image storage. The documented workflow uses a native PostgreSQL via `DATABASE_URL`; the compose file also defines a `postgres` service, but it publishes no host port.
- On Windows, `start-local.ps1` starts everything and applies migrations (loopback databases only).

## Architecture

### API access and security contract

- `backend/src/main.ts` rejects any POST/PUT/PATCH/DELETE that lacks `X-Requested-With: XMLHttpRequest` or comes from an origin outside `FRONTEND_ORIGIN`. Every new client call that mutates must send that header.
- Sessions are a JWT in the httpOnly `quoreich_session` cookie, so authenticated requests need credentials included. `JwtStrategy` reloads the user on every request, so role changes and suspensions apply immediately. Tokens carry `User.tokenVersion`; logout increments it, which signs the account out on every device.
- `SUPER_ADMIN` passes every `@Roles('ADMIN')` check and is the only role that manages administrators. It is granted only by `create-admin.mjs --super`; the API and a database trigger (`protect_super_admin`) refuse to delete, demote or suspend it.
- Login is limited per IP and per account (`src/auth/login-attempts.ts`, in memory). The `quoreich_device` cookie gives a browser that already signed in its own counter, so strangers cannot lock the owner out.
- Admin endpoints use `@UseGuards(JwtAuthGuard, RolesGuard)` with `@Roles('ADMIN')`. The `/admin` UI check in `AdminShell` is only client-side; the API is the enforcement point. Public registration always creates a `CLIENT`.
- `ThrottlerModule` is configured globally but there is no global guard: rate limiting applies only where `ThrottlerGuard` is added.
- The global `ValidationPipe` uses `forbidNonWhitelisted`, so any field sent by a client but missing from the DTO causes a 400. Use `ParseIdPipe` for numeric ids, and `IsOmittable` rather than `IsOptional` for fields whose column is not nullable.
- `backend/src/environment.ts` validates environment variables at startup, with stricter production rules (HTTPS, no localhost, SMTP required). Add new required variables there and in `backend/.env.example`.

The two frontends reach the API differently: the root site calls the absolute `VITE_API_URL` cross-origin, while the storefront calls `/api/v1` on its own origin (Vite proxy in dev, where `VITE_API_URL` is the proxy target _without_ `/api/v1`). The storefront's `nginx.conf` returns 404 for `/api/`, so production needs an outer reverse proxy for that path.

### Root site

- File-based routing in `src/routes/`; `src/routeTree.gen.ts` is generated, never edit it. See `src/routes/README.md` for naming conventions.
- `vite.config.ts` relies on `@lovable.dev/vite-tanstack-config`, which already includes the TanStack, React, Tailwind, path-alias and Nitro plugins. Adding them again breaks the app.
- `src/server.ts` wraps the SSR entry to turn swallowed h3 errors into an error page and, in production builds only, adds security headers (the Lovable editor previews the dev server in an iframe). The storefront's headers are in `frontend/nginx.conf`. `src/start.ts` must keep registering the CSRF middleware explicitly, because defining that file opts out of the default.
- Admin pages (`src/routes/admin.*.tsx`) fetch in the browser through `adminRequest`/`adminUpload` in `src/lib/admin-api.ts`, which also handles session expiry. Public solution/training pages load through route loaders and `src/lib/solutions.ts` / `trainings.ts`.
- The AI needs analysis needs `LOVABLE_API_KEY` in the site's server runtime. Its service catalogue and allowed links are hardcoded in the prompt and schema in `src/lib/ai/needs-analysis.server.ts`; update them when those pages change.

### Bilingual content (French default, English)

- Root site: copy is a `Bi` object (`{ fr, en }`) rendered with `useT()` from `src/lib/i18n.ts`. Shared static copy lives in `src/content/site.ts`. The admin UI is French only.
- The language and theme stores use `skipHydration` and are rehydrated in `src/routes/__root.tsx`, so SSR always renders French/light first.
- Database content uses paired columns (`nameFr`/`nameEn`, …). The storefront has its own inline `t(en, fr)` helper: note the argument order.

### Types shared by hand

No types or schemas are shared between projects. When changing a model, update the Prisma schema and a migration, the backend DTO, and the matching client types (`src/lib/solutions.ts`, `src/lib/trainings.ts`, types inside the admin routes, `frontend/src/App.tsx`). Contact form rules are duplicated in `src/lib/contact-schema.ts` and `backend/src/contact/dto/create-contact-inquiry.dto.ts`.

### Domain behaviour

- **Solutions and trainings** follow the same pattern: a public controller returning only `published` rows by slug, and a separate `admin/…` controller for CRUD and image upload. `/solutions/quoreich-eam` is a static route, not a database entry.
- **Orders** decrement stock in a transaction at creation. `Order.stockDeducted` records whether the items are out of stock: cancelling an unshipped order restores them, cancelling a shipped one does not, and reactivating only deducts what was restored. A customer may have at most 5 pending orders and 20 units per product. Status updates use an optimistic check on `status` and `updatedAt`. Keep these paths consistent.
- **Prices** are entered twice per product, with no exchange rate: `price` (USD) and `priceXof` (CFA, integer, null on products that predate it). The storefront customer picks the currency (CFA by default); `Order.currency` applies to the order total and its item prices.
- **Order emails** (`order-mailer.service.ts`) go to the company and the customer after the order is committed, without blocking the response. Failures are only logged. The customer email must not contain text typed at checkout: account addresses are unverified, so it could be used to send spam. All email goes through `src/mail/mailer.service.ts`.
- **Editable site content** (team, client references, contact details, WhatsApp number, EAM status, needs-analysis switch) is served by `GET /site-content`, edited under Admin > Équipe / Clients / Réglages du site, and read with `useSiteContent()`, which the root route loads once with built-in fallbacks. The recipient of contact emails is still the `CONTACT_EMAIL_TO` variable.
- **Password reset** links go to `MARKETPLACE_FRONTEND_URL` with the token in the URL fragment. The token has no `sub`, so it can never act as a session, and using it raises `tokenVersion`.
- **Payments** are cash on delivery only. `StripeService` returns 503 when unconfigured; never report a card payment as successful.
- **Contact inquiries** are saved before the email is sent. An SMTP failure is recorded as `notificationStatus: FAILED` and can be retried from the admin; it does not fail the request.
- **Images** go through `MinioService` (type signature check, 5 MB limit, public-read bucket). Product images must be uploaded files, not URLs.

## Deployment

A push to `main` runs CI, then publishes the backend Docker image to Docker Hub. The root `Dockerfile` builds the site as a Node server, with `VITE_API_URL` fixed at build time. The repo's `Caddyfile` describes the intended routing (site on 3000, API on 3001, MinIO on 9000), but the VPS is actually served by another project's Caddy container (`atlas_caddy`), which exposes the API under `shop.quoreichgroup.bf/api`. Build the live site with `VITE_API_URL=https://shop.quoreichgroup.bf/api/v1`; `api.quoreichgroup.bf` and the bare domain had no DNS record as of 2026-12-29, so canonical URLs use `www`. Production migrations are applied separately with `npx prisma migrate deploy`.
