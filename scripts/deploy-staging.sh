#!/bin/bash

set -e

export DEPLOY_LABEL="SHUSH staging"
export REPO_DIR="/home/lando/shush-staging/repo"
export GIT_BRANCH="${GIT_BRANCH:-main}"
export PM2_NAME="shush-staging"
export APP_PORT="3005"
export SHARED_MEDIA_DIR="/home/lando/shush/media"
export PNPM_SERVE_CMD="serve:staging"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec bash "$SCRIPT_DIR/deploy.sh"