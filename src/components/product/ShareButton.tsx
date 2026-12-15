import { useState } from "react";
import { ShareIcon, WhatsAppIcon } from "@/components/brand/Icons";
import { useTranslations } from "@/i18n";

/**
 * Share a product. Phones get their own share sheet (Instagram, WhatsApp, Messages…).
 * Elsewhere: copy the link, or send it on WhatsApp.
 */
export function ShareButton({ title, url }: { title: string; url: string }) {
  const t = useTranslations("share");
  const [state, setState] = useState<"idle" | "open" | "copied">("idle");

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
      } catch {
        /* the shopper closed the sheet */
      }
      return;
    }
    setState(state === "open" ? "idle" : "open");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("idle");
    }
  }

  return (
    <div className="relative">
      <button type="button" onClick={share} className="flex items-center gap-2 p-2 text-xs text-mute hover:text-bone" aria-expanded={state === "open"} aria-label={t("label")}>
        <ShareIcon className="h-4 w-4" />
        <span className="hidden sm:inline">{t("label")}</span>
      </button>
      {state !== "idle" && (
        <div className="absolute end-0 top-full z-20 mt-1 w-48 border border-graphite bg-charcoal p-2 text-sm shadow-xl" role="status">
          {state === "copied" ? (
            <p className="px-3 py-2 text-bone">{t("copied")}</p>
          ) : (
            <>
              <button type="button" onClick={copy} className="block w-full px-3 py-2 text-start hover:bg-graphite">{t("copy")}</button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2 hover:bg-graphite"
                onClick={() => setState("idle")}
              >
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
