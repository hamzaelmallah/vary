/**
 * Community grid on the homepage.
 *
 * Until an Instagram token is added, these placeholder tiles are shown.
 * TODO(owner): replace with real customer photos tagged #VAYRO (put them in /public/community)
 * or set INSTAGRAM_ACCESS_TOKEN in .env.local to pull your latest posts automatically.
 */
export interface CommunityTile {
  image: string;
  handle: string;
  href: string;
  alt: string;
}

export const communityPlaceholders: CommunityTile[] = [
  { image: "/editorial/hero-model-front.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Model in the Future Motion zip hoodie and pants" },
  { image: "/products/storm-hoodie-indigo/back.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Storm hoodie back print" },
  { image: "/editorial/hero-navy-front.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Navy hoodie and wide-leg pants set" },
  { image: "/products/drop-01-marble-hoodie-olive/back.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Drop 01 marble hoodie back" },
  { image: "/editorial/hero-model-back.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Back view of the zip hoodie set" },
  { image: "/products/training-tee-black-silver/detail-1.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Close-up of the silver V chevron" },
  { image: "/products/future-motion-half-zip-hoodie-midnight/back.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Future Motion hoodie back" },
  { image: "/editorial/hero-navy-back.jpg", handle: "@vayro", href: "https://instagram.com/explore/tags/vayro", alt: "Back of the navy hoodie with chevron" },
];
