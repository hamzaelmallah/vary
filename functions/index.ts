/**
 * "/" → "/en" or "/ar". Uses the language the visitor picked before (cookie),
 * else their browser language. Runs before any page loads, so there's no flash.
 */
export const onRequestGet: PagesFunction = async ({ request }) => {
  const cookie = request.headers.get("cookie") ?? "";
  const saved = /(?:^|;\s*)vayro_locale=(en|ar)/.exec(cookie)?.[1];
  const lang = saved ?? (/^\s*ar\b/i.test(request.headers.get("accept-language") ?? "") ? "ar" : "en");
  const url = new URL(request.url);
  return new Response(null, {
    status: 302,
    headers: { Location: `/${lang}${url.search}`, Vary: "Cookie, Accept-Language", "Cache-Control": "private, no-store" },
  });
};
