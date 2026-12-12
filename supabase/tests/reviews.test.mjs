import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const root = `${here}../`;
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(readFileSync(`${here}supabase-stubs.sql`, "utf8"));
await db.exec(readFileSync(root + "schema.sql", "utf8"));
await db.exec(readFileSync(root + "schema.sql", "utf8")); // must be safe to re-run
await db.exec(readFileSync(root + "seed.sql", "utf8"));
// Supabase grants everything by default; the schema's own revokes must then still hold.
await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role`);
await db.exec(`revoke insert, update on public.reviews from anon, authenticated; grant update (status) on public.reviews to authenticated;`);
const ok = (label, v) => { console.log((v ? "PASS " : "FAIL ") + label); if (!v) process.exitCode = 1; };
const tryq = async (q, p) => { try { return { r: await db.query(q, p) }; } catch (e) { return { e: e.message }; } };
const P = "11111111-0000-4000-8000-000000000001", A = "aaaaaaaa-0000-4000-8000-000000000001", U = "bbbbbbbb-0000-4000-8000-000000000001", V = "cccccccc-0000-4000-8000-000000000001";
await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1,'admin@x.com','{}'), ($2,'user@x.com','{"full_name":"Hamza Elmallah"}'), ($3,'v@x.com','{"full_name":"Sara Adel"}')`, [A, U, V]);
await db.query(`update profiles set is_admin = true where id = $1`, [A]);
await db.query(`update profiles set full_name = 'Hamza Elmallah' where id = $1`, [U]);
await db.query(`update profiles set full_name = 'Sara Adel' where id = $1`, [V]);
// V bought the product (paid order)
const order = (await db.query(`select create_order($1::jsonb, $2::jsonb) r`, [
  JSON.stringify({ email: "v@x.com", phone: "0100", full_name: "Sara", region: "EG", currency: "EGP", locale: "en", subtotal: 1800, shipping: 80, total: 1880, payment_provider: "cod", payment_method: "cod", shipping_address: { line1: "a" }, user_id: V }),
  JSON.stringify([{ product_id: P, product_slug: "t", name: "Tee", size: "M", quantity: 1, unit_price: 1800, image: "/x.jpg" }]),
])).rows[0].r;
await db.query(`update orders set user_id = $2, status = 'paid' where id = $1`, [order.id, V]);

await db.exec(`set request.headers = '{"cf-connecting-ip":"1.2.3.4"}'; set role anon`);
let res = await tryq(`select submit_review($1, 5, 'true', 'M', 'Great', 'Really great tee, fits well')`, [P]);
ok("anon cannot review: " + (res.e ?? "").slice(0, 50), !!res.e);
res = await tryq(`insert into reviews (product_id, user_id, author_name, rating, fit, body) values ($1, $2, 'X', 5, 'true', 'fake review text here')`, [P, U]);
ok("anon direct insert blocked", !!res.e);

await db.exec(`set role authenticated; set request.jwt.claim.role = 'authenticated'; set request.jwt.claim.sub = '${U}'`);
res = await tryq(`select submit_review($1, 6, 'true', 'M', '', 'Really great tee, fits well')`, [P]);
ok("rating 6 rejected", !!res.e);
res = await tryq(`select submit_review($1, 4, 'true', 'M', '', 'short')`, [P]);
ok("short body rejected", !!res.e);
res = await tryq(`select submit_review($1, 4, 'small', 'M', 'Snug', 'Runs a little small on me')`, [P]);
ok("user submits review: " + (res.e ?? ""), !!res.r);
let row = (await tryq(`select * from reviews where user_id = $1`, [U])).r?.rows[0];
ok("own pending review visible to author", row?.status === "pending");
ok("author name is first name + initial (" + row?.author_name + ")", row?.author_name === "Hamza E.");
ok("not verified without purchase", row?.verified === false);
res = await tryq(`update reviews set status = 'approved' where user_id = $1 returning id`, [U]);
ok("user cannot approve own review", !!res.e || res.r.rows.length === 0);
res = await tryq(`update reviews set rating = 5 where user_id = $1 returning id`, [U]);
ok("user cannot edit rating directly", !!res.e || res.r.rows.length === 0);
res = await tryq(`insert into reviews (product_id, user_id, author_name, rating, fit, body, status, verified) values ($1, $2, 'X', 5, 'true', 'fake review text here', 'approved', true)`, [P, U]);
ok("user direct insert blocked", !!res.e);

await db.exec(`set request.jwt.claim.sub = '${V}'`);
res = await tryq(`select submit_review($1, 5, 'true', 'M', 'Perfect', 'Perfect fit and heavy cotton')`, [P]);
ok("buyer submits review", !!res.r);
row = (await tryq(`select * from reviews where user_id = $1`, [V])).r?.rows[0];
ok("buyer is verified", row?.verified === true);
res = await tryq(`select count(*)::int n from reviews`);
ok("buyer sees only own (pending) review, not others' pending", res.r?.rows[0].n === 1);

await db.exec(`set request.jwt.claim.sub = '${A}'`);
res = await tryq(`select count(*)::int n from reviews`);
ok("admin sees all", res.r?.rows[0].n === 2);
res = await tryq(`update reviews set status = 'approved' where user_id = $1 returning id`, [V]);
ok("admin approves", res.r?.rows.length === 1);
res = await tryq(`update reviews set body = 'edited by admin text' where user_id = $1`, [V]);
ok("admin cannot rewrite a review", !!res.e);

await db.exec(`set role anon; set request.jwt.claim.sub = ''; set request.jwt.claim.role = ''`);
res = await tryq(`select author_name from reviews`);
ok("public sees only approved (" + res.r?.rows.map((r) => r.author_name) + ")", res.r?.rows.length === 1 && res.r.rows[0].author_name === "Sara A.");

await db.exec(`set role authenticated; set request.jwt.claim.role = 'authenticated'; set request.jwt.claim.sub = '${V}'`);
res = await tryq(`select submit_review($1, 3, 'large', 'L', '', 'Changed my mind, a bit roomy')`, [P]);
row = (await tryq(`select * from reviews where user_id = $1`, [V])).r?.rows;
ok("editing replaces (one row) and goes back to pending", row?.length === 1 && row[0].status === "pending" && row[0].rating === 3);
for (let i = 0; i < 5; i++) res = await tryq(`select submit_review($1, 3, 'large', 'L', '', 'Spam attempt number ${i} here')`, [P]);
ok("rate limited after a burst: " + (res.e ?? "none"), (res.e ?? "").includes("rate_limited"));
