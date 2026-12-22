"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Banknote,
  MapPin,
  Phone,
  ShoppingCart,
  Store,
  Send,
  Repeat2,
} from "lucide-react";
import type { DailyPrice, ProduceListing } from "@/types/marketplace";
import { displayVariety, formatInr } from "@/lib/format";
import { CropImage } from "./CropImage";
import { useLanguage } from "./LanguageProvider";

const BULK_PRESETS = [25, 50, 100, 250];

export function ProduceCard({
  listing,
  dailyPrices,
  mode,
  accentHex,
  onAddToCart,
  onOpenQuote,
  onOpenResell,
  isNew = false,
  highlighted = false,
  readOnly = false,
}: {
  listing: ProduceListing;
  dailyPrices: DailyPrice[];
  mode: "consumer" | "bulk";
  accentHex: string;
  onAddToCart: (listingId: string, qtyKg: number) => void;
  onOpenQuote?: (listing: ProduceListing) => void;
  onOpenResell?: (listing: ProduceListing) => void;
  isNew?: boolean;
  highlighted?: boolean;
  readOnly?: boolean;
}) {
  const { lang, t } = useLanguage();
  const minDefault = mode === "bulk" ? Math.min(25, listing.qty_available_kg) : 2;
  const [qty, setQty] = useState<number>(Math.max(1, minDefault));
  const [justAdded, setJustAdded] = useState(false);

  const label = displayVariety(listing.variety, dailyPrices, lang);

  const handleAdd = () => {
    const safeQty = Math.max(1, Math.min(qty, listing.qty_available_kg));
    onAddToCart(listing.id, safeQty);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article
      id={`listing-${listing.id}`}
      className={`flex flex-col overflow-hidden rounded-xl bg-white transition-shadow ${
        highlighted
          ? "border-2 border-[#1B5E20] ring-2 ring-[#C8E6C9]"
          : "border border-[#E2E6DE]"
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECEFE8]">
        <CropImage
          src={listing.photo_url}
          alt={label}
          variety={listing.variety}
          category={listing.category}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {isNew && (
            <span className="inline-flex items-center rounded-full bg-[#B45309] px-2.5 py-1 text-xs font-bold text-white">
              {t("consumer.newBadge")}
            </span>
          )}
          {listing.is_reseller_listing ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-2.5 py-1 text-xs font-semibold text-white">
              <Store className="h-3.5 w-3.5" />
              {t("common.reseller")}
            </span>
          ) : listing.seller_verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B5E20] px-2.5 py-1 text-xs font-semibold text-white">
              <BadgeCheck className="h-3.5 w-3.5" />
              {t("common.verifiedFarmer")}
            </span>
          ) : null}
          {listing.cod_enabled && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1C241E]">
              <Banknote className="h-3.5 w-3.5 text-[#1B5E20]" />
              {t("common.codAvailable")}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#1C241E]">{label}</h3>
            <p className="text-xs font-medium text-[#526056]">
              {listing.seller_name}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold" style={{ color: accentHex }}>
              {formatInr(listing.price_per_kg)}
              <span className="text-xs font-medium text-[#526056]">
                {t("common.perKg")}
              </span>
            </p>
            <p className="text-xs text-[#526056]">
              {listing.qty_available_kg} {t("common.kg")} {t("consumer.inStock")}
            </p>
          </div>
        </div>

        <div className="mt-3 space-y-1 border-t border-[#E2E6DE] pt-2.5 text-xs text-[#526056]">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              {listing.village}, {listing.mandal}
            </span>
          </p>
          <a
            href={`tel:${listing.seller_phone}`}
            className="inline-flex items-center gap-1.5 font-semibold text-[#1C241E] hover:underline"
          >
            <Phone className="h-3.5 w-3.5 text-[#1B5E20]" />
            <span>{listing.seller_phone}</span>
          </a>
        </div>

        {mode === "bulk" && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {BULK_PRESETS.filter((p) => p <= listing.qty_available_kg).map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQty(preset)}
                  className={`min-h-8 cursor-pointer rounded-md border px-2 text-xs font-semibold transition-colors ${
                    qty === preset
                      ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                      : "border-[#E2E6DE] bg-[#F7F8F5] text-[#526056] hover:text-[#1C241E]"
                  }`}
                >
                  {preset} {t("common.kg")}
                </button>
              )
            )}
          </div>
        )}

        {!readOnly && (
          <div className="mt-auto pt-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-[#E2E6DE] bg-[#F7F8F5]">
              <input
                type="number"
                min={1}
                max={listing.qty_available_kg}
                value={qty}
                aria-label={t("common.quantity")}
                onChange={(e) =>
                  setQty(
                    Math.max(
                      1,
                      Math.min(
                        Number(e.target.value) || 1,
                        listing.qty_available_kg
                      )
                    )
                  )
                }
                className="min-h-11 w-16 bg-transparent px-2 text-center text-sm font-semibold text-[#1C241E] focus:outline-none"
              />
              <span className="pr-2 text-xs font-medium text-[#526056]">
                {t("common.kg")}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: accentHex }}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                {justAdded ? t("consumer.addedToCart") : t("consumer.addToCart")}
              </span>
            </button>
          </div>

          {mode === "bulk" && !listing.is_reseller_listing && (
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {onOpenQuote && (
                <button
                  type="button"
                  onClick={() => onOpenQuote(listing)}
                  className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#0F766E] bg-white px-2.5 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDFA]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{t("bulk.sendQuote")}</span>
                </button>
              )}
              {onOpenResell && (
                <button
                  type="button"
                  onClick={() => onOpenResell(listing)}
                  className="flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-2.5 text-xs font-semibold text-[#1C241E] hover:bg-[#ECEFE8]"
                >
                  <Repeat2 className="h-3.5 w-3.5" />
                  <span>{t("bulk.listForResell")}</span>
                </button>
              )}
            </div>
          )}
        </div>
        )}
      </div>
    </article>
  );
}
