"use client";

import { useLayoutEffect, useRef, useState, type ElementType, type ReactNode } from "react";

/**
 * Fades content up as it scrolls into view.
 * Content that is already on screen when the page loads is never hidden, and nothing
 * is hidden on the server or without JavaScript, so animation never delays content.
 */
export function Reveal({
  children,
  as: Tag = "div",
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "pending" | "in">("idle");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;
    setState("pending");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setState("in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const cls = state === "pending" ? "reveal-pending" : state === "in" ? "reveal-in" : "";
  return (
    <Tag ref={ref} className={`${className} ${cls}`} style={state === "in" && delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </Tag>
  );
}
