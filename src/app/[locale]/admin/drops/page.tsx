import { loadCatalog } from "@/lib/catalog";
import { getServerSupabase } from "@/lib/supabase/server";
import { saveDrop } from "../actions";

const input = "w-full border border-graphite bg-ink px-3 py-2.5 text-sm text-bone";
// datetime-local wants "YYYY-MM-DDTHH:mm" in the admin's browser time; we show Cairo time.
const toLocal = (iso: string) => new Date(new Date(iso).getTime() + 2 * 3600_000).toISOString().slice(0, 16);

export default async function AdminDrops() {
  const db = await getServerSupabase();
  const { drops, collections } = await loadCatalog(db, true);
  const blank = { slug: "", number: drops.length + 1, name: { en: "", ar: "" }, description: { en: "", ar: "" }, collection: collections[0]?.slug ?? "", releaseAt: new Date().toISOString(), earlyAccessHours: 24, editionSize: 150, image: "" };
  return (
    <div className="space-y-10 pb-20">
      <h1 className="display text-xl">Drops</h1>
      <p className="text-sm text-mute">Release times are entered in Cairo time (UTC+2) and must include the timezone. Members can buy {"<early access hours>"} before release.</p>
      {[...drops, blank].map((d) => (
        <form key={d.slug || "new"} action={saveDrop} className="grid gap-4 border border-graphite p-5 sm:grid-cols-3">
          <input type="hidden" name="original_slug" value={d.slug} />
          <p className="label sm:col-span-3">{d.slug ? d.name.en : "New drop"}</p>
          <label className="text-xs text-mute">Slug<input name="slug" defaultValue={d.slug} required className={input} /></label>
          <label className="text-xs text-mute">Number<input name="number" type="number" defaultValue={d.number} className={input} /></label>
          <label className="text-xs text-mute">Collection
            <select name="collection_slug" defaultValue={d.collection} className={input}>
              {collections.map((c) => <option key={c.slug} value={c.slug}>{c.name.en}</option>)}
            </select>
          </label>
          <label className="text-xs text-mute">Name (EN)<input name="name_en" defaultValue={d.name.en} required className={input} /></label>
          <label className="text-xs text-mute">Name (AR)<input name="name_ar" defaultValue={d.name.ar} dir="rtl" required className={input} /></label>
          <label className="text-xs text-mute">Image URL<input name="image" defaultValue={d.image} className={input} /></label>
          <label className="text-xs text-mute sm:col-span-3">Description (EN)<textarea name="description_en" defaultValue={d.description.en} className={input} rows={2} /></label>
          <label className="text-xs text-mute sm:col-span-3">Description (AR)<textarea name="description_ar" defaultValue={d.description.ar} dir="rtl" className={input} rows={2} /></label>
          <label className="text-xs text-mute">Release (Cairo time)
            <input name="release_at" type="text" defaultValue={`${toLocal(d.releaseAt)}+02:00`} placeholder="2027-01-15T19:00+02:00" required className={input} dir="ltr" />
          </label>
          <label className="text-xs text-mute">Early-access hours<input name="early_access_hours" type="number" defaultValue={d.earlyAccessHours} className={input} /></label>
          <label className="text-xs text-mute">Edition size per style<input name="edition_size" type="number" defaultValue={d.editionSize ?? ""} className={input} /></label>
          <div className="sm:col-span-3"><button className="border border-silver px-6 py-2.5 text-xs tracking-[0.25em] uppercase hover:bg-silver hover:text-ink">Save drop</button></div>
        </form>
      ))}
    </div>
  );
}
