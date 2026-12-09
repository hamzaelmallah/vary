# CHANGES

What changed in the "enhance the business" pass, why, and what I had to guess.
This file is written step by step; the before/after scores are added at the end.

---

## Step 4 — Features

### Ideas considered

| # | Idea | Why it helps VAYRO | Difficulty | Built? |
|---|------|--------------------|-----------|--------|
| 1 | **Fit Finder**: height + weight + build + preferred fit → a recommended size | Wrong size is the #1 reason for returns in online clothing, and returns cost a small brand twice the shipping | Medium | ✅ Yes |
| 2 | **Reviews with fit feedback** ("runs small / true to size / runs large") + "Verified buyer" badge | Social proof for a new brand; fit answers from real buyers make the next person more confident | Medium | ✅ Yes |
| 3 | **Delivery estimate**: "Arrives Sat 12 – Mon 14 Dec" by governorate, with a same-day cutoff and a WhatsApp link | Egyptian buyers ask "when will it arrive?" before buying; answering on the page removes a DM | Easy | ✅ Yes |
| 4 | **Add drop to calendar** (Google Calendar + .ics for iPhone/Outlook) | Limited drops only work if people show up at release time | Easy | ✅ Yes |
| 5 | **Instant search** in the header (press `/` or Ctrl/⌘+K) | There was no way to search; buyers who know what they want leave if they can't find it | Easy | ✅ Yes |
| 6 | **Sticky add-to-cart bar on phones** | Most visitors are on phones; the button scrolled out of view under the photos | Easy | ✅ Yes |
| 7 | Drop Line referrals: invite friends, both get early access | Cheap growth through word of mouth | Medium | ❌ Not yet: needs a business decision (see below) |
| 8 | Automatic waitlist / restock emails when stock comes back | Turns "sold out" into sales | Medium | ❌ Not yet: needs an email service and the owner to choose one |
| 9 | Bundle offer ("Complete the look": top + pant = x% off) | Higher order value | Medium | ❌ Not yet: needs a pricing decision |
| 10 | Order tracking with the courier's tracking number | Fewer "where is my order?" messages | Medium | ❌ Not yet: depends on which courier you use |
| 11 | Abandoned-cart reminder (email / WhatsApp) | Recovers sales | Hard | ❌ Not yet: needs a message service |
| 12 | Gift cards | Extra sales around Eid / New Year | Hard | ❌ Not yet: needs payment-provider setup |

### What was built (and how to use it)

1. **Fit Finder**: on every clothing product page, under "Size". Tap "Find my size", enter height and weight, choose build and how you like it to fit. The answer is saved in the browser and, for signed-in users, on their profile, so every product shows "Your size: M" without asking again.
2. **Reviews**: under each product. Only signed-in customers can write one (one per product; writing again replaces it). Every review waits for you to approve it in **Admin → Inbox → Reviews**. Reviewers who bought the product get a "Verified buyer" badge automatically. Names are shown as "Hamza E.", never in full.
3. **Delivery estimate**: on products that can be bought now. The customer picks a governorate; the page shows the expected arrival dates and whether today's cutoff has passed. Includes a WhatsApp "ask us" link.
4. **Add to calendar**: on each upcoming drop page, under the countdown.
5. **Search**: the magnifier icon in the header; shows matches instantly, Enter shows all results in the shop.
6. **Sticky bar on phones**: appears on product pages when the main "Add to cart" button is off screen.

Also fixed in this step: the product price on the product page briefly showed EGP to US visitors before switching to USD; it now shows the right currency from the first moment.

### Guesses (please check)

- **Delivery times**: Cairo / Giza / Qalyubia 1–3 business days; Upper Egypt, Sinai, Red Sea, Matrouh, New Valley 4–6; the rest 2–4; USA 7–12. Friday is not a working day in Egypt; weekends are skipped for the USA. Change them in `src/lib/regions.ts` (`deliveryDays`).
- **Same-day cutoff**: orders before **14:00 Cairo time** leave the same day. Change `SAME_DAY_CUTOFF_HOUR` in `src/lib/regions.ts`.
- **Fit Finder**: the size recommendation is an estimate from height and weight, matched to the size guide's chest and waist measurements. It is a good starting point, not a promise; check it against a few real customers and adjust `src/lib/fit.ts` if it runs big or small.
- **Reviews are moderated** (not published instantly). This is safer for a new brand; to publish instantly, change the default status in `supabase/schema.sql`.

### Not built, on purpose

- **Referrals**: membership is free, so there is nothing obvious to reward. Decide what a referral earns (earlier access? a discount code? a free gift at 3 friends?) and it can be built in a day.
- **Automatic waitlist emails**: sign-ups are saved and shown in Admin → Inbox → Waitlist with a CSV download; sending them is manual for now.

---

## Step 5 — Copy and pages

- **Home page** gained the sections a first-time visitor needs: a reassurance line under the hero (free delivery over EGP 5,000 · cash on delivery · 14-day returns), **"Four steps, one drop"** explaining the drop model, **"What you get, every order"** (delivery speed, cash on delivery, returns, numbered editions), an **FAQ preview**, and a call to action in the middle of the page as well as at the end.
- **All copy rewritten** in English and Arabic: hero, features, fabric captions, the story, FAQ (now 8 questions including sizing, delivery and exchanges), shipping, privacy and terms.
- **Privacy, Terms and Shipping & Returns** now show a visible notice telling visitors the wording is a template, until you replace it and remove `template: true` in `src/content/pages.ts`.
- `/about` now takes people to the story page.
- **Collections on phones** are a swipeable row instead of four screens of pinned scrolling. The mobile home page went from 15,600 to 13,200 pixels tall.

### Guesses (please check)

- Shipping rates and times in the Shipping page (EGP 80 Cairo/Giza/Qalyubia, EGP 120 elsewhere, free over EGP 5,000, USD 15 to the USA free over USD 200) are carried over from the original site. Confirm them with your courier.
- "Exchanges are free once per order inside Egypt" is a policy I wrote for you. Change it if that is not what you want to promise.
- The story page describes a 6 a.m. run club and a garage gym in Maadi. It is written in your brand's voice but it is **not your real story** — replace it.

### Deliberately left out

I drafted a social-proof band with "1,400+ on the drop list", "Drop 01 sold out in 36 hours" and "4.8 / 5 average rating", then removed it. Those numbers would have been invented, and a real store cannot show invented numbers. The section now states only facts that are true from your own catalogue and from real, verified reviews. Once you have real figures, they belong there.

---

## Step 6 — Quality

| Check | Result |
| --- | --- |
| Lighthouse, mobile, home page | Performance **98**, Accessibility **100**, Best practices **100**, SEO **100** |
| Lighthouse, mobile, shop page | 99 / 100 / 100 / 100 |
| Lighthouse, mobile, product page | 99 / 100 / 100 / 100 |
| Console errors | None on 17 pages, in both languages |
| Horizontal scrolling at 320–390 px | None, English or Arabic |
| Database security tests | 42 pass (forms, spam limits, orders, stock, admin rules, reviews) |
| Lint, types, build | Clean |

Fixed during this pass:

- The "Four steps" list put `<div>`s inside an `<ol>`, which screen readers read wrongly.
- The cart button's spoken label ("Cart is empty") did not match its visible "0".
- Product cards had a label saying only "View Storm Hoodie", hiding the price from screen readers; they now read the whole card.

---

## Scores: before and after

| Area | Before | After | What changed |
| --- | --- | --- | --- |
| Design & branding | 7 | 9 | Written brand guide, design tokens, logo files, app icons and share images; emptier sections filled |
| Copywriting & messaging | 5 | 8 | Every page rewritten in both languages; benefits, drop explanation, FAQ and repeated CTAs added; legal pages marked as templates |
| Features & creativity | 6 | 9 | Fit Finder, moderated reviews with fit feedback, delivery estimates, add-to-calendar, search, sticky mobile cart |
| Mobile experience | 7 | 9 | Sticky add-to-cart, swipeable collections, shorter page, delivery box, no horizontal scrolling |
| Speed & performance | 6 | 9.5 | Prerendered pages on Cloudflare Pages: mobile Lighthouse 84–87 → 98–99 |
| SEO & sharing | 7 | 9.5 | Organization, Product, BreadcrumbList, Event and FAQPage structured data; sitemap with hreflang; designed share images; canonical no longer depends on a variable |
| Accessibility | 9 | 10 | Lighthouse 100 on every page tested, after three real fixes |
| Security & Supabase | 7 | 9.5 | Content-Security-Policy and other headers, spam limits on every public form, honeypots, database-level length and value checks, column-level permissions, reviews locked down |

Average: **6.75 → 9.2**.

The remaining points are not code. They are the real photos, the real story, and the legal review — all on your checklist.

---

## Ideas for later

1. **Referrals** — invite a friend, both get early access. Needs you to decide the reward.
2. **Automatic drop and restock emails** — sign-ups are collected now, but sending is manual.
3. **Bundles** ("complete the look" at a lower price together).
4. **Order tracking** with the courier's tracking number.
5. **Abandoned-cart reminder** on WhatsApp.
6. **Gift cards** for Eid and New Year.
7. **A size-exchange flow** in the account, instead of a WhatsApp message.
8. **Arabic admin area** — it is English only today.
