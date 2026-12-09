/**
 * Makes fast WebP copies of every photo in public/products and public/editorial
 * at 480, 800 and 1200 px wide, into public/_img (not committed: rebuilt each time).
 * Runs automatically before `npm run dev` and `npm run build`. Unchanged photos are skipped.
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "_img");
const DIRS = ["products", "editorial", "community"];
const WIDTHS = [480, 800, 1200];

async function* walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(jpe?g|png)$/i.test(e.name)) yield p;
  }
}

const mtime = (p) => stat(p).then((s) => s.mtimeMs, () => 0);

let made = 0;
let skipped = 0;
for (const dir of DIRS) {
  for await (const file of walk(path.join(PUBLIC, dir))) {
    const rel = path.relative(PUBLIC, file).replace(/\.(jpe?g|png)$/i, "");
    const srcTime = await mtime(file);
    for (const w of WIDTHS) {
      const out = path.join(OUT, `${rel}-${w}.webp`);
      if ((await mtime(out)) >= srcTime) {
        skipped++;
        continue;
      }
      await mkdir(path.dirname(out), { recursive: true });
      await sharp(file).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toFile(out);
      made++;
    }
  }
}
console.log(`[images] ${made} WebP files made, ${skipped} up to date.`);
