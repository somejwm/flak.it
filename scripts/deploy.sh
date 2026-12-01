#!/usr/bin/env bash
# Deploy origin/main to the flak.it server. Run there as root:
#   sudo /var/www/flak.it/app/scripts/deploy.sh
# Backs up the database, pulls, installs, applies the schema, builds and restarts flakit.service.
# The static video site (site/) is served by Apache straight from this checkout, so the pull ships it.
set -euo pipefail

main() {
  local app=/var/www/flak.it/app
  cd "$app"
  run() { sudo -u flakit env HOME="$app" npm_config_cache="$app/.npm-cache" NEXT_TELEMETRY_DISABLED=1 "$@"; }

  local backup
  backup=/var/backups/flak.it-$(date +%Y%m%d-%H%M%S)-predeploy
  mkdir -p "$backup" && chmod 700 "$backup"
  sudo -u postgres pg_dump -Fc flakit > "$backup/flakit.dump"

  local prev next
  prev=$(run git rev-parse --short HEAD)
  run git pull --ff-only --quiet origin main
  next=$(run git rev-parse --short HEAD)
  echo "Deploying $prev -> $next"

  run npm ci --no-audit --no-fund --loglevel=error
  # Refuses (and stops the deploy) if a schema change would lose data.
  run npx prisma db push --skip-generate
  run npm run build
  systemctl restart flakit
  sleep 3
  systemctl is-active --quiet flakit
  curl -fsS -o /dev/null http://127.0.0.1:3100/login
  echo "Deployed $next. Database backup: $backup/flakit.dump"
}

# Wrapped in main so a pull that changes this file can't affect the copy that's running.
main "$@"
exit
