# VAYRO — online store

The VAYRO website: shop, drops, accounts, checkout (Paymob for Egypt, Stripe for the USA), and an admin area. It works in English and Arabic (with full right-to-left layout).

The site runs **right away with no keys**. You'll see the sample catalogue, and checkout shows a polite "not switched on yet" message. Each service you connect switches on a real feature, so you can go step by step.

| You connect…  | …and this starts working |
| ------------- | ------------------------ |
| Supabase      | Real products & stock, accounts, Google login, wishlists, orders, newsletter, admin |
| Paymob        | Card payments in EGP + cash on delivery (Egypt) |
| Stripe        | Card payments in USD (USA) |
| Resend        | Order confirmation emails + contact form emails |
| Instagram     | Your real posts in the homepage community grid (optional) |

> Lines marked `TODO(owner)` in the code are things only you can decide: prices, policies, dates and so on. Search the project for `TODO(owner)` to see them all.

---

## 1. Run it on your computer

1. Install **Node.js 20.9 or newer** from <https://nodejs.org> (choose "LTS").
2. Open a terminal in this folder and run:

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

5. Open <http://localhost:3000>. You'll see the entry screen (language + region), then the store.

**Never share `.env.local` or upload it anywhere.** It holds your secret keys. Git already ignores it.

Useful commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site locally with live reload |
| `npm run check` | Lint + type check + production build (run before every deploy) |
| `npm run seed:sql` | Rebuilds `supabase/seed.sql` after you edit `data/products.ts` |
| `npm run images:crop` | Re-cuts product photos from the reference boards in `public/brand/` |

---

## 2. Supabase (database, accounts, orders)

1. Go to <https://supabase.com>, sign up, and click **New project**. Pick the region closest to Egypt (e.g. Frankfurt). Save the database password somewhere safe.
2. When the project is ready, open **SQL Editor → New query**. Paste in everything from `supabase/schema.sql` and click **Run**.
3. Make a new query again. Paste in everything from `supabase/seed.sql` and click **Run**. This loads the 14 sample products, the collections and the drops.
4. Open **Project Settings → API** (it may be called **API Keys**) and copy these three values into `.env.local`:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY` (**secret, server only**)
5. Open **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` for now. Change it to your real domain when you go live.
   - **Redirect URLs:** add `http://localhost:3000/auth/callback`, and later `https://YOUR-DOMAIN/auth/callback`.
6. Optional, for Google login: go to **Authentication → Providers → Google** and switch it on. Supabase shows a step-by-step guide for creating the Google client ID. The redirect URL Google needs is the one Supabase shows on that page.
7. Restart `npm run dev`. The grey "Preview mode" bar disappears: you're now on the real database.

### Make yourself an admin

1. On the site, click the person icon and **create an account** with your email.
2. In Supabase **SQL Editor**, run this with your own email:

   ```sql
   update profiles set is_admin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

3. Go to <http://localhost:3000/en/admin>. From there you can:
   - edit products, photos, prices in each currency, and stock per size
   - set drop dates
   - manage orders and update their status

   The admin area is in English only.

---

## 3. Paymob (Egypt — EGP cards + cash on delivery)

Cash on delivery works as soon as Supabase is connected. Cards need Paymob:

1. Create a merchant account at <https://accept.paymob.com> and stay in **Test mode** while you set up.
2. In the dashboard under **Settings / Developers**, copy these into `.env.local`:
   - Secret key → `PAYMOB_SECRET_KEY`
   - Public key → `PAYMOB_PUBLIC_KEY`
   - HMAC secret → `PAYMOB_HMAC_SECRET`
3. Under **Payment Integrations**, find your **card** integration (test) and copy its number (the integration ID) → `PAYMOB_CARD_INTEGRATION_ID`.
4. Set the integration's **Transaction processed callback** to:
   `https://YOUR-DOMAIN/api/webhooks/paymob`
   This is how the site learns that a payment succeeded. Paymob can't reach `localhost`, so test this part after deploying (step 7), or with a tunnel such as `cloudflared tunnel`.
5. Place a test order with Paymob's test card. Check that:
   - the order shows as **Paid** in `/admin/orders`
   - the confirmation page updates by itself.

   If either doesn't happen, check the callback URL from step 4.
6. When you're ready to go live, swap all the test values for your **live** keys and live integration ID.

`PAYMOB_API_BASE` stays `https://accept.paymob.com` unless Paymob gives you a different regional address.

## 4. Stripe (USA — USD cards)

1. Sign up at <https://stripe.com>. Keep **Test mode** on (the toggle at the top of the dashboard).
2. Go to **Developers → API keys** and copy the **Secret key** (`sk_test_…`) → `STRIPE_SECRET_KEY`.
3. Go to **Developers → Webhooks → Add endpoint**:
   - URL: `https://YOUR-DOMAIN/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
   - Copy the **Signing secret** (`whsec_…`) → `STRIPE_WEBHOOK_SECRET`
4. To test on your computer, the Stripe CLI can forward webhooks:

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

   It prints a temporary `whsec_…` to use while you test locally.
5. Pay with the test card `4242 4242 4242 4242`, any future date and any CVC.
6. To go live, switch to live keys and create a live webhook the same way.

## 5. Resend (emails)

1. Sign up at <https://resend.com>. Under **Domains**, add your domain and add the DNS records it shows you wherever your domain is managed (Cloudflare, for example). Wait until it says **Verified**.
2. Under **API Keys**, create a key → `RESEND_API_KEY`.
3. Set `RESEND_FROM_EMAIL` to something like `VAYRO <orders@your-domain.com>`, using the domain you verified.
4. Set `CONTACT_TO_EMAIL` to the inbox where contact-form messages should arrive.

Without Resend the site still works. It just won't send emails, and contact messages are still saved in Supabase (`contact_messages` table).

## 6. Photos

The sample photos were cut from your reference boards. To use real product photos:

- **Easiest:** in `/admin/products`, open a product and upload new front, back and detail photos.
- **Or in the code:** replace the files in `public/products/<product-slug>/` (`front.jpg`, `back.jpg`, `detail-1.jpg`, …), keeping the same names.
  - Square-ish portrait photos work best: about 1200×1500 px, on a plain studio background.
  - Homepage images live in `public/editorial/`.
- **Hero video:** put an `.mp4` in `public/editorial/` and set `heroVideo` in `src/lib/site.ts` (for example `"/editorial/hero.mp4"`). The photo stays as the fallback.

## 7. Put it online

Before deploying, run `npm run check`. It must finish with no errors.

### Option A — Vercel (simplest)

1. Push this project to GitHub.
2. Go to <https://vercel.com> → **Add New → Project** → pick the repository → **Deploy**.
3. In **Settings → Environment Variables**, add every line from your `.env.local`. Set `NEXT_PUBLIC_SITE_URL` to your real address, e.g. `https://vayro.com`.
4. Click **Redeploy** so the variables take effect.

### Option B — Cloudflare Workers

The project is already set up for Cloudflare: see `wrangler.jsonc` and `open-next.config.ts`.

1. Create a free account at <https://dash.cloudflare.com>.
2. **From your computer:**

   ```bash
   npx wrangler login
   ```

   ```bash
   npm run cf:deploy
   ```

3. **Or from GitHub (deploys every time you push):** go to **Workers & Pages → Create → Import a repository** and pick this repo. Use these settings:
   - Project name: `vary` (must match `"name"` in `wrangler.jsonc`)
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
4. In the Worker's **Settings → Variables and Secrets**, add every line from `.env.local`. Add the secret ones as **Secret**. Add the `NEXT_PUBLIC_…` ones as **build** variables too, because they're baked in when the site is built.
5. Product images are resized by Cloudflare Images, which has a free monthly allowance.

### Connect your domain

- **Vercel:** go to **Settings → Domains → Add**, type your domain, and follow the DNS instructions it shows.
- **Cloudflare:** add the domain to Cloudflare, then go to **Worker → Settings → Domains & Routes → Add → Custom domain**.

After the domain works, update these:

1. `NEXT_PUBLIC_SITE_URL` (then redeploy)
2. Supabase **Site URL** + **Redirect URLs**
3. The Paymob callback and the Stripe webhook URLs

---

## Where things live

| What | Where |
| --- | --- |
| Product sample data | `data/products.ts` (then `npm run seed:sql`) |
| Database tables & security | `supabase/schema.sql` |
| All website text (EN / AR) | `messages/en.json`, `messages/ar.json` |
| Story, FAQ, shipping, privacy, terms | `src/content/pages.ts` |
| Regions, currencies, shipping rates, governorates | `src/lib/regions.ts` |
| Size chart | `src/lib/size-guide.ts` |
| Contact details, socials, hero image/video | `src/lib/site.ts`, `.env.local` |
| Brand colours & fonts | `src/app/globals.css`, `src/fonts.ts` |
| Payment providers (swap or add one) | `src/lib/payments/` |

**Adding a new region later** (e.g. Saudi Arabia / SAR):

1. Add it to `REGIONS` in `src/lib/regions.ts`.
2. Add the currency to the `Currency` type in `src/lib/types.ts`.
3. Give each product a price in the new currency.
4. Choose which payment provider handles it in `src/lib/payments/index.ts`.

## Honest notes

- The **stock numbers** you see are real, both in the sample data and in Supabase:
  - "Only 3 left" appears only when 5 or fewer are left.
  - Edition numbers like "12 of 150" come from actual orders.
  - Countdowns count to the real date you set, and they never reset.
- **Members** (anyone who ticks "early access" in their account) can buy a drop 24 hours before everyone else. You can change the number of hours per drop in `/admin/drops`.
- Test both payment providers fully in **test mode** before switching to live keys, especially the Paymob callback.
