import { createSeedState } from "@/data/seed";
import type { MarketplaceState } from "@/types/marketplace";

const STORAGE_KEY = "rythusetu_state_v1";

export function loadState(): MarketplaceState {
  if (typeof window === "undefined") {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as MarketplaceState;
  } catch {
    const seeded = createSeedState();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

export function saveState(state: MarketplaceState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("rythusetu:data"));
}

export function resetDemoState(): MarketplaceState {
  const seeded = createSeedState();
  saveState(seeded);
  return seeded;
}
