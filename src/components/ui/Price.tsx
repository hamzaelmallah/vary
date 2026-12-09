import { useLocale } from "@/i18n";
import { formatPrice } from "@/lib/format";
import type { Currency } from "@/lib/types";

const CURRENCIES: Currency[] = ["EGP", "USD"];

/**
 * A price in every currency; CSS shows only the visitor's (html[data-region]).
 * This keeps prerendered pages correct for every region with no flash.
 */
export function Price({ prices, className }: { prices: Record<Currency, number>; className?: string }) {
  const locale = useLocale();
  return (
    <span className={className}>
      {CURRENCIES.map((c) => (
        <span key={c} data-cur={c}>
          {formatPrice(prices[c] ?? 0, c, locale)}
        </span>
      ))}
    </span>
  );
}
