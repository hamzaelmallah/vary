import type { Currency } from "../../../src/lib/types";
import { codProvider } from "./cod";
import { paymobProvider } from "./paymob";
import { stripeProvider } from "./stripe";
import type { PaymentMethod, PaymentProvider } from "./types";

export const providers: PaymentProvider[] = [paymobProvider, codProvider, stripeProvider];

/** Pick the provider for a currency + method. Change the order above to change preference. */
export function providerFor(currency: Currency, method: PaymentMethod): PaymentProvider | undefined {
  return providers.find((p) => p.currencies.includes(currency) && p.methods.includes(method));
}

export function providerById(id: string): PaymentProvider | undefined {
  return providers.find((p) => p.id === id);
}

export * from "./types";
