import { useId } from "react";

/** Angular V chevron: two blades and an inner chevron. */
export const V_PATHS = [
  "M0 0 L30 0 L60 54 L60 80 Z",
  "M120 0 L90 0 L60 54 L60 80 Z",
  "M40 0 L52 0 L60 14 L68 0 L80 0 L60 36 Z",
];

export function VMark({ className, title = "VAYRO" }: { className?: string; title?: string | null }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 80" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title ?? undefined}>
      <defs>
        <linearGradient id={`vg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4F5F7" />
          <stop offset="0.38" stopColor="#C9CBD1" />
          <stop offset="0.58" stopColor="#80838B" />
          <stop offset="0.8" stopColor="#E3E4E8" />
          <stop offset="1" stopColor="#9C9EA6" />
        </linearGradient>
      </defs>
      {V_PATHS.map((d) => (
        <path key={d} d={d} fill={`url(#vg${id})`} />
      ))}
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`font-display keep-tracking tracking-[0.32em] uppercase ${className ?? ""}`} dir="ltr">
      VAYRO
    </span>
  );
}

export function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z" />
    </svg>
  );
}

/** Sweeping curved silver lines, like the garment panels. Purely decorative. */
export function SilverLines({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 800 600" className={className} aria-hidden="true" fill="none" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`sl${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#C9CBD1" stopOpacity="0" />
          <stop offset="0.5" stopColor="#C9CBD1" stopOpacity="0.55" />
          <stop offset="1" stopColor="#C9CBD1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M-20 520 C 180 420, 300 120, 820 60" stroke={`url(#sl${id})`} strokeWidth="1.2" />
      <path d="M-20 580 C 220 470, 380 200, 820 150" stroke={`url(#sl${id})`} strokeWidth="0.8" />
      <path d="M120 620 C 300 420, 520 330, 820 300" stroke={`url(#sl${id})`} strokeWidth="0.6" />
    </svg>
  );
}
