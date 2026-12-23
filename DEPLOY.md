# Put VAYRO online — step by step

For someone who has never deployed a website. Follow the steps in order. Nothing here costs money: GitHub, Supabase and Cloudflare Pages all have free plans that are enough to start.

You will need about **45 minutes**, and:

- a GitHub account — <https://github.com>
- a Supabase account — <https://supabase.com>
- a Cloudflare account — <https://dash.cloudflare.com>

At the end you will have a live address like `https://vayro.pages.dev`.

---

## Step 1 — Put the code on GitHub

1. Open a terminal in this project folder.
2. **Check that your secret file is not going to be uploaded.** Run:

   ```bash
   git status --short
   ```

   You must **not** see `.env.local` or `.env` in the list. If you do, stop and tell me: something is wrong with `.gitignore`. (Normally git ignores them already.)
3. If this folder is not a git repository yet:

   ```bash
   git init -b main
   ```

4. Save everything into git:

   ```bash
   git add -A
   ```

   ```bash
   git commit -m "VAYRO store"
   ```

5. On <https://github.com>, click **+ → New repository**. Name it `vayro`. Choose **Private**. Do **not** tick "Add a README". Click **Create repository**.
6. GitHub now shows a page with commands. Use the two that start with `git remote add` and `git push`, for example:

   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/vayro.git
   ```

   ```bash
   git push -u origin main
   ```

7. Refresh the GitHub page. You should see the files. **Click through the file list and confirm there is no `.env.local` and no `.env`.** If one is there, delete it from GitHub, then tell me before continuing: the keys inside it must be replaced.

---

## Step 2 — Supabase (database and accounts)

1. Go to <https://supabase.com> → **Start your project** → sign in with GitHub.
2. Click **New project**.
   - Name: `vayro`
   - Database password: click **Generate**, then **save it in your password manager**. You will rarely need it, but it cannot be recovered.
   - Region: **Frankfurt (eu-central-1)** — the closest to Egypt.
   - Click **Create new project** and wait about two minutes.
3. In the left menu click **SQL Editor** → **New query**.
4. Open the file `supabase/schema.sql` from this project, copy **everything**, paste it into the editor, and click **Run**. It should say *Success*. This creates every table and switches on the security rules.
5. Click **New query** again. Open `supabase/seed.sql`, copy everything, paste, **Run**. This loads the 14 sample products, the collections and the two drops.
6. Left menu → **Storage** → check that a bucket named `product-images` exists (the schema creates it). If it does not, click **New bucket**, name it exactly `product-images`, and tick **Public bucket**.
7. Left menu → **Project Settings** (the gear) → **API Keys**. Keep this tab open; you need two values in the next step:
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **anon / publishable key** — a long string. This one is safe in a browser.

   There is also a **service_role / secret** key on that page. **Never put it in this website's settings, in the code, or on GitHub.** It is only needed later if you connect Paymob or Stripe, and then only as a Cloudflare *Secret*.

---

## Step 3 — Cloudflare Pages (the website itself)

1. Go to <https://dash.cloudflare.com> and sign in.
2. Left menu → **Workers & Pages** → **Create** → the **Pages** tab → **Connect to Git**.
3. Click **Connect GitHub**, allow Cloudflare to see your `vayro` repository, then select it and click **Begin setup**.
4. Fill in the build settings **exactly**:

   | Field | Value |
   | --- | --- |
   | Project name | `vayro` |
   | Production branch | `main` |
   | Framework preset | **None** |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

5. Open **Environment variables (advanced)** and add these two, both as type **Plaintext**:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | the Project URL from step 2.7 |
   | `VITE_SUPABASE_ANON_KEY` | the anon / publishable key from step 2.7 |

   These two are *meant* to be in the browser; the database security rules decide what they are allowed to do. Add nothing else here for now.
6. Click **Save and Deploy**. The build takes 2–4 minutes. When it finishes you get an address like `https://vayro.pages.dev`. **Copy it.**

> **If the build fails:** open the log and read the last red lines. The two usual causes are an empty repository (go back to step 1.6) and a typo in the build command. Fix it, then click **Retry deployment**.

---

## Step 4 — Tell Supabase your new address

Sign-in will not work until you do this.

1. Supabase → **Authentication** → **URL Configuration**.
2. **Site URL**: `https://vayro.pages.dev` (your address from step 3.6, no slash at the end).
3. **Redirect URLs** → **Add URL**, one at a time:
   - `https://vayro.pages.dev/en/auth/callback`
   - `https://vayro.pages.dev/ar/auth/callback`
   - `https://vayro.pages.dev/en/reset-password`
   - `https://vayro.pages.dev/ar/reset-password`
   - `http://localhost:5173/en/auth/callback` (so sign-in still works on your own computer)
4. Click **Save**.

---

## Step 5 — Test it

Open your `.pages.dev` address on your **phone** and check:

1. The site loads straight away, with a small bar at the bottom saying which language and region it picked. Tap **Looks good** or **Change**.
2. **Shop** shows the products with prices. Open one.
3. On the product page: **Find my size** gives you a size, and the delivery box shows dates for your governorate.
4. Add something to the cart; the bag number goes up.
5. **Create an account** with your real email, confirm the email, and sign in. If this fails, step 4 is wrong.
6. Make yourself the admin: Supabase → **SQL Editor** → **New query** → paste this with **your** email and click **Run**:

   ```sql
   update profiles set is_admin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

7. Sign out and in again, then open `https://vayro.pages.dev/en/admin`. You should see the admin area: products, orders, drops and inbox.
8. Send yourself a message through the **Contact** page, then check **Admin → Inbox → Messages**.

Checkout will say it is not switched on until you connect Paymob or Stripe (see README.md, section 3). Cash on delivery starts working as soon as Paymob is configured.

---

## Step 5b — Switch on the emails and scheduled jobs (recommended)

The store sends these by itself once Resend is set up (README.md, section 3) and a small scheduled job runs every 15 minutes:

- "It's live" to everyone on a drop's waitlist and the drop-alert list, and "your early access is open" to members
- "Back in stock" for the size someone asked about
- "Your order is on its way" when you mark an order **shipped** (with the tracking number you type in admin)
- One "you left something in your bag" reminder, 1–48 hours after someone stops at checkout
- "How did it fit?" three days after an order is marked **delivered**
- Card orders nobody paid for within 90 minutes are cancelled and their stock goes back on sale

To turn the job on:

1. Make up a long random password (for example from a password manager). This is your `CRON_SECRET`.
2. Cloudflare → **Workers & Pages → vayro → Settings → Variables and Secrets** → add `CRON_SECRET` as type **Secret** with that value. **Retry deployment**.
3. GitHub → your repository → **Settings → Secrets and variables → Actions → New repository secret**: add `CRON_SECRET` (same value) and `SITE_URL` (your live address, e.g. `https://vayro.pages.dev`, no slash at the end).
4. GitHub → **Actions → Scheduled jobs → Run workflow** to test it. The log ends with a line like `{"ok":true,"expiredOrders":0,...}`.

Resend's free plan sends 100 emails a day. If your drop-alert list is bigger than that, upgrade Resend before a drop.

**Already ran `schema.sql` before December 2026?** Run `supabase/migrations/20261215_store_improvements.sql` once in the SQL Editor (it only adds things). It brings promo codes, star ratings, order tracking, saved bags and shop statistics. Do this **before** the new code goes live: checkout needs it.

---

## Step 6 — Change the site later

Every time you push to GitHub, Cloudflare rebuilds and publishes the site by itself. From this folder:

```bash
git add -A
```

```bash
git commit -m "Say what you changed"
```

```bash
git push
```

Then watch **Workers & Pages → vayro → Deployments**. About three minutes later your change is live.

**Important:** products, prices, stock, drops and reviews live in Supabase, not in the code. Changing them in `/admin` is instant and needs no deploy — except that the prerendered pages keep the catalogue from the last build, so after adding a *new product* click **Retry deployment** (or push any change) so the new product gets its own page.

---

## Step 7 — Your own domain (optional)

1. Buy a domain (Cloudflare Registrar, Namecheap, GoDaddy…).
2. Cloudflare dashboard → **Add a site** → type the domain → follow the steps to point its nameservers at Cloudflare. This can take a few hours.
3. **Workers & Pages → vayro → Custom domains → Set up a custom domain** → type `vayro.com` → **Activate**.
4. Then update these three places:
   - Cloudflare → **Settings → Variables** → add `VITE_SITE_URL` = `https://vayro.com`, then **Retry deployment** (this fixes the address Google and WhatsApp previews use).
   - Supabase → **Authentication → URL Configuration** → change Site URL and add the four redirect URLs with the new domain.
   - Paymob and Stripe → update the callback and webhook addresses, if you have set them up.

---

## If something goes wrong

| What you see | What to do |
| --- | --- |
| Build fails on Cloudflare | Read the last red lines of the log. Empty repository? typo in the build command or output directory? |
| Site loads but shows "sample data" | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are missing or misspelled in Cloudflare. Fix, then **Retry deployment** |
| Sign-in does nothing, or returns an error page | Step 4: the Site URL or Redirect URLs are wrong |
| A new product does not appear | Retry the deployment (see step 6) |
| Photos do not upload in admin | Supabase → Storage → the `product-images` bucket is missing or not public |
| Forms say "too many" | That is the spam limit working. Wait an hour, or try from another network |

If a key ever ends up on GitHub by accident: in Supabase go to **Project Settings → API Keys** and roll (regenerate) it, then put the new value in Cloudflare and redeploy. Treat the old one as public forever.
