import { useState } from "react";
import type { Drop } from "@/lib/types";
import { btn, db, ErrorNote, input, Loading, loadAdminCatalog, num, str, useAdminData } from "./shared";

// Drop times are typed in Cairo time (UTC+2, Egypt has no daylight saving at the moment).
const toCairo = (iso: string) => new Date(new Date(iso).getTime() + 2 * 3600_000).toISOString().slice(0, 16);

export function Drops() {
  const { data, error, reload } = useAdminData(loadAdminCatalog);
  // A new drop defaults to two weeks from when the page opened.
  const [defaultRelease] = useState(() => new Date(Date.now() + 14 * 86400_000).toISOString());
  if (error) return <ErrorNote error={error} retry={reload} />;
  if (!data) return <Loading />;
  const blank: Drop = {
    slug: "",
    number: data.drops.length + 1,
    name: { en: "", ar: "" },
    description: { en: "", ar: "" },
    collection: data.collections[0]?.slug ?? "",
    releaseAt: defaultRelease,
    earlyAccessHours: 24,
    editionSize: 150,
    image: "",
  };
  return (
    <div className="space-y-10 pb-20">
      <h1 className="display text-xl">Drops</h1>
      <p className="text-sm text-mute">Release times are in Cairo time. Members can buy “early-access hours” before the release.</p>
      {[...data.drops, blank].map((d) => (
        <DropForm key={d.slug || "new"} d={d} collections={data.collections} onSaved={reload} />
      ))}
    </div>
  );
}

function DropForm({ d, collections, onSaved }: { d: Drop; collections: { slug: string; name: { en: string } }[]; onSaved: () => void }) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("saving");
    setError(null);
    const release = new Date(`${str(f, "release_at")}:00+02:00`);
    if (Number.isNaN(release.getTime())) {
      setState("idle");
      return setError("Invalid date");
    }
    const row = {
      slug: str(f, "slug").toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      number: num(f, "number"),
      name_en: str(f, "name_en"),
      name_ar: str(f, "name_ar"),
      description_en: str(f, "description_en"),
      description_ar: str(f, "description_ar"),
      collection_slug: str(f, "collection_slug"),
      release_at: release.toISOString(),
      early_access_hours: Math.max(0, Math.floor(num(f, "early_access_hours"))),
      edition_size: num(f, "edition_size") || null,
      image: str(f, "image") || "/editorial/drop-02-board.jpg",
    };
    const c = await db();
    const res = d.slug ? await c.from("drops").update(row).eq("slug", d.slug) : await c.from("drops").insert(row);
    if (res.error) {
      setState("idle");
      return setError(res.error.message);
    }
    setState("saved");
    onSaved();
  }
  return (
    <form onSubmit={save} className="grid gap-4 border border-graphite p-5 sm:grid-cols-3">
      <p className="label sm:col-span-3">{d.slug ? d.name.en : "New drop"}</p>
      <label className="text-xs text-mute">Slug<input name="slug" defaultValue={d.slug} required className={input} dir="ltr" /></label>
      <label className="text-xs text-mute">Number<input name="number" type="number" defaultValue={d.number} className={input} /></label>
      <label className="text-xs text-mute">Collection
        <select name="collection_slug" defaultValue={d.collection} className={input}>
          {collections.map((c) => <option key={c.slug} value={c.slug}>{c.name.en}</option>)}
        </select>
      </label>
      <label className="text-xs text-mute">Name (EN)<input name="name_en" defaultValue={d.name.en} required className={input} /></label>
      <label className="text-xs text-mute">Name (AR)<input name="name_ar" defaultValue={d.name.ar} dir="rtl" required className={input} /></label>
      <label className="text-xs text-mute">Image URL<input name="image" defaultValue={d.image} className={input} dir="ltr" /></label>
      <label className="text-xs text-mute sm:col-span-3">Description (EN)<textarea name="description_en" defaultValue={d.description.en} className={input} rows={2} /></label>
      <label className="text-xs text-mute sm:col-span-3">Description (AR)<textarea name="description_ar" defaultValue={d.description.ar} dir="rtl" className={input} rows={2} /></label>
      <label className="text-xs text-mute">Release (Cairo time)<input name="release_at" type="datetime-local" defaultValue={toCairo(d.releaseAt)} required className={input} dir="ltr" /></label>
      <label className="text-xs text-mute">Early-access hours<input name="early_access_hours" type="number" min={0} defaultValue={d.earlyAccessHours} className={input} /></label>
      <label className="text-xs text-mute">Edition size per style<input name="edition_size" type="number" min={0} defaultValue={d.editionSize ?? ""} className={input} /></label>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button disabled={state === "saving"} className={btn}>{state === "saving" ? "Saving…" : "Save drop"}</button>
        {state === "saved" && <span role="status" className="text-xs text-ok">Saved.</span>}
        {error && <span role="alert" className="text-xs text-danger">{error}</span>}
      </div>
    </form>
  );
}
