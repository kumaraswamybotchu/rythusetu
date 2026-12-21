"use client";

import { useMemo, useState } from "react";
import { Repeat2, Search, ShoppingBag } from "lucide-react";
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
import { MANDALS, displayVariety } from "@/lib/format";
import type { ProduceCategory, ProduceListing } from "@/types/marketplace";

export function MarketplaceView({ mode }: { mode: "consumer" | "bulk" }) {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const accentHex = mode === "bulk" ? "#0F766E" : "#1D4ED8";

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ProduceCategory>("all");
  const [mandal, setMandal] = useState("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [quoteListing, setQuoteListing] = useState<ProduceListing | null>(null);
  const [resellSource, setResellSource] = useState<ProduceListing | null>(null);
  const [customResellOpen, setCustomResellOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  const listings = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return state.produce_listings.filter((l) => {
      if (l.status !== "active" || l.qty_available_kg <= 0) return false;
      if (mode === "bulk" && l.is_reseller_listing) return false;
      if (category !== "all" && l.category !== category) return false;
      if (mandal !== "all" && l.mandal !== mandal) return false;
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
  }, [state, mode, category, mandal, verifiedOnly, query, lang]);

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

        <select
          value={mandal}
          aria-label="Location"
          onChange={(e) => setMandal(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 text-sm focus:bg-white focus:outline-none"
        >
          <option value="all">{t("common.allLocations")}</option>
          {MANDALS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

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

      {listings.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <ProduceCard
              key={listing.id}
              listing={listing}
              dailyPrices={state.daily_prices}
              mode={mode}
              accentHex={accentHex}
              onAddToCart={handleAdd}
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
