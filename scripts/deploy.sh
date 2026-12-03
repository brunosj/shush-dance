#!/bin/bash

set -e
set -x

DEPLOY_LABEL="${DEPLOY_LABEL:-SHUSH production}"

echo "Starting ${DEPLOY_LABEL} deployment..."

export PATH="${NVM_BIN:-$HOME/.nvm/versions/node/v22.23.5/bin}:$HOME/.local/share/pnpm:$PATH"

REPO_DIR="${REPO_DIR:-/home/lando/shush/repo}"
GIT_BRANCH="${GIT_BRANCH:-main}"
PM2_NAME="${PM2_NAME:-shushv2}"
APP_PORT="${APP_PORT:-3000}"
SHARED_MEDIA_DIR="${SHARED_MEDIA_DIR:-/home/lando/shush/media}"
PNPM_SERVE_CMD="${PNPM_SERVE_CMD:-serve}"

cd "$REPO_DIR"

echo "=========================================="
echo "STEP 1: Pull & Install"
echo "=========================================="

git fetch origin
git reset --hard "origin/${GIT_BRANCH}"

pnpm install --frozen-lockfile

echo "=========================================="
echo "STEP 2: Build"
echo "=========================================="

# Do not run beside a live `next dev` on the same checkout (Turbopack cache).
pnpm run build

echo "=========================================="
echo "STEP 3: Ensure media symlink"
echo "=========================================="

mkdir -p "$SHARED_MEDIA_DIR"
rm -rf "$REPO_DIR/media"
ln -sfn "$SHARED_MEDIA_DIR" "$REPO_DIR/media"

echo "=========================================="
echo "STEP 4: Restart PM2"
echo "=========================================="

pm2 delete "$PM2_NAME" 2>/dev/null || true

PORT="$APP_PORT" pm2 start pnpm --interpreter bash --name "$PM2_NAME" --cwd "$REPO_DIR" -- "$PNPM_SERVE_CMD"

echo "Waiting for process to initialize..."
sleep 15

if ! pm2 list | grep -q "$PM2_NAME.*online"; then
    echo "PM2 process is not online."
    pm2 list
    pm2 logs "$PM2_NAME" --lines 80 --nostream || true
    exit 1
fi

echo "=========================================="
echo "STEP 5: Health Check"
echo "=========================================="

HEALTH_ENDPOINT="http://localhost:${APP_PORT}/api/health"
APP_READY=false

for i in {1..90}; do
  set +e
  RESPONSE=$(curl -sf "$HEALTH_ENDPOINT" 2>&1)
  CURL_EXIT=$?
  set -e

  if [ $CURL_EXIT -eq 0 ]; then
    echo "Application is ready: $RESPONSE"
    APP_READY=true
    break
  fi

  if ! pm2 list | grep -q "$PM2_NAME.*online"; then
    echo "PM2 process crashed."
    pm2 logs "$PM2_NAME" --lines 80 --nostream || true
    exit 1
  fi

  if [ $i -eq 90 ]; then
    echo "Timed out after 90s."
    pm2 logs "$PM2_NAME" --lines 80 --nostream || true
    exit 1
  fi

  if [ $((i % 10)) -eq 0 ]; then
    echo "Waiting... ($i/90s)"
  fi

  sleep 1
done

if [ "$APP_READY" = false ]; then
    echo "Application did not become ready"
    exit 1
fi

pm2 save

echo "=========================================="
echo "Deployed successfully."
echo "=========================================="
pm2 list