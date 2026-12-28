import { SEED_DEALS } from "./seed-data";
import type { CityId, Deal } from "./types";

/**
 * API-decoupled deal data layer.
 * v1 serves curated local seed snapshots for offline-ready PWA / Capacitor export.
 * Swap these functions to fetch from your backend endpoint without changing UI components.
 */
export async function fetchDealsByCity(city: CityId): Promise<Deal[]> {
  return SEED_DEALS.filter((deal) => deal.city === city);
}

export function getDealsByCitySync(city: CityId): Deal[] {
  return SEED_DEALS.filter((deal) => deal.city === city);
}

export function getDealByIdSync(dealId: string): Deal | undefined {
  return SEED_DEALS.find((deal) => deal.id === dealId);
}
