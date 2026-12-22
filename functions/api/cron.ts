import type { SupabaseClient } from "@supabase/supabase-js";
import { loadCatalog } from "../../src/lib/catalog";
import { t as tr } from "../../src/lib/format";
import type { Catalog, Locale, Product } from "../../src/lib/types";
import { abandonedEmail, dropLiveEmail, emailConfigured, reviewRequestEmail, restockEmail, sendBatch, type Email } from "../_lib/email";
import { absoluteUrl, env, getAdminSupabase, init, json, type Env } from "../_lib/env";
import { sendShippedEmail, type OrderRecord } from "../_lib/orders";

/**
 * POST /api/cron — the store's scheduled jobs. Run every 15 minutes by
 * .github/workflows/cron.yml (or any scheduler) with "Authorization: Bearer CRON_SECRET".
 *
 * 1. Unpaid card orders older than 90 minutes give their stock back.
 * 2. Drop emails: members' early access opening, then "it's live" to the waitlist and drop-alert list.
 * 3. Back-in-stock emails for the sizes people asked about.
 * 4. "Your order is on its way" for shipped orders that haven't had it.
 * 5. One "you left something in your bag" email, 1–48 hours after someone stops at checkout.
 * 6. "How did it fit?" three days after delivery.
 * 7. Tidy-up of old analytics and saved bags.
 *
 * Every email job claims its rows first, so two runs at once never send twice.
 * Without Resend set up, the email jobs are skipped (and nothing is marked as sent).
 */
export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  const secret = env().CRON_SECRET;
  const given = /^Bearer (.+)$/.exec(ctx.request.headers.get("authorization") ?? "")?.[1] ?? "";
  if (!secret || !(await sameSecret(given, secret))) return json({ error: "unauthorized" }, 401);
  const db = getAdminSupabase();
  if (!db) return json({ error: "not_configured" }, 503);

  const report: Record<string, number | string> = {};
  const { data: expired } = await db.rpc("expire_unpaid_orders", { p_minutes: 90 });
  report.expiredOrders = Number(expired ?? 0);

  if (emailConfigured()) {
    const catalog = await loadCatalog(db);
    const jobs: [string, () => Promise<number>][] = [
      ["dropEmails", () => dropEmails(db, catalog)],
      ["restockEmails", () => restockEmails(db, catalog)],
      ["shippedEmails", () => shippedEmails(db)],
      ["bagReminders", () => bagReminders(db, catalog)],
      ["reviewRequests", () => reviewRequests(db, catalog)],
    ];
    for (const [name, run] of jobs) {
      try {
        report[name] = await run();
      } catch (e) {
        console.error(`[cron] ${name} failed`, e);
        report[name] = "failed";
      }
    }
  } else report.emails = "skipped: Resend not set up";

  await db.from("analytics_events").delete().lt("created_at", new Date(Date.now() - 400 * 86400_000).toISOString());
  await db.from("checkout_drafts").delete().lt("updated_at", new Date(Date.now() - 30 * 86400_000).toISOString());
  return json({ ok: true, ...report });
};

async function sameSecret(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const u = new Uint8Array(x);
  const v = new Uint8Array(y);
  let r = 0;
  for (let i = 0; i < u.length; i++) r |= u[i] ^ v[i];
  return r === 0;
}

const productHref = (locale: Locale, p: Product) => absoluteUrl(`/${locale}/product/${p.slug}`);
const card = (locale: Locale, p: Product, note?: string) => ({ name: tr(p.name, locale), image: p.images.front, href: productHref(locale, p), note });
const asLocale = (l: unknown): Locale => (l === "ar" ? "ar" : "en");
const unsubscribeUrl = (locale: Locale, token: string) => absoluteUrl(`/${locale}/unsubscribe?t=${token}`);

/* ---------- drops ---------- */

async function dropEmails(db: SupabaseClient, catalog: Catalog): Promise<number> {
  const now = Date.now();
  let sent = 0;
  for (const d of catalog.drops) {
    const release = new Date(d.releaseAt).getTime();
    const early = release - d.earlyAccessHours * 3600_000;
    const products = catalog.products.filter((p) => p.dropSlug === d.slug);

    // Members' early access has started (and the drop isn't public yet).
    if (now >= early && now < release && d.earlyAccessHours > 0) {
      const { data: claimed } = await db.from("drops").update({ early_announced_at: new Date().toISOString() }).eq("slug", d.slug).is("early_announced_at", null).select("slug");
      if (claimed?.length) {
        const { data: members } = await db.rpc("member_emails");
        const emails: Email[] = ((members ?? []) as { email: string; locale: string }[]).map((m) => {
          const locale = asLocale(m.locale);
          return { to: m.email, ...dropLiveEmail({ locale, dropName: tr(d.name, locale), href: absoluteUrl(`/${locale}/drops/${d.slug}`), early: true, products: products.map((p) => card(locale, p)) }) };
        });
        const ok = await sendBatch(emails);
        sent += ok;
        // Claiming the drop before sending stops two runs emailing twice, but a
        // failed send must not swallow the announcement: give the claim back so
        // the next run tries again. A drop nobody hears about is the worst case.
        if (ok < emails.length) await db.from("drops").update({ early_announced_at: null }).eq("slug", d.slug);
      }
    }

    // Public release (within the last two days, so an old drop is never announced late).
    if (now >= release && now - release < 2 * 86400_000) {
      const { data: claimed } = await db.from("drops").update({ announced_at: new Date().toISOString() }).eq("slug", d.slug).is("announced_at", null).select("slug");
      if (!claimed?.length) continue;
      const productIds = products.map((p) => p.id);
      const [{ data: waiting }, { data: list }] = await Promise.all([
        db.from("waitlist").select("id, email, locale, drop_slug, product_id").eq("kind", "drop").is("notified_at", null).limit(5000),
        db.from("newsletter_signups").select("email, locale, unsubscribe_token").not("email", "is", null).limit(5000),
      ]);
      const forThisDrop = ((waiting ?? []) as { id: string; email: string; locale: string; drop_slug: string | null; product_id: string | null }[]).filter(
        (w) => w.drop_slug === d.slug || (w.product_id && productIds.includes(w.product_id)),
      );
      const seen = new Set<string>();
      const emails: Email[] = [];
      const add = (to: string, locale: Locale, unsubscribe?: string) => {
        const key = to.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        emails.push({ to, unsubscribe, ...dropLiveEmail({ locale, dropName: tr(d.name, locale), href: absoluteUrl(`/${locale}/drops/${d.slug}`), early: false, unsubscribe, products: products.map((p) => card(locale, p)) }) });
      };
      forThisDrop.forEach((w) => add(w.email, asLocale(w.locale)));
      ((list ?? []) as { email: string; locale: string; unsubscribe_token: string }[]).forEach((n) => add(n.email, asLocale(n.locale), unsubscribeUrl(asLocale(n.locale), n.unsubscribe_token)));
      const ok = await sendBatch(emails);
      sent += ok;
      if (ok < emails.length) {
        // Same here: hand the announcement back so the next run retries it.
        await db.from("drops").update({ announced_at: null }).eq("slug", d.slug);
        continue; // and leave the waitlist unmarked, so nobody is recorded as told
      }
      if (forThisDrop.length) await db.from("waitlist").update({ notified_at: new Date().toISOString() }).in("id", forThisDrop.map((w) => w.id));
    }
  }
  return sent;
}

/* ---------- back in stock ---------- */

async function restockEmails(db: SupabaseClient, catalog: Catalog): Promise<number> {
  const { data } = await db.from("waitlist").select("id, email, locale, product_id, size").eq("kind", "restock").is("notified_at", null).not("product_id", "is", null).limit(500);
  const ready = ((data ?? []) as { id: string; email: string; locale: string; product_id: string; size: string | null }[]).filter((w) => {
    const p = catalog.products.find((x) => x.id === w.product_id);
    if (!p) return false;
    return w.size ? (p.stock[w.size as keyof typeof p.stock] ?? 0) > 0 : Object.values(p.stock).some((n) => (n ?? 0) > 0);
  });
  if (!ready.length) return 0;
  // Claim them first.
  const { data: claimed } = await db.from("waitlist").update({ notified_at: new Date().toISOString() }).in("id", ready.map((w) => w.id)).is("notified_at", null).select("id");
  const ids = new Set(((claimed ?? []) as { id: string }[]).map((c) => c.id));
  const emails = ready
    .filter((w) => ids.has(w.id))
    .map((w) => {
      const locale = asLocale(w.locale);
      const p = catalog.products.find((x) => x.id === w.product_id)!;
      return { to: w.email, ...restockEmail({ locale, productName: tr(p.name, locale), size: w.size, image: p.images.front, href: productHref(locale, p) }) };
    });
  return sendBatch(emails);
}

/* ---------- shipped (if the admin's instant email didn't go out) ---------- */

async function shippedEmails(db: SupabaseClient): Promise<number> {
  const { data } = await db
    .from("orders")
    .select("*")
    .eq("status", "shipped")
    .eq("shipped_email_sent", false)
    .gt("updated_at", new Date(Date.now() - 7 * 86400_000).toISOString())
    .limit(50);
  let sent = 0;
  for (const o of (data ?? []) as OrderRecord[]) if (await sendShippedEmail(o)) sent++;
  return sent;
}

/* ---------- you left something in your bag ---------- */

async function bagReminders(db: SupabaseClient, catalog: Catalog): Promise<number> {
  const now = Date.now();
  const { data } = await db
    .from("checkout_drafts")
    .select("id, token, email, items, locale, emailed_at")
    .is("converted_at", null)
    .eq("unsubscribed", false)
    .lt("updated_at", new Date(now - 3600_000).toISOString())
    .gt("updated_at", new Date(now - 48 * 3600_000).toISOString())
    .or(`emailed_at.is.null,emailed_at.lt.${new Date(now - 7 * 86400_000).toISOString()}`)
    .limit(200);
  const drafts = (data ?? []) as { id: string; token: string; email: string; items: { productId: string; size: string }[]; locale: string; emailed_at: string | null }[];
  if (!drafts.length) return 0;
  const { data: claimed } = await db.from("checkout_drafts").update({ emailed_at: new Date().toISOString() }).in("id", drafts.map((d) => d.id)).select("id");
  const ids = new Set(((claimed ?? []) as { id: string }[]).map((c) => c.id));
  const emails: Email[] = [];
  for (const d of drafts) {
    if (!ids.has(d.id)) continue;
    const locale = asLocale(d.locale);
    const items = d.items
      .map((i) => ({ i, p: catalog.products.find((x) => x.id === i.productId) }))
      .filter((x): x is { i: (typeof d.items)[number]; p: Product } => Boolean(x.p && (x.p.stock[x.i.size as keyof typeof x.p.stock] ?? 0) > 0))
      .map(({ i, p }) => card(locale, p, i.size));
    if (!items.length) continue; // everything sold out: nothing to come back for
    const unsubscribe = unsubscribeUrl(locale, d.token);
    emails.push({ to: d.email, unsubscribe, ...abandonedEmail({ locale, href: absoluteUrl(`/${locale}/checkout?restore=${d.token}`), unsubscribe, items }) });
  }
  return sendBatch(emails);
}

/* ---------- how did it fit? ---------- */

async function reviewRequests(db: SupabaseClient, catalog: Catalog): Promise<number> {
  const { data } = await db
    .from("orders")
    .select("id, email, full_name, locale, order_items(product_slug)")
    .eq("status", "delivered")
    .eq("review_request_sent", false)
    .lt("updated_at", new Date(Date.now() - 3 * 86400_000).toISOString())
    .gt("updated_at", new Date(Date.now() - 30 * 86400_000).toISOString())
    .limit(50);
  const orders = (data ?? []) as { id: string; email: string; full_name: string; locale: string; order_items: { product_slug: string }[] }[];
  if (!orders.length) return 0;
  const { data: claimed } = await db.from("orders").update({ review_request_sent: true }).in("id", orders.map((o) => o.id)).eq("review_request_sent", false).select("id");
  const ids = new Set(((claimed ?? []) as { id: string }[]).map((c) => c.id));
  const emails: Email[] = [];
  for (const o of orders) {
    if (!ids.has(o.id)) continue;
    const locale = asLocale(o.locale);
    const products = [...new Set(o.order_items.map((i) => i.product_slug))]
      .map((slug) => catalog.products.find((p) => p.slug === slug))
      .filter((p): p is Product => Boolean(p));
    if (!products.length) continue;
    emails.push({
      to: o.email,
      ...reviewRequestEmail({
        locale,
        fullName: o.full_name.split(" ")[0] ?? o.full_name,
        items: products.map((p) => ({ name: tr(p.name, locale), image: p.images.front, href: absoluteUrl(`/${locale}/login?next=${encodeURIComponent(`/product/${p.slug}#reviews`)}`) })),
      }),
    });
  }
  return sendBatch(emails);
}
