"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ProduceCategory } from "@/types/marketplace";
import { useLanguage } from "./LanguageProvider";

export function ResellModal({
  defaultCategory,
  defaultVariety,
  defaultPrice,
  defaultQty,
  defaultPhoto,
  onClose,
  onSubmit,
}: {
  defaultCategory: ProduceCategory;
  defaultVariety: string;
  defaultPrice: number;
  defaultQty: number;
  defaultPhoto: string;
  onClose: () => void;
  onSubmit: (payload: {
    category: ProduceCategory;
    variety: string;
    pricePerKg: number;
    qtyAvailableKg: number;
    codEnabled: boolean;
    photoUrl: string;
  }) => void;
}) {
  const { t } = useLanguage();
  const [variety, setVariety] = useState(defaultVariety);
  const [category, setCategory] = useState<ProduceCategory>(defaultCategory);
  const [price, setPrice] = useState(String(defaultPrice));
  const [qty, setQty] = useState(String(defaultQty));
  const [codEnabled, setCodEnabled] = useState(true);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const numericQty = Number(qty);
    if (!variety.trim()) {
      setError("Enter a crop variety.");
      return;
    }
    if (!numericPrice || numericPrice <= 0) {
      setError("Enter a valid selling price per kg.");
      return;
    }
    if (!numericQty || numericQty <= 0) {
      setError("Enter a valid available quantity.");
      return;
    }
    onSubmit({
      category,
      variety: variety.trim(),
      pricePerKg: numericPrice,
      qtyAvailableKg: numericQty,
      codEnabled,
      photoUrl: defaultPhoto,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#E2E6DE] bg-white p-5 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#1C241E]">
              {t("bulk.resellModalTitle")}
            </h2>
            <p className="text-xs text-[#526056]">
              {t("bulk.resellModalSub")}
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
              {t("farmer.selectCategory")}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProduceCategory)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm focus:border-[#0F766E] focus:outline-none"
            >
              <option value="vegetables">{t("common.vegetables")}</option>
              <option value="fruits">{t("common.fruits")}</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("farmer.selectVariety")}
            </label>
            <input
              type="text"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                {t("common.pricePerKg")}
              </label>
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                {t("common.quantity")}
              </label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 py-2.5 text-sm font-medium text-[#1C241E]">
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#0F766E]"
            />
            {t("farmer.offerCod")}
          </label>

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
              {t("farmer.publishListing")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
