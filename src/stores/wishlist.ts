import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getSupabase } from "@/lib/supabase.js";

interface WishlistState {
  ids: string[];
  userId: string | null;
  toggle: (productId: string) => void;
  /** Merge the saved list from Supabase with this device's list (on sign-in). */
  sync: (userId: string | null) => Promise<void>;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      userId: null,
      toggle: (productId) => {
        const has = get().ids.includes(productId);
        set({ ids: has ? get().ids.filter((i) => i !== productId) : [...get().ids, productId] });
        const { userId } = get();
        if (!userId) return;
        void getSupabase().then((db) => {
          if (!db) return;
          if (has) void db.from("wishlists").delete().eq("user_id", userId).eq("product_id", productId);
          else void db.from("wishlists").upsert({ user_id: userId, product_id: productId });
        });
      },
      sync: async (userId) => {
        set({ userId });
        if (!userId) return;
        const db = await getSupabase();
        if (!db) return;
        const { data } = await db.from("wishlists").select("product_id").eq("user_id", userId);
        const remote = (data ?? []).map((r: { product_id: string }) => r.product_id);
        const local = get().ids;
        const missing = local.filter((id) => !remote.includes(id));
        if (missing.length) await db.from("wishlists").upsert(missing.map((product_id) => ({ user_id: userId, product_id })));
        set({ ids: Array.from(new Set([...remote, ...local])) });
      },
    }),
    { name: "vayro-wishlist", storage: createJSONStorage(() => localStorage), partialize: (s) => ({ ids: s.ids }), skipHydration: true },
  ),
);
