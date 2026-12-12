import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const root = `${here}../`;
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(readFileSync(`${here}supabase-stubs.sql`, "utf8"));
await db.exec(readFileSync(root + "schema.sql", "utf8"));
console.log("schema OK");
await db.exec(readFileSync(root + "schema.sql", "utf8"));
console.log("schema re-run OK");
await db.exec(readFileSync(root + "seed.sql", "utf8"));
console.log("seed OK", (await db.query("select count(*)::int n from products")).rows[0], (await db.query("select count(*)::int n from product_stock")).rows[0]);
await db.exec(readFileSync(root + "seed.sql", "utf8"));
console.log("seed re-run OK");

// signup trigger
await db.query(`insert into auth.users (email, raw_user_meta_data) values ('a@b.c', '{"full_name":"Test","early_access":true}')`);
console.log("profile", (await db.query("select full_name, early_access, is_admin from profiles")).rows[0]);

// create_order: tee M has 4
const order = (qty) => db.query(`select create_order($1::jsonb, $2::jsonb) r`, [
  JSON.stringify({ email: "x@y.z", phone: "0100", full_name: "X", region: "EG", currency: "EGP", locale: "en", subtotal: 1800 * qty, shipping: 80, total: 1800 * qty + 80, payment_provider: "cod", payment_method: "cod", notes: "", shipping_address: { line1: "a" } }),
  JSON.stringify([{ product_id: "11111111-0000-4000-8000-000000000001", product_slug: "training-tee-black-silver", name: "Tee", size: "M", quantity: qty, unit_price: 1800, image: "/x.jpg" },
                  { product_id: "11111111-0000-4000-8000-000000000010", product_slug: "storm-hoodie-indigo", name: "Storm", size: "L", quantity: 2, unit_price: 4200, image: "/x.jpg" }]),
]);
const r = (await order(3)).rows[0].r;
console.log("order", r.order_number, (await db.query("select size, quantity from product_stock where product_id='11111111-0000-4000-8000-000000000001' and size='M'")).rows[0]);
console.log("editions", (await db.query("select name, edition_numbers from order_items where order_id=$1", [r.id])).rows);
try { await order(3); console.log("ERROR: oversold!"); } catch (e) { console.log("oversell blocked:", e.message); }
console.log("stock after failed order (should still be 1)", (await db.query("select quantity from product_stock where product_id='11111111-0000-4000-8000-000000000001' and size='M'")).rows[0]);
await db.exec(`set request.jwt.claim.role = 'service_role'`);
await db.query("select release_order_stock($1)", [r.id]);
await db.query("select release_order_stock($1)", [r.id]);
console.log("after release x2 (should be 4)", (await db.query("select quantity from product_stock where product_id='11111111-0000-4000-8000-000000000001' and size='M'")).rows[0]);
