/**
 * Fails if the code asks for a translation key that English or Arabic doesn't have.
 *
 * A missing key shows the raw key ("product.addToCart") to a customer, which is the
 * kind of mistake that only ever appears on the live site, in the language you don't
 * read. Runs in `npm run check` and in CI.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../src/", import.meta.url));
const locales = ["en", "ar"];
const messages = Object.fromEntries(locales.map((l) => [l, JSON.parse(readFileSync(`${root}i18n/messages/${l}.json`, "utf8"))]));

const hasKey = (obj, key) => {
  let node = obj;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null || !(part in node)) return false;
    node = node[part];
  }
  return typeof node === "string";
};

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const path = dir + entry;
    if (statSync(path).isDirectory()) yield* sourceFiles(path + "/");
    else if (/\.tsx?$/.test(entry)) yield path;
  }
}

const missing = [];
for (const file of sourceFiles(root)) {
  const source = readFileSync(file, "utf8");
  // const t = useTranslations("product")  →  t("addToCart") means "product.addToCart"
  const namespaces = [...source.matchAll(/const (\w+) = useTranslations\("([\w.]+)"\)/g)].map((m) => [m[1], m[2]]);
  for (const [variable, namespace] of namespaces) {
    // t("key") — template literals like t(`fit_${f}`) are built at run time, so they are skipped.
    for (const call of source.matchAll(new RegExp(`\\b${variable}\\("([\\w.]+)"`, "g"))) {
      const key = `${namespace}.${call[1]}`;
      for (const locale of locales) {
        if (!hasKey(messages[locale], key)) missing.push(`${locale}: ${key}   (${file.slice(root.length)})`);
      }
    }
  }
}

if (missing.length) {
  console.error(`Missing translations (${missing.length}):\n` + missing.sort().join("\n"));
  process.exit(1);
}
console.log(`i18n OK — every key used in the code exists in ${locales.join(" and ")}.`);
