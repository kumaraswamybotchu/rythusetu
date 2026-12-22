"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

function normalize(value: string): string {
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

export function MarketplaceView({ mode }: { mode: "consumer" | "bulk" }) {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const accentHex = mode === "bulk" ? "#0F766E" : "#1D4ED8";

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ProduceCategory>("all");
  const [selectedMandal, setSelectedMandal] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Dynamic live listings from Supabase + Realtime connection state
  const [liveRows, setLiveRows] = useState<ProduceListing[]>([]);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [liveToast, setLiveToast] = useState<string | null>(null);

  const selectedMandalRef = useRef("all");
  const toastTimerRef = useRef<number | null>(null);
  const toastPrefixRef = useRef(t("consumer.newProductToast"));
  const initializedMandalRef = useRef(false);

  const [quoteListing, setQuoteListing] = useState<ProduceListing | null>(null);
  const [resellSource, setResellSource] = useState<ProduceListing | null>(null);
  const [customResellOpen, setCustomResellOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    selectedMandalRef.current = selectedMandal;
  }, [selectedMandal]);

  useEffect(() => {
    toastPrefixRef.current = t("consumer.newProductToast");
  }, [t]);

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
    };
  }, []);

  const fetchAllListings = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("produce_listings")
      .select(
        "id, seller_id, category, variety, price_per_kg, qty_available_kg, village, mandal, seller_phone, photo_url, cod_enabled, is_reseller_listing, status, created_at"
      )
      .order("created_at", { ascending: false });

    if (error || !data) return;
    setLiveRows(
      sortNewestFirst((data as SupabaseListingRow[]).map(mapSupabaseListing))
    );
  }, []);

  // Single Supabase Realtime subscription on public.produce_listings.
  // Uses selectedMandalRef so changing filters never tears down the channel.
  useEffect(() => {
    if (mode !== "consumer") return;

    let pollTimer: number | null = null;
    const stopPoll = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };
    const startPoll = () => {
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        void fetchAllListings();
      }, 5000);
    };

    void fetchAllListings();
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
            // Always prepend into allListings so switching mandals later shows it immediately.
            setLiveRows((prev) => {
              const without = prev.filter((item) => item.id !== incoming.id);
              return sortNewestFirst([incoming, ...without]);
            });

            const activeFilter = selectedMandalRef.current;
            const incomingNorm = normalize(incoming.mandal);
            if (activeFilter === "all" || incomingNorm === activeFilter) {
              const place = incoming.mandal || "Marketplace";
              showToast(
                `${toastPrefixRef.current} ${place}: ${incoming.variety}`
              );
            }
            return;
          }

          if (payload.eventType === "UPDATE") {
            const updated = mapSupabaseListing(
              payload.new as SupabaseListingRow
            );
            setLiveRows((prev) => {
              const without = prev.filter((item) => item.id !== updated.id);
              return sortNewestFirst([updated, ...without]);
            });
            return;
          }

          if (payload.eventType === "DELETE") {
            const removedId = (payload.old as { id?: string })?.id;
            if (!removedId) return;
            setLiveRows((prev) => prev.filter((item) => item.id !== removedId));
          }
        }
      )
      .subscribe((status) => {
        if (process.env.NODE_ENV === "development") {
          console.log("[RythuSetu Realtime produce_listings]", status);
        }
        if (status === "SUBSCRIBED") {
          setRealtimeLive(true);
          stopPoll();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setRealtimeLive(false);
          startPoll();
        } else {
          setRealtimeLive(false);
        }
      });

    const handleFocus = () => {
      void fetchAllListings();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchAllListings();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopPoll();
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      void supabase.removeChannel(channel);
    };
  }, [mode, fetchAllListings, showToast]);

  const allListings = useMemo(() => {
    if (!state) return [];
    const base =
      mode === "consumer"
        ? mergeListingsById(liveRows, state.produce_listings)
        : sortNewestFirst(state.produce_listings);
    return base.filter((l) => l.status === "active" && l.qty_available_kg > 0);
  }, [state, liveRows, mode]);

  // Unique normalized mandals across allListings + profile mandal (Consumer) or MANDALS (Bulk)
  const mandalOptions = useMemo<Array<{ value: string; label: string }>>(() => {
    const map = new Map<string, string>();
    const addOption = (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      const key = normalize(trimmed);
      if (!map.has(key)) {
        map.set(key, trimmed);
      }
    };

    if (mode === "consumer") {
      if (profile?.mandal) addOption(profile.mandal);
      for (const item of allListings) {
        addOption(item.mandal);
      }
    } else {
      for (const m of MANDALS) addOption(m);
    }

    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [mode, profile?.mandal, allListings]);

  // Default Consumer dropdown to their profile mandal if matching items exist.
  useEffect(() => {
    if (mode !== "consumer" || initializedMandalRef.current || !profile) return;
    if (allListings.length === 0) return;

    const profNorm = normalize(profile.mandal || "");
    const hasMatches =
      profNorm !== "" &&
      allListings.some((l) => normalize(l.mandal) === profNorm);
    setSelectedMandal(hasMatches ? profNorm : "all");
    initializedMandalRef.current = true;
  }, [mode, profile, allListings]);

  const visibleListings = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return allListings.filter((l) => {
      if (mode === "bulk" && l.is_reseller_listing) return false;
      if (category !== "all" && l.category !== category) return false;
      if (selectedMandal !== "all" && normalize(l.mandal) !== selectedMandal) {
        return false;
      }
      if (verifiedOnly && (!l.seller_verified || l.is_reseller_listing)) {
        return false;
      }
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
  }, [state, allListings, mode, category, selectedMandal, verifiedOnly, query, lang]);

  if (!state || !profile) return null;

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

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <MapPin className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#526056]" />
            <select
              value={selectedMandal}
              aria-label={t("common.mandal")}
              onChange={(e) => setSelectedMandal(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] pl-9 pr-3 text-sm focus:bg-white focus:outline-none"
            >
              <option value="all">{t("consumer.allMandals")}</option>
              {mandalOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {mode === "consumer" && realtimeLive && (
            <span
              title="Realtime connected"
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C8E6C9] bg-[#E8F5E9] px-2.5 py-1 text-[11px] font-bold text-[#1B5E20]"
            >
              <span className="h-2 w-2 rounded-full bg-[#1B5E20]" />
              <span>Live</span>
            </span>
          )}
        </div>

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

      {visibleListings.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title={t("common.empty")}
          action={
            selectedMandal !== "all" ? (
              <button
                type="button"
                onClick={() => setSelectedMandal("all")}
                className="min-h-11 cursor-pointer rounded-lg px-4 text-sm font-bold text-white"
                style={{ backgroundColor: accentHex }}
              >
                {t("consumer.allMandals")}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleListings.map((listing) => (
            <ProduceCard
              key={listing.id}
              listing={listing}
              dailyPrices={state.daily_prices}
              mode={mode}
              accentHex={accentHex}
              onAddToCart={handleAdd}
              isNew={mode === "consumer" && isListingNew(listing.created_at)}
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
