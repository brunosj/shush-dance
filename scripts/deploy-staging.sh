#!/bin/bash

set -e

# Staging deploys are paused (VPS RAM). Re-enable: set to 1 and turn staging jobs back on in
# .github/workflows/deploy.yml and deploy-staging.yml (if: false → removed or true).
SHUSH_STAGING_DEPLOY_ENABLED="${SHUSH_STAGING_DEPLOY_ENABLED:-0}"
if [ "$SHUSH_STAGING_DEPLOY_ENABLED" != "1" ]; then
  echo "Staging deploy skipped (SHUSH_STAGING_DEPLOY_ENABLED is not 1)."
  exit 0
fi

export DEPLOY_LABEL="SHUSH staging"
export REPO_DIR="/home/lando/shush-staging/repo"
export GIT_BRANCH="${GIT_BRANCH:-main}"
export PM2_NAME="shush-staging"
export APP_PORT="3005"
export SHARED_MEDIA_DIR="/home/lando/shush/media"
export PNPM_SERVE_CMD="serve:staging"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec bash "$SCRIPT_DIR/deploy.sh"