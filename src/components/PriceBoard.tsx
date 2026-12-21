"use client";

import { useEffect, useMemo, useState } from "react";
import type { DailyPrice, ProduceCategory } from "@/types/marketplace";
import { formatDate, formatInr, getTranslatedCropName } from "@/lib/format";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLanguage } from "./LanguageProvider";

interface LiveDailyPriceRow {
  crop_name: string;
  price_per_kg: number | string;
  min_price_per_kg: number | string | null;
  max_price_per_kg: number | string | null;
  market_name: string | null;
  price_date: string | null;
  updated_at: string | null;
}

interface BoardPriceItem {
  id: string;
  name: string;
  category: ProduceCategory;
  imageUrl: string;
  pricePerKg: number;
  minPricePerKg: number | null;
  maxPricePerKg: number | null;
  marketName: string | null;
  priceDate: string | null;
}

const CROP_IMAGE_RULES: Array<{
  keyword: string;
  image: string;
  category: ProduceCategory;
}> = [
  { keyword: "tomato", image: "/crops/tomato.jpg", category: "vegetables" },
  { keyword: "onion", image: "/crops/onion.jpg", category: "vegetables" },
  { keyword: "chilli", image: "/crops/chilli.jpg", category: "vegetables" },
  { keyword: "chili", image: "/crops/chilli.jpg", category: "vegetables" },
  { keyword: "brinjal", image: "/crops/brinjal.jpg", category: "vegetables" },
  { keyword: "okra", image: "/crops/okra.jpg", category: "vegetables" },
  { keyword: "mango", image: "/crops/mango.jpg", category: "fruits" },
  { keyword: "banana", image: "/crops/banana.jpg", category: "fruits" },
];

function toOptionalNumber(value: number | string | null): number | null {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveCropMeta(
  cropName: string,
  fallbackPrices: DailyPrice[]
): { image: string; category: ProduceCategory; matched?: DailyPrice } {
  const lower = cropName.trim().toLowerCase();
  const matched = fallbackPrices.find(
    (p) =>
      p.item_name_en.toLowerCase() === lower ||
      lower.includes(p.item_name_en.toLowerCase()) ||
      p.item_name_en.toLowerCase().includes(lower)
  );
  const rule = CROP_IMAGE_RULES.find((r) => lower.includes(r.keyword));

  return {
    image: rule?.image ?? matched?.image_url ?? "/crops/tomato.jpg",
    category: matched?.category ?? rule?.category ?? "vegetables",
    matched,
  };
}

function formatPriceRange(
  minPrice: number | null,
  maxPrice: number | null
): string | null {
  if (minPrice !== null && maxPrice !== null) {
    return `${formatInr(minPrice)}–${formatInr(maxPrice)}`;
  }
  if (minPrice !== null) return `Min ${formatInr(minPrice)}`;
  if (maxPrice !== null) return `Max ${formatInr(maxPrice)}`;
  return null;
}

export function PriceBoard({ prices }: { prices: DailyPrice[] }) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<"all" | ProduceCategory>("all");
  const [liveRows, setLiveRows] = useState<LiveDailyPriceRow[] | null>(null);

  useEffect(() => {
    let active = true;

    async function loadLivePrices() {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;

      const { data, error } = await supabase
        .from("daily_prices")
        .select(
          "crop_name, price_per_kg, min_price_per_kg, max_price_per_kg, market_name, price_date, updated_at"
        )
        .order("crop_name", { ascending: true });

      if (!active || error || !data || data.length === 0) {
        return;
      }

      setLiveRows(data as LiveDailyPriceRow[]);
    }

    void loadLivePrices();
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo<BoardPriceItem[]>(() => {
    if (liveRows && liveRows.length > 0) {
      return liveRows.map((row, idx) => {
        const meta = resolveCropMeta(row.crop_name, prices);
        const pricePerKg = Number(row.price_per_kg);
        const displayName =
          lang !== "en" && meta.matched
            ? getTranslatedCropName(meta.matched, lang)
            : row.crop_name;

        return {
          id: `${row.crop_name}-${row.market_name ?? ""}-${idx}`,
          name: displayName,
          category: meta.category,
          imageUrl: meta.image,
          pricePerKg: Number.isFinite(pricePerKg) ? pricePerKg : 0,
          minPricePerKg: toOptionalNumber(row.min_price_per_kg),
          maxPricePerKg: toOptionalNumber(row.max_price_per_kg),
          marketName: row.market_name,
          priceDate: row.price_date,
        };
      });
    }

    return prices.map((item) => ({
      id: item.id,
      name: getTranslatedCropName(item, lang),
      category: item.category,
      imageUrl: item.image_url,
      pricePerKg: item.today_price_per_kg,
      minPricePerKg: null,
      maxPricePerKg: null,
      marketName: null,
      priceDate: item.price_date,
    }));
  }, [liveRows, prices, lang]);

  const visible =
    filter === "all" ? items : items.filter((p) => p.category === filter);

  return (
    <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1C241E]">
            {t("farmer.priceBoardTitle")}
          </h2>
          <p className="text-sm text-[#526056]">{t("farmer.priceBoardSub")}</p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] p-0.5">
          {(["all", "vegetables", "fruits"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-10 cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors sm:text-sm ${
                filter === cat
                  ? "bg-[#1B5E20] text-white"
                  : "text-[#526056] hover:text-[#1C241E]"
              }`}
            >
              {t(`common.${cat}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {visible.map((item) => {
          const rangeText = formatPriceRange(
            item.minPricePerKg,
            item.maxPricePerKg
          );
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-[#E2E6DE] bg-[#F7F8F5]"
            >
              <div className="aspect-square w-full overflow-hidden bg-[#ECEFE8]">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-2.5">
                <p className="truncate text-sm font-semibold text-[#1C241E]">
                  {item.name}
                </p>
                <p className="mt-0.5 text-base font-bold text-[#1B5E20]">
                  {formatInr(item.pricePerKg)}
                  <span className="text-xs font-medium text-[#526056]">
                    {t("common.perKg")}
                  </span>
                </p>
                {rangeText && (
                  <p className="mt-0.5 text-xs text-[#526056]">{rangeText}</p>
                )}
                {item.marketName && (
                  <p className="mt-0.5 truncate text-[11px] font-medium text-[#526056]">
                    {item.marketName}
                  </p>
                )}
                {item.priceDate && (
                  <p className="mt-0.5 text-[11px] text-[#526056]">
                    {formatDate(item.priceDate)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
