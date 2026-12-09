/** Order shapes shared by the site and the Cloudflare Functions. */
import type { Currency, Locale } from "./types";

export const ORDER_STATUSES = ["pending", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderRecord {
  id: string;
  order_number: string;
  public_token: string;
  user_id: string | null;
  email: string;
  phone: string;
  full_name: string;
  region: string;
  currency: Currency;
  locale: Locale;
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  payment_provider: string;
  payment_method: string;
  payment_reference: string | null;
  shipping_address: Record<string, string>;
  confirmation_sent: boolean;
  created_at: string;
  order_items?: {
    product_id: string;
    product_slug: string;
    name: string;
    size: string;
    quantity: number;
    unit_price: number;
    image: string | null;
    edition_numbers: number[] | null;
  }[];
}
