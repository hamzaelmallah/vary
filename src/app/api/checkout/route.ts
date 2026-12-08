import { NextResponse } from "next/server";
import { z } from "zod";
import { dropFor, getCatalogForCheckout } from "@/lib/catalog";
import { cancelOrder, getOrderById, sendOrderConfirmation } from "@/lib/orders";
import { providerFor } from "@/lib/payments";
import { REGIONS, REGION_CODES, shippingFor } from "@/lib/regions";
import { site } from "@/lib/site";
import { purchasable } from "@/lib/stock";
import { getAdminSupabase, getServerSupabase, getViewer } from "@/lib/supabase/server";
import type { RegionCode } from "@/lib/types";

const Body = z.object({
  locale: z.enum(["en", "ar"]),
  region: z.enum(REGION_CODES as [RegionCode, ...RegionCode[]]),
  method: z.enum(["card", "cod"]),
  saveAddress: z.boolean().optional(),
  customer: z.object({
    email: z.email().max(200),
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
  items: z
    .array(z.object({ productId: z.string().min(1), size: z.string().min(1).max(4), quantity: z.number().int().min(1).max(10) }))
    .min(1)
    .max(30),
});

const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "validation", issues: parsed.error.issues.slice(0, 5) }, 400);
  const b = parsed.data;
  const region = REGIONS[b.region];
  if (!region.methods.includes(b.method)) return json({ error: "validation" }, 400);
  if (b.region === "US" && !/^\d{5}(-\d{4})?$/.test(b.address.postalCode)) return json({ error: "validation" }, 400);

  const db = getAdminSupabase();
  const provider = providerFor(region.currency, b.method);
  if (!db || !provider || !provider.isConfigured()) return json({ error: "not_configured" }, 503);

  const [catalog, viewer] = await Promise.all([getCatalogForCheckout(), getViewer()]);
  const currency = region.currency;

  // Re-price every line on the server; never trust prices from the browser.
  const lines = [];
  for (const item of b.items) {
    const p = catalog.products.find((x) => x.id === item.productId);
    if (!p || !p.active || !(item.size in p.stock)) return json({ error: "out_of_stock", productId: item.productId, size: item.size, available: 0 }, 409);
    if (!purchasable(p, dropFor(catalog, p), viewer.isMember)) return json({ error: "not_released", productId: p.id }, 403);
    const available = p.stock[item.size as keyof typeof p.stock] ?? 0;
    if (available < item.quantity) return json({ error: "out_of_stock", productId: p.id, size: item.size, available }, 409);
    lines.push({
      product_id: p.id,
      product_slug: p.slug,
      name: p.name.en,
      size: item.size,
      quantity: item.quantity,
      unit_price: p.prices[currency],
      image: p.images.front,
    });
  }
  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const shipping = shippingFor(b.region, b.address.area, subtotal);
  const total = subtotal + shipping;

  // create_order() locks the stock rows, checks and decrements stock, and assigns edition numbers.
  const { data: created, error } = await db.rpc("create_order", {
    p_order: {
      user_id: viewer.user?.id ?? null,
      email: b.customer.email.toLowerCase(),
      phone: b.customer.phone,
      full_name: b.customer.fullName,
      region: b.region,
      currency,
      locale: b.locale,
      subtotal,
      shipping,
      total,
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
    console.error("[checkout] create_order failed", error);
    return json({ error: "server" }, 500);
  }
  const order = created as { id: string; order_number: string; public_token: string };

  if (b.saveAddress && viewer.user) {
    const userDb = await getServerSupabase();
    await userDb?.from("addresses").insert({
      user_id: viewer.user.id,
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

  const origin = process.env.NEXT_PUBLIC_SITE_URL ? site.url : new URL(req.url).origin;
  const urls = {
    success: `${origin}/${b.locale}/checkout/success?order=${encodeURIComponent(order.order_number)}&token=${order.public_token}`,
    cancel: `${origin}/${b.locale}/checkout?cancelled=1`,
    webhook: `${origin}/api/webhooks/${provider.id}`,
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
    if (full) await sendOrderConfirmation(full);
    return json({ url: urls.success });
  } catch (e) {
    console.error("[checkout] payment creation failed", e);
    await cancelOrder(order.id);
    return json({ error: "payment" }, 502);
  }
}
