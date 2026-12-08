import "server-only";

import { communityPlaceholders, type CommunityTile } from "@/config/community";

/**
 * Latest Instagram posts when INSTAGRAM_ACCESS_TOKEN is set (Instagram Graph API,
 * cached for an hour), otherwise the placeholder grid from config/community.ts.
 */
export async function getCommunityTiles(): Promise<{ tiles: CommunityTile[]; live: boolean }> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return { tiles: communityPlaceholders, live: false };
  try {
    const res = await fetch(
      `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,username&limit=8&access_token=${encodeURIComponent(token)}`,
      { next: { revalidate: 3600 } },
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
    return tiles.length ? { tiles, live: true } : { tiles: communityPlaceholders, live: false };
  } catch (e) {
    console.error("[community] Instagram fetch failed", e);
    return { tiles: communityPlaceholders, live: false };
  }
}
