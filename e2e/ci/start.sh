#!/bin/bash
# Starts everything the tests need on a GitHub runner, with throwaway secrets.
set -euo pipefail
cd "$(dirname "$0")/../.."

wait_for() {
  for _ in $(seq 60); do curl -sf -o /dev/null "$@" && return; sleep 1; done
  echo "Not ready: $*"; exit 1
}

echo "127.0.0.1 www.quoreich.test shop.quoreich.test" | sudo tee -a /etc/hosts >/dev/null
db_password=$(openssl rand -hex 16)
minio_password=$(openssl rand -hex 16)
admin_password=$(openssl rand -hex 16)

docker run -d --name e2e-db -p 127.0.0.1:5432:5432 \
  -e POSTGRES_PASSWORD="$db_password" -e POSTGRES_DB=e2e postgres:16-alpine
docker run -d --name e2e-minio -p 127.0.0.1:9000:9000 \
  -e MINIO_ROOT_USER=e2e-user -e MINIO_ROOT_PASSWORD="$minio_password" \
  pgsty/silo:RELEASE.2026-09-16T00-00-00Z server /data
docker run -d --name e2e-caddy --network host \
  -v "$PWD/e2e/ci/Caddyfile:/etc/caddy/Caddyfile:ro" -v "$PWD/frontend/dist:/srv/shop:ro" \
  caddy:2-alpine
for _ in $(seq 60); do
  docker exec e2e-db psql -h 127.0.0.1 -U postgres -d e2e -c 'select 1' >/dev/null 2>&1 && break
  sleep 1
done

export DATABASE_URL="postgresql://postgres:$db_password@127.0.0.1:5432/e2e"
(
  cd backend
  npx prisma migrate deploy
  node prisma/create-admin.mjs admin@quoreich.test "$admin_password" --super >/dev/null
  NODE_ENV=development PORT=3900 JWT_SECRET=$(openssl rand -hex 32) \
    FRONTEND_ORIGIN=https://www.quoreich.test,https://shop.quoreich.test \
    MARKETPLACE_FRONTEND_URL=https://shop.quoreich.test \
    MINIO_ENDPOINT=localhost MINIO_PORT=9000 MINIO_SSL=false MINIO_BUCKET=products \
    MINIO_ACCESS_KEY=e2e-user MINIO_SECRET_KEY="$minio_password" \
    MINIO_PUBLIC_URL=http://localhost:9000 \
    nohup node dist/main.js >/tmp/api.log 2>&1 &
)
wait_for http://127.0.0.1:3900/api/v1/health

wait_for -k https://shop.quoreich.test/
docker cp e2e-caddy:/data/caddy/pki/authorities/local/root.crt /tmp/caddy-root.crt
NODE_ENV=production NITRO_HOST=127.0.0.1 NITRO_PORT=3000 NODE_EXTRA_CA_CERTS=/tmp/caddy-root.crt \
  nohup node .output/server/index.mjs >/tmp/site.log 2>&1 &
wait_for -k https://www.quoreich.test/

echo "::add-mask::$admin_password"
{
  echo "SITE_URL=https://www.quoreich.test"
  echo "SHOP_URL=https://shop.quoreich.test"
  echo "E2E_ADMIN_EMAIL=admin@quoreich.test"
  echo "E2E_ADMIN_PASSWORD=$admin_password"
  echo "NODE_EXTRA_CA_CERTS=/tmp/caddy-root.crt"
} >> "$GITHUB_ENV"
