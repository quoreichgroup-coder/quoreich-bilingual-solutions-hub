# Quoreich Bilingual Solutions Hub

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://quoreich-bilingual-solutions-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ec11b725-b47a-4f46-bf4a-4bb98aa77f3c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

On Windows, after configuring `backend/.env` and `.env.minio`, run
`.\start-local.ps1` from PowerShell at the repository root to start the local
PostgreSQL-backed API, the main site/admin, and the storefront in separate
terminals. The script applies Prisma migrations only to a loopback PostgreSQL
host, starts MinIO with Docker when available, and opens the local pages.
Use `.\start-local.ps1 -SkipMinio` to skip MinIO or `-NoBrowser` to avoid
opening browser tabs. If port 5174 is reserved by WSL or Docker, the script
uses the first free port through 5179 for the storefront. PostgreSQL is never
started in Docker.

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

The public site's admin area uses `VITE_API_URL` for the API base URL. Copy
`.env.website.example` to `.env` for local development. Production builds require
a public HTTPS API URL; the separate marketplace storefront expects `/api/v1`
to be reverse-proxied to the API on the storefront's origin.

## VPS deployment

The public website can be built as a Node.js server container:

```sh
docker build \
  --build-arg VITE_API_URL=https://shop.quoreichgroup.bf/api/v1 \
  -t quoreich-site:latest .
docker run -d --restart unless-stopped --name quoreich-site \
  -p 127.0.0.1:3000:3000 quoreich-site:latest
```

Place a TLS-enabled reverse proxy in front of the website and API. Do not expose
the application, database, or MinIO ports directly to the Internet. The NestJS
API is built separately from `backend/Dockerfile`; configure its production
environment with a strong `JWT_SECRET`, the production database URL, internal
MinIO credentials, and
`FRONTEND_ORIGIN=https://quoreichgroup.bf,https://www.quoreichgroup.bf`.
Set the website build's `VITE_API_URL` to
`https://shop.quoreichgroup.bf/api/v1`. `Caddyfile` contains the host routing for
the website, API (bound locally on port 3001), and public object URLs (MinIO API
bound locally on port 9000; never proxy the MinIO console). Configure
`MINIO_PUBLIC_URL=https://objects.quoreichgroup.bf`, and provide
`LOVABLE_API_KEY` to the website runtime if the AI needs-analysis feature is
enabled.
Point the `eam` DNS record to the VPS; Caddy redirects
`eam.quoreichgroup.bf` to the canonical QUOREICH EAM page.

Contact submissions are stored in the administrator inbox at `/admin/contact`
and trigger an SMTP notification. Apply the new database migration with
`npx prisma migrate deploy` from `backend/` before starting the API. Production
API settings must include `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`,
`SMTP_PASS`, `CONTACT_EMAIL_TO`, and `CONTACT_EMAIL_FROM`; use a TLS-capable
SMTP service and keep these values out of Git.

In Cloudflare DNS, point `@`, `api`, and `objects` A records to the VPS and make
`www` a CNAME to `@`. Allow inbound ports 80/443 for Caddy and restrict SSH to
trusted addresses. Before launch, configure the API hostname and production
environment, apply Prisma migrations, and verify database and object-storage
backups. Keep production secrets in the VPS secret store or restricted
environment files, never in Git. For Cloudflare proxying, use Full (strict) TLS.
