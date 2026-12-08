"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ZoomIcon } from "@/components/brand/Icons";
import { Modal } from "./Modal";

export interface GalleryImage {
  src: string;
  alt: string;
  label: string;
}

/** Front/back/detail images with thumbnails and a zoom view that follows the pointer. */
export function ProductGallery({ images, soldOut }: { images: GalleryImage[]; soldOut: boolean }) {
  const t = useTranslations("product");
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const img = images[active];

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row" aria-label={t("gallery")} role="region">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto md:max-h-[80vh] md:flex-col md:overflow-y-auto">
        {images.map((im, i) => (
          <li key={im.src} className="shrink-0">
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={im.label}
              aria-current={i === active}
              className={`relative block h-20 w-16 overflow-hidden bg-charcoal transition-opacity sm:h-24 sm:w-20 ${i === active ? "outline outline-1 outline-silver" : "opacity-60 hover:opacity-100"}`}
            >
              <Image src={im.src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <div className="relative flex-1">
        <button
          type="button"
          onClick={() => setZoom(true)}
          className={`group relative block aspect-[4/5] w-full overflow-hidden bg-charcoal ${soldOut ? "grayscale" : ""}`}
          aria-label={`${t("zoom")}: ${img.alt}`}
          data-cursor="product"
        >
          <Image src={img.src} alt={img.alt} fill preload={active === 0} loading="eager" fetchPriority={active === 0 ? "high" : undefined} sizes="(min-width: 1024px) 50vw, 100vw" quality={90} className={`object-cover ${soldOut ? "opacity-60" : ""}`} />
          <span className="absolute bottom-4 end-4 flex items-center gap-2 bg-ink/70 px-3 py-2 text-[10px] tracking-[0.25em] uppercase opacity-80 group-hover:opacity-100">
            <ZoomIcon className="h-4 w-4" /> {img.label}
          </span>
        </button>
      </div>
      <Modal open={zoom} onClose={() => setZoom(false)} title={img.alt} wide>
        <div
          className="relative aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-ink sm:aspect-[4/3]"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
          }}
        >
          <Image src={img.src} alt={img.alt} fill sizes="100vw" quality={90} className="object-contain transition-transform duration-200 hover:scale-[2.2]" style={{ transformOrigin: origin }} />
        </div>
        <div className="mt-4 flex gap-2">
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
