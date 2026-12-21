"use client";

import { useState } from "react";
import type { DailyPrice, ProduceCategory } from "@/types/marketplace";
import { formatInr, getTranslatedCropName } from "@/lib/format";
import { useLanguage } from "./LanguageProvider";

export function PriceBoard({ prices }: { prices: DailyPrice[] }) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<"all" | ProduceCategory>("all");

  const visible =
    filter === "all" ? prices : prices.filter((p) => p.category === filter);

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
        {visible.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-xl border border-[#E2E6DE] bg-[#F7F8F5]"
          >
            <div className="aspect-square w-full overflow-hidden bg-[#ECEFE8]">
              <img
                src={item.image_url}
                alt={getTranslatedCropName(item, lang)}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-2.5">
              <p className="truncate text-sm font-semibold text-[#1C241E]">
                {getTranslatedCropName(item, lang)}
              </p>
              <p className="mt-0.5 text-base font-bold text-[#1B5E20]">
                {formatInr(item.today_price_per_kg)}
                <span className="text-xs font-medium text-[#526056]">
                  {t("common.perKg")}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
