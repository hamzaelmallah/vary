"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/**
 * Live countdown to a fixed date from the database. It never resets: when it reaches
 * zero the page refreshes to show the drop as live.
 */
export function Countdown({ target, size = "md" }: { target: string; size?: "sm" | "md" | "lg" }) {
  const t = useTranslations("drops");
  const router = useRouter();
  const end = new Date(target).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= end) {
        clearInterval(id);
        router.refresh();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [end, router]);

  const p = parts(end - now);
  const cells: [number, string][] = [
    [p.d, t("days")],
    [p.h, t("hours")],
    [p.m, t("minutes")],
    [p.s, t("seconds")],
  ];
  const num = size === "lg" ? "text-4xl sm:text-6xl" : size === "sm" ? "text-lg" : "text-2xl sm:text-3xl";
  return (
    <div className="flex items-start gap-3 sm:gap-5" dir="ltr" role="timer" aria-label={`${p.d}d ${p.h}h ${p.m}m`}>
      {cells.map(([v, label], i) => (
        <div key={label} className="flex items-start gap-3 sm:gap-5">
          <div className="text-center">
            <div className={`font-display tabular-nums text-bone ${num}`} suppressHydrationWarning>
              {String(v).padStart(2, "0")}
            </div>
            <div className="mt-2 text-[10px] tracking-[0.3em] text-mute uppercase">{label}</div>
          </div>
          {i < 3 && <span className={`font-display text-steel ${num}`} aria-hidden="true">:</span>}
        </div>
      ))}
    </div>
  );
}
