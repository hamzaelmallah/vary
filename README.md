# VAYRO — online store

The VAYRO website: shop, limited drops, accounts, reviews, checkout (Paymob for Egypt, Stripe for the USA) and an admin area. English and Arabic, with full right-to-left layout.

**Deploying it for the first time? Read [DEPLOY.md](DEPLOY.md) instead.** It is a numbered, click-by-click guide. This file explains how the project works and how to change it.

The site runs **right away with no keys**: you see the sample catalogue, and checkout shows a polite "not switched on yet" message. Each service you connect switches on a real feature, so you can go step by step.

| You connect… | …and this starts working |
| --- | --- |
| Supabase | Real products & stock, accounts, Google sign-in, wishlists, orders, reviews, contact form, drop alerts, admin |
| Paymob | Card payments in EGP + cash on delivery (Egypt) |
| Stripe | Card payments in USD (USA) |
| Resend | Order confirmation emails + an alert when someone uses the contact form |
| Instagram | Your real posts in the home-page community grid (optional) |

> Lines marked `TODO(owner)` in the code are decisions only you can make: prices, policies, delivery times, dates. Search the project for `TODO(owner)` to see them all.

---

## How it is built

- **Vite + React 19 + React Router** — a normal website, not a server application.
- `npm run build` writes a folder called **`dist`**: plain HTML files, one per page per language, plus the JavaScript that makes them interactive. Google and WhatsApp previews see the real text immediately.
- **Cloudflare Pages** serves `dist`. The few things that need a server (checkout, payment webhooks, the `/` language redirect) live in **`/functions`** as Cloudflare Pages Functions.
- **Supabase** holds the database, accounts and product photos.
- There is **no other hosting, database or paid service**.

---

## 1. Run it on your computer

1. Install **Node.js 22.12 or newer** from <https://nodejs.org> (choose "LTS"). Wrangler, which serves the site the way Cloudflare does, needs that version.
2. Open a terminal in this folder and install everything once:

   ```bash
   npm install
   ```

3. Make your private settings file by copying the example:

   ```bash
   cp .env.example .env.local
   ```

   (On Windows: copy `.env.example` and rename the copy to `.env.local`.)
4. Start the site:

   ```bash
   npm run dev
   ```

5. Open <http://localhost:5173>. You'll see the entry screen (language + region), then the store.

**Never share `.env.local` or upload it anywhere.** It holds your secret keys, and git is already set to ignore it.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site locally with live reload |
| `npm run build` | Builds the real site into `dist` |
| `npm run preview` | Builds, then runs it exactly as Cloudflare will, with the `/functions` code |
| `npm run check` | Lint + types + translations + database tests + build. Run before every deploy |
| `npm run test:db` | 42 tests that run `supabase/schema.sql` in a real Postgres and try to break its security rules |
| `npm run test:i18n` | Fails if the code uses a translation key that English or Arabic is missing |
| `npm run test:e2e` | Builds the site, then drives it in a real browser (phone + desktop): 30 tests |
| `npm run seed:sql` | Rebuilds `supabase/seed.sql` after you edit `data/products.ts` |
| `npm run images:crop` | Re-cuts product photos from the reference boards in `public/brand/` |

---

## 2. Supabase (database, accounts, orders)

Full click-by-click steps are in [DEPLOY.md](DEPLOY.md), step 2. In short:

1. Create a project at <https://supabase.com> (choose the region closest to Egypt, e.g. Frankfurt).
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.
3. New query → paste all of `supabase/seed.sql` → **Run**. This loads the sample catalogue.
4. **Project Settings → API Keys**: copy the Project URL into `VITE_SUPABASE_URL` and the **anon / publishable** key into `VITE_SUPABASE_ANON_KEY` in `.env.local`. The **service_role / secret** key goes in `SUPABASE_SERVICE_ROLE_KEY` and must never appear in a `VITE_…` name, in the browser, or in git.
5. **Authentication → URL Configuration**: Site URL `http://localhost:5173`, and add `http://localhost:5173/en/auth/callback` to Redirect URLs.
6. Restart `npm run dev`. The grey "sample data" bar disappears: you are on the real database.

### Make yourself an admin

1. On the site, create an account with your email.
2. In Supabase **SQL Editor**, run this with your own email:

   ```sql
   update profiles set is_admin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

3. Open `/en/admin`. From there you can edit products, photos, prices per currency and stock per size; set drop dates; manage orders; read contact messages, drop-alert sign-ups and waitlists (with CSV download); and approve or reject reviews.

   The admin area is in English only.

---

## 3. Payments, emails, photos

- **Paymob (Egypt):** test mode first. Copy the secret key, public key, HMAC secret and card integration ID into `.env.local`, and set the integration's *Transaction processed callback* to `https://YOUR-SITE/api/webhooks/paymob`. Cash on delivery works without Paymob.
- **Stripe (USA):** test mode first. `STRIPE_SECRET_KEY` plus a webhook to `https://YOUR-SITE/api/webhooks/stripe` for the `checkout.session.*` events → `STRIPE_WEBHOOK_SECRET`.
- **Resend (emails):** verify a domain, create an API key, set `RESEND_FROM_EMAIL` and `CONTACT_TO_EMAIL`. Without it the site still works; contact messages are still saved in Supabase and shown in Admin → Inbox.
- **Paymob wallets and installments (optional):** if Paymob gives you a mobile-wallet or valU / installments integration, put its id in `PAYMOB_EXTRA_INTEGRATION_IDS` (comma-separated) and set `VITE_PAYMOB_WALLETS=1`. They then appear on the same Paymob payment page.
- **Scheduled jobs:** drop, back-in-stock, shipped, bag-reminder and review-request emails, plus releasing stock from unpaid card orders, run from `functions/api/cron.ts` every 15 minutes via `.github/workflows/cron.yml`. Set `CRON_SECRET` in Cloudflare and `CRON_SECRET` + `SITE_URL` in GitHub Actions secrets (DEPLOY.md, step 5b).
- **Promo codes:** create them in `/admin/promos` (percent off, amount off, or free delivery; optional minimum, dates and use limit). The server re-checks every code at checkout.
- **Shop statistics:** `/admin` shows the last 30 days: visitors, product views, add-to-carts, checkouts and orders, the most viewed pieces and where visitors came from. No cookies. Add `?utm_source=instagram` (or tiktok…) to links you post to see which works. For page-level traffic too, turn on Cloudflare Web Analytics for the Pages project (the security headers already allow it).
- **Photos:** upload them in `/admin/products` (they are resized in the browser and stored in Supabase), or replace the files in `public/products/<product-slug>/`. Portrait photos of about 1200×1500 px on a plain background work best. The current sample photos are low-resolution crops from your reference boards — replace them before launch.

---

## Tests

`npm run check` runs everything, and GitHub Actions runs the same checks on every push (`.github/workflows/check.yml`). A red tick there means the live site is about to break, because Cloudflare builds from the same branch.

- `supabase/tests/` runs your real `schema.sql` inside an in-memory Postgres and then *attacks* it: anonymous inserts, writing someone else's review, approving your own review, reading another customer's order, overselling stock, spam floods, plus promo codes, saved bags, order tracking, shop statistics and expiring card orders, and a check that `supabase/migrations/` applies cleanly to an older database. If you change `schema.sql`, run them.
- `scripts/check-i18n.mjs` catches a missing translation before a customer sees a raw key like `product.addToCart` on the Arabic site.
- `tests/` drives the built site in a real browser, served exactly as Cloudflare serves it, on a phone and a desktop. `shop.spec.ts` walks the path that earns money: browse, search, add to cart, reach checkout. `regressions.spec.ts` holds one test per bug that reached the site once — the sticky mobile bar, the endless loading spinners, the Egyptian price shown to US visitors, the delivery estimate on unreleased pieces, sideways scrolling in Arabic. Each was checked by reintroducing the bug and watching the test fail.

## Where things live

| What | Where |
| --- | --- |
| Product sample data | `data/products.ts` (then `npm run seed:sql`) |
| Database tables, security rules and functions | `supabase/schema.sql` (fresh setup); `supabase/migrations/` (updates for an existing database) |
| Scheduled jobs and the emails they send | `functions/api/cron.ts`, `functions/_lib/email.ts` |
| All website text (EN / AR) | `src/i18n/messages/en.json`, `…/ar.json` |
| Story, FAQ, shipping, privacy, terms | `src/content/pages.ts` |
| Regions, currencies, shipping rates, delivery times | `src/lib/regions.ts` |
| Size chart and the Fit Finder maths | `src/lib/size-guide.ts`, `src/lib/fit.ts` |
| Contact details, socials, hero image/video | `src/lib/site.ts`, `.env.local` |
| Brand colours, fonts and spacing | `src/styles/tokens.css`, `BRAND.md` |
| Payment providers (swap or add one) | `functions/_lib/payments/` |
| Pages | `src/pages/` |
| Security headers and redirects | `public/_headers`, `public/_redirects` |

**Adding a region later** (e.g. Saudi Arabia / SAR):

1. Add it to `REGIONS` in `src/lib/regions.ts` (including its delivery times).
2. Add the currency to the `Currency` type in `src/lib/types.ts`.
3. Give every product a price in the new currency.
4. Choose which payment provider handles it in `functions/_lib/payments/index.ts`.

---

## Honest notes

- **Stock and edition numbers are real.** "Only 3 left" appears when 5 or fewer remain; "12 of 150" counts actual orders; countdowns run to the date you set and never reset.
- **Reviews are real and moderated.** Only signed-in customers can write one, one per product. "Verified buyer" is awarded automatically when that customer has a paid order containing that product. Nothing appears on the site until you approve it in Admin → Inbox → Reviews.
- **The Fit Finder is an estimate**, not a promise: it matches height and weight to the size chart in `src/lib/size-guide.ts`. Check it against real customers and adjust `src/lib/fit.ts` if it runs big or small.
- **Delivery dates are guesses** until you confirm them with your courier — see `deliveryDays` in `src/lib/regions.ts`.
- **Drop alerts are not sent automatically.** Sign-ups are saved and listed in Admin → Inbox with a CSV download; sending the message is still your job.
- Test both payment providers fully in test mode before switching to live keys, especially the Paymob callback.
- `src/content/pages.ts` holds sample wording for Privacy, Terms and Shipping & Returns. Those pages show a visible "template" notice to visitors until you replace the text and remove `template: true`.
