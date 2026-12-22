"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, MapPin, Repeat2, Search, ShoppingBag, X } from "lucide-react";
import { ProduceCard } from "./ProduceCard";
import { EmptyState } from "./EmptyState";
import { QuoteModal } from "./QuoteModal";
import { ResellModal } from "./ResellModal";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";
import {
  addToCart,
  createListing,
  submitBulkQuotation,
  updateProfileMandal,
} from "@/lib/marketplace-api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { MANDALS, displayVariety } from "@/lib/format";
import type {
  ListingStatus,
  ProduceCategory,
  ProduceListing,
} from "@/types/marketplace";

interface SupabaseListingRow {
  id: string;
  seller_id: string;
  category: ProduceCategory | null;
  variety: string;
  price_per_kg: number | string;
  qty_available_kg: number | string;
  village: string | null;
  mandal: string | null;
  seller_phone: string | null;
  photo_url: string | null;
  cod_enabled: boolean | null;
  is_reseller_listing: boolean | null;
  status: ListingStatus | null;
  created_at: string;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function normalizeMandal(value: string): string {
  return value.trim().toLowerCase();
}

function isListingNew(createdAt: string): boolean {
  const ts = new Date(createdAt).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= ONE_DAY_MS;
}

function mapSupabaseListing(row: SupabaseListingRow): ProduceListing {
  return {
    id: row.id,
    seller_id: row.seller_id,
    seller_name: row.is_reseller_listing ? "Reseller" : "Local Farmer",
    seller_role: row.is_reseller_listing ? "bulk" : "farmer",
    seller_verified: true,
    category: row.category === "fruits" ? "fruits" : "vegetables",
    variety: row.variety,
    price_per_kg: Number(row.price_per_kg) || 0,
    qty_available_kg: Number(row.qty_available_kg) || 0,
    village: row.village || "",
    mandal: (row.mandal || "").trim(),
    seller_phone: row.seller_phone || "",
    photo_url: row.photo_url || "",
    cod_enabled: row.cod_enabled ?? true,
    is_reseller_listing: Boolean(row.is_reseller_listing),
    status: row.status || "active",
    created_at: row.created_at || new Date().toISOString(),
  };
}

function sortNewestFirst(list: ProduceListing[]): ProduceListing[] {
  return [...list].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

function mergeListingsById(
  live: ProduceListing[],
  local: ProduceListing[]
): ProduceListing[] {
  const map = new Map<string, ProduceListing>();
  for (const item of local) map.set(item.id, item);
  for (const item of live) map.set(item.id, item);
  return sortNewestFirst(Array.from(map.values()));
}

function readStoredMandal(userId: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(`rythusetu_mandal_${userId}`) || "";
  } catch {
    return "";
  }
}

function writeStoredMandal(userId: string, mandal: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`rythusetu_mandal_${userId}`, mandal.trim());
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function MarketplaceView({ mode }: { mode: "consumer" | "bulk" }) {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const searchParams = useSearchParams();
  const accentHex = mode === "bulk" ? "#0F766E" : "#1D4ED8";

  const paramNewId = searchParams.get("new") || "";
  const paramMandal = (searchParams.get("mandal") || "").trim();
  const isFarmerPreview =
    mode === "consumer" &&
    searchParams.get("from") === "farmer" &&
    profile?.role === "farmer";

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ProduceCategory>("all");
  const [mandalFilter, setMandalFilter] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Consumer mandal preference + quick toggle ("My Mandal" vs "All Mandals")
  const [userMandal, setUserMandal] = useState("");
  const [mandalView, setMandalView] = useState<"my" | "all">("all");
  const initializedViewRef = useRef(false);

  // Live Supabase listings + realtime toast banner + highlight target
  const [liveListings, setLiveListings] = useState<ProduceListing[]>([]);
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const userMandalRef = useRef("");
  const mandalViewRef = useRef<"my" | "all">("all");

  const [quoteListing, setQuoteListing] = useState<ProduceListing | null>(null);
  const [resellSource, setResellSource] = useState<ProduceListing | null>(null);
  const [customResellOpen, setCustomResellOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    userMandalRef.current = userMandal;
  }, [userMandal]);

  useEffect(() => {
    mandalViewRef.current = mandalView;
  }, [mandalView]);

  useEffect(() => {
    if (!profile) return;
    if (mode === "consumer" && paramMandal) {
      setUserMandal(paramMandal);
      setMandalView("my");
      initializedViewRef.current = true;
      return;
    }
    const saved = readStoredMandal(profile.id);
    setUserMandal(saved || profile.mandal || "");
  }, [profile, mode, paramMandal]);

  const highlightListing = useCallback((id: string) => {
    if (!id) return;
    setHighlightedId(id);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId(null);
    }, 6000);

    window.setTimeout(() => {
      const el = document.getElementById(`listing-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 180);
  }, []);

  useEffect(() => {
    if (mode === "consumer" && paramNewId) {
      highlightListing(paramNewId);
    }
  }, [mode, paramNewId, liveListings.length, highlightListing]);

  const showToast = useCallback((message: string) => {
    setLiveToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setLiveToast(null);
    }, 5500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const fetchLiveListings = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("produce_listings")
      .select(
        "id, seller_id, category, variety, price_per_kg, qty_available_kg, village, mandal, seller_phone, photo_url, cod_enabled, is_reseller_listing, status, created_at"
      )
      .order("created_at", { ascending: false });

    if (error || !data) return;
    const mapped = (data as SupabaseListingRow[]).map(mapSupabaseListing);
    setLiveListings(sortNewestFirst(mapped));
  }, []);

  useEffect(() => {
    if (mode !== "consumer") return;

    void fetchLiveListings();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("produce_listings_live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "produce_listings" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const incoming = mapSupabaseListing(
              payload.new as SupabaseListingRow
            );
            setLiveListings((prev) => {
              const filtered = prev.filter((item) => item.id !== incoming.id);
              return sortNewestFirst([incoming, ...filtered]);
            });

            const activeMandal = normalizeMandal(userMandalRef.current);
            const incomingMandal = normalizeMandal(incoming.mandal);
            const matchesMandal =
              activeMandal !== "" && incomingMandal === activeMandal;

            if (matchesMandal || mandalViewRef.current === "all") {
              const place = incoming.mandal || "Marketplace";
              highlightListing(incoming.id);
              showToast(
                `${t("consumer.newItemFromToast")} ${place}: ${incoming.variety}`
              );
            }
            return;
          }

          if (payload.eventType === "UPDATE") {
            const updated = mapSupabaseListing(
              payload.new as SupabaseListingRow
            );
            setLiveListings((prev) => {
              const without = prev.filter((item) => item.id !== updated.id);
              return sortNewestFirst([updated, ...without]);
            });
            return;
          }

          if (payload.eventType === "DELETE") {
            const removedId = (payload.old as { id?: string })?.id;
            if (!removedId) return;
            setLiveListings((prev) =>
              prev.filter((item) => item.id !== removedId)
            );
          }
        }
      )
      .subscribe();

    const handleFocus = () => {
      void fetchLiveListings();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchLiveListings();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      void supabase.removeChannel(channel);
    };
  }, [mode, fetchLiveListings, showToast, highlightListing, t]);

  const mergedListings = useMemo(() => {
    if (!state) return [];
    const base =
      mode === "consumer"
        ? mergeListingsById(liveListings, state.produce_listings)
        : sortNewestFirst(state.produce_listings);
    return base.filter((l) => l.status === "active" && l.qty_available_kg > 0);
  }, [state, liveListings, mode]);

  const normalizedUserMandal = normalizeMandal(userMandal);

  const myMandalCount = useMemo(() => {
    if (!normalizedUserMandal) return 0;
    return mergedListings.filter(
      (l) => normalizeMandal(l.mandal) === normalizedUserMandal
    ).length;
  }, [mergedListings, normalizedUserMandal]);

  // Default to "My Mandal" when consumer has a mandal set and matching items exist.
  useEffect(() => {
    if (mode !== "consumer" || initializedViewRef.current || !profile) return;
    if (normalizedUserMandal && myMandalCount > 0) {
      setMandalView("my");
      initializedViewRef.current = true;
    } else if (mergedListings.length > 0) {
      setMandalView("all");
      initializedViewRef.current = true;
    }
  }, [mode, profile, normalizedUserMandal, myMandalCount, mergedListings.length]);

  const filteredListings = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return mergedListings.filter((l) => {
      if (mode === "bulk" && l.is_reseller_listing) return false;
      if (category !== "all" && l.category !== category) return false;
      if (mode === "bulk" && mandalFilter !== "all" && l.mandal !== mandalFilter)
        return false;
      if (
        mode === "consumer" &&
        mandalView === "my" &&
        normalizedUserMandal &&
        normalizeMandal(l.mandal) !== normalizedUserMandal
      ) {
        return false;
      }
      if (verifiedOnly && (!l.seller_verified || l.is_reseller_listing))
        return false;
      if (q) {
        const translated = displayVariety(
          l.variety,
          state.daily_prices,
          lang
        ).toLowerCase();
        const hit =
          l.variety.toLowerCase().includes(q) ||
          translated.includes(q) ||
          l.village.toLowerCase().includes(q) ||
          l.mandal.toLowerCase().includes(q) ||
          l.seller_name.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    state,
    mergedListings,
    mode,
    category,
    mandalFilter,
    mandalView,
    normalizedUserMandal,
    verifiedOnly,
    query,
    lang,
  ]);

  const newInMandalListings = useMemo(() => {
    if (mode !== "consumer" || !normalizedUserMandal) return [];
    return filteredListings.filter(
      (l) => normalizeMandal(l.mandal) === normalizedUserMandal
    );
  }, [mode, filteredListings, normalizedUserMandal]);

  const otherMandalListings = useMemo(() => {
    if (mode !== "consumer" || !normalizedUserMandal) return filteredListings;
    return filteredListings.filter(
      (l) => normalizeMandal(l.mandal) !== normalizedUserMandal
    );
  }, [mode, filteredListings, normalizedUserMandal]);

  if (!state || !profile) return null;

  const handleMandalChange = (nextValue: string) => {
    setUserMandal(nextValue);
    if (!isFarmerPreview) {
      writeStoredMandal(profile.id, nextValue);
      void updateProfileMandal(profile.id, nextValue);
    }
  };

  const handleAdd = (listingId: string, qtyKg: number) => {
    addToCart(profile.id, listingId, qtyKg);
  };

  const handleQuoteSubmit = (payload: {
    offeredPricePerKg: number;
    requestedQtyKg: number;
    note: string;
  }) => {
    if (!quoteListing) return;
    const res = submitBulkQuotation({
      listingId: quoteListing.id,
      buyer: profile,
      offeredPricePerKg: payload.offeredPricePerKg,
      requestedQtyKg: payload.requestedQtyKg,
      note: payload.note,
    });
    setQuoteListing(null);
    if (res.ok) setFeedback(t("bulk.quoteSent"));
  };

  const handleResellSubmit = (payload: {
    category: ProduceCategory;
    variety: string;
    pricePerKg: number;
    qtyAvailableKg: number;
    codEnabled: boolean;
    photoUrl: string;
  }) => {
    createListing({
      seller: profile,
      category: payload.category,
      variety: payload.variety,
      price_per_kg: payload.pricePerKg,
      qty_available_kg: payload.qtyAvailableKg,
      village: profile.village || profile.mandal,
      mandal: profile.mandal,
      seller_phone: profile.phone,
      photo_url: payload.photoUrl,
      cod_enabled: payload.codEnabled,
      is_reseller_listing: true,
    });
    setResellSource(null);
    setCustomResellOpen(false);
    setFeedback(t("bulk.resellSuccess"));
  };

  const pinHighlightedFirst = (list: ProduceListing[]) => {
    const pinId = highlightedId || paramNewId;
    if (!pinId) return list;
    const match = list.find((l) => l.id === pinId);
    if (!match) return list;
    return [match, ...list.filter((l) => l.id !== pinId)];
  };

  const orderedNewInMandal = pinHighlightedFirst(newInMandalListings);
  const orderedFiltered = pinHighlightedFirst(filteredListings);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C241E]">
            {t(
              mode === "bulk"
                ? "bulk.marketplaceTitle"
                : "consumer.marketplaceTitle"
            )}
          </h1>
          <p className="text-sm text-[#526056]">
            {t(
              mode === "bulk"
                ? "bulk.marketplaceSub"
                : "consumer.marketplaceSub"
            )}
          </p>
        </div>

        {mode === "bulk" && (
          <button
            type="button"
            onClick={() => setCustomResellOpen(true)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 text-sm font-bold text-white hover:bg-[#0B5D57]"
          >
            <Repeat2 className="h-4 w-4" />
            <span>{t("bulk.listForResell")}</span>
          </button>
        )}
      </div>

      {liveToast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-sm font-semibold text-[#1D4ED8]"
        >
          <span className="flex items-center gap-2">
            <Bell className="h-4 w-4 shrink-0" />
            <span>{liveToast}</span>
          </span>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            aria-label={t("common.close")}
            className="cursor-pointer rounded-md p-1 hover:bg-white/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-sm font-semibold text-[#0F766E]">
          {feedback}
        </div>
      )}

      {mode === "consumer" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6DE] bg-white px-3.5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
              <MapPin className="h-4 w-4 text-[#1D4ED8]" />
              <span>{t("common.mandal")}:</span>
            </span>
            <input
              type="text"
              list="consumer-mandals-list"
              value={userMandal}
              onChange={(e) => handleMandalChange(e.target.value)}
              placeholder={t("common.mandal")}
              aria-label={t("common.mandal")}
              className="min-h-10 w-44 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 text-sm font-semibold text-[#1C241E] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
            <datalist id="consumer-mandals-list">
              {MANDALS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>

          <div className="inline-flex rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] p-0.5">
            <button
              type="button"
              onClick={() => setMandalView("my")}
              className={`min-h-10 cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors sm:text-sm ${
                mandalView === "my"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-[#526056] hover:text-[#1C241E]"
              }`}
            >
              {t("consumer.myMandal")}
              {normalizedUserMandal ? ` (${myMandalCount})` : ""}
            </button>
            <button
              type="button"
              onClick={() => setMandalView("all")}
              className={`min-h-10 cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors sm:text-sm ${
                mandalView === "all"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-[#526056] hover:text-[#1C241E]"
              }`}
            >
              {t("consumer.allMandals")}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E6DE] bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#526056]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("common.search")}
            className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] pl-9 pr-3 text-sm focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={category}
          aria-label="Category"
          onChange={(e) =>
            setCategory(e.target.value as "all" | ProduceCategory)
          }
          className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 text-sm focus:bg-white focus:outline-none"
        >
          <option value="all">{t("common.all")}</option>
          <option value="vegetables">{t("common.vegetables")}</option>
          <option value="fruits">{t("common.fruits")}</option>
        </select>

        {mode === "bulk" && (
          <select
            value={mandalFilter}
            aria-label="Location"
            onChange={(e) => setMandalFilter(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 text-sm focus:bg-white focus:outline-none"
          >
            <option value="all">{t("common.allLocations")}</option>
            {MANDALS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        )}

        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 text-xs font-semibold text-[#1C241E] sm:text-sm">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="h-4 w-4"
            style={{ accentColor: accentHex }}
          />
          <span>{t("common.verifiedOnly")}</span>
        </label>
      </div>

      {filteredListings.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title={t("common.empty")}
          action={
            mode === "consumer" && mandalView === "my" ? (
              <button
                type="button"
                onClick={() => setMandalView("all")}
                className="min-h-11 cursor-pointer rounded-lg bg-[#1D4ED8] px-4 text-sm font-bold text-white"
              >
                {t("consumer.allMandals")}
              </button>
            ) : undefined
          }
        />
      ) : mode === "consumer" && normalizedUserMandal && newInMandalListings.length > 0 ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#1C241E]">
              {t("consumer.newInMandal")} {userMandal.trim()}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {orderedNewInMandal.map((listing) => (
                <ProduceCard
                  key={listing.id}
                  listing={listing}
                  dailyPrices={state.daily_prices}
                  mode={mode}
                  accentHex={accentHex}
                  onAddToCart={handleAdd}
                  isNew={
                    isListingNew(listing.created_at) ||
                    listing.id === highlightedId ||
                    listing.id === paramNewId
                  }
                  highlighted={listing.id === highlightedId}
                  readOnly={isFarmerPreview}
                />
              ))}
            </div>
          </section>

          {mandalView === "all" && otherMandalListings.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-[#1C241E]">
                {t("consumer.allMandals")}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {otherMandalListings.map((listing) => (
                  <ProduceCard
                    key={listing.id}
                    listing={listing}
                    dailyPrices={state.daily_prices}
                    mode={mode}
                    accentHex={accentHex}
                    onAddToCart={handleAdd}
                    isNew={isListingNew(listing.created_at)}
                    highlighted={listing.id === highlightedId}
                    readOnly={isFarmerPreview}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {orderedFiltered.map((listing) => (
            <ProduceCard
              key={listing.id}
              listing={listing}
              dailyPrices={state.daily_prices}
              mode={mode}
              accentHex={accentHex}
              onAddToCart={handleAdd}
              isNew={
                mode === "consumer" &&
                (isListingNew(listing.created_at) ||
                  listing.id === highlightedId ||
                  listing.id === paramNewId)
              }
              highlighted={mode === "consumer" && listing.id === highlightedId}
              readOnly={isFarmerPreview}
              onOpenQuote={
                mode === "bulk" ? (l) => setQuoteListing(l) : undefined
              }
              onOpenResell={
                mode === "bulk" ? (l) => setResellSource(l) : undefined
              }
            />
          ))}
        </div>
      )}

      {quoteListing && (
        <QuoteModal
          listing={quoteListing}
          dailyPrices={state.daily_prices}
          onClose={() => setQuoteListing(null)}
          onSubmit={handleQuoteSubmit}
        />
      )}

      {resellSource && (
        <ResellModal
          defaultCategory={resellSource.category}
          defaultVariety={resellSource.variety}
          defaultPrice={resellSource.price_per_kg + 4}
          defaultQty={Math.min(50, resellSource.qty_available_kg)}
          defaultPhoto={resellSource.photo_url}
          onClose={() => setResellSource(null)}
          onSubmit={handleResellSubmit}
        />
      )}

      {customResellOpen && (
        <ResellModal
          defaultCategory="vegetables"
          defaultVariety="Desi Tomato"
          defaultPrice={28}
          defaultQty={60}
          defaultPhoto="/crops/tomato.jpg"
          onClose={() => setCustomResellOpen(false)}
          onSubmit={handleResellSubmit}
        />
      )}
    </div>
  );
}
