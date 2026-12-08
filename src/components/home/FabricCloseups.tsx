"use client";

import { m, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";

function Tile({ src, caption, i }: { src: string; caption: string; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const range = i % 2 === 0 ? 40 : 80;
  const y = useTransform(scrollYProgress, [0, 1], [range, -range]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.15, 1]);
  return (
    <figure ref={ref} className={i % 2 === 1 ? "md:mt-24" : ""}>
      <m.div style={{ y }} className="relative aspect-square overflow-hidden bg-charcoal">
        <m.div style={{ scale }} className="absolute inset-0">
          <Image src={src} alt={caption} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
        </m.div>
      </m.div>
      <figcaption className="mt-4 text-[11px] tracking-[0.3em] text-mute uppercase">{caption}</figcaption>
    </figure>
  );
}

export function FabricCloseups({ eyebrow, title, items }: { eyebrow: string; title: string; items: { src: string; caption: string }[] }) {
  return (
    <section aria-labelledby="fabric" className="relative overflow-hidden py-28 brushed">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8">
        <p className="label">{eyebrow}</p>
        <h2 id="fabric" className="display mt-3 text-2xl sm:text-4xl">{title}</h2>
        <div className="mt-16 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {items.map((it, i) => (
            <Tile key={it.src} src={it.src} caption={it.caption} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
