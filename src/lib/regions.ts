import type { Currency, Localized, RegionCode } from "./types";

/**
 * Regions the store sells to. To add one later:
 *  1. add its code to RegionCode in types.ts and an entry here,
 *  2. add its currency to Currency and a price for it on every product (admin or seed),
 *  3. add its address format in components/checkout and a payment provider in lib/payments.
 */
export interface Region {
  code: RegionCode;
  currency: Currency;
  name: Localized;
  flag: string;
  /** Payment methods offered at checkout, in order (the first is picked by default). */
  methods: ("card" | "cod")[];
  /** Shipping, in the region's currency. TODO(owner): confirm real rates. */
  shipping: {
    standard: number;
    /** Lower rate for some areas (Cairo and Giza in Egypt). */
    local?: { areas: string[]; rate: number };
    freeOver: number;
    eta: Localized;
  };
}

export const REGIONS: Record<RegionCode, Region> = {
  EG: {
    code: "EG",
    currency: "EGP",
    name: { en: "Egypt", ar: "مصر" },
    flag: "EG",
    methods: ["cod", "card"], // cash on delivery first: most Egyptian shoppers pay this way
    shipping: {
      standard: 120,
      local: { areas: ["Cairo", "Giza"], rate: 80 },
      freeOver: 5000,
      eta: { en: "2–5 business days", ar: "من ٢ إلى ٥ أيام عمل" },
    },
  },
  US: {
    code: "US",
    currency: "USD",
    name: { en: "United States", ar: "الولايات المتحدة" },
    flag: "US",
    methods: ["card"],
    shipping: {
      standard: 15,
      freeOver: 200,
      eta: { en: "7–12 business days", ar: "من ٧ إلى ١٢ يوم عمل" },
    },
  },
};

export const REGION_CODES = Object.keys(REGIONS) as RegionCode[];
export const DEFAULT_REGION: RegionCode = "EG";
export const REGION_COOKIE = "vayro_region";
export const GATE_COOKIE = "vayro_gate";

export function isRegion(v: unknown): v is RegionCode {
  return typeof v === "string" && v in REGIONS;
}

export function shippingFor(region: RegionCode, area: string | undefined, subtotal: number): number {
  const s = REGIONS[region].shipping;
  if (subtotal >= s.freeOver) return 0;
  if (s.local && area && s.local.areas.includes(area)) return s.local.rate;
  return s.standard;
}

/** Egyptian governorates (value is stored in English, label shown per locale). */
export const EG_GOVERNORATES: { value: string; ar: string }[] = [
  { value: "Cairo", ar: "القاهرة" },
  { value: "Giza", ar: "الجيزة" },
  { value: "Alexandria", ar: "الإسكندرية" },
  { value: "Qalyubia", ar: "القليوبية" },
  { value: "Sharqia", ar: "الشرقية" },
  { value: "Dakahlia", ar: "الدقهلية" },
  { value: "Gharbia", ar: "الغربية" },
  { value: "Monufia", ar: "المنوفية" },
  { value: "Beheira", ar: "البحيرة" },
  { value: "Kafr El Sheikh", ar: "كفر الشيخ" },
  { value: "Damietta", ar: "دمياط" },
  { value: "Port Said", ar: "بورسعيد" },
  { value: "Ismailia", ar: "الإسماعيلية" },
  { value: "Suez", ar: "السويس" },
  { value: "North Sinai", ar: "شمال سيناء" },
  { value: "South Sinai", ar: "جنوب سيناء" },
  { value: "Red Sea", ar: "البحر الأحمر" },
  { value: "Faiyum", ar: "الفيوم" },
  { value: "Beni Suef", ar: "بني سويف" },
  { value: "Minya", ar: "المنيا" },
  { value: "Asyut", ar: "أسيوط" },
  { value: "Sohag", ar: "سوهاج" },
  { value: "Qena", ar: "قنا" },
  { value: "Luxor", ar: "الأقصر" },
  { value: "Aswan", ar: "أسوان" },
  { value: "New Valley", ar: "الوادي الجديد" },
  { value: "Matrouh", ar: "مطروح" },
];

export const US_STATES: [string, string][] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
];

/**
 * Delivery time in business days by area. TODO(owner): confirm with your courier.
 * Egypt: Cairo/Giza fastest, Delta/Canal/Alexandria next, Upper Egypt + remote areas slowest.
 */
const EG_FAST = ["Cairo", "Giza", "Qalyubia"];
const EG_REMOTE = ["North Sinai", "South Sinai", "Red Sea", "New Valley", "Matrouh", "Aswan", "Luxor", "Qena", "Sohag"];
export function deliveryDays(region: RegionCode, area?: string): [number, number] {
  if (region === "US") return [7, 12];
  if (area && EG_FAST.includes(area)) return [1, 3];
  if (area && EG_REMOTE.includes(area)) return [4, 6];
  return [2, 4];
}

/** Orders placed before this hour (local time) leave the warehouse the same day. */
export const SAME_DAY_CUTOFF_HOUR = 14;

/** Add business days. Egypt: couriers don't deliver on Fridays. US: no weekends. */
export function addBusinessDays(from: Date, days: number, region: RegionCode): Date {
  const d = new Date(from);
  const off = (x: Date) => (region === "EG" ? x.getDay() === 5 : x.getDay() === 0 || x.getDay() === 6);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (!off(d)) left--;
  }
  return d;
}

/** Hours and minutes on the warehouse clock (Cairo), whatever the shopper's own time zone. */
export function cairoClock(now: number): { hour: number; minute: number; friday: boolean } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(new Date(now));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { hour: Number(get("hour")), minute: Number(get("minute")), friday: get("weekday") === "Fri" };
}

/**
 * When an order placed now arrives, and how long is left to make today's dispatch.
 * minutesLeft is null when today's dispatch has passed (or it's Friday).
 */
export function deliveryWindow(region: RegionCode, area: string | undefined, now: number): { from: Date; to: Date; minutesLeft: number | null } {
  const c = cairoClock(now);
  const left = (SAME_DAY_CUTOFF_HOUR - c.hour) * 60 - c.minute;
  const shipsToday = left > 0 && !c.friday;
  const [min, max] = deliveryDays(region, region === "EG" ? area : undefined);
  const start = new Date(now);
  return {
    from: addBusinessDays(start, min + (shipsToday ? 0 : 1), region),
    to: addBusinessDays(start, max + (shipsToday ? 0 : 1), region),
    minutesLeft: shipsToday ? left : null,
  };
}
