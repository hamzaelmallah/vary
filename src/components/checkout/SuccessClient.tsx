import { useEffect } from "react";
import { useCart } from "@/stores/cart";

export function ClearCart() {
  const clear = useCart((s) => s.clear);
  useEffect(() => clear(), [clear]);
  return null;
}

/** Re-check the order every 4 s (for up to 2 minutes) while the payment webhook arrives. */
export function RefreshWhilePending({ reload }: { reload: () => void }) {
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      if (++n > 30) return clearInterval(id);
      reload();
    }, 4000);
    return () => clearInterval(id);
  }, [reload]);
  return null;
}
