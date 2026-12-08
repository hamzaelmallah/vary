import { notFound } from "next/navigation";
import { loadCatalog } from "@/lib/catalog";
import { REGIONS, REGION_CODES } from "@/lib/regions";
import { getServerSupabase } from "@/lib/supabase/server";
import { CATEGORIES, SIZES, type Product } from "@/lib/types";
import { saveProduct } from "../../actions";

const input = "w-full border border-graphite bg-ink px-3 py-2.5 text-sm text-bone focus:border-silver focus:outline-none";
const lbl = "mb-1.5 block text-xs text-mute";

function F({ name, label, defaultValue, type = "text", dir, required }: { name: string; label: string; defaultValue?: string | number | null; type?: string; dir?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={name} className={lbl}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} className={input} dir={dir} required={required} step={type === "number" ? "any" : undefined} />
    </div>
  );
}
function T({ name, label, defaultValue, dir, rows = 3 }: { name: string; label: string; defaultValue?: string; dir?: string; rows?: number }) {
  return (
    <div>
      <label htmlFor={name} className={lbl}>{label}</label>
      <textarea id={name} name={name} defaultValue={defaultValue ?? ""} className={input} dir={dir} rows={rows} />
    </div>
  );
}

export default async function EditProduct({ params }: PageProps<"/[locale]/admin/products/[id]">) {
  const { id, locale } = await params;
  const db = await getServerSupabase();
  const catalog = await loadCatalog(db, true);
  const p: Product | undefined = id === "new" ? undefined : catalog.products.find((x) => x.id === id);
  if (id !== "new" && !p) notFound();
  const legend = "label mb-4";

  return (
    <form action={saveProduct} className="space-y-12 pb-20">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <input type="hidden" name="locale" value={locale} />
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
          <F key={c} name={`price_${REGIONS[c].currency}`} label={`Price in ${REGIONS[c].currency}`} type="number" defaultValue={p?.prices[REGIONS[c].currency]} required />
        ))}
      </fieldset>

      <fieldset>
        <legend className={legend}>Stock per size (for one-size items only &quot;OS&quot; is used)</legend>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
          {[...SIZES, "OS" as const].map((s) => (
            <F key={s} name={`stock_${s}`} label={s} type="number" defaultValue={p?.stock[s] ?? 0} />
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className={legend}>Images (paste a URL / path, or upload a file to Supabase Storage)</legend>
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
        <F name="edition_size" label="Numbered edition size (e.g. 150)" type="number" defaultValue={p?.editionSize} />
        <F name="look_group" label="Complete-the-look group" defaultValue={p?.lookGroup} dir="ltr" />
        <F name="sort" label="Sort order" type="number" defaultValue={p?.sort ?? catalog.products.length + 1} />
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="featured" defaultChecked={p?.featured} className="accent-[#C9CBD1]" /> Featured on homepage</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="accent-[#C9CBD1]" /> Visible in shop</label>
      </fieldset>

      <button className="bg-bone px-10 py-4 text-xs tracking-[0.3em] text-ink uppercase hover:bg-silver">Save product</button>
    </form>
  );
}
