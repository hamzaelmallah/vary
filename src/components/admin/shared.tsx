import { useCallback, useEffect, useState } from "react";
import { tryRead } from "@/lib/net";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadCatalog } from "@/lib/catalog";
import { getSupabase } from "@/lib/supabase.js";
import type { Catalog } from "@/lib/types";

export const input = "w-full border border-graphite bg-ink px-3 py-2.5 text-sm text-bone focus:border-silver focus:outline-none";
export const lbl = "mb-1.5 block text-xs text-mute";
export const btn = "border border-silver px-5 py-2.5 text-xs tracking-[0.25em] uppercase hover:bg-silver hover:text-ink disabled:opacity-50";
export const primary = "bg-bone px-10 py-4 text-xs tracking-[0.3em] text-ink uppercase hover:bg-silver disabled:opacity-50";

export async function db(): Promise<SupabaseClient> {
  const c = await getSupabase();
  if (!c) throw new Error("Supabase is not configured");
  return c;
}

/** Load something once (and again on reload()), with loading / error states. */
export function useAdminData<T>(fn: (c: SupabaseClient) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      const read = await tryRead(async () => fn(await db()));
      if (read.failed) throw new Error("Couldn't reach the database. Check your connection and try again.");
      setData(read.data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [fn]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);
  return { data, error, reload };
}

export const loadAdminCatalog = (c: SupabaseClient): Promise<Catalog> => loadCatalog(c, true);

export function Loading() {
  return <p role="status" className="py-10 text-sm text-mute">Loading…</p>;
}
export function ErrorNote({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div role="alert" className="border border-danger/50 p-4 text-sm text-danger">
      {error} {retry && <button onClick={retry} className="ms-3 underline">Try again</button>}
    </div>
  );
}

export function F({ name, label, defaultValue, type = "text", dir, required, min }: { name: string; label: string; defaultValue?: string | number | null; type?: string; dir?: string; required?: boolean; min?: number }) {
  return (
    <div>
      <label htmlFor={name} className={lbl}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} className={input} dir={dir} required={required} min={min} step={type === "number" ? "any" : undefined} />
    </div>
  );
}
export function T({ name, label, defaultValue, dir, rows = 3 }: { name: string; label: string; defaultValue?: string; dir?: string; rows?: number }) {
  return (
    <div>
      <label htmlFor={name} className={lbl}>{label}</label>
      <textarea id={name} name={name} defaultValue={defaultValue ?? ""} className={input} dir={dir} rows={rows} />
    </div>
  );
}

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const num = (f: FormData, k: string) => {
  const v = Number(f.get(k));
  return Number.isFinite(v) ? v : 0;
};

/**
 * Shrink a photo in the browser (max 1600 px, WebP) and upload it to Supabase Storage.
 * Saves the owner from resizing images by hand and keeps pages fast.
 */
export async function uploadImage(file: File, slug: string, name: string): Promise<string> {
  const c = await db();
  let body: Blob = file;
  let ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const webp = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    if (webp) {
      body = webp;
      ext = "webp";
    }
  } catch {
    /* unsupported format: upload as is */
  }
  const path = `${slug}/${name}-${Date.now()}.${ext}`;
  const { error } = await c.storage.from("product-images").upload(path, body, { contentType: body.type || file.type, upsert: true, cacheControl: "31536000" });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return c.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}
