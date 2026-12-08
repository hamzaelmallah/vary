import { getTranslations } from "next-intl/server";

/** Shown only while the catalogue comes from the built-in sample data (no Supabase yet). */
export async function StoreNotice({ source }: { source: "supabase" | "static" }) {
  if (source === "supabase") return null;
  const t = await getTranslations("common");
  return (
    <div role="note" className="border-y border-graphite bg-charcoal px-4 py-3 text-center text-xs text-mute">
      {t("storeNotice")}
    </div>
  );
}
