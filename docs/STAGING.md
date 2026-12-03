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
| Mongo DB | `shush` (after rename) | `shush_staging` |
| Media | `/home/lando/shush/media` | `/home/lando/shush-staging/media` |

Mongo listens on **27018**; app user auth uses `authSource=cms`.

Record `shush-staging | 3005` in `ldz-kit/infra/servers.md` and set `shushv2` to port **3000** only (not 3000–3001).

## One-time bootstrap (SSH on the shush VPS)

### 1. Rename production database

Production data currently lives in `cms_v3_staging`. Rename to `shush`:

```bash
mongodump --uri='mongodb://lando:PASSWORD@localhost:27018/cms_v3_staging?authSource=cms' --out=/tmp/shush-rename
mongorestore --uri='mongodb://lando:PASSWORD@localhost:27018/?authSource=cms' \
  --nsFrom='cms_v3_staging.*' --nsTo='shush.*' /tmp/shush-rename/cms_v3_staging
```

Grant `readWrite` on `shush` if the user is not `readWriteAnyDatabase`. Update production `.env` in `/home/lando/shush/repo`:

`DATABASE_URI=mongodb://lando:PASSWORD@localhost:27018/shush?authSource=cms`

Restart production:

```bash
cd /home/lando/shush/repo && bash scripts/deploy.sh
```

Confirm `https://shush.dance/api/health`. After a successful backup run, drop `cms_v3_staging` and point any backup env that still names `cms_v3_staging` at `shush`.

### 2. Clone staging checkout

```bash
mkdir -p /home/lando/shush-staging
git clone <repo-url> /home/lando/shush-staging/repo
cd /home/lando/shush-staging/repo
git checkout -B staging origin/staging || git checkout -B staging main
```

Create `/home/lando/shush-staging/repo/.env` (never commit). Copy production `.env`, then set at least:

- `DATABASE_URI=.../shush_staging?authSource=cms`
- `NEXT_PUBLIC_SERVER_URL`, `PAYLOAD_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_PAYLOAD_URL` → `https://staging.shush.dance`
- `MEDIA_DIR=/home/lando/shush-staging/media`
- Unset `NEXT_PUBLIC_IS_LIVE` (noindex)
- New `PAYLOAD_SECRET`
- Stripe test keys and test-mode `STRIPE_WEBHOOK_SECRET` for `https://staging.shush.dance/api/stripe-webhook`
- PayPal sandbox `NEXT_PUBLIC_PAYPAL_CLIENT_ID`

Do **not** set `NEXT_PUBLIC_MEDIA_URL` to production unless you intend to serve prod files on staging.

### 3. Seed `shush_staging` (content only)

```bash
mongodump --uri='.../shush?authSource=cms' \
  --collection=pages --collection=events --collection=releases --collection=merch \
  --collection=artists --collection=tracks --collection=audio --collection=documents \
  --collection=media --collection=users --collection=globals --collection=payload-preferences \
  --collection=payload-migrations \
  --out=/tmp/shush-content
mongorestore --uri='.../?authSource=cms' \
  --nsFrom='shush.*' --nsTo='shush_staging.*' /tmp/shush-content/shush
```

Omit `ticket-sales`, `online-orders`, and `sales` so dashboards stay clean.

Grant `readWrite` on `shush_staging` for the app user.

### 4. Media

```bash
mkdir -p /home/lando/shush-staging/media
rsync -a /home/lando/shush/media/ /home/lando/shush-staging/media/
```

### 5. Caddy

Pin production `shush.dance` to `reverse_proxy 127.0.0.1:3000` (not a 3000–3001 range).

Add:

```caddy
staging.shush.dance {
  handle_path /media/* {
    root * /home/lando/shush-staging/media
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