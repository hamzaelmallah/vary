import { useLocale, useTranslations } from "@/i18n";
import { VMark } from "@/components/brand/Logo";
import { WhatsAppIcon } from "@/components/brand/Icons";
import { SignupForm } from "@/components/forms/SignupForm";
import { Link } from "@/i18n/navigation";
import { useCatalog } from "@/lib/store-data";
import { t as tr } from "@/lib/format";
import { site, whatsappLink } from "@/lib/site";
import { useNow } from "@/lib/store-data";
import { PreferenceSwitcher } from "./PreferenceSwitcher";

export function Footer() {
  const t = useTranslations();
  const locale = useLocale();
  const { collections } = useCatalog();
  const year = new Date(useNow()).getFullYear();
  const shop = [
    ["/shop", t("nav.shop")],
    ["/drops", t("nav.drops")],
    ...collections
      .filter((c) => !c.slug.startsWith("drop-"))
      .map((c) => [`/shop?collection=${c.slug}`, tr(c.name, locale)]),
    ["/wishlist", t("common.wishlist")],
  ];
  const help = [
    ["/size-guide", t("nav.sizeGuide")],
    ["/shipping-returns", t("nav.shipping")],
    ["/faq", t("nav.faq")],
    ["/track", t("nav.track")],
    ["/contact", t("nav.contact")],
    ["/story", t("nav.story")],
  ];
  return (
    <footer className="relative mt-32 overflow-hidden border-t border-graphite bg-ink">
      <VMark className="pointer-events-none absolute -bottom-24 end-[-6rem] h-[28rem] w-[42rem] opacity-[0.035]" title={null} />
      <div className="relative mx-auto grid max-w-[1600px] gap-14 px-4 py-20 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="label">{t("footer.newsletter")}</p>
          <p className="display mt-4 text-xl sm:text-2xl">{t("footer.newsletterText")}</p>
          <div className="mt-8 max-w-md">
            <SignupForm source="footer" compact />
          </div>
        </div>
        <nav aria-label={t("footer.shop")} className="lg:col-span-2 lg:col-start-7">
          <p className="label mb-5">{t("footer.shop")}</p>
          <ul className="space-y-3 text-sm">
            {shop.map(([h, l]) => (
              <li key={h}><Link href={h} className="text-bone/80 hover:text-bone">{l}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("footer.help")} className="lg:col-span-2">
          <p className="label mb-5">{t("footer.help")}</p>
          <ul className="space-y-3 text-sm">
            {help.map(([h, l]) => (
              <li key={h}><Link href={h} className="text-bone/80 hover:text-bone">{l}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="lg:col-span-2">
          <p className="label mb-5">{t("footer.follow")}</p>
          <ul className="space-y-3 text-sm">
            <li><a href={site.instagram} className="text-bone/80 hover:text-bone" rel="noopener" target="_blank">Instagram</a></li>
            <li><a href={site.tiktok} className="text-bone/80 hover:text-bone" rel="noopener" target="_blank">TikTok</a></li>
            {site.whatsappSet && (
              <li>
                <a href={whatsappLink()} className="inline-flex items-center gap-2 text-bone/80 hover:text-bone" rel="noopener" target="_blank">
                  <WhatsAppIcon className="h-4 w-4" /> WhatsApp
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="relative mx-auto flex max-w-[1600px] flex-col gap-6 border-t border-graphite px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <PreferenceSwitcher idPrefix="ftr" />
        <div className="flex flex-wrap items-center gap-6 text-xs text-mute">
          <Link href="/privacy" className="hover:text-bone">{t("nav.privacy")}</Link>
          <Link href="/terms" className="hover:text-bone">{t("nav.terms")}</Link>
          <span>{t("footer.rights", { year })}</span>
        </div>
      </div>
    </footer>
  );
}
