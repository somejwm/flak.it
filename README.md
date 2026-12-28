# flak.it

The FLAK.it website: an independent video site plus creator pages at `flak.it/<handle>` that sell one-time deals and subscriptions.

## How it fits together
| Path | What | Served by |
|---|---|---|
| `site/` | The video site at `flak.it/` (static, hash-routed: `#home`, `#creators`, `#about`…) | Apache, straight from the server's checkout |
| `src/` | Next.js app: `/login`, `/account`, `/dashboard`, `/<handle>`, `/api/*` | Node (`flakit.service`), behind Apache |

Apache serves `/`, `index.html`, `app.js`, `catalog.js`, `styles.css`, `favicon.ico` and `/assets/` from `site/`, and proxies everything else to the app. One sign-in covers both: the site asks `/api/me` who is signed in and syncs Watch later / History / Following through `/api/me/lists`. Links from the app to `/` must be plain `<a>` (not `next/link`), since `/` isn't an app route.

## Station design and icons
The current homepage loads `site/assets/flak-v2/station.css`, `station.js` and the catalog in `api/v1/`. The same release files feed THE player. Keep `.torrent` files binary. The legacy scripts at `/app.js` and `/catalog.js` redirect cached pages to the current station.

Edit `site/assets/flak-v2/api/v1/catalog.json` in display order. Include a torrent only for a title published for download. Run `node scripts/station-catalog.mjs` to rebuild the embedded feed, bump the station and player asset versions together, then run `npx vitest run tests/branding.test.ts`.

The U-Play originals from `FLAK-IT-Brand-Kit.zip` live in `site/assets/flak-v2/art/`. Use `flak.svg` for the full wordmark on dark backgrounds, `u-play.svg` for the player mark, and `favicon.svg` for the square icon. Run `node scripts/brand.mjs` after replacing the originals to refresh the Next.js and legacy copies, Apple touch icons, multi-size ICO, 1080px social preview (`flak-share.png`) and 512px Stripe Checkout icon (`flak-icon.png`). Update the asset version in the station, THE player, app and UGLY Group partner card together. Run the combined development proxy to serve both parts on one origin.

## What works now
- Creator pages (`/thebench`, `/signalloss` from demo seed data), mobile-first, `?offer=<slug>` picks the featured deal, UTM tags recorded on page views and orders.
- Provider-agnostic payment layer (`src/lib/payments`): two slots, **mainstream** (Stripe or mock) and **highRisk** (Authorize.net stub or mock). Offers tagged `HEALTH` always go to the high-risk slot; Stripe is refused there.
- Stripe adapter: Checkout in payment and subscription mode, Connect destination charges with the platform fee, refunds with transfer reversal, webhook translation.
- flak.it's own ledger (`src/lib/ledger.ts`): orders, subscriptions, creator balances, hold periods, refunds, disputes; webhook events applied once.
- Mock provider with a local test checkout, so the whole flow runs with no keys.

- Free accounts for everyone (`/account`): profile, purchases and memberships bought with the account's email, and the video site's lists synced across devices.
- Sign-in by emailed link (no passwords). Creators claim a handle on the same account and a dashboard at `/dashboard` with copyable page and deal links, sales totals, sales by UTM source, recent orders, deal editor (one-time or subscription, standard or health category), profile and links, payout setup.
- Payout setup through the payment layer: Stripe Connect Express onboarding (mock simulates it). On Stripe, a creator's deals show "Coming soon" until payouts are on.

## Not built yet
Receipt and subscriber emails, avatar upload (photo is a URL for now), the real high-risk adapter, payout service for the high-risk slot, admin view, terms/refund pages.

## Email
Sign-in links are sent over SMTP. Set `SMTP_HOST=smtp-relay.gmail.com` to use the Google Workspace SMTP relay: with IP allowlisting no username or password is needed, but the server's public IP must be on the relay's allowlist and `EMAIL_FROM` must be an address on a Workspace domain. If the app moves to cloud hosting, its IP changes, so either allow the new IP or switch the relay to SMTP authentication (`SMTP_USER`, `SMTP_PASS`). Without `SMTP_HOST`, links are printed to the server log, and in development shown on the sign-in page.

## Run it
```bash
cp .env.example .env          # set DATABASE_URL
npm install
npx prisma db push
npm run db:seed
npm run dev                   # http://localhost:3000/thebench
npm test                      # unit + ledger tests (needs the database)
```
To work on the video site and app together, the way flak.it serves them, set `APP_URL="http://localhost:8080"` in `.env`, run `npm run dev`, then in a second terminal `npm run dev:site` (needs Python 3) and open http://localhost:8080.

## Deploy
On the server, as root:
```bash
sudo /var/www/flak.it/app/scripts/deploy.sh
```
It backs up the database to `/var/backups/`, pulls `main`, installs, applies the Prisma schema (stops if a change would lose data), builds and restarts `flakit.service`. The video site goes live with the pull, as Apache serves `site/` from the checkout.

## Switching to Stripe (test mode)
Set `PAYMENT_PROVIDER_MAINSTREAM=stripe`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` in the hosting settings, and point a Stripe webhook at `/api/webhooks/stripe` with events:
`checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.deleted, charge.refunded, charge.dispute.created, account.updated`.
A creator needs `stripeAccountId` set (Connect Express) for the split; without it the sale lands in the platform account.

## Defaults that are guesses
Platform fee 10% (`PLATFORM_FEE_BPS=1000`); high-risk earnings held 30 days (`HOLD_DAYS_HIGHRISK`); USD only.
