import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const root = `${here}../`;
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(readFileSync(`${here}supabase-stubs.sql`, "utf8"));
await db.exec(readFileSync(root + "schema.sql", "utf8"));
await db.exec(readFileSync(root + "seed.sql", "utf8"));
await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role`);
await db.exec(`revoke update on public.profiles from authenticated; grant update (full_name, phone, locale, region, early_access) on public.profiles to authenticated;`);
await db.exec(`revoke update on public.contact_messages from authenticated; grant update (handled) on public.contact_messages to authenticated;`);
let failures = 0;
const ok = (label, v) => { if (!v) failures++; console.log((v ? "PASS " : "FAIL ") + label); };
const tryq = async (q, p) => { try { return { r: await db.query(q, p) }; } catch (e) { return { e: e.message }; } };

await db.exec(`set request.headers = '{"cf-connecting-ip":"1.2.3.4"}'`);
await db.exec(`set role anon`);
let res = await tryq(`select submit_contact('Hamza','h@x.com','', 'Hello there, where is my order?') id`);
ok("anon contact submit", res.r?.rows[0].id);
const msgId = res.r?.rows[0].id;
res = await tryq(`select submit_contact('Bot','b@x.com','', 'spam spam spam spam', 'ACME') id`);
ok("honeypot ignored silently", res.r && res.r.rows[0].id === null);
res = await tryq(`select submit_contact('H','bad','', 'short')`);
ok("invalid input rejected by DB: " + (res.e ?? "").slice(0, 60), !!res.e);
res = await tryq(`insert into contact_messages (name,email,message) values ('xx','a@b.co','direct insert attempt')`);
ok("direct insert blocked by RLS", !!res.e);
res = await tryq(`select * from contact_messages`);
ok("anon cannot read messages", res.r?.rows.length === 0 || !!res.e);
for (let i = 0; i < 4; i++) await tryq(`select submit_contact('Hamza','h@x.com','', 'Hello again number ${i} ok')`);
res = await tryq(`select submit_contact('Hamza','h@x.com','', 'Sixth message in window')`);
ok("6th message rate limited: " + (res.e ?? "none"), (res.e ?? "").includes("rate_limited"));
await db.exec(`set request.headers = '{"cf-connecting-ip":"5.6.7.8"}'`);
res = await tryq(`select submit_contact('Other','o@x.com','', 'Different visitor is fine')`);
ok("other visitor not limited", !!res.r);
res = await tryq(`select join_newsletter('NEW@x.com', null, 'ar', 'EG', 'home')`);
ok("newsletter join", !!res.r);
res = await tryq(`select join_newsletter('new@x.com', null, 'ar', 'EG', 'home')`);
ok("newsletter duplicate is fine", !!res.r);
res = await tryq(`select join_waitlist('drop','w@x.com', null, (select slug from drops limit 1), null, 'en')`);
ok("waitlist join: " + (res.e ?? ""), !!res.r);
res = await tryq(`select join_waitlist('drop','w@x.com', null, null, null, 'en')`);
ok("waitlist needs product or drop", !!res.e);
res = await tryq(`select hit_rate_limit_for('x', 1, 60)`);
ok("anon cannot call internal rate limiter", !!res.e);
res = await tryq(`select set_order_status(gen_random_uuid(), 'cancelled')`);
ok("anon cannot change orders", !!res.e);

await db.exec(`reset role`);
const order = (await db.query(`select create_order($1::jsonb, $2::jsonb) r`, [
  JSON.stringify({ email: "x@y.z", phone: "0100", full_name: "X", region: "EG", currency: "EGP", locale: "en", subtotal: 1800, shipping: 80, total: 1880, payment_provider: "cod", payment_method: "cod", notes: "secret note", shipping_address: { line1: "a" } }),
  JSON.stringify([{ product_id: "11111111-0000-4000-8000-000000000001", product_slug: "t", name: "Tee", size: "M", quantity: 1, unit_price: 1800, image: "/x.jpg" }]),
])).rows[0].r;
await db.exec(`set role anon`);
res = await tryq(`select get_order_public($1, $2) o`, [order.order_number, order.public_token]);
const o = res.r?.rows[0].o;
ok("order page with token", o && o.order_items.length === 1 && !("notes" in o));
res = await tryq(`select get_order_public($1, gen_random_uuid()) o`, [order.order_number]);
ok("wrong token gets nothing", res.r?.rows[0].o === null);

await db.exec(`reset role`);
await db.query(`insert into auth.users (id, email) values ('aaaaaaaa-0000-4000-8000-000000000001','admin@x.com'), ('bbbbbbbb-0000-4000-8000-000000000001','user@x.com')`);
await db.query(`update profiles set is_admin = true where id = 'aaaaaaaa-0000-4000-8000-000000000001'`);
await db.exec(`set role authenticated; set request.jwt.claim.sub = 'bbbbbbbb-0000-4000-8000-000000000001'; set request.jwt.claim.role = 'authenticated'`);
res = await tryq(`update profiles set is_admin = true where id = 'bbbbbbbb-0000-4000-8000-000000000001'`);
ok("user cannot make self admin", !!res.e);
res = await tryq(`select set_order_status($1, 'cancelled')`, [order.id]);
ok("normal user cannot change order", !!res.e);
res = await tryq(`update contact_messages set handled = true where id = $1 returning id`, [msgId]);
ok("normal user cannot tick messages", (res.r?.rows.length ?? 0) === 0);
await db.exec(`set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001'`);
res = await tryq(`select set_order_status($1, 'cancelled')`, [order.id]);
ok("admin cancels order: " + (res.e ?? ""), !!res.r);
await db.exec(`reset role`);
const st = (await db.query(`select quantity from product_stock where product_id='11111111-0000-4000-8000-000000000001' and size='M'`)).rows[0];
ok("stock restored to 4 after cancel (got " + st.quantity + ")", st.quantity === 4);
await db.exec(`set role authenticated`);
res = await tryq(`update contact_messages set handled = true where id = $1 returning id`, [msgId]);
ok("admin ticks message", res.r?.rows.length === 1);
res = await tryq(`update contact_messages set message = 'changed' where id = $1`, [msgId]);
ok("admin cannot rewrite customer message", !!res.e);

if (failures) { console.error(`\n${failures} test(s) FAILED`); process.exit(1); }
console.log("\nall tests passed");
