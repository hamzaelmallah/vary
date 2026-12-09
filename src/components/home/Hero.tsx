import { m, useScroll, useTransform } from "framer-motion";
import { Image } from "@/components/ui/Image";
import { useRef } from "react";
import { ArrowIcon } from "@/components/brand/Icons";
import { SilverLines, Star } from "@/components/brand/Logo";
import { Magnetic } from "@/components/motion/Magnetic";
import { Link } from "@/i18n/navigation";

interface Props {
  eyebrow: string;
  title: string;
  sub: string;
  cta: string;
  ctaHref: string;
  secondary: string;
  /** One line of reassurance under the buttons: delivery, payment, returns. */
  proof: string;
  scroll: string;
  video: string | null;
  poster: string;
  sideLeft: { src: string; alt: string };
  sideRight: { src: string; alt: string };
}

export function Hero(p: Props) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yCenter = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const yLeft = useTransform(scrollYProgress, [0, 1], ["0%", "-35%"]);
  const yRight = useTransform(scrollYProgress, [0, 1], ["0%", "-55%"]);
  const yTitle = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const [first, ...rest] = p.title.split(" ");

  return (
    <section ref={ref} className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-ink grain">
      {/* studio backdrop */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_55%_at_50%_38%,#2c2c32_0%,#141417_55%,#0a0a0b_100%)]" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-ink via-ink/80 to-transparent" />
      <SilverLines className="absolute inset-0 -z-10 h-full w-full opacity-60" />

      {p.video ? (
        <video
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
          src={p.video}
          poster={p.poster}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
      ) : (
        <m.div style={{ y: yCenter }} className="absolute inset-x-0 top-14 bottom-0 -z-10 mx-auto w-[min(78vw,440px)] sm:top-16">
          <Image
            src={p.poster}
            alt=""
            fill
            preload
            sizes="(min-width: 640px) 440px, 78vw"
            className="fade-edges object-cover object-top"
          />
        </m.div>
      )}

      <m.div style={{ y: yLeft }} className="absolute start-[4%] top-[22%] -z-10 hidden w-[17vw] max-w-[240px] md:block">
        <div className="relative aspect-[3/4]">
          <Image src={p.sideLeft.src} alt={p.sideLeft.alt} fill sizes="17vw" className="fade-edges object-cover" />
        </div>
      </m.div>
      <m.div style={{ y: yRight }} className="absolute end-[5%] top-[40%] -z-10 hidden w-[15vw] max-w-[220px] md:block">
        <div className="relative aspect-[3/4]">
          <Image src={p.sideRight.src} alt={p.sideRight.alt} fill sizes="15vw" className="fade-edges object-cover" />
        </div>
      </m.div>

      <m.div style={{ y: yTitle, opacity: fade }} className="relative mx-auto w-full max-w-[1600px] px-4 pb-14 sm:px-8 sm:pb-20">
        <p className="label mb-5 flex items-center gap-3 !text-silver">
          <Star className="h-3 w-3" /> {p.eyebrow}
        </p>
        <h1 className="display text-silver text-[9.6vw] leading-[0.92] sm:text-[9vw] lg:text-[7.5vw]">
          <span className="block">{first}</span>
          <span className="block ps-[4vw] sm:ps-[8vw]">{rest.join(" ")}</span>
        </h1>
        <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-sm text-base text-bone/85 sm:text-lg">{p.sub}</p>
          <div className="flex flex-wrap items-center gap-6">
            <Magnetic>
              <Link
                href={p.ctaHref}
                className="group relative inline-flex items-center gap-4 overflow-hidden bg-bone px-8 py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase"
              >
                <span className="relative z-10">{p.cta}</span>
                <ArrowIcon className="relative z-10 h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                <span aria-hidden="true" className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent opacity-80 animate-sweep" />
              </Link>
            </Magnetic>
            <Link href="#collections" className="text-xs tracking-[0.3em] text-bone/80 uppercase underline-offset-8 hover:text-bone hover:underline">
              {p.secondary}
            </Link>
          </div>
        </div>
        <p className="mt-8 text-xs leading-relaxed tracking-[0.15em] text-mute uppercase">{p.proof}</p>
      </m.div>

      <div className="absolute bottom-6 start-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 lg:flex rtl:translate-x-1/2" aria-hidden="true">
        <span className="text-[10px] tracking-[0.4em] text-mute uppercase">{p.scroll}</span>
        <span className="h-10 w-px bg-gradient-to-b from-silver to-transparent" />
      </div>
    </section>
  );
}
