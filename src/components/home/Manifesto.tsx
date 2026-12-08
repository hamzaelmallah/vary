"use client";

import { m, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useRef } from "react";
import { VMark } from "@/components/brand/Logo";

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.5, 1]);
  return (
    <m.span style={{ opacity }} className="inline-block">
      {word}&nbsp;
    </m.span>
  );
}

/** Manifesto text that lights up word by word as you scroll. */
export function Manifesto({ eyebrow, text }: { eyebrow: string; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const words = text.split(" ");
  return (
    <section aria-label={eyebrow} className="relative mx-auto max-w-[1600px] overflow-hidden px-4 py-32 sm:px-8 sm:py-48">
      <VMark className="pointer-events-none absolute end-0 top-10 h-64 w-96 opacity-[0.04]" title={null} />
      <p className="label mb-10">{eyebrow}</p>
      <p ref={ref} className="display max-w-6xl text-2xl leading-[1.35] sm:text-4xl lg:text-5xl" >
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {words.map((w, i) => (
            <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />
          ))}
        </span>
      </p>
    </section>
  );
}
