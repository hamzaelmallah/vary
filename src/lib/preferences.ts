import "server-only";

import { cookies } from "next/headers";
import { DEFAULT_REGION, GATE_COOKIE, REGION_COOKIE, REGIONS, isRegion } from "./regions";
import type { RegionCode } from "./types";

export async function getRegion(): Promise<RegionCode> {
  const v = (await cookies()).get(REGION_COOKIE)?.value;
  return isRegion(v) ? v : DEFAULT_REGION;
}

export async function getCurrency() {
  return REGIONS[await getRegion()].currency;
}

export async function hasPassedGate(): Promise<boolean> {
  return (await cookies()).has(GATE_COOKIE);
}
