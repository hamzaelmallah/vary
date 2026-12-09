import { AnimatePresence, m } from "framer-motion";
import { useTranslations } from "@/i18n";
import { useEffect, useState } from "react";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/brand/Icons";
import { VMark, Wordmark } from "@/components/brand/Logo";
import { lockScroll } from "@/components/motion/MotionRoot";
import { Link, usePathname } from "@/i18n/navigation";
import { cartCount, useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { useMounted } from "@/lib/store-data";
import { usePrefs } from "./Preferences";
import { PreferenceSwitcher } from "./PreferenceSwitcher";
import { SearchOverlay } from "./SearchOverlay";

const NAV = [
  { href: "/shop", key: "shop" },
  { href: "/drops", key: "drops" },
  { href: "/shop?collection=future-motion", key: "collections" },
  { href: "/story", key: "story" },
] as const;

export function Header() {
  const t = useTranslations();
  const pathname = usePathname();
  const { userId, isAdmin } = usePrefs();
  const items = useCart((s) => s.items);
  const setCartOpen = useCart((s) => s.setOpen);
  const wishCount = useWishlist((s) => s.ids.length);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const mounted = useMounted();
  const count = mounted ? cartCount(items) : 0;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    lockScroll(menu);
  }, [menu]);

  // "/" or Ctrl/⌘+K opens search from anywhere (except while typing in a field).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenu(false);
    setSearch(false);
  }

  const solid = scrolled || pathname !== "/";
  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          solid ? "border-b border-graphite/60 bg-ink/85 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex flex-1 items-center gap-8">
            <button
              type="button"
              className="-ms-2 p-2 text-bone lg:hidden"
              onClick={() => setMenu(true)}
              aria-label={t("common.menu")}
              aria-expanded={menu}
              aria-controls="mobile-menu"
            >
              <MenuIcon className="h-6 w-6" />
            </button>
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex items-center gap-8">
                {NAV.map((n) => (
                  <li key={n.key}>
                    <Link href={n.href} className="label !text-bone/80 transition-colors hover:!text-bone">
                      {t(`nav.${n.key}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <Link href="/" className="flex items-center gap-3" aria-label="VAYRO — home">
            <VMark className="h-5 w-8" title={null} />
            <Wordmark className="hidden text-sm text-silver sm:inline" />
          </Link>

          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
            <div className="hidden xl:block">
              <PreferenceSwitcher compact idPrefix="hdr" />
            </div>
            <button type="button" onClick={() => setSearch(true)} className="p-2 text-bone/85 hover:text-bone" aria-label={t("search.open")} aria-haspopup="dialog">
              <SearchIcon className="h-5 w-5" />
            </button>
            <Link href={userId ? "/account" : "/login"} className="p-2 text-bone/85 hover:text-bone" aria-label={t("common.account")}>
              <UserIcon className="h-5 w-5" />
            </Link>
            <Link href="/wishlist" className="relative hidden p-2 text-bone/85 hover:text-bone sm:block" aria-label={t("common.wishlist")}>
              <HeartIcon className="h-5 w-5" />
              {mounted && wishCount > 0 && <span className="absolute end-1 top-1 h-1.5 w-1.5 rounded-full bg-silver" aria-hidden="true" />}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 p-2 text-bone/85 hover:text-bone"
              aria-label={`${count} — ${t("common.cart")}: ${t("cart.count", { count })}`}
            >
              <BagIcon className="h-5 w-5" />
              <span className="min-w-4 text-xs tabular-nums" aria-hidden="true">{count}</span>
            </button>
            {isAdmin && (
              <Link href="/admin" className="label hidden !text-silver lg:inline">
                {t("nav.admin")}
              </Link>
            )}
          </div>
        </div>
      </header>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />

      <AnimatePresence>
        {menu && (
          <m.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t("common.menu")}
            className="fixed inset-0 z-[60] flex flex-col bg-ink lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onKeyDown={(e) => e.key === "Escape" && setMenu(false)}
          >
            <div className="flex h-16 items-center justify-between px-4">
              <VMark className="h-5 w-8" title={null} />
              <button type="button" className="p-2" onClick={() => setMenu(false)} aria-label={t("common.close")} autoFocus>
                <CloseIcon className="h-6 w-6" />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 pt-8">
              <ul className="space-y-6">
                {[...NAV, { href: "/wishlist", key: "wishlist" as const }].map((n, i) => (
                  <m.li key={n.key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                    <Link href={n.href} className="display text-2xl text-bone">
                      {n.key === "wishlist" ? t("common.wishlist") : t(`nav.${n.key}`)}
                    </Link>
                  </m.li>
                ))}
              </ul>
              <div className="hairline my-10" />
              <ul className="space-y-3 text-sm text-mute">
                {(["sizeGuide", "shipping", "faq", "contact"] as const).map((k) => (
                  <li key={k}>
                    <Link href={`/${k === "sizeGuide" ? "size-guide" : k === "shipping" ? "shipping-returns" : k}`} className="hover:text-bone">
                      {t(`nav.${k}`)}
                    </Link>
                  </li>
                ))}
                {isAdmin && (
                  <li>
                    <Link href="/admin" className="text-silver">{t("nav.admin")}</Link>
                  </li>
                )}
              </ul>
            </nav>
            <div className="border-t border-graphite p-6">
              <PreferenceSwitcher idPrefix="mob" />
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
