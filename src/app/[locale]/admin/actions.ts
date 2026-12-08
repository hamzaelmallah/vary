"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders";
import { REGIONS, REGION_CODES } from "@/lib/regions";
import { getServerSupabase, getViewer } from "@/lib/supabase/server";
import { CATEGORIES, SIZES, type Category } from "@/lib/types";

/** Every admin action re-checks the admin flag; Row Level Security also enforces it. */
async function adminDb() {
  const viewer = await getViewer();
  const db = await getServerSupabase();
  if (!db || !viewer.isAdmin) throw new Error("Not authorised");
  return db;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => {
  const v = Number(f.get(k));
  return Number.isFinite(v) ? v : 0;
};

async function upload(db: Awaited<ReturnType<typeof adminDb>>, file: File, slug: string, name: string) {
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${slug}/${name}-${Date.now()}.${ext}`;
  const { error } = await db.storage.from("product-images").upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

export async function saveProduct(formData: FormData) {
  const db = await adminDb();
  const id = str(formData, "id");
  const slug = str(formData, "slug").toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  if (!slug) throw new Error("Slug is required");
  const category = str(formData, "category") as Category;
  if (!CATEGORIES.includes(category)) throw new Error("Unknown category");

  const prices: Record<string, number> = {};
  for (const c of REGION_CODES) prices[REGIONS[c].currency] = num(formData, `price_${REGIONS[c].currency}`);

  const images = {
    front: str(formData, "image_front"),
    back: str(formData, "image_back") || undefined,
    details: str(formData, "image_details").split("\n").map((s) => s.trim()).filter(Boolean),
  };
  const front = formData.get("upload_front");
  if (front instanceof File && front.size > 0) images.front = await upload(db, front, slug, "front");
  const back = formData.get("upload_back");
  if (back instanceof File && back.size > 0) images.back = await upload(db, back, slug, "back");
  for (const [i, f] of formData.getAll("upload_details").entries()) {
    if (f instanceof File && f.size > 0) images.details.push(await upload(db, f, slug, `detail-${i}`));
  }
  if (!images.front) throw new Error("A front image is required");

  const fit = str(formData, "fit");
  const row = {
    slug,
    collection_slug: str(formData, "collection_slug"),
    category,
    name_en: str(formData, "name_en"),
    name_ar: str(formData, "name_ar"),
    description_en: str(formData, "description_en"),
    description_ar: str(formData, "description_ar"),
    materials_en: str(formData, "materials_en"),
    materials_ar: str(formData, "materials_ar"),
    colour_name_en: str(formData, "colour_name_en"),
    colour_name_ar: str(formData, "colour_name_ar"),
    colour_hex: str(formData, "colour_hex") || "#0A0A0B",
    prices,
    images,
    fit,
    drop_slug: str(formData, "drop_slug") || null,
    edition_size: num(formData, "edition_size") || null,
    featured: formData.get("featured") === "on",
    look_group: str(formData, "look_group") || null,
    sort: num(formData, "sort"),
    active: formData.get("active") === "on",
  };

  const saved = id
    ? await db.from("products").update(row).eq("id", id).select("id").single()
    : await db.from("products").insert(row).select("id").single();
  if (saved.error) throw new Error(saved.error.message);
  const productId = saved.data.id as string;

  const sizes = fit === "one-size" ? (["OS"] as const) : SIZES;
  const stock = sizes.map((s) => ({ product_id: productId, size: s, quantity: Math.max(0, Math.floor(num(formData, `stock_${s}`))) }));
  const st = await db.from("product_stock").upsert(stock, { onConflict: "product_id,size" });
  if (st.error) throw new Error(st.error.message);
  // Remove sizes that no longer apply (e.g. switched to one-size).
  await db.from("product_stock").delete().eq("product_id", productId).not("size", "in", `(${sizes.join(",")})`);

  revalidatePath("/", "layout");
  redirect(`/${str(formData, "locale") || "en"}/admin/products?saved=${slug}`);
}

export async function updateOrderStatus(formData: FormData) {
  const db = await adminDb();
  const status = str(formData, "status") as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) throw new Error("Bad status");
  const id = str(formData, "id");
  const { data: before } = await db.from("orders").select("status").eq("id", id).single();
  const { error } = await db.from("orders").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  // Cancelling an order that still holds stock puts the stock back.
  if (status === "cancelled" && before?.status !== "cancelled") await db.rpc("release_order_stock", { p_order_id: id });
  revalidatePath("/", "layout");
}

export async function saveDrop(formData: FormData) {
  const db = await adminDb();
  const release = new Date(str(formData, "release_at"));
  if (Number.isNaN(release.getTime())) throw new Error("Invalid date");
  const row = {
    slug: str(formData, "slug"),
    number: num(formData, "number"),
    name_en: str(formData, "name_en"),
    name_ar: str(formData, "name_ar"),
    description_en: str(formData, "description_en"),
    description_ar: str(formData, "description_ar"),
    collection_slug: str(formData, "collection_slug"),
    release_at: release.toISOString(),
    early_access_hours: Math.max(0, Math.floor(num(formData, "early_access_hours"))),
    edition_size: num(formData, "edition_size") || null,
    image: str(formData, "image") || "/editorial/drop-02-board.jpg",
  };
  const original = str(formData, "original_slug");
  const res = original ? await db.from("drops").update(row).eq("slug", original) : await db.from("drops").insert(row);
  if (res.error) throw new Error(res.error.message);
  revalidatePath("/", "layout");
}
