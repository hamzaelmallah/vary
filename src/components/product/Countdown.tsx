import { useTranslations } from "@/i18n";
import { useEffect } from "react";
import { bumpClock, useSecondTicker } from "@/lib/store-data";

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
  const end = new Date(target).getTime();
  const now = useSecondTicker();
  const done = now !== null && now >= end;
  useEffect(() => {
    if (done) bumpClock(); // flip the page to "live" right away
  }, [done]);

  const p = parts(now === null ? 0 : end - now);
  const show = (v: number) => (now === null ? "--" : String(v).padStart(2, "0"));
  const cells: [number, string][] = [
    [p.d, t("days")],
    [p.h, t("hours")],
    [p.m, t("minutes")],
    [p.s, t("seconds")],
  ];
  const num = size === "lg" ? "text-4xl sm:text-6xl" : size === "sm" ? "text-lg" : "text-2xl sm:text-3xl";
  return (
    <div className="flex items-start gap-3 sm:gap-5" dir="ltr" role="timer" aria-label={now === null ? undefined : `${p.d}d ${p.h}h ${p.m}m`}>
      {cells.map(([v, label], i) => (
        <div key={label} className="flex items-start gap-3 sm:gap-5">
          <div className="text-center">
            <div className={`font-display tabular-nums text-bone ${num}`}>
              {show(v)}
            </div>
            <div className="mt-2 text-[10px] tracking-[0.3em] text-mute uppercase">{label}</div>
          </div>
          {i < 3 && <span className={`font-display text-steel ${num}`} aria-hidden="true">:</span>}
        </div>
      ))}
    </div>
  );
}
