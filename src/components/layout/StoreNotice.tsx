import { useTranslations } from "@/i18n";

/** Shown only while the catalogue comes from the built-in sample data (no Supabase yet). */
export function StoreNotice({ source }: { source: "supabase" | "static" }) {
  const t = useTranslations("common");
  if (source === "supabase") return null;
  return (
    <div role="note" className="border-y border-graphite bg-charcoal px-4 py-3 text-center text-xs text-mute">
      {t("storeNotice")}
    </div>
  );
}
