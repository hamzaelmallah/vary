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
