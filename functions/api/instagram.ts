import { init, json, type Env } from "../_lib/env";

/**
 * GET /api/instagram: the latest posts for the homepage #VAYRO grid, when
 * INSTAGRAM_ACCESS_TOKEN is set. Cached at Cloudflare's edge for an hour.
 * Without a token it answers 204 and the site keeps its built-in photos.
 */
export const onRequestGet: PagesFunction<Env> = async (ctx) => {
  init(ctx);
  const token = ctx.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return new Response(null, { status: 204 });
  const cache = caches.default;
  const key = new Request(new URL("/api/instagram", ctx.request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const res = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,username&limit=8&access_token=${encodeURIComponent(token)}`,
    );
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as {
      data: { caption?: string; media_type: string; media_url: string; thumbnail_url?: string; permalink: string; username?: string }[];
    };
    const tiles = data.data.slice(0, 8).map((p) => ({
      image: p.media_type === "VIDEO" ? (p.thumbnail_url ?? p.media_url) : p.media_url,
      handle: `@${p.username ?? "vayro"}`,
      href: p.permalink,
      alt: (p.caption ?? "VAYRO community post").slice(0, 120),
    }));
    const out = json({ tiles }, 200, { "Cache-Control": "public, max-age=3600" });
    ctx.waitUntil(cache.put(key, out.clone()));
    return out;
  } catch (e) {
    console.error("[instagram]", e);
    return new Response(null, { status: 204 });
  }
};
