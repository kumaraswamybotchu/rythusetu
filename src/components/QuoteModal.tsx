"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { DailyPrice, ProduceListing } from "@/types/marketplace";
import { displayVariety, formatInr } from "@/lib/format";
import { useLanguage } from "./LanguageProvider";

export function QuoteModal({
  listing,
  dailyPrices,
  onClose,
  onSubmit,
}: {
  listing: ProduceListing;
  dailyPrices: DailyPrice[];
  onClose: () => void;
  onSubmit: (payload: { offeredPricePerKg: number; requestedQtyKg: number; note: string }) => void;
}) {
  const { lang, t } = useLanguage();
  const [offeredPrice, setOfferedPrice] = useState<string>(
    String(Math.max(1, listing.price_per_kg - 2))
  );
  const [requestedQty, setRequestedQty] = useState<string>(
    String(Math.min(50, listing.qty_available_kg))
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const label = displayVariety(listing.variety, dailyPrices, lang);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(offeredPrice);
    const qty = Number(requestedQty);
    if (!price || price <= 0) {
      setError("Enter a valid price per kg.");
      return;
    }
    if (!qty || qty <= 0 || qty > listing.qty_available_kg) {
      setError(`Enter quantity between 1 and ${listing.qty_available_kg} kg.`);
      return;
    }
    onSubmit({ offeredPricePerKg: price, requestedQtyKg: qty, note });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#E2E6DE] bg-white p-5 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1C241E]">
              {t("bulk.quoteModalTitle")}
            </h2>
            <p className="text-xs text-[#526056]">
              {label} · {listing.seller_name} ({formatInr(listing.price_per_kg)}
              {t("common.perKg")})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6DE] text-[#526056] hover:bg-[#F7F8F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.quantity")} (max {listing.qty_available_kg} kg)
            </label>
            <input
              type="number"
              min={1}
              max={listing.qty_available_kg}
              value={requestedQty}
              onChange={(e) => setRequestedQty(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("bulk.offeredPrice")}
            </label>
            <input
              type="number"
              min={1}
              value={offeredPrice}
              onChange={(e) => setOfferedPrice(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.note")} ({t("common.optional")})
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Pickup timing or grading details..."
              className="w-full rounded-lg border border-[#E2E6DE] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 flex-1 cursor-pointer rounded-lg border border-[#E2E6DE] text-sm font-semibold text-[#1C241E] hover:bg-[#F7F8F5]"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              className="min-h-11 flex-1 cursor-pointer rounded-lg bg-[#0F766E] text-sm font-semibold text-white hover:bg-[#0B5D57]"
            >
              {t("common.submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
