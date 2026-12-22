// Tests for promo codes, ratings, saved bags, order tracking, analytics and expiring card orders.
// Also checks that the migration applies cleanly (twice) to a database made with the previous schema.
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const root = `${here}../`;
const stubs = readFileSync(`${here}supabase-stubs.sql`, "utf8");
const migration = readFileSync(`${root}migrations/20261215_store_improvements.sql`, "utf8");
let failures = 0;
const ok = (label, v) => { if (!v) failures++; console.log((v ? "PASS " : "FAIL ") + label); };

// 1. Migration on top of the schema as it was before (from git, when available).
let oldSchema = null;
try { oldSchema = execSync("git show eb1bbd3:supabase/schema.sql", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString(); } catch { /* shallow clone */ }
if (oldSchema) {
  const old = new PGlite({ extensions: { pgcrypto } });
  await old.exec(stubs);
  await old.exec(oldSchema);
  await old.exec(readFileSync(root + "seed.sql", "utf8"));
  try { await old.exec(migration); await old.exec(migration); ok("migration applies to the old schema, twice", true); }
  catch (e) { ok("migration applies to the old schema: " + e.message, false); }
} else console.log("SKIP migration-on-old-schema (no git history)");

// 2. Fresh schema.
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(stubs);
await db.exec(readFileSync(root + "schema.sql", "utf8"));
await db.exec(readFileSync(root + "seed.sql", "utf8"));
await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role`);
const tryq = async (q, p) => { try { return { r: await db.query(q, p) }; } catch (e) { return { e: e.message }; } };
const TEE = "11111111-0000-4000-8000-000000000001";
const stockM = async () => (await db.query(`select quantity from product_stock where product_id=$1 and size='M'`, [TEE])).rows[0].quantity;
const placeOrder = (extra = {}, qty = 1) => db.query(`select create_order($1::jsonb, $2::jsonb) r`, [
  JSON.stringify({ email: "Buyer@x.com", phone: "01001234567", full_name: "B", region: "EG", currency: "EGP", locale: "en", subtotal: 1800 * qty, shipping: 80, total: 1800 * qty + 80, payment_provider: "paymob", payment_method: "card", notes: "", shipping_address: { line1: "a" }, ...extra }),
  JSON.stringify([{ product_id: TEE, product_slug: "t", name: "Tee", size: "M", quantity: qty, unit_price: 1800, image: "/x.jpg" }]),
]).then((x) => x.rows[0].r);

await db.query(`insert into promo_codes (code, kind, percent, max_uses, min_subtotal) values ('LAUNCH10', 'percent', 10, 1, '{"EGP": 1000}')`);
await db.query(`insert into promo_codes (code, kind, amounts) values ('EGP200', 'amount', '{"EGP": 200}')`);
await db.query(`insert into promo_codes (code, kind, active) values ('OFF', 'free_shipping', false)`);
await db.exec(`set request.headers = '{"cf-connecting-ip":"9.9.9.9"}'`);
await db.exec(`set role anon`);
let res = await tryq(`select check_promo('launch10', 'EGP', 1800) r`);
ok("promo check: valid, case-insensitive", res.r?.rows[0].r.valid === true && res.r.rows[0].r.percent === 10);
res = await tryq(`select check_promo('LAUNCH10', 'EGP', 500) r`);
ok("promo check: below minimum", res.r?.rows[0].r.reason === "minimum");
res = await tryq(`select check_promo('EGP200', 'USD', 100) r`);
ok("promo check: amount code has no USD value", res.r?.rows[0].r.valid === false);
res = await tryq(`select check_promo('OFF', 'EGP', 9999) r`);
ok("promo check: inactive code", res.r?.rows[0].r.valid === false);
res = await tryq(`select * from promo_codes`);
ok("anon cannot list promo codes", !!res.e || res.r.rows.length === 0);
await db.exec(`reset role`);

const o1 = await placeOrder({ promo_code: "launch10", discount: 180, total: 1700 });
ok("order with promo saved", (await db.query(`select promo_code, discount from orders where id=$1`, [o1.id])).rows[0].promo_code === "LAUNCH10");
ok("promo use counted", (await db.query(`select uses from promo_codes where code='LAUNCH10'`)).rows[0].uses === 1);
res = await tryq(`select create_order($1::jsonb, '[]'::jsonb)`, [JSON.stringify({ email: "c@x.com", phone: "1", full_name: "C", region: "EG", currency: "EGP", subtotal: 1, shipping: 0, total: 1, payment_provider: "cod", payment_method: "cod", shipping_address: {}, promo_code: "LAUNCH10" })]);
ok("promo past max uses is refused", (res.e ?? "").includes("PROMO_INVALID"));

// Expire unpaid card orders: stock and promo use come back.
const before = await stockM();
await db.query(`update orders set created_at = now() - interval '2 hours' where id = $1`, [o1.id]);
await db.exec(`set request.jwt.claim.role = 'service_role'`);
const n = (await db.query(`select expire_unpaid_orders(90) n`)).rows[0].n;
ok("one stale card order expired", n === 1);
ok("stock released on expiry", (await stockM()) === before + 1);
ok("promo use released on expiry", (await db.query(`select uses from promo_codes where code='LAUNCH10'`)).rows[0].uses === 0);
ok("order marked expired", (await db.query(`select status, expired from orders where id=$1`, [o1.id])).rows[0].expired === true);
const fresh = await placeOrder();
ok("fresh card order is not expired", (await db.query(`select expire_unpaid_orders(90) n`)).rows[0].n === 0);
await db.exec(`reset role; set request.jwt.claim.role = ''`);

// Saved bags.
await db.exec(`set role anon`);
res = await tryq(`select save_checkout_draft('Shopper@x.com', '[{"productId":"a","size":"M","quantity":1}]'::jsonb, 'ar', 'EG')`);
ok("anon saves a bag: " + (res.e ?? ""), !!res.r);
res = await tryq(`select * from checkout_drafts`);
ok("anon cannot read saved bags", !!res.e || res.r.rows.length === 0);
res = await tryq(`select save_checkout_draft('bad', '[]'::jsonb, 'en', 'EG')`);
ok("invalid bag refused", !!res.e);
await db.exec(`reset role`);
const token = (await db.query(`select token from checkout_drafts where email='shopper@x.com'`)).rows[0].token;
await db.exec(`set role anon`);
res = await tryq(`select get_checkout_draft($1) r`, [token]);
ok("bag comes back from its link", res.r?.rows[0].r.items.length === 1);
await db.exec(`reset role`);
await db.query(`select create_order($1::jsonb, '[]'::jsonb)`, [JSON.stringify({ email: "SHOPPER@x.com", phone: "1", full_name: "S", region: "EG", currency: "EGP", subtotal: 0, shipping: 0, total: 0, payment_provider: "cod", payment_method: "cod", shipping_address: {} })]);
ok("buying marks the bag converted", (await db.query(`select converted_at from checkout_drafts where token=$1`, [token])).rows[0].converted_at !== null);
// A stranger must not be able to aim reminder emails at someone else's inbox.
await db.exec(`set role anon`);
await tryq(`select save_checkout_draft('victim@x.com', '[{"productId":"a","size":"M","quantity":1}]'::jsonb, 'en', 'EG')`);
await db.exec(`reset role`);
ok("a first bag is still saved for an address we don't know", (await db.query(`select count(*)::int n from checkout_drafts where email='victim@x.com'`)).rows[0].n === 1);
// Pretend the reminder has gone out.
await db.query(`update checkout_drafts set emailed_at = now() where email='victim@x.com'`);
await db.exec(`set role anon`);
await tryq(`select save_checkout_draft('victim@x.com', '[{"productId":"b","size":"L","quantity":2}]'::jsonb, 'en', 'EG')`);
await db.exec(`reset role`);
const victim = (await db.query(`select items, emailed_at from checkout_drafts where email='victim@x.com'`)).rows[0];
ok("an unknown address gets one reminder only: the bag is not revived", victim.items[0].productId === "a");

// Someone who has bought from us is not pushed back into the reminder flow.
await db.exec(`set role anon`);
await tryq(`select save_checkout_draft('SHOPPER@x.com', '[{"productId":"c","size":"S","quantity":1}]'::jsonb, 'en', 'EG')`);
await db.exec(`reset role`);
ok("a customer's own new bag reopens (they are known to us)", (await db.query(`select converted_at from checkout_drafts where email='shopper@x.com'`)).rows[0].converted_at === null);

await db.exec(`set role anon`);
res = await tryq(`select unsubscribe($1) r`, [token]);
ok("unsubscribe from bag reminders", res.r?.rows[0].r === true);

// Guest tracking.
res = await tryq(`select track_order($1, 'BUYER@x.com') r`, [fresh.order_number.toLowerCase()]);
ok("track order with number + email", res.r?.rows[0].r?.public_token === fresh.public_token);
res = await tryq(`select track_order($1, 'someone@else.com') r`, [fresh.order_number]);
ok("wrong email finds nothing", res.r?.rows[0].r === null);

// Analytics.
res = await tryq(`select track_event('product_view', 'sess-12345678', '/en/product/x', $1, null, null, 'en', 'instagram.com')`, [TEE]);
ok("anon records an event", !!res.r);
res = await tryq(`select track_event('hack', 'sess-12345678', '/', null, null, null, 'en', null)`);
ok("unknown event ignored quietly", !!res.r);
res = await tryq(`select * from analytics_events`);
ok("anon cannot read events", !!res.e || res.r.rows.length === 0);
res = await tryq(`select analytics_summary(30)`);
ok("anon cannot read the summary", !!res.e);
await db.exec(`reset role`);
ok("one event stored", (await db.query(`select count(*)::int n from analytics_events`)).rows[0].n === 1);
await db.query(`insert into auth.users (id, email) values ('aaaaaaaa-0000-4000-8000-000000000009','boss@x.com')`);
await db.query(`update profiles set is_admin = true where id = 'aaaaaaaa-0000-4000-8000-000000000009'`);
await db.exec(`set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000009'`);
res = await tryq(`select analytics_summary(30) s`);
ok("admin reads the summary", res.r?.rows[0].s?.visitors === 1 && res.r.rows[0].s.top_products.length === 1);
await db.exec(`reset role`);

// Ratings view: approved reviews only.
await db.query(`insert into auth.users (id, email) values ('cccccccc-0000-4000-8000-000000000001','r@x.com')`);
await db.query(`insert into reviews (product_id, user_id, author_name, rating, fit, body, status) values ($1, 'cccccccc-0000-4000-8000-000000000001', 'R', 4, 'true', 'Great tee, fits well.', 'approved'),
  ($1, 'aaaaaaaa-0000-4000-8000-000000000009', 'A', 1, 'small', 'Pending review text', 'pending')`, [TEE]);
await db.exec(`set role anon; set request.jwt.claim.sub = ''`);
res = await tryq(`select average, count from product_ratings where product_id = $1`, [TEE]);
ok("rating counts approved reviews only", res.r?.rows[0]?.count === 1 && res.r.rows[0].average === 4);
res = await tryq(`select member_emails()`);
ok("anon cannot read member emails", !!res.e);
res = await tryq(`select expire_unpaid_orders(1)`);
ok("anon cannot expire orders", !!res.e);

console.log(failures ? `\n${failures} FAILED` : "\nall improvements tests passed");
process.exit(failures ? 1 : 0);
