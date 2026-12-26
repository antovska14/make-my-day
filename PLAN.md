# Make My Day: price tracker

## Goal

A web app for the family. Each person pastes product links from online stores. Once a day, at the same time for everyone, the app checks the price of every tracked product and sends a web push and an email to each person whose product changed price, up or down. An item is tracked until its owner removes it.

## Decisions

| Topic | Decision |
|---|---|
| Users | Family members. Each person has their own list. |
| Signup | Invite only. The admin creates an invite link on the Family page and sends it, for example on Viber. From phase 4 the app emails it too. |
| Login | Email and password, hashed with scrypt. Password reset with a link the admin creates on the Family page; by email from phase 4. |
| Check time | One daily check for everyone at 09:00 Europe/Sofia. Changing it means editing the schedule in `vercel.json` and redeploying. |
| Notify when | The price differs from the last successful check, up or down. |
| Notify how | Web push to every device the person enabled, plus one summary email per daily check. |
| Failed checks | The person is told once after 3 failed checks in a row for an item. |
| Price history | Every check is stored and shown as a chart per item. |
| Language | English. |
| Hosting | Vercel, Hobby plan, at `https://make-my-day-sim.vercel.app` (free Vercel address, no own domain). Region `fra1` (Frankfurt). |
| Email sender | A Gmail account made for the app. |
| First store | technopolis.bg. More stores are added as we test them. |

## Stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js (App Router) + TypeScript | First-class on Vercel; UI and server code in one project |
| UI | Tailwind CSS + shadcn/ui, installable as a PWA | Mobile-friendly; iPhone web push needs the app on the home screen |
| Database | Postgres on Neon (Vercel Marketplace, free tier) + Drizzle ORM | Relational data, typed queries |
| Auth | Better Auth, email + password | Built-in hashing, DB sessions, password reset, invite flow |
| Price reading | `fetch` + a small built-in JSON-LD and Open Graph reader; parse5 when per-store selectors are needed | Plain HTML is enough for stores that publish product data. Not cheerio: its current release depends on parser versions with open security advisories |
| Scheduling | Vercel Schedules, one daily schedule | Runs in a set timezone, so 09:00 stays 09:00 across daylight saving |
| Push | Web Push (VAPID) with the `web-push` library + a service worker | Free, standard, works on Android, desktop and iPhone |
| Email | Gmail SMTP with an app password, sent with Nodemailer | No domain needed; summaries, invites, password resets |
| Charts | Recharts (shadcn charts) | Price history |
| Tests | Vitest (price reader against saved store pages) + Playwright (end to end) | Saved pages catch store layout changes |

Every service runs on its free tier.

## How it works

### Adding an item

1. The person pastes a link. The app cleans it up first: it adds `https://` when the scheme is missing and drops the `#` part and tracking parameters (`utm_*`, `fbclid`, `gclid` and similar), so the same product is stored once.
2. The server loads the page right away, following redirects, and reads the title, image, price, currency and stock status.
3. The app shows a preview to confirm. If the page can't be opened or has no price, it says so and saves nothing. A link that is already on the person's list, directly or through a redirect, is turned down.
4. The reading is saved to the product and its history. On confirm, the person's tracked item is created with that price as the starting price.

If two people track the same link, the product is stored once and each person has their own tracked item pointing to it.

### Daily check

1. A Vercel schedule starts the job once a day at 09:00 Europe/Sofia.
2. The job records today's run. If today already has a finished run (a repeated delivery), it stops, so nobody is notified twice.
3. Every product tracked by anyone is loaded once and its price read.
4. Every check is saved to the price history, whether it succeeded or failed.
5. Each price is compared with the price from the previous daily check, so a reading taken in between, when someone looks up the same link, does not hide a change. Any difference is a change.
6. Each person gets one push per changed item they track and one summary email listing all their changes.
7. The run is marked finished.

At family scale (tens of items) one run finishes well within Vercel's function time limit. If the list grows past that, products are split into batches with Vercel Queues.

### Removing an item

Removing deletes that person's tracked item. The product and its history stay while anyone tracks it. The daily check deletes products that nobody tracks and that weren't read in the last day, which also covers previews that were never added.

## Data model

Prices are stored as integer cents with a currency code.

| Table | Key columns |
|---|---|
| Better Auth tables | user, session, account, verification (managed by Better Auth) |
| user (extra columns) | role (admin or user, from the Better Auth admin plugin), email_enabled (phase 4) |
| check_run (phase 3) | run_date (unique), started_at, finished_at, products_checked, failures |
| invite | email, role, token_hash (only the hash of the link token is stored), invited_by_id, expires_at, accepted_at, revoked_at |
| product | url (cleaned up, unique), store, title, image_url, currency, last_price_cents, last_availability (in_stock, out_of_stock or unknown), last_checked_at, last_success_at, consecutive_failures |
| tracked_item | user_id, product_id, price_at_add_cents, added_at, failure_notified_at; unique (user_id, product_id) |
| price_check | product_id, checked_at, ok, price_cents, currency, availability, error |
| push_subscription (phase 4) | user_id, endpoint (unique), p256dh, auth, user_agent, created_at |

## Price reading

Tried in order, stopping at the first that finds a price:

1. schema.org `Product` JSON-LD: `offers.price`, `offers.priceCurrency`, `offers.availability`. Handles `Offer`, `AggregateOffer`, arrays and `@graph`.
2. Open Graph meta tags: `og:title`, `og:image`, `product:price:amount` or `og:price:amount`, and the matching currency and availability tags.
3. Store-specific CSS selectors, kept in a per-domain config, added only for a store that needs them.

Fetching is polite: a browser-like user agent and a 15 second timeout. The daily check also reads one product at a time per store, with a short pause between requests.

Fetching is also guarded, because the server loads any link a person pastes:

- Only `http` and `https` links without a username or password are read.
- The host of the link and of every redirect must resolve to a public address. Private, loopback, link-local and other reserved ranges, IPv4 and IPv6, are refused.
- At most 5 redirects, and only to `http` or `https`.
- Only HTML pages, and at most 5 MB.

Each supported store has a saved copy of a product page in the test fixtures, and Vitest checks that the reader still gets the right price from it.

**Technopolis, checked 2026-12-26 from Vercel (`fra1`):** HTTP 200 in 845 ms, served through Cloudflare. The server-rendered HTML contains a schema.org `Product` with `price` 399.00, `priceCurrency` EUR and `availability` InStock, and the reader got all of it.

## Scheduling on Vercel

- Vercel Cron Jobs are not used: they run in UTC only, so a fixed UTC time drifts by an hour with daylight saving, and on Hobby they start any time within the hour.
- Vercel Schedules (beta, all plans) is used instead: one static schedule in `vercel.json`, cron `0 9 * * *` with timezone `Europe/Sofia`, and a private function target, so the job has no public URL.
- About 30 runs a month, far under the Hobby limit of 5,000.
- Hobby always applies a 15 minute jitter, so the 09:00 check starts between 09:00 and about 09:15.
- To change the time: edit the cron expression in `vercel.json` and redeploy.
- Fallback if Schedules changes during beta: a free external cron service calling a route protected by a secret.

## Notifications

### Web push

- VAPID keys, a service worker, and the `web-push` library on the server.
- Each person enables push per device in settings; the browser asks for permission there.
- iPhone needs iOS 16.4 or later and the app added to the home screen.
- Subscriptions the push service reports as gone (404 or 410) are deleted.
- Example: `ROBOROCK QR 798: 399.00 € → 349.00 € (-12.5%)`. Tapping opens the item.

### Email

- Sent from a Gmail account made for the app, through Gmail SMTP with Nodemailer.
- The Gmail address and its app password live only in Vercel environment variables (`GMAIL_USER`, `GMAIL_APP_PASSWORD`), never in the code.
- One summary per person per daily check, only when something changed or an item started failing.
- Also used for invites and password resets.
- Can be turned off per person in settings.

## Screens

- **Login**, **accept invite** (set name and password), **forgot and reset password**
- **My items:** add-link box at the top; for each item the image, title, store, current price, change since added, change since last check, last checked time and a small trend line; remove
- **Item detail:** history chart, list of checks, link to the store, check now, remove
- **Settings:** push on this device (enable and send a test), email on or off
- **Family (admin only):** invite family members, cancel open invites, list members, create password reset links, see the last daily run (when it ran, products checked, failures)

## Build phases

0. **Spike (done 2026-12-26):** `/api/spike/technopolis` loads the Technopolis link from Vercel and reads the price. Technopolis does not block Vercel. The route is removed once the daily check exists (phase 3).
1. **Setup (done 2026-12-26):** Neon + Drizzle with migrations, Better Auth with email and password, invite-only signup, Family page with invites and reset links, a matching 404 page. Playwright tests for invites, login, logout and password reset on desktop and mobile Chrome.
2. **Items (done 2026-12-26):** link clean-up, guarded page fetching, JSON-LD and Open Graph reading; add with preview, list, remove. Playwright tests run against a fake store (`e2e/store/server.mjs`) on desktop and mobile Chrome.
3. **Daily check:** the scheduled job, price history, change detection, failure counting, check now, deleting products nobody tracks. The e2e tests change prices through the fake store's `POST /prices`.
4. **Notifications:** PWA manifest, service worker, push subscriptions, summary email, invite and reset emails.
5. **Polish:** history chart, settings, end-to-end tests of the whole flow (add an item, simulate a price change, check that the push and email go out).

## Local development

| Command | What it does |
|---|---|
| `npm run db:local` | Starts a local Postgres-compatible database (PGlite) on port 54322, saved in `.data/`. |
| `npm run db:migrate` | Applies the migrations in `drizzle/` to `DATABASE_URL`. |
| `npm run db:generate` | Writes a new migration after a schema change. |
| `npm run invite:admin -- <email>` | Prints an admin invite link for `<email>`. |
| `npm run test:e2e` | Builds the app and runs the Playwright tests against a fresh in-memory database and a fake store. |

Copy `.env.example` to `.env.local` and fill in `BETTER_AUTH_SECRET` before `npm run dev`.

The app refuses links to local addresses. To try it with the fake store (`node e2e/store/server.mjs`, links like `http://127.0.0.1:3101/products/kettle`), start it with `ALLOW_PRIVATE_PRODUCT_HOSTS=true`. Never set that in Vercel.

## Deploying

- Production needs `DATABASE_URL` (added by the Neon integration), `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL=https://make-my-day-sim.vercel.app`.
- The Vercel build runs the migrations first (`vercel.json`), over Neon's direct connection, so a schema change goes live with the deploy that ships it.
- The Neon variables are connected to Preview too. Preview deploys skip the migrations, but they still read and write the production data, so deploys go out with `npx vercel deploy --prod` only.
- `vercel env pull` writes a placeholder for variables stored as secrets, including the Neon ones. To create an admin invite against production, copy the database's connection string from the Neon console and paste it at the hidden prompt of:
  `read -rs "DATABASE_URL?Neon connection string: " && echo && DATABASE_URL="$DATABASE_URL" BETTER_AUTH_URL=https://make-my-day-sim.vercel.app node --import tsx scripts/create-admin-invite.ts <email>; unset DATABASE_URL`

## Open items

- **Vercel Schedules:** still beta, limits may change.

## Risks

- A store changes its page layout: caught by the failure count and notification, fixed by updating the reader and its fixture.
- A store blocks requests from data center IPs: found per store when it is added.
- iPhone push only works after adding the app to the home screen: the settings page explains this.
- Emails from a new Gmail account can land in spam at first: each family member marks the first one as "not spam".
