# VAYRO — Audit (9 December 2026)

## 1. What the business is

- **VAYRO** is a Cairo-born athleisure / training-wear label: black, silver and colour-accented performance pieces (tees, training shirts, track jackets, hoodies, wide-leg pants, caps, beanies, bags).
- It sells in two markets: **Egypt (EGP)** with card or cash on delivery, and the **USA (USD)** by card.
- It runs **numbered, limited "drops"**: each piece is part of an edition (e.g. "12 of 150"), has a release date, members get 24 hours of early access, and pieces are not restocked.
- **Customers:** 18–30-year-olds who train, mostly in Cairo/Giza/Alexandria, Arabic and English speakers, very mobile-first, who discover brands on Instagram/TikTok and still expect WhatsApp and cash on delivery.
- **Main goal of the website: sales**, and before each drop, **email/WhatsApp sign-ups for drop alerts** (sign-ups turn into first-hour sales).
- **Guesses** (to confirm): the brand has no real reviews yet, no physical store, and photos so far are concept renders. I treat the store as **pre-launch**: the next drop is the launch moment.

## 2. What exists today

**Stack (before):** Next.js 16 (server-rendered on every request) + next-intl, deployed to Cloudflare **Workers** through the OpenNext adapter, Supabase, Stripe + Paymob, Resend.

**Pages (English + Arabic, RTL):**
- Home: hero, next-drop countdown, pinned collections scroller, feature strip, featured products, fabric close-ups, manifesto, Instagram grid, early-access signup
- Shop: filters + sort
- Product page: gallery + zoom, colours, sizes, size guide, real stock, wishlist, complete the look
- Drops + drop detail with countdown, waitlist and archive
- Checkout and confirmation page
- Login, sign-up, account (profile, password, addresses, orders, early-access toggle), wishlist
- Story, Size guide, Shipping & returns, FAQ, Contact, Privacy, Terms, 404
- Admin: overview, products, orders, drops

**Data:** 14 sample products, 4 collections, 2 drops (in `data/products.ts` and `supabase/seed.sql`); Supabase schema with Row Level Security (RLS), and stock-safe order functions.

**Integrations:** Stripe (USD), Paymob (EGP cards), cash on delivery, Resend emails, optional Instagram feed.

## 3. What's broken or risky

1. **Deployment.**
   - The first Cloudflare build failed: the repository was empty when it ran.
   - The current setup needs the OpenNext adapter on Workers, which is fragile and slow to build.
   - It doesn't match the required stack (Vite + React → static `dist` → Cloudflare Pages).
2. **Canonical/OG URLs fall back to `http://localhost:3000`** when `NEXT_PUBLIC_SITE_URL` isn't set. A deploy without it tells Google the wrong address.
3. **Mobile Lighthouse performance is 84–87** (desktop 99). The largest image is reported at 4.0–4.4 s on a simulated slow phone, because every page is rendered on request with ~400 KB of JavaScript.
4. **Security headers:** there's no Content-Security-Policy, X-Frame-Options or Referrer-Policy.
5. **Spam protection:**
   - Only the contact form has a honeypot.
   - Newsletter and waitlist forms have **no rate limiting**.
   - Text lengths aren't enforced in the database.
6. **Owner blind spots:** the admin area can't show contact messages, newsletter sign-ups or waitlists.
7. **Photos:**
   - Product photos are crops of the reference boards: low resolution, with visible stray text (e.g. "FIVE BRANDS." on the Storm pant; "F M COL" in the community grid).
   - Two products (cap, beanie) use tiny crops.
8. **No console errors, dead links or failed local builds** were found: lint, typecheck and build all pass. The issues above are quality and risk, not crashes.

## 4. Scores (1–10)

| Area | Score | Why |
|---|---|---|
| Design & branding | **7** | Strong, consistent dark/silver identity with real motifs (V chevron, silver lines, star). But: brand rules aren't written down; no logo files for social/print; no share image designed per language; some sections feel empty (long pinned scroller on desktop); photos have artifacts. |
| Copywriting & messaging | **5** | Clear and bilingual, but thin. The hero line "More than clothes. A movement." could belong to any brand. Benefits aren't spelled out (why these fabrics, why numbered drops). Home has no "how drops work", no FAQ, no reassurance (COD, returns, sizing). Several pages are still marked TODO(owner). |
| Features & creativity | **6** | Drops with real countdowns, numbered editions, early access, back-in-stock alerts and wishlist are good. Missing: help choosing a size, reviews, a growth loop for sign-ups, delivery estimates, search. |
| Mobile experience | **7** | No overflow at 375 px, good tap targets, working mobile menu. But: no sticky "Add to cart" on long product pages; filters behind a drawer with no count; cart drawer shows a progress bar without a label. |
| Speed & performance | **6** | Desktop 99, mobile 84–87. Every request needs the server; ~400 KB JS; images resized on demand by the server. |
| SEO & sharing | **7** | Per-page titles, hreflang, Product JSON-LD, sitemap, robots. Missing: Organization/OnlineStore + BreadcrumbList + FAQPage structured data; designed share images; canonical depends on an env var. |
| Accessibility | **9** | Lighthouse 100 on tested pages, keyboard focus, skip link, reduced motion, labelled inputs. Small issues: gate focus order, some decorative motion. |
| Security & Supabase | **7** | RLS on every table, service key server-only, stock-safe SQL functions, webhook signatures verified. Missing: security headers, rate limiting, length constraints, honeypots on all public forms. |
| Code quality & structure | **7** | Typed, linted, organised by feature. But it's tied to a framework and adapter that conflict with the required stack; there's no single design-token file; some logic is duplicated between server and client. |
| Conversion | **5** | Real scarcity (stock, editions) is strong. But: no social proof, no size confidence, no trust row (COD, 14-day returns, secure pay) next to "Add to cart", no WhatsApp help for Egyptian buyers, sign-ups don't spread by themselves, and the "preview mode" banner shows until Supabase is connected. |

## 5. What a top-tier activewear brand has that VAYRO doesn't (yet)

- Reviews with fit feedback ("runs small / true to size / large") and photos
- A size finder that remembers your measurements
- A referral-powered waitlist for drops ("you're #214, invite 3 friends to move up")
- Delivery date estimates per city; visible COD/returns promises
- Sticky add-to-cart on mobile; free-shipping progress in the cart
- Fast search across the catalogue
- Order tracking page; post-purchase email with care instructions
- Add-to-calendar for drop releases; WhatsApp concierge for questions
- A strong "why us" story with specifics (fabric weight, stitching, Cairo-made)
- Structured data for rich results; designed share images in both languages

## 6. Top 10 problems, ranked by impact on sales

1. **The store isn't reliably live.** The current deploy path is fragile and doesn't match the required Cloudflare Pages + static build stack.
2. **No social proof.** A new brand asking strangers for EGP 1,800+ has nothing showing other people bought and liked it.
3. **Size doubt** on oversized cuts, with no help beyond a table, leads to abandoned carts and returns.
4. **The home page doesn't explain the drop model** (why numbered, why limited, how early access works), and has no FAQ or reassurance.
5. **Sign-ups don't grow by themselves.** The waitlist has no referral loop, the biggest free growth lever for drop brands.
6. **Egyptian-buyer reassurance is missing at the moment of decision**: COD, delivery date, WhatsApp help, 14-day returns.
7. **Mobile speed** (84–87) is below the 90+ target; most shoppers are on phones.
8. **Product photos** are low-resolution crops with artifacts. This hurts trust (owner action: real photos).
9. **Security gaps:** no security headers and no rate limiting on public forms (spam risk on launch day).
10. **The owner can't see leads:** messages, sign-ups and waitlists are invisible in the admin area.

## 7. Plan (what happens next)

1. **Re-platform** to the required stack:
   - Vite + React, built into static `dist`
   - every page pre-rendered to real HTML for SEO and speed
   - Cloudflare Pages + Pages Functions only for payments/webhooks/emails
   - Supabase direct from the browser, protected by RLS
2. **Write the brand rules** into one token file. Add logo files, a favicon and share images.
3. **Build the strongest new features:**
   - Fit Finder
   - Drop Line (referral waitlist)
   - Reviews with fit feedback
   - delivery estimate + WhatsApp concierge + add-to-calendar
4. **Rewrite all copy** in English and Arabic, and add the missing home sections.
5. **Harden Supabase:** constraints, rate limits, honeypots, admin inbox.
6. **Quality pass:** Lighthouse, accessibility, headers, console.
7. **Write the docs:** README, DEPLOY, BRAND, CHANGES.
