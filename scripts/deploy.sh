#!/usr/bin/env bash
set -euo pipefail

# Idempotent zero-downtime deployment script for DigitalOcean Droplet or Hostinger VPS.
# Executed automatically by .github/workflows/ci-deploy.yml over SSH.

export PATH="$HOME/.local/share/pnpm:$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | tail -n 1)/bin:/usr/local/bin:$PATH"

echo "[deploy] Pulling latest main branch..."
git fetch origin main
git checkout main
git reset --hard origin/main

echo "[deploy] Installing dependencies..."
pnpm install --frozen-lockfile

echo "[deploy] Running production build..."
pnpm build

echo "[deploy] Reloading PM2 process..."
if pm2 describe ajinkya-tours >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

echo "[deploy] Waiting for /api/health..."
for i in $(seq 1 15); do
  if curl -fsS "http://127.0.0.1:3000/api/health" >/dev/null 2>&1; then
    echo "[deploy] Health check passed!"
    exit 0
  fi
  sleep 2
done

echo "[deploy] ERROR: /api/health failed after restart" >&2
pm2 logs ajinkya-tours --lines 50 --nostream || true
exit 1
