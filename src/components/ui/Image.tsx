import type { CSSProperties } from "react";

/**
 * Responsive image. Local photos (in /public) are served as WebP at 480/800/1200 px
 * (made by scripts/images.mjs at build time) with the original JPG as a fallback.
 * Remote photos (Supabase Storage) are shown as uploaded.
 */
export const IMAGE_WIDTHS = [480, 800, 1200] as const;

export function webpSrcSet(src: string): string | null {
  if (!src.startsWith("/") || !/\.(jpe?g|png)$/i.test(src)) return null;
  const base = src.replace(/\.(jpe?g|png)$/i, "");
  return IMAGE_WIDTHS.map((w) => `/_img${base}-${w}.webp ${w}w`).join(", ");
}

interface Props {
  src: string;
  alt: string;
  /** Fill the (relatively positioned) parent. */
  fill?: boolean;
  sizes?: string;
  className?: string;
  style?: CSSProperties;
  /** Above-the-fold image: load immediately with high priority. */
  preload?: boolean;
  width?: number;
  height?: number;
  draggable?: boolean;
}

export function Image({ src, alt, fill, sizes = "100vw", className, style, preload, width, height, draggable }: Props) {
  const srcSet = webpSrcSet(src);
  const img = (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={preload ? "eager" : "lazy"}
      decoding={preload ? "sync" : "async"}
      fetchPriority={preload ? "high" : undefined}
      draggable={draggable}
      className={`${fill ? "absolute inset-0 h-full w-full" : ""} ${className ?? ""}`.trim()}
      style={style}
    />
  );
  if (!srcSet) return img;
  return (
    <picture className={fill ? "contents" : undefined}>
      <source type="image/webp" srcSet={srcSet} sizes={sizes} />
      {img}
    </picture>
  );
}
