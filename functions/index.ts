/**
 * "/" → "/en" or "/ar". Uses the language the visitor picked before (cookie),
 * else their browser language. Runs before any page loads, so there's no flash.
 * On a first visit it also picks the region (Egypt or USA) from the visitor's country.
 */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const cookie = request.headers.get("cookie") ?? "";
  const saved = /(?:^|;\s*)vayro_locale=(en|ar)/.exec(cookie)?.[1];
  const lang = saved ?? (/^\s*ar\b/i.test(request.headers.get("accept-language") ?? "") ? "ar" : "en");
  const url = new URL(request.url);
  const headers = new Headers({ Location: `/${lang}${url.search}`, Vary: "Cookie, Accept-Language", "Cache-Control": "private, no-store" });
  // First visit: guess the region from the visitor's country (prices in the right currency
  // straight away). The welcome bar on the page says what we picked and lets them change it.
  if (!/(?:^|;\s*)vayro_region=/.test(cookie)) {
    const country = (request as Request & { cf?: { country?: string } }).cf?.country;
    const region = country === "US" ? "US" : "EG";
    headers.append("Set-Cookie", `vayro_region=${region}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`);
  }
  return new Response(null, { status: 302, headers });
};
