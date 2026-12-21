"use client";

import { useCallback, useEffect, useState } from "react";
import { getActiveProfile } from "@/lib/auth";
import { getMarketplaceState } from "@/lib/marketplace-api";
import type { MarketplaceState, Profile } from "@/types/marketplace";

export function useMarketplace() {
  const [state, setState] = useState<MarketplaceState | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(() => {
    setState(getMarketplaceState());
    setProfile(getActiveProfile());
    setReady(true);
  }, []);

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("rythusetu:data", handler);
    window.addEventListener("rythusetu:session", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("rythusetu:data", handler);
      window.removeEventListener("rythusetu:session", handler);
      window.removeEventListener("storage", handler);
    };
  }, [refresh]);

  return { state, profile, ready, refresh };
}
