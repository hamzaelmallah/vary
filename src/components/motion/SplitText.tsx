"use client";

import { useLayoutEffect, useRef, useState, type ElementType } from "react";

/** Heading that reveals word by word when it scrolls in. Screen readers get the plain text. */
export function SplitText({ text, as: Tag = "h2", className = "" }: { text: string; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;
    setPending(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setPending(false);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const words = text.split(" ");
  return (
    <Tag ref={ref} className={`${className} ${pending ? "split-pending" : ""}`} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="split-word" aria-hidden="true">
          <span style={{ transitionDelay: `${i * 70}ms` }}>{w}</span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
