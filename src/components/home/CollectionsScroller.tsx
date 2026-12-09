import { m, useScroll, useTransform } from "framer-motion";
import { Image } from "@/components/ui/Image";
import { useRef } from "react";
import { ArrowIcon } from "@/components/brand/Icons";
import { Star } from "@/components/brand/Logo";
import { usePrefersReducedMotion } from "@/components/motion/useReducedMotion";
import { Link } from "@/i18n/navigation";
import { accentText } from "@/lib/format";
import { useMounted } from "@/lib/store-data";

export interface CollectionPanel {
  slug: string;
  name: string;
  tagline: string;
  accent: string;
  tint: string;
  image: string;
  count: string;
  href: string;
}

/**
 * Pinned horizontal scroll: the section sticks while each collection slides in
 * and the background shifts to that collection's accent.
 */
export function CollectionsScroller({ panels, eyebrow, title, cta, rtl }: { panels: CollectionPanel[]; eyebrow: string; title: string; cta: string; rtl: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const mounted = useMounted();
  // Pinned horizontal scroll costs four screens of scrolling, which is a lot on a phone.
  // Phones get a swipeable row instead; it is shorter and the gesture is the familiar one.
  const small = mounted && typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  const n = panels.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const shift = ((n - 1) / n) * 100;
  const x = useTransform(scrollYProgress, [0, 1], ["0%", `${rtl ? shift : -shift}%`]);
  const stops = panels.map((_, i) => (n === 1 ? 0 : i / (n - 1)));
  const bg = useTransform(scrollYProgress, stops, panels.map((p) => p.tint));
  const progress = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  const panel = (p: CollectionPanel, i: number) => (
    <article key={p.slug} className="relative flex h-full w-full shrink-0 items-center" aria-labelledby={`col-${p.slug}`}>
      <div className="mx-auto grid w-full max-w-[1600px] items-center gap-10 px-4 sm:px-8 md:grid-cols-2 lg:gap-20">
        <div className="relative order-2 md:order-1">
          <p className="label flex items-center gap-3" style={{ color: accentText(p.accent) }}>
            <Star className="h-3 w-3" /> 0{i + 1} / 0{n}
          </p>
          <h3 id={`col-${p.slug}`} className="display mt-5 text-3xl sm:text-5xl lg:text-6xl">{p.name}</h3>
          <p className="mt-5 max-w-md text-bone/80">{p.tagline}</p>
          <p className="mt-2 text-xs text-mute">{p.count}</p>
          <Link
            href={p.href}
            className="group mt-10 inline-flex items-center gap-4 border-b pb-2 text-xs tracking-[0.3em] uppercase"
            style={{ borderColor: p.accent }}
            data-cursor="product"
          >
            {cta} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Link>
        </div>
        <div className="relative order-1 mx-auto aspect-[4/5] w-[70vw] max-w-[460px] md:order-2 md:w-full">
          <div className="absolute -inset-6 rounded-full opacity-40 blur-3xl" style={{ background: `radial-gradient(circle, ${p.accent}55, transparent 65%)` }} />
          <Image src={p.image} alt={p.name} fill sizes="(min-width: 768px) 40vw, 70vw" className="fade-edges object-cover" />
        </div>
      </div>
    </article>
  );

  const header = (
    <div className="mx-auto w-full max-w-[1600px] px-4 pt-24 sm:px-8">
      <p className="label">{eyebrow}</p>
      <h2 className="display mt-3 text-xl sm:text-2xl">{title}</h2>
    </div>
  );

  if (reduced || small) {
    return (
      <section id="collections" className="bg-charcoal">
        {header}
        {small && !reduced ? (
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto py-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-lenis-prevent>
            {panels.map((p, i) => (
              <div key={p.slug} className="w-[88vw] shrink-0 snap-center" style={{ backgroundColor: p.tint }}>
                <div className="px-1 py-8">{panel(p, i)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-24 py-16">{panels.map(panel)}</div>
        )}
      </section>
    );
  }

  return (
    <m.section id="collections" ref={ref} style={{ height: `${n * 100}vh`, backgroundColor: bg }} className="relative">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        {header}
        <m.div style={{ x, width: `${n * 100}%` }} className="flex flex-1">
          {panels.map((p, i) => (
            <div key={p.slug} className="h-full" style={{ width: `${100 / n}%` }}>
              {panel(p, i)}
            </div>
          ))}
        </m.div>
        <div className="mx-auto mb-8 h-px w-[min(80vw,600px)] bg-graphite" aria-hidden="true">
          <m.div className="h-px bg-silver" style={{ width: progress }} />
        </div>
      </div>
    </m.section>
  );
}
