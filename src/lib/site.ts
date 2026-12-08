/** Site-wide settings. TODO(owner): review every value in this file. */
export const site = {
  name: "VAYRO",
  tagline: "Stronger Together",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  /** Put a video at /public/media/hero.mp4 and set this to "/media/hero.mp4" to use it in the hero. */
  heroVideo: null as string | null,
  heroPoster: "/editorial/hero-model-front.jpg",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "201000000000", // TODO(owner): real number, digits only
  email: "hello@vayro.com", // TODO(owner)
  instagram: "https://instagram.com/vayro", // TODO(owner)
  tiktok: "https://tiktok.com/@vayro", // TODO(owner)
  hashtag: "VAYRO",
};

export function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${site.url}${path.startsWith("/") ? "" : "/"}${path}`;
}
