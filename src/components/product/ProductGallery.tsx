import { Image } from "@/components/ui/Image";
import { useTranslations } from "@/i18n";
import { useRef, useState } from "react";
import { ZoomIcon } from "@/components/brand/Icons";
import { Modal } from "./Modal";

export interface GalleryImage {
  src: string;
  alt: string;
  label: string;
}

/**
 * Product photos.
 * - Phones: a swipeable strip (the next photo peeks in, so it's obvious you can swipe), with dots.
 *   It's shorter than a full screen, so the name, price and sizes start right below it.
 * - Larger screens: one big photo with thumbnails.
 * Both use the same list of images, so each photo is only downloaded once.
 */
export function ProductGallery({ images, soldOut }: { images: GalleryImage[]; soldOut: boolean }) {
  const t = useTranslations("product");
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const strip = useRef<HTMLUListElement>(null);
  const img = images[active];

  // Phones: follow the swipe to light the right dot.
  function onScroll() {
    const el = strip.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const item = el.firstElementChild as HTMLElement | null;
    if (!item) return;
    const i = Math.round(Math.abs(el.scrollLeft) / (item.offsetWidth + 8));
    if (i !== active && i >= 0 && i < images.length) setActive(i);
  }

  function goTo(i: number) {
    setActive(i);
    const el = strip.current;
    const item = el?.children[i] as HTMLElement | undefined;
    // Only scrolls on phones, where the strip is scrollable.
    if (el && item && el.scrollWidth > el.clientWidth) el.scrollTo({ left: item.offsetLeft - el.offsetLeft, behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse" aria-label={t("gallery")} role="region">
      <div className="relative min-w-0 flex-1">
        <ul
          ref={strip}
          onScroll={onScroll}
          className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 md:mx-0 md:block md:overflow-visible md:px-0"
          data-lenis-prevent
        >
          {images.map((im, i) => (
            <li key={im.src} className={`w-[84%] shrink-0 snap-start md:w-full ${i === active ? "" : "md:hidden"}`}>
              <button
                type="button"
                onClick={() => {
                  setActive(i);
                  setZoom(true);
                }}
                className={`group relative block aspect-[4/5] w-full overflow-hidden bg-charcoal ${soldOut ? "grayscale" : ""}`}
                aria-label={`${t("zoom")}: ${im.alt}`}
                data-cursor="product"
              >
                <Image src={im.src} alt={im.alt} fill preload={i === 0} sizes="(min-width: 1024px) 50vw, (min-width: 768px) 90vw, 84vw" className={`object-cover ${soldOut ? "opacity-60" : ""}`} />
                <span className="absolute bottom-3 end-3 hidden items-center gap-2 bg-ink/70 px-3 py-2 text-[10px] tracking-[0.25em] uppercase opacity-80 group-hover:opacity-100 md:flex">
                  <ZoomIcon className="h-4 w-4" /> {im.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
            {images.map((im, i) => (
              <span key={im.src} className={`h-1 rounded-full transition-all ${i === active ? "w-5 bg-silver" : "w-1.5 bg-steel"}`} />
            ))}
          </div>
        )}
      </div>
      <ul className="no-scrollbar hidden gap-2 md:flex md:max-h-[80vh] md:flex-col md:overflow-y-auto">
        {images.map((im, i) => (
          <li key={im.src} className="shrink-0">
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-label={im.label}
              aria-current={i === active}
              className={`relative block h-24 w-20 overflow-hidden bg-charcoal transition-opacity ${i === active ? "outline outline-1 outline-silver" : "opacity-60 hover:opacity-100"}`}
            >
              <Image src={im.src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <Modal open={zoom} onClose={() => setZoom(false)} title={img.alt} wide>
        <div
          className="relative aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-ink sm:aspect-[4/3]"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
          }}
        >
          <Image src={img.src} alt={img.alt} fill sizes="100vw" className="object-contain transition-transform duration-200 hover:scale-[2.2]" style={{ transformOrigin: origin }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {images.map((im, i) => (
            <button key={im.src} type="button" onClick={() => setActive(i)} className={`px-3 py-1.5 text-xs ${i === active ? "bg-silver text-ink" : "border border-graphite"}`}>
              {im.label}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
