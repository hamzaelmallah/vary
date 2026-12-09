import { useCallback, useMemo } from "react";
import { Link as RouterLink, useLocation, useNavigate, type LinkProps } from "react-router";
import { preloadPath } from "@/router/pages";
import type { Locale } from "@/lib/types";
import { isLocale, useLocale } from "./index";

/** "/shop" → "/en/shop". External links, hashes and mailto: are left alone. */
export function localize(href: string, locale: Locale): string {
  if (/^([a-z]+:|#|\/\/)/i.test(href)) return href;
  const path = href.startsWith("/") ? href : `/${href}`;
  const [, first] = path.split("/");
  if (isLocale(first)) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Strip the language prefix: "/ar/shop" → "/shop". */
export function stripLocale(pathname: string): string {
  const rest = pathname.replace(/^\/(en|ar)(?=\/|$)/, "");
  return rest === "" ? "/" : rest;
}

type Props = Omit<LinkProps, "to"> & { href: string; locale?: Locale };

/** Locale-aware link. Starts loading the next page's code on hover / touch. */
export function Link({ href, locale, onMouseEnter, onFocus, onTouchStart, ...rest }: Props) {
  const current = useLocale();
  const to = localize(href, locale ?? current);
  const warm = () => preloadPath(to);
  return (
    <RouterLink
      to={to}
      onMouseEnter={(e) => (warm(), onMouseEnter?.(e))}
      onFocus={(e) => (warm(), onFocus?.(e))}
      onTouchStart={(e) => (warm(), onTouchStart?.(e))}
      {...rest}
    />
  );
}

export function usePathname(): string {
  return stripLocale(useLocation().pathname);
}

type NavOpts = { locale?: Locale; preventScrollReset?: boolean };

export function useRouter() {
  const navigate = useNavigate();
  const current = useLocale();
  const push = useCallback((href: string, opts?: NavOpts) => navigate(localize(href, opts?.locale ?? current), { preventScrollReset: opts?.preventScrollReset }), [navigate, current]);
  const replace = useCallback(
    (href: string, opts?: NavOpts) => navigate(localize(href, opts?.locale ?? current), { replace: true, preventScrollReset: opts?.preventScrollReset }),
    [navigate, current],
  );
  return useMemo(() => ({ push, replace }), [push, replace]);
}
