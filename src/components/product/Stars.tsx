import { StarIcon } from "@/components/brand/Icons";

/** Five stars, filled to the nearest whole star. Decorative: pair it with text for screen readers. */
export function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="flex gap-0.5 text-silver" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => <StarIcon key={n} filled={n <= Math.round(value)} className={className} />)}
    </span>
  );
}
