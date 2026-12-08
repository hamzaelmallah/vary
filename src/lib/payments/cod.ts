import type { PaymentProvider } from "./types";

/**
 * Cash on delivery (Egypt). Nothing is charged online: the order is placed as
 * "pending" and your courier collects the cash. Mark it "paid" in /admin once collected.
 */
export const codProvider: PaymentProvider = {
  id: "cod",
  label: "Cash on delivery",
  currencies: ["EGP"],
  methods: ["cod"],
  isConfigured: () => true,
  async createPayment() {
    return { kind: "placed" };
  },
};
