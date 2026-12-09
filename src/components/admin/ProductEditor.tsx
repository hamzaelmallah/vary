import { useState } from "react";
import { useParams } from "react-router";
import { useRouter } from "@/i18n/navigation";
import { REGIONS, REGION_CODES } from "@/lib/regions";
import { CATEGORIES, SIZES, type Category, type Product } from "@/lib/types";
import { db, ErrorNote, F, input, lbl, Loading, loadAdminCatalog, num, primary, str, T, uploadImage, useAdminData } from "./shared";

export function ProductEditor() {
  const { id = "new" } = useParams();
  const router = useRouter();
  const { data: catalog, error: loadError, reload } = useAdminData(loadAdminCatalog);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loadError) return <ErrorNote error={loadError} retry={reload} />;
  if (!catalog) return <Loading />;
  const p: Product | undefined = id === "new" ? undefined : catalog.products.find((x) => x.id === id);
  if (id !== "new" && !p) return <ErrorNote error="Product not found." />;

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const c = await db();
      const slug = str(f, "slug").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
      if (!slug) throw new Error("Slug is required");
      const category = str(f, "category") as Category;
      if (!CATEGORIES.includes(category)) throw new Error("Unknown category");
      const prices: Record<string, number> = {};
      for (const code of REGION_CODES) {
        const cur = REGIONS[code].currency;
        prices[cur] = num(f, `price_${cur}`);
        if (prices[cur] <= 0) throw new Error(`Price in ${cur} must be more than 0`);
      }
      const images = {
        front: str(f, "image_front"),
        back: str(f, "image_back") || undefined,
        details: str(f, "image_details").split("\n").map((s) => s.trim()).filter(Boolean),
      };
      const front = f.get("upload_front");
      if (front instanceof File && front.size > 0) images.front = await uploadImage(front, slug, "front");
      const back = f.get("upload_back");
      if (back instanceof File && back.size > 0) images.back = await uploadImage(back, slug, "back");
      for (const [i, file] of f.getAll("upload_details").entries()) {
        if (file instanceof File && file.size > 0) images.details.push(await uploadImage(file, slug, `detail-${i}`));
      }
      if (!images.front) throw new Error("A front image is required");

      const fit = str(f, "fit");
      const row = {
        slug,
        collection_slug: str(f, "collection_slug"),
        category,
        name_en: str(f, "name_en"),
        name_ar: str(f, "name_ar"),
        description_en: str(f, "description_en"),
        description_ar: str(f, "description_ar"),
        materials_en: str(f, "materials_en"),
        materials_ar: str(f, "materials_ar"),
        colour_name_en: str(f, "colour_name_en"),
        colour_name_ar: str(f, "colour_name_ar"),
        colour_hex: str(f, "colour_hex") || "#0A0A0B",
        prices,
        images,
        fit,
        drop_slug: str(f, "drop_slug") || null,
        edition_size: num(f, "edition_size") || null,
        featured: f.get("featured") === "on",
        look_group: str(f, "look_group") || null,
        sort: num(f, "sort"),
        active: f.get("active") === "on",
      };
      const saved = p ? await c.from("products").update(row).eq("id", p.id).select("id").single() : await c.from("products").insert(row).select("id").single();
      if (saved.error) throw new Error(saved.error.message);
      const productId = saved.data.id as string;

      const sizes = fit === "one-size" ? (["OS"] as const) : SIZES;
      const stock = sizes.map((s) => ({ product_id: productId, size: s, quantity: Math.max(0, Math.floor(num(f, `stock_${s}`))) }));
      const st = await c.from("product_stock").upsert(stock, { onConflict: "product_id,size" });
      if (st.error) throw new Error(st.error.message);
      // Remove sizes that no longer apply (e.g. switched to one-size).
      await c.from("product_stock").delete().eq("product_id", productId).not("size", "in", `(${sizes.join(",")})`);
      router.push(`/admin/products?saved=${slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  const legend = "label mb-4";
  return (
    <form onSubmit={save} className="space-y-12 pb-20">
      <h1 className="display text-xl">{p ? p.name.en : "New product"}</h1>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className={legend}>Basics</legend>
        <F name="slug" label="URL slug (e.g. training-tee-black)" defaultValue={p?.slug} required dir="ltr" />
        <div>
          <label htmlFor="collection_slug" className={lbl}>Collection</label>
          <select id="collection_slug" name="collection_slug" defaultValue={p?.collection} className={input}>
            {catalog.collections.map((c) => <option key={c.slug} value={c.slug}>{c.name.en}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="category" className={lbl}>Category</label>
          <select id="category" name="category" defaultValue={p?.category} className={input}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="fit" className={lbl}>Fit</label>
          <select id="fit" name="fit" defaultValue={p?.fit ?? "regular"} className={input}>
            <option value="regular">Regular</option>
            <option value="oversized">Oversized</option>
            <option value="one-size">One size (caps, bags…)</option>
          </select>
        </div>
        <F name="name_en" label="Name (English)" defaultValue={p?.name.en} required />
        <F name="name_ar" label="Name (Arabic)" defaultValue={p?.name.ar} dir="rtl" required />
        <T name="description_en" label="Description (English)" defaultValue={p?.description.en} />
        <T name="description_ar" label="Description (Arabic)" defaultValue={p?.description.ar} dir="rtl" />
        <T name="materials_en" label="Materials (English)" defaultValue={p?.materials.en} rows={2} />
        <T name="materials_ar" label="Materials (Arabic)" defaultValue={p?.materials.ar} dir="rtl" rows={2} />
        <F name="colour_name_en" label="Colour name (English)" defaultValue={p?.colour.name.en} />
        <F name="colour_name_ar" label="Colour name (Arabic)" defaultValue={p?.colour.name.ar} dir="rtl" />
        <F name="colour_hex" label="Swatch colour" type="color" defaultValue={p?.colour.hex ?? "#0A0A0B"} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className={legend}>Prices (set each currency by hand, no conversion)</legend>
        {REGION_CODES.map((c) => (
          <F key={c} name={`price_${REGIONS[c].currency}`} label={`Price in ${REGIONS[c].currency}`} type="number" min={1} defaultValue={p?.prices[REGIONS[c].currency]} required />
        ))}
      </fieldset>

      <fieldset>
        <legend className={legend}>Stock per size (for one-size items only &quot;OS&quot; is used)</legend>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
          {[...SIZES, "OS" as const].map((s) => (
            <F key={s} name={`stock_${s}`} label={s} type="number" min={0} defaultValue={p?.stock[s] ?? 0} />
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className={legend}>Images (paste a URL / path, or upload: photos are resized and converted to WebP for you)</legend>
        <F name="image_front" label="Front image URL" defaultValue={p?.images.front} dir="ltr" />
        <div><label htmlFor="upload_front" className={lbl}>…or upload front</label><input id="upload_front" name="upload_front" type="file" accept="image/*" className="text-xs" /></div>
        <F name="image_back" label="Back image URL" defaultValue={p?.images.back} dir="ltr" />
        <div><label htmlFor="upload_back" className={lbl}>…or upload back</label><input id="upload_back" name="upload_back" type="file" accept="image/*" className="text-xs" /></div>
        <T name="image_details" label="Detail image URLs (one per line)" defaultValue={p?.images.details.join("\n")} dir="ltr" />
        <div><label htmlFor="upload_details" className={lbl}>…add detail images</label><input id="upload_details" name="upload_details" type="file" accept="image/*" multiple className="text-xs" /></div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className={legend}>Drop &amp; display</legend>
        <div>
          <label htmlFor="drop_slug" className={lbl}>Drop (optional)</label>
          <select id="drop_slug" name="drop_slug" defaultValue={p?.dropSlug ?? ""} className={input}>
            <option value="">— not in a drop —</option>
            {catalog.drops.map((d) => <option key={d.slug} value={d.slug}>{d.name.en}</option>)}
          </select>
        </div>
        <F name="edition_size" label="Numbered edition size (e.g. 150)" type="number" min={0} defaultValue={p?.editionSize} />
        <F name="look_group" label="Complete-the-look group" defaultValue={p?.lookGroup} dir="ltr" />
        <F name="sort" label="Sort order" type="number" defaultValue={p?.sort ?? catalog.products.length + 1} />
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="featured" defaultChecked={p?.featured} className="accent-[#C9CBD1]" /> Featured on homepage</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="accent-[#C9CBD1]" /> Visible in shop</label>
      </fieldset>

      {error && <ErrorNote error={error} />}
      <button disabled={busy} className={primary}>{busy ? "Saving…" : "Save product"}</button>
    </form>
  );
}
