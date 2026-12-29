#!/usr/bin/env bash
# Nightly backup of the shop database and uploaded images.
#   BACKUP_DIR      where backups are kept   (default: ~/backups/quoreich)
#   RETENTION_DAYS  days of backups to keep  (default: 14)
# Restore the database into an empty one with:
#   docker exec -i quoreich-db sh -c 'pg_restore -U "$POSTGRES_USER" -d <database>' < db.dump
set -euo pipefail
umask 077

BACKUP_DIR="${BACKUP_DIR:-$HOME/backups/quoreich}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
log() { printf '%s %s\n' "$(date -Is)" "$*"; }
[[ "$RETENTION_DAYS" =~ ^[1-9][0-9]*$ ]] || { log "ERROR: invalid RETENTION_DAYS"; exit 1; }

run_dir="$BACKUP_DIR/daily-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$run_dir"
trap 'log "ERROR: backup failed, partial files left in $run_dir"' ERR

docker exec quoreich-db sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$run_dir/db.dump"
docker exec -i quoreich-db pg_restore -l < "$run_dir/db.dump" > /dev/null
docker run --rm --network none -v quoreich_minio_data:/data:ro --entrypoint tar postgres:16-alpine \
  --exclude=./.minio.sys/tmp -czf - -C /data . > "$run_dir/images.tar.gz"
gzip -t "$run_dir/images.tar.gz"

# Only directories created by this script.
find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -regextype posix-extended \
  -regex '.*/daily-[0-9]{8}-[0-9]{6}' -mtime +"$RETENTION_DAYS" -print0 |
  while IFS= read -r -d '' old; do rm -r -- "$old"; log "removed expired $old"; done

date -Is > "$BACKUP_DIR/last-success"
log "backup complete: $run_dir ($(du -sh "$run_dir" | cut -f1))"
