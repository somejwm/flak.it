# flak.it creator pages

Creator landing pages at `flak.it/<handle>` that sell one-time deals and subscriptions.

## What works now
- Creator pages (`/thebench`, `/signalloss` from demo seed data), mobile-first, `?offer=<slug>` picks the featured deal, UTM tags recorded on page views and orders.
- Provider-agnostic payment layer (`src/lib/payments`): two slots, **mainstream** (Stripe or mock) and **highRisk** (Authorize.net stub or mock). Offers tagged `HEALTH` always go to the high-risk slot; Stripe is refused there.
- Stripe adapter: Checkout in payment and subscription mode, Connect destination charges with the platform fee, refunds with transfer reversal, webhook translation.
- flak.it's own ledger (`src/lib/ledger.ts`): orders, subscriptions, creator balances, hold periods, refunds, disputes; webhook events applied once.
- Mock provider with a local test checkout, so the whole flow runs with no keys.

- Creator sign-in by emailed link (no passwords), claim a handle, and a dashboard at `/dashboard`: sales totals, sales by UTM source, recent orders, deal editor (one-time or subscription, standard or health category), profile and links, payout setup.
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

## Switching to Stripe (test mode)
Set `PAYMENT_PROVIDER_MAINSTREAM=stripe`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` in the hosting settings, and point a Stripe webhook at `/api/webhooks/stripe` with events:
`checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.deleted, charge.refunded, charge.dispute.created, account.updated`.
A creator needs `stripeAccountId` set (Connect Express) for the split; without it the sale lands in the platform account.

## Defaults that are guesses
Platform fee 10% (`PLATFORM_FEE_BPS=1000`); high-risk earnings held 30 days (`HOLD_DAYS_HIGHRISK`); USD only.
