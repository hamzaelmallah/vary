"use client";

import { m, useMotionValue, useSpring } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/**
 * Silver ring cursor for desktop mice. It grows over products ([data-cursor="product"])
 * and links. Not rendered on touch devices or with reduced motion.
 */
export function CustomCursor() {
  const t = useTranslations("common");
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<"default" | "link" | "product">("default");
  const [visible, setVisible] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.5 });

  useEffect(() => {
    const ok =
      window.matchMedia("(pointer: fine) and (hover: hover)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!ok) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection on mount
    setEnabled(true);
    document.documentElement.classList.add("has-cursor");
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const t = e.target as Element | null;
      if (t?.closest("[data-cursor='product']")) setMode("product");
      else if (t?.closest("a,button,[role='button'],label,select")) setMode("link");
      else setMode("default");
    };
    const leave = () => setVisible(false);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [x, y]);

  if (!enabled) return null;
  const size = mode === "product" ? 88 : mode === "link" ? 44 : 28;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]" style={{ opacity: visible ? 1 : 0 }}>
      <m.div className="absolute left-0 top-0" style={{ x: sx, y: sy }}>
        <m.div
          className="-translate-x-1/2 -translate-y-1/2 rounded-full border border-silver/80 mix-blend-difference flex items-center justify-center"
          animate={{ width: size, height: size, backgroundColor: mode === "product" ? "rgba(201,203,209,0.08)" : "rgba(0,0,0,0)" }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        >
          {mode === "product" && <span className="text-[9px] tracking-[0.3em] text-silver">{t("view")}</span>}
        </m.div>
      </m.div>
      <m.div className="absolute left-0 top-0 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-silver" style={{ x, y }} />
    </div>
  );
}
