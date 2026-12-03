# QR tickets scanned with pretixSCAN

Keep the shop in Payload. pretix Community is only the door list. A sync pipeline copies each paid, refunded, and cancelled admission to pretix so pretixSCAN stays current during the night.

## Recommendation

pretixSCAN is the door tool. It is a free iOS app (iOS 15+, [App Store](https://apps.apple.com/us/app/pretixscan/id1465873864)): green or red result, holder name, search by name, online duplicate checks, and an offline mode that downloads the list and syncs scans when the signal returns. An in-house Safari scanner would mean owning the camera, the offline database, and the conflict rules. iOS Safari still cannot scan with `BarcodeDetector`.

pretixSCAN does not work against the current site by itself. Checkout stays here. After Stripe marks a sale paid, each admission is copied into a pretix event for that night. The QR text and the pretix ticket `secret` are the same short token. Staff install pretixSCAN, connect it once to the pretix organizer, pick the event, and download orders before doors.

Do not move the shop to pretix. The existing checkout, VAT, and buyer questions stay. pretix's order API is an import tool, and pretix documents it as bypassing shop limits such as quotas and sale windows. Capacity stays enforced here.

## What pretix replaces, and what it should not

pretix is a full ticketing suite: event page, shop, questions, quotas, invoices, emails, and check-in. Using all of it would replace the ticket half of this CMS, not the public site.

Keep in Payload:

- Event pages: title, date, place, artists, flyers, rich text. pretix event pages are a generic shop, not this site.
- The cart and Stripe checkout, including EUR/GBP, VAT-inclusive prices (7% default, per-event override), per-ticket questions, payment links, the ticket email footer, and the bookkeeping exports. The cart also sells non-ticket products. A pretix shop would split that cart in two.
- The ticket sales dashboard as the office record. pretix is the door record.

Use pretix only for the door list and pretixSCAN. The cost of that split is the copy pipeline: every paid, refunded, and cancelled admission has to be written twice. That is smaller than rebuilding checkout.

Moving checkout and the dashboard onto self-hosted pretix is not worth it for the business. pretix would add quotas, waitlists, vouchers, PDF invoices, and a mature refund screen, none of which this CMS has. The shop already takes payment, asks the per-ticket questions, and exports VAT and Stripe fees the way the books need. Rebuilding that inside pretix replaces a working checkout and a fitted dashboard with a generic shop, and makes pretix the thing that has to stay up for sales, not only for the door. Those extra features are a later project if sold-out limits or invoices become a real problem. They are not a reason to move now.

## What exists today

Paid checkout already creates a `ticket-sales` record and emails a plain-text confirmation. The door copy says the buyer’s name goes on a list (`sendTicketEmails` in [`src/payload/utils/processStripeOrder.ts`](../src/payload/utils/processStripeOrder.ts)).

Each sale has one `ticketNumber` (for example `TICKET-{paymentIntentId}-{eventId}`) and a sale `status` of `active`, `used`, `cancelled`, or `refunded` ([`src/payload/collections/TicketSales/index.ts`](../src/payload/collections/TicketSales/index.ts)). Ticket lines already store `quantity` and per-unit `answerSets`.

Keep the sale `status` for the order. Add a separate admission row per person. The current ticket number is the wrong QR payload: one code covers the whole order, and the format is predictable enough to guess.

The same `ticketNumber` is minted in more than one place. Every path has to create the same admission rows and the same pretix positions:

- [`src/payload/utils/processStripeOrder.ts`](../src/payload/utils/processStripeOrder.ts)
- [`src/payload/endpoints/stripeWebhook.ts`](../src/payload/endpoints/stripeWebhook.ts)
- [`src/payload/endpoints/createOrder.ts`](../src/payload/endpoints/createOrder.ts)
- [`src/payload/endpoints/stripeBackfillTicketSales.ts`](../src/payload/endpoints/stripeBackfillTicketSales.ts)
- [`src/payload/utils/importPaidCheckoutSession.ts`](../src/payload/utils/importPaidCheckoutSession.ts)

## Admissions and the email

Issue **one admission per person**, not per order. Buying 3 tickets creates 3 rows. Each row stores:

- token: short, random, unique (pretix secrets are typically 32 letters and digits, skipping easily confused characters)
- pretix order code, once the copy succeeds
- tier name
- holder name: the purchaser, unless that unit’s `answerSets` already has a name

The QR image contains only the token. A long URL makes a denser code and scans worse from a phone screen in a dark room. The email in `sendTicketEmails` embeds that QR (inline PNG) and a normal link to `/t/{token}` for event, name, and tier. pretixSCAN compares the entire scanned text to `secret`, so the pretix secret is the token, not the URL.

```mermaid
sequenceDiagram
  participant Buyer
  participant Site
  participant Pretix
  participant Door as PretixSCAN
  Buyer->>Site: Pays with Stripe
  Site->>Site: Create one token per person
  Site->>Pretix: Create paid order positions with that secret
  Site->>Buyer: Email with QR images
  Door->>Pretix: Download list while online
  Door->>Door: Scan token with no network
  Door->>Pretix: Sync scans when signal returns
```

## Sync pipeline

Payload is the source of truth. pretix is a copy of who may walk in. The shop, VAT, questions, and dashboard stay here. pretix never takes payment.

```mermaid
sequenceDiagram
  participant Stripe
  participant Payload
  participant Pretix
  participant Door as PretixSCAN
  Stripe->>Payload: payment_intent.succeeded or checkout.session.completed
  Payload->>Payload: One admission and token per person
  Payload->>Pretix: Paid order, secret equals token
  Payload->>Payload: Email the QR
  Stripe->>Payload: charge.refunded, or staff marks refunded
  Payload->>Pretix: Cancel that order
  Door->>Pretix: Online scan, or offline scan plus later sync
  Pretix->>Payload: Check-in pull writes scannedAt
```

**Provision the night.** The Payload event stores a `pretixEvent` slug. Each ticket tier stores a pretix item id. Create the pretix event and one item per tier the first time tickets for that event are sold, then reuse them. Quotas stay off. Capacity remains whatever the site already enforces.

**Paid sales.** After a `ticket-sales` row exists, create one admission per person, then `POST /api/v1/organizers/{organizer}/events/{event}/orders/` with `status: "p"`. One position per admission, `secret` set to that token, attendee name set to the holder. This runs from every path that mints a sale: [`processStripeOrder.ts`](../src/payload/utils/processStripeOrder.ts), [`stripeWebhook.ts`](../src/payload/endpoints/stripeWebhook.ts), [`createOrder.ts`](../src/payload/endpoints/createOrder.ts), [`importPaidCheckoutSession.ts`](../src/payload/utils/importPaidCheckoutSession.ts), and [`stripeBackfillTicketSales.ts`](../src/payload/endpoints/stripeBackfillTicketSales.ts). Stripe retries those webhooks, so a second call must not create a second pretix order. Before creating, look the token up as a pretix position secret and skip when it already exists. Store the pretix order code on the admission.

**If pretix is down.** Save the admissions and send the email anyway. Mark the admission `pretixSyncStatus: pending`. A cron retries until the order exists. The buyer is not blocked on pretix. The door phone only accepts the QR after a retry has succeeded, so failed syncs need to be visible on the ticket sales dashboard.

**Refunds and cancellations.** Nothing in the Stripe webhook handler today sets a sale to refunded. Add `charge.refunded` so a Stripe refund marks the sale refunded, then cancel the matching pretix order (`POST .../orders/{code}/cancel/`). The same cancel runs when staff set the sale to `refunded` or `cancelled` in Payload. A refund is for the whole sale, which matches the current sale-level status. Cancelling in pretix is what turns a copied QR red. Leaving the pretix order paid keeps it green.

**Check-ins, the other direction.** A periodic pull reads pretix check-ins and writes `scannedAt` on the admission. The dashboard shows who entered. The door does not wait on this pull.

Sales can stay open during the night because each new payment runs the same push. pretix then has the ticket within seconds of a successful sync.

A door phone in **online** mode asks pretix on every scan, so a ticket bought a moment ago is already valid. A phone in **offline** mode uses the copy it downloaded. pretixSCAN syncs that copy in the background when it has a connection and the app is open, so a late sale shows up on the next sync, usually within a few minutes, not on the same second. With no signal at all, the new ticket stays unknown until the phone is online again. Download once before doors, leave automatic sync on, and keep one entrance phone online if people are still buying during the night.

Two phones that are both offline can each accept the same code until they sync. One phone per entrance avoids that. A lost phone holds that night’s names and tokens. pretixSCAN’s list is limited to the selected event.

Check-in results live in pretix. Pull them back into the ticket sales dashboard (`scannedAt`) so the office can see who entered. The door does not depend on that pull.

## Cost

The free path is pretix Community on a server we run, plus the pretixSCAN app. Community is AGPLv3, with no per-ticket fee and no seat limit. pretixSCAN is free on the App Store and connects to that server from Devices → Connect a device. The phone never talks to pretix Hosted.

pretix Hosted is the paid path. Their current price is 2.5% of the net ticket price, capped at €15 per ticket, on successfully paid orders. Their FAQ says the fee follows the guest getting a paid admission, including when pretix itself did not take the payment. That would sit on top of Stripe. Use Hosted only if running pretix ourselves is off the table.

## How to run it

Run pretix on the shush VPS (Hetzner CX23: 2 shared vCPU, 4 GB RAM, 40 GB disk). That box already runs nine apps behind Caddy (`shushv2` :3000, `shush-staging` :3005, `shushv3` :3002, `landozone` :5175, `kes-frontend` :5174, `mef-website` :4321, `n4n4` :4322, `uptime-kuma` :3003, `shush-wiki` :3004). The site database is MongoDB. Postgres and Redis are not on it. Host details live in the local server inventory, not in this repo.

Measured while those apps were up: memory about 34%, disk 76% of 37.23 GB (about 9 GB free). Do not upgrade for pretix. RAM has room for one gunicorn worker, one Celery process, and a small Postgres and Redis. The door list is a few hundred rows, so the install itself is well under 1 GB of disk. Stay on this CX23. Clean logs and old checkouts if disk climbs past roughly 85%. The next Hetzner size is the move when disk stays high after a cleanup, not because memory is full.

Use the [small-scale manual install](https://docs.pretix.eu/self-hosting/installation/manual_smallscale/): a virtualenv and two systemd services, no Docker image. The published unit starts 5 gunicorn workers. On this box use 1 worker, and start the Celery worker with `--concurrency 1`. pretix only serves the door list.

Skip the [Docker install](https://docs.pretix.eu/self-hosting/installation/docker_smallscale/). Memory is only about a third used, and a Docker daemon plus image would spend that margin and the free disk. That guide also opens Postgres and Redis onto the Docker network.

Fit it to what is already there:

- Bind pretix to `127.0.0.1:8345`. That port is free. Do not add nginx. Add one Caddy site, the same proxy that already fronts the wiki, and forward it to `8345` with `X-Forwarded-For` and `X-Forwarded-Proto`.
- Install PostgreSQL and Redis on localhost only. pretix cannot use the existing MongoDB.
- Keep Postgres and Redis memory small (`shared_buffers` around 128 MB, Redis with a maxmemory cap). A door list is a few hundred rows.
- Watch the pretix control URL from the Uptime Kuma already on port 3003.
- No backup is recorded for this host. Back up the pretix database before calling the door done. The shop’s Mongo backups do not cover it.

Stripe fees for the shop stay as they are.

This is one plan with two phases. The server install is not a second product plan. Do phase 1 before the app can sync.

**Phase 1, on the shush VPS.** Follow the [manual small-scale guide](https://docs.pretix.eu/self-hosting/installation/manual_smallscale/) with these choices, in order:

1. Install PostgreSQL and Redis. Create database `pretix` owned by user `pretix`. Leave both listening on localhost only. Cap Redis memory and set Postgres `shared_buffers` around 128 MB.
2. Install pretix from PyPI into `/var/pretix/venv`, as in the guide. `pretix.cfg` URL is `https://door.shush.dance`. Currency EUR.
3. systemd: `pretix-web` binds `127.0.0.1:8345` with `--workers 1`. `pretix-worker` runs Celery with `--concurrency 1`. Enable the `runperiodic` cron as the `pretix` user.
4. DNS A record for `door.shush.dance` to this host, then a Caddy block in `/etc/caddy/Caddyfile` (see `ldz-kit/infra/proxy.md`) that reverse-proxies to `127.0.0.1:8345` and sets `X-Forwarded-For` and `X-Forwarded-Proto`. `sudo systemctl reload caddy`.
5. Change the default `admin@localhost` password. Create one organizer. Create an API token for the shop. Connect one pretixSCAN device.
6. Add an Uptime Kuma check for `https://door.shush.dance/control/`. Dump the pretix database on a schedule. The shop's Mongo backup does not include it.

**Phase 2, in this repo.** Admissions, the QR email, and the Stripe → Payload → pretix sync. It starts once `https://door.shush.dance` answers.

## Implementation checklist

- [ ] Admission rows on the ticket sale, one per person, on every sale path listed above. Fields: token, holder, tier, pretix order code, `pretixSyncStatus`, `scannedAt`. Leave sale `status` for the order.
- [ ] `pretixEvent` on the event and a pretix item id on each tier, created on first sale.
- [ ] One sync function used by every paid-sale path: create the pretix order idempotently, or mark the admission pending.
- [ ] Retry cron for pending syncs, and a dashboard flag when a paid ticket is not in pretix yet.
- [ ] `charge.refunded` webhook, plus the existing status field: both cancel the pretix order.
- [ ] Check-in pull that writes `scannedAt` back onto the admission.
- [ ] Confirmation email: inline QR of the short token, plus a link to `/t/{token}`, replacing “your name will be on the list”.
- [ ] Public ticket page `/t/{token}`.
- [ ] Phase 1 on the shush VPS: Postgres, Redis, pretix virtualenv, `door.shush.dance` on Caddy to `127.0.0.1:8345`, 1 gunicorn worker, Celery concurrency 1, Uptime Kuma, database dump.
- [x] Door runbook: [docs/DOOR.md](DOOR.md). Download orders before doors, automatic sync on, one phone per entrance.

No in-house camera page. Run pretix Community ourselves so the door stays free of a per-ticket fee.
