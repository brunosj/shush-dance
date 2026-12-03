# Staging (`staging.shush.dance`)

Staging runs on the same VPS as production with its own checkout, Mongo database, media directory, and Stripe/PayPal **test** keys. Production deploys from `main`; staging deploys from the `staging` branch ([`.github/workflows/deploy-staging.yml`](../.github/workflows/deploy-staging.yml) → [`scripts/deploy-staging.sh`](../scripts/deploy-staging.sh)).

## Repo workflow

- Day to day: branch off `main` → PR into `staging` → verify on `https://staging.shush.dance` → PR `staging` into `main`.
- Hotfix: merge to `main`, then merge `main` back into `staging`.

## Layout on the VPS

| | Production | Staging |
|---|---|---|
| Checkout | `/home/lando/shush/repo` | `/home/lando/shush-staging/repo` |
| Branch | `main` | `staging` |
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
git checkout -B staging origin/staging || git checkout -B staging main
```

Create `/home/lando/shush-staging/repo/.env` (never commit). Copy production `.env`, then set at least:

- `DATABASE_URI=mongodb://lando:...@127.0.0.1:27017/shush_staging` (same host, user, password, port as prod; only the DB name changes)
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
STAGING_URI="$(echo "$PROD_URI" | sed -E 's|/[^/?]+(\?.*)?$|/shush_staging\1|')"
PROD_DB="$(echo "$PROD_URI" | sed -n 's|.*/\([^/?]*\).*|\1|p')"

mongodump --uri="$PROD_URI" \
  --collection=pages --collection=events --collection=releases --collection=merch \
  --collection=artists --collection=tracks --collection=audio --collection=documents \
  --collection=media --collection=users --collection=globals --collection=payload-preferences \
  --collection=payload-migrations \
  --out=/tmp/shush-content
mongorestore --uri="$STAGING_URI" \
  --nsFrom="${PROD_DB}.*" --nsTo='shush_staging.*' "/tmp/shush-content/${PROD_DB}"
```

Omit `ticket-sales`, `online-orders`, and `sales` so dashboards stay clean.

Grant `readWrite` on `shush_staging` for the app user.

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

Or push to `staging` on GitHub after this repo’s workflow is on that branch.

## Verification

- `https://staging.shush.dance` and `/admin`
- `robots.txt` disallows `/`; responses include `X-Robots-Tag: noindex`
- Test checkout + webhook; order only in `shush_staging`
- Push to `main` does not restart `shush-staging`