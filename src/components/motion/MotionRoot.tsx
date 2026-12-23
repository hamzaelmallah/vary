import { LazyMotion, MotionConfig } from "framer-motion";
import { useEffect } from "react";

type LenisLike = { raf: (t: number) => void; stop: () => void; start: () => void; destroy: () => void };
const loadFeatures = () => import("./motion-features").then((m) => m.default);

/**
 * Animation engine (loaded after the page is visible) + Lenis smooth scrolling.
 * Both switch off when the visitor asks for reduced motion; Lenis also stays off on touch screens.
 */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Phones and tablets already scroll smoothly; Lenis would only add a script and a
    // never-ending animation loop that costs battery. Mouse and trackpad only.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let lenis: LenisLike | undefined;
    let raf = 0;
    let cancelled = false;
    void import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({ lerp: 0.12, smoothWheel: true }) as LenisLike;
      (window as unknown as { __lenis?: LenisLike }).__lenis = lenis;
      const loop = (t: number) => {
        lenis?.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      lenis?.destroy();
    };
  }, []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Stop/start smooth scrolling while a modal or drawer is open. */
export function lockScroll(locked: boolean) {
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  if (locked) lenis?.stop();
  else lenis?.start();
  document.documentElement.style.overflow = locked ? "hidden" : "";
}
