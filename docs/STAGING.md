# Staging (`staging.shush.dance`)

**Deploys paused:** CI and `scripts/deploy-staging.sh` skip staging (no pull/build/PM2) until you re-enable — see comments in that script and `.github/workflows/deploy.yml` / `deploy-staging.yml`.

Cross-project pattern: [ldz-kit/infra/staging.md](../../ldz-kit/infra/staging.md).

Staging runs on the same VPS as production with its own checkout, Mongo database (`shush_staging`), shared media directory, and Stripe/PayPal **test** keys. Deploy scripts: [`scripts/deploy.sh`](../scripts/deploy.sh) (prod), [`scripts/deploy-staging.sh`](../scripts/deploy-staging.sh) (staging).

## Repo workflow

| Event | Production (`shush.dance`) | Staging (`staging.shush.dance`) |
|--------|---------------------------|----------------------------------|
| Push to **`main`** | Deploy ([`deploy.yml`](../.github/workflows/deploy.yml)) | **Off** (staging job disabled) |
| Push to **any other branch** | No deploy | **Off** ([`deploy-staging.yml`](../.github/workflows/deploy-staging.yml) disabled) |

**Big feature:** branch off `main` → push (staging updates) → test on staging → **one PR into `main`** → merge deploys prod + staging.

**Small change:** commit on `main` → push → both sites update.

**Manual:** Actions → **Deploy SHUSH Staging (branch)** → pick a branch without pushing.

The git branch name `staging` is not required; any feature branch triggers staging-only deploys.

## Layout on the VPS

| | Production | Staging |
|---|---|---|
| Checkout | `/home/lando/shush/repo` | `/home/lando/shush-staging/repo` |
| Branch | `main` | `main` |
| PM2 | `shushv2` | `shush-staging` |
| Port | 3000 | 3005 |
| Mongo DB | `cms` on live VPS (confirm in `.env`) | `shush_staging` |
| Media | `/home/lando/shush/media` | same (`MEDIA_DIR` + Caddy `/media`) |

Production uses **`cms`** on the host in `DATABASE_URI` (commonly `127.0.0.1:27017` on the VPS). Staging uses **`shush_staging`** on the same host and port.

Record `shush-staging | 3005` in `ldz-kit/infra/servers.md` and set `shushv2` to port **3000** only (not 3000–3001).

## One-time bootstrap (SSH on the shush VPS)

### 1. Confirm production database

Live production is typically:

`DATABASE_URI=mongodb://lando:...@127.0.0.1:27017/cms`

No rename step. Trust `/home/lando/shush/repo/.env` on the VPS, not an outdated local `.env.production`.

```bash
grep '^DATABASE_URI=' /home/lando/shush/repo/.env
mongosh "$(grep '^DATABASE_URI=' /home/lando/shush/repo/.env | cut -d= -f2-)" --eval 'db.getName()'
```

### 2. Clone staging checkout

```bash
mkdir -p /home/lando/shush-staging
git clone <repo-url> /home/lando/shush-staging/repo
cd /home/lando/shush-staging/repo
git fetch origin && git checkout -B main origin/main
```

Create `/home/lando/shush-staging/repo/.env` (never commit). Copy production `.env`, then set at least:

- `DATABASE_URI=mongodb://lando:...@127.0.0.1:27017/shush_staging?authSource=cms` (same host, user, password, port as prod; DB name `shush_staging`; **must** include `authSource=cms` if the user is defined in `cms`)
- `NEXT_PUBLIC_SERVER_URL`, `PAYLOAD_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_PAYLOAD_URL` → `https://staging.shush.dance`
- `MEDIA_DIR=/home/lando/shush/media` (shared with prod — skip media `rsync`)
- Unset `NEXT_PUBLIC_IS_LIVE` (noindex)
- New `PAYLOAD_SECRET`
- Stripe test keys and test-mode `STRIPE_WEBHOOK_SECRET` for `https://staging.shush.dance/api/stripe-webhook`
- PayPal sandbox `NEXT_PUBLIC_PAYPAL_CLIENT_ID`

Do **not** set `NEXT_PUBLIC_MEDIA_URL` to production unless you intend to serve prod files on staging.

### 3. Seed `shush_staging` (content only)

```bash
PROD_URI="$(grep '^DATABASE_URI=' /home/lando/shush/repo/.env | cut -d= -f2-)"
# Auth user lives in `cms`; default auth against `shush_staging` fails without authSource.
if [[ "$PROD_URI" == *\?* ]]; then
  STAGING_URI="$(echo "$PROD_URI" | sed -E 's|/[^/?]+(\?.*)|/shush_staging\1|')"
else
  STAGING_URI="$(echo "$PROD_URI" | sed -E 's|/[^/?]+$|/shush_staging|')?authSource=cms"
fi
PROD_DB="$(echo "$PROD_URI" | sed -n 's|.*/\([^/?]*\).*|\1|p')"

mongodump --uri="$PROD_URI" \
  --db="$PROD_DB" \
  --excludeCollection=sales \
  --excludeCollection=online-orders \
  --excludeCollection=ticket-sales \
  --out=/tmp/shush-content

mongorestore --uri="$STAGING_URI" \
  --drop \
  --nsFrom="${PROD_DB}.*" --nsTo='shush_staging.*' "/tmp/shush-content/${PROD_DB}"
```

`--drop` replaces the partial `payload-migrations`-only restore. Staging URI needs `?authSource=cms` when the user is defined in `cms` (see `STAGING_URI` block above).

To inspect prod collection names: `mongosh "$PROD_URI" --eval 'db.getCollectionNames()'`.

Grant `readWrite` on `shush_staging` for `lando` if restore still fails:

```bash
mongosh "$PROD_URI" --eval 'db.getSiblingDB("cms").grantRolesToUser("lando", [{ role: "readWrite", db: "shush_staging" }])'
```

### 4. Media (shared with production)

Use the same folder as prod. Staging Mongo (`shush_staging`) still has its own media **documents**; files on disk are shared.

**Caveat:** Uploads or deletes in staging **admin** affect files on disk that production may still reference. Prefer editing content on staging; avoid deleting media on staging unless you mean to remove the file for both envs.

Skip a separate media directory and `rsync`.

### 5. Caddy

Pin production `shush.dance` to `reverse_proxy 127.0.0.1:3000` (not a 3000–3001 range).

Add:

```caddy
staging.shush.dance {
  handle_path /media/* {
    root * /home/lando/shush/media
    header Cache-Control "public, max-age=31536000, immutable"
    file_server
  }
  reverse_proxy 127.0.0.1:3005
}
```

Reload Caddy.

### 6. Stripe test webhook

In Stripe **test mode**, endpoint `https://staging.shush.dance/api/stripe-webhook`, events at least `checkout.session.completed`. Put the signing secret in staging `.env`.

### 7. First deploy

```bash
cd /home/lando/shush-staging/repo
bash scripts/deploy-staging.sh
```

After bootstrap, every push to `main` deploys staging automatically.

## Troubleshooting

### `magic-string` / Tailwind build on Linux

If `next build` fails with `require() of ES Module ... magic-string ... not supported`, use Node **22.23.5+** (same as prod deploy) and ensure `pnpm-lock.yaml` includes the `magic-string@0.30.17` override in `package.json`. Then:

```bash
export PATH=$HOME/.nvm/versions/node/v22.23.5/bin:$HOME/.local/share/pnpm:$PATH
cd /home/lando/shush-staging/repo
git pull
rm -rf node_modules .next
pnpm install --frozen-lockfile
pnpm build
```

Do not run `pnpm build` in prod and staging checkouts at the same time (Turbopack cache).

## Verification

- `https://staging.shush.dance` and `/admin`
- `robots.txt` disallows `/`; responses include `X-Robots-Tag: noindex`
- Test checkout + webhook; order only in `shush_staging`
- Push to `main` does not restart `shush-staging`