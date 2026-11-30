<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Quoreich marketplace (local development)

The marketplace API uses native PostgreSQL configured by `DATABASE_URL` in
`backend/.env`. Docker is used only for MinIO image storage. Set a private
`JWT_SECRET`, `MINIO_ACCESS_KEY`, and `MINIO_SECRET_KEY` in the ignored backend
`.env` file. Configure matching `MINIO_ROOT_USER` and `MINIO_ROOT_PASSWORD` in
the ignored repository-root `.env.minio` file. To create that file, copy
`.env.example` to `.env.minio`, then use the same credentials for the backend
access-key variables.
Copy `backend/.env.example` to `backend/.env` and replace its placeholder
credentials before starting the API.

Generate private values locally with:

```powershell
node -p "require('crypto').randomBytes(48).toString('base64url')"
```

Start the MinIO service from the repository root:

```powershell
docker compose up -d minio
```

If Docker Desktop cannot start its Linux engine on Windows, the same pinned
MinIO release can run natively in WSL2. With Go 1.24.8 installed in Ubuntu WSL,
build it using `go install github.com/minio/minio@RELEASE.2025-10-15T17-29-55Z`,
then start it with the same root credentials as the backend:

```bash
export PATH="$HOME/.local/go/bin:$HOME/go/bin:$PATH"
read -rp "MINIO_ROOT_USER (same as MINIO_ACCESS_KEY): " MINIO_ROOT_USER
read -rsp "MINIO_ROOT_PASSWORD (same as MINIO_SECRET_KEY): " MINIO_ROOT_PASSWORD
printf '\n'
export MINIO_ROOT_USER MINIO_ROOT_PASSWORD
"$HOME/go/bin/minio" server "$HOME/.local/share/quoreich-minio" --address 0.0.0.0:9000 --console-address 0.0.0.0:9001
```

Apply migrations to the local PostgreSQL database and start the API from
`backend/`:

```powershell
npx prisma migrate deploy
npx prisma generate
npm run start:dev
```

Run the site and storefront in separate terminals:

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174
```

The admin back office is at `http://localhost:5173/admin`; the storefront is at
`http://localhost:5174`. The API and Swagger docs are at
`http://localhost:3000/api/v1` and `http://localhost:3000/api/v1/docs`.
The MinIO console is at `http://localhost:9001`. Checkout currently supports
cash on delivery. Product images must be uploaded as image files; image URLs are
not accepted by the product API.

To grant administrator access, first register the account normally, then
promote that verified account in the local PostgreSQL database:

```sql
UPDATE "User" SET "role" = 'ADMIN' WHERE "email" = 'admin@example.com';
```

Sign in again after promotion. Public registration always creates a client;
never expose an admin-registration endpoint or commit local credentials.

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

NestJS API for the Quoreich marketplace. The main TanStack site owns the admin
back office; the separate app in `../frontend` remains the customer storefront.

## Marketplace setup

- Use the native PostgreSQL database configured by `.env`.
- Set a strong, private `JWT_SECRET` in `.env` before starting the API. Startup intentionally fails if it is missing; no fallback secret is used.
- Configure `MINIO_ACCESS_KEY` and `MINIO_SECRET_KEY` in `.env`, matching `MINIO_ROOT_USER` and `MINIO_ROOT_PASSWORD` in the repository-root `.env.minio`.
- From the repository root run `docker compose up -d minio`; this compose file does not run PostgreSQL.
- From this directory run `npm install`, `npm exec prisma -- migrate deploy`, `npm exec prisma -- generate`, and `npm run start:dev`.
- The main site/admin runs from the repository root on port 5173. Run the separate customer storefront from `../frontend` on port 5174.

The API is under `/api/v1`. Product browsing is public. Registration always creates a `CLIENT`; there is no public admin registration. To grant admin access, an operator must explicitly promote an existing, verified account in the database, for example:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = lower('operator@example.test');
```

Customers can place orders with delivery details; checkout is cash-on-delivery only, and the API never reports a Stripe/card payment as successful.

## Solutions showcase

The admin back office at `/admin/solutions` manages bilingual software and
service pages separately from the retail product catalogue. Each solution has
French and English copy, a unique URL slug, audience, problem/value statement,
feature and benefit lists, an HTTPS image URL, optional SEO metadata, a CTA,
and an availability status. Save entries as drafts, preview them, then publish
them to `/solutions` and `/solutions/:slug`. Drafts are only available through
the admin API and require an administrator session.

The feature adds the `Solution` table through the normal Prisma migration
workflow; apply migrations to the configured native PostgreSQL database with
`npx prisma migrate deploy` from `backend/`.

## Production environment

Configure these values in the API host; never commit production secrets:

- `NODE_ENV=production`, `PORT`, and a PostgreSQL `DATABASE_URL` pointing to the production database.
- `JWT_SECRET` with at least 32 characters of random data.
- `FRONTEND_ORIGIN` as comma-separated HTTPS origins for the main site/admin and storefront, with no paths.
- `MARKETPLACE_FRONTEND_URL` as the public HTTPS storefront URL used in product-share links.
- `MINIO_ENDPOINT` as the private MinIO hostname, `MINIO_PORT`, credentials, `MINIO_BUCKET`, and `MINIO_PUBLIC_URL` as the public HTTPS base URL for uploaded images.
- `MINIO_SSL=true` when the API connects to MinIO over TLS. The internal endpoint may use a private network hostname; the public asset URL must use HTTPS.
- `STRIPE_SECRET_KEY` only when card-payment endpoints are implemented and enabled. Without it, payment-intent requests return HTTP 503.

Startup rejects missing required values, malformed URLs/origins, invalid ports,
short JWT secrets, and production URLs that are insecure or point to localhost.
The website's TanStack admin build also requires `VITE_API_URL` to be set to the
public API base URL ending in `/api/v1`; local development may use
`.env.website.example`. The separate storefront calls `/api/v1` on its own
origin, so production hosting must proxy that path to the API. Configure HTTPS
and route the public MinIO hostname to the bucket before accepting image uploads.

## Tests

```bash
npm run build
npm test
```

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observer](https://observer.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
