import { z } from "zod";
import { dropFor, loadCatalog } from "../../src/lib/catalog";
import { REGIONS, REGION_CODES, shippingFor } from "../../src/lib/regions";
import { applyPromo, normalizeCode, type Promo } from "../../src/lib/promo";
import { validPhone } from "../../src/lib/phone";
import { EDITION_LIMIT_PER_ORDER, purchasable } from "../../src/lib/stock";
import type { RegionCode } from "../../src/lib/types";
import { absoluteUrl, getAdminSupabase, getViewer, init, json, type Env } from "../_lib/env";
import { cancelOrder, getOrderById, sendOrderConfirmation } from "../_lib/orders";
import { providerFor } from "../_lib/payments";

const Body = z.object({
  locale: z.enum(["en", "ar"]),
  region: z.enum(REGION_CODES as [RegionCode, ...RegionCode[]]),
  method: z.enum(["card", "cod"]),
  saveAddress: z.boolean().optional(),
  customer: z.object({
    email: z.email().max(254),
    fullName: z.string().trim().min(3).max(120),
    phone: z.string().trim().min(8).max(30),
  }),
  address: z.object({
    area: z.string().min(2).max(60),
    city: z.string().trim().min(2).max(80),
    line1: z.string().trim().min(4).max(200),
    line2: z.string().trim().max(200).optional().default(""),
    postalCode: z.string().trim().max(12).optional().default(""),
    country: z.string().length(2),
  }),
  notes: z.string().max(500).optional().default(""),
  promoCode: z.string().max(40).optional(),
  items: z
    .array(z.object({ productId: z.string().min(1).max(64), size: z.string().min(1).max(4), quantity: z.number().int().min(1).max(10) }))
    .min(1)
    .max(30),
});

/** POST /api/checkout: re-prices the cart, reserves stock, then starts payment (or places a cash-on-delivery order). */
export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  const req = ctx.request;
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return json({ error: "validation" }, 413);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "validation", issues: parsed.error.issues.slice(0, 5) }, 400);
  const b = parsed.data;
  const region = REGIONS[b.region];
  if (!region.methods.includes(b.method)) return json({ error: "validation" }, 400);
  if (b.region === "US" && !/^\d{5}(-\d{4})?$/.test(b.address.postalCode)) return json({ error: "validation" }, 400);
  if (!validPhone(b.region, b.customer.phone)) return json({ error: "validation" }, 400);

  const db = getAdminSupabase();
  const provider = providerFor(region.currency, b.method);
  if (!db || !provider || !provider.isConfigured()) return json({ error: "not_configured" }, 503);

  // Basic abuse protection: at most 10 checkout attempts per visitor per 10 minutes.
  const ip = req.headers.get("cf-connecting-ip") ?? "unknown";
  const { data: allowed } = await db.rpc("hit_rate_limit_for", { p_key: `checkout:${ip}`, p_max: 10, p_window_seconds: 600 });
  if (allowed === false) return json({ error: "rate_limited" }, 429);

  // Unpaid card orders older than 90 minutes give their stock back first (shoppers who closed the payment page).
  await db.rpc("expire_unpaid_orders", { p_minutes: 90 });

  const [catalog, viewer] = await Promise.all([loadCatalog(db), getViewer(req)]);
  if (catalog.source !== "supabase") return json({ error: "not_configured" }, 503);
  const currency = region.currency;

  // Re-price every line here; never trust prices from the browser.
  const lines = [];
  for (const item of b.items) {
    const p = catalog.products.find((x) => x.id === item.productId);
    if (!p || !p.active || !(item.size in p.stock)) return json({ error: "out_of_stock", productId: item.productId, size: item.size, available: 0 }, 409);
    if (!purchasable(p, dropFor(catalog, p), viewer.isMember)) return json({ error: "not_released", productId: p.id }, 403);
    if (p.editionSize) {
      const same = b.items.filter((x) => x.productId === p.id).reduce((n, x) => n + x.quantity, 0);
      if (same > EDITION_LIMIT_PER_ORDER) return json({ error: "limit", productId: p.id, size: item.size, limit: EDITION_LIMIT_PER_ORDER }, 409);
    }
    const available = p.stock[item.size as keyof typeof p.stock] ?? 0;
    if (available < item.quantity) return json({ error: "out_of_stock", productId: p.id, size: item.size, available }, 409);
    lines.push({ product_id: p.id, product_slug: p.slug, name: p.name.en, size: item.size, quantity: item.quantity, unit_price: p.prices[currency], image: p.images.front });
  }
  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);

  // Promo code: read it here (never trust the browser's maths). create_order() counts the use atomically.
  let promo: Promo | null = null;
  const code = b.promoCode ? normalizeCode(b.promoCode) : "";
  if (code) {
    const { data: row } = await db.from("promo_codes").select("*").eq("code", code).maybeSingle();
    const nowMs = Date.now();
    const ok =
      row &&
      row.active &&
      (!row.starts_at || new Date(row.starts_at).getTime() <= nowMs) &&
      (!row.ends_at || new Date(row.ends_at).getTime() >= nowMs) &&
      (row.max_uses == null || row.uses < row.max_uses) &&
      (row.kind !== "amount" || row.amounts?.[currency] != null);
    const minimum = row?.min_subtotal?.[currency] ?? null;
    if (!ok || (minimum != null && subtotal < minimum)) return json({ error: "promo" }, 409);
    promo = { code, kind: row.kind, percent: row.percent, amount: row.amounts?.[currency] ?? null, minimum };
  }
  const priced = applyPromo(promo, currency, subtotal, shippingFor(b.region, b.address.area, subtotal));
  const discount = priced.discount;
  const shipping = priced.shipping;
  const total = subtotal - discount + shipping;

  // create_order() locks the stock rows, checks and decrements stock, and assigns edition numbers.
  const { data: created, error } = await db.rpc("create_order", {
    p_order: {
      user_id: viewer.id,
      email: b.customer.email.toLowerCase(),
      phone: b.customer.phone,
      full_name: b.customer.fullName,
      region: b.region,
      currency,
      locale: b.locale,
      subtotal,
      shipping,
      total,
      discount,
      promo_code: promo?.code ?? null,
      payment_provider: provider.id,
      payment_method: b.method,
      notes: b.notes,
      shipping_address: { ...b.address, full_name: b.customer.fullName, phone: b.customer.phone },
    },
    p_items: lines,
  });
  if (error || !created) {
    const m = /OUT_OF_STOCK:([^:]+):([^:]+):(\d+)/.exec(error?.message ?? "");
    if (m) return json({ error: "out_of_stock", productId: m[1], size: m[2], available: Number(m[3]) }, 409);
    if ((error?.message ?? "").includes("PROMO_INVALID")) return json({ error: "promo" }, 409);
    console.error("[checkout] create_order failed", error);
    return json({ error: "server" }, 500);
  }
  const order = created as { id: string; order_number: string; public_token: string };

  if (b.saveAddress && viewer.id) {
    await db.from("addresses").insert({
      user_id: viewer.id,
      label: null,
      full_name: b.customer.fullName,
      phone: b.customer.phone,
      country: b.region,
      area: b.address.area,
      city: b.address.city,
      line1: b.address.line1,
      line2: b.address.line2 || null,
      postal_code: b.address.postalCode || null,
    });
  }

  const urls = {
    success: absoluteUrl(`/${b.locale}/checkout/success?order=${encodeURIComponent(order.order_number)}&token=${order.public_token}`),
    cancel: absoluteUrl(`/${b.locale}/checkout?cancelled=1`),
    webhook: absoluteUrl(`/api/webhooks/${provider.id}`),
  };

  try {
    const result = await provider.createPayment(
      {
        id: order.id,
        orderNumber: order.order_number,
        publicToken: order.public_token,
        currency,
        locale: b.locale,
        subtotal,
        shipping,
        discount,
        promoCode: promo?.code,
        total,
        email: b.customer.email,
        phone: b.customer.phone,
        fullName: b.customer.fullName,
        address: { line1: b.address.line1, city: b.address.city, area: b.address.area, country: b.region, postalCode: b.address.postalCode },
        lines: lines.map((l) => ({ name: l.name, size: l.size, quantity: l.quantity, unitPrice: l.unit_price, image: l.image })),
      },
      urls,
    );
    if (result.kind === "redirect") {
      await db.from("orders").update({ payment_reference: result.reference }).eq("id", order.id);
      return json({ url: result.url });
    }
    // Cash on delivery: the order is placed now; email the confirmation.
    const full = await getOrderById(order.id);
    if (full) ctx.waitUntil(sendOrderConfirmation(full));
    return json({ url: urls.success });
  } catch (e) {
    console.error("[checkout] payment creation failed", e);
    await cancelOrder(order.id);
    return json({ error: "payment" }, 502);
  }
};
