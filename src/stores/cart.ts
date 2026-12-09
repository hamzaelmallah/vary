import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Currency, Localized, Size } from "@/lib/types";

export interface CartItem {
  productId: string;
  slug: string;
  size: Size;
  quantity: number;
  /** Snapshot for display. The server re-prices everything at checkout. */
  name: Localized;
  image: string;
  prices: Record<Currency, number>;
  /** Units in stock for this size when added, to cap the quantity. */
  maxQuantity: number;
}

interface CartState {
  items: CartItem[];
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (productId: string, size: Size, quantity: number) => void;
  remove: (productId: string, size: Size) => void;
  clear: () => void;
}

const same = (a: { productId: string; size: Size }, productId: string, size: Size) => a.productId === productId && a.size === size;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      setOpen: (open) => set({ open }),
      add: (item, quantity = 1) =>
        set((s) => {
          const existing = s.items.find((i) => same(i, item.productId, item.size));
          if (existing) {
            return {
              open: true,
              items: s.items.map((i) =>
                same(i, item.productId, item.size)
                  ? { ...i, ...item, quantity: Math.min(i.quantity + quantity, item.maxQuantity) }
                  : i,
              ),
            };
          }
          return { open: true, items: [...s.items, { ...item, quantity: Math.min(quantity, item.maxQuantity) }] };
        }),
      setQuantity: (productId, size, quantity) =>
        set((s) => ({
          items: s.items
            .map((i) => (same(i, productId, size) ? { ...i, quantity: Math.max(0, Math.min(quantity, i.maxQuantity)) } : i))
            .filter((i) => i.quantity > 0),
        })),
      remove: (productId, size) => set((s) => ({ items: s.items.filter((i) => !same(i, productId, size)) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "vayro-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items }),
      // Read localStorage only after the prerendered page has hydrated.
      skipHydration: true,
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[], currency: Currency) =>
  items.reduce((sum, i) => sum + (i.prices[currency] ?? 0) * i.quantity, 0);
