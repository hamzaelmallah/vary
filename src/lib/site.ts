/** Site-wide settings. TODO(owner): review every value in this file. */
export const site = {
  name: "VAYRO",
  tagline: "Stronger Together",
  /** Set VITE_SITE_URL once you have a domain. On Cloudflare Pages it falls back to your *.pages.dev address. */
  url: __SITE_URL__.replace(/\/$/, ""),
  /** Put a video at /public/editorial/hero.mp4 and set this to "/editorial/hero.mp4" to use it in the hero. */
  heroVideo: null as string | null,
  heroPoster: "/editorial/hero-model-front.jpg",
  /** WhatsApp number, digits only with country code. Set VITE_WHATSAPP_NUMBER. TODO(owner) */
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined) || "201000000000",
  email: "hello@vayro.com", // TODO(owner)
  instagram: "https://instagram.com/vayro", // TODO(owner)
  tiktok: "https://tiktok.com/@vayro", // TODO(owner)
  hashtag: "VAYRO",
};

export function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${site.url}${path.startsWith("/") ? "" : "/"}${path}`;
}
