"use client";

import { useState } from "react";
import { Phone, Repeat2, ShoppingBag, Truck } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { CropImage } from "./CropImage";
import { OrderTimeline } from "./OrderTimeline";
import { ResellModal } from "./ResellModal";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";
import { createListing } from "@/lib/marketplace-api";
import { displayVariety, formatDate, formatInr } from "@/lib/format";
import type { Order, ProduceCategory } from "@/types/marketplace";

export function BuyerOrdersView({ mode }: { mode: "consumer" | "bulk" }) {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [resellOrder, setResellOrder] = useState<Order | null>(null);
  const [feedback, setFeedback] = useState("");

  if (!state || !profile) return null;

  const orders = state.orders.filter((o) => o.buyer_id === profile.id);
  const myQuotes =
    mode === "bulk"
      ? state.bulk_quotations.filter((q) => q.buyer_id === profile.id)
      : [];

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
    setResellOrder(null);
    setFeedback(t("bulk.resellSuccess"));
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#1C241E]">
        {t("nav.myOrders")}
      </h1>

      {feedback && (
        <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-sm font-semibold text-[#0F766E]">
          {feedback}
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="space-y-3.5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl border border-[#E2E6DE] bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CropImage
                    src={order.photo_url}
                    alt={displayVariety(order.variety, state.daily_prices, lang)}
                    variety={order.variety}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <div>
                    <h3 className="font-bold text-[#1C241E]">
                      {displayVariety(order.variety, state.daily_prices, lang)}{" "}
                      · {order.qty_kg} {t("common.kg")}
                    </h3>
                    <p className="text-xs text-[#526056]">
                      {order.seller_name} ({order.seller_village},{" "}
                      {order.seller_mandal}) · {formatDate(order.created_at)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-3 text-xs">
                      <a
                        href={`tel:${order.seller_phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#1B5E20]"
                      >
                        <Phone className="h-3 w-3" />
                        {t("common.callSeller")}: {order.seller_phone}
                      </a>
                      {order.coordinator_name && (
                        <span className="inline-flex items-center gap-1 text-[#B45309]">
                          <Truck className="h-3 w-3" />
                          {order.coordinator_name}{" "}
                          {order.coordinator_phone
                            ? `(${order.coordinator_phone})`
                            : ""}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-lg font-bold text-[#1C241E]">
                    {formatInr(order.total_amount)}
                  </p>
                  <p className="text-xs font-semibold text-[#526056]">
                    {order.payment_method === "online" && order.payment_app
                      ? `Online (${order.payment_app})`
                      : t(`status.${order.payment_status}`)}
                  </p>
                </div>
              </div>

              <OrderTimeline
                status={order.order_status}
                fulfillment={order.fulfillment}
              />

              {mode === "bulk" && order.order_status === "delivered" && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setResellOrder(order)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#0F766E] bg-[#F0FDFA] px-3.5 text-xs font-bold text-[#0F766E]"
                  >
                    <Repeat2 className="h-3.5 w-3.5" />
                    <span>{t("bulk.resellFromOrder")}</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {mode === "bulk" && myQuotes.length > 0 && (
        <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold text-[#1C241E]">
            {t("bulk.myQuotes")}
          </h2>
          <div className="divide-y divide-[#E2E6DE]">
            {myQuotes.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#1C241E]">
                    {displayVariety(q.variety, state.daily_prices, lang)} ·{" "}
                    {q.requested_qty_kg} {t("common.kg")}
                  </p>
                  <p className="text-xs text-[#526056]">
                    {q.farmer_name} · {formatDate(q.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#0F766E]">
                    {formatInr(q.offered_price_per_kg)}
                    {t("common.perKg")}
                  </p>
                  <span className="inline-flex rounded-full border border-[#E2E6DE] bg-[#F7F8F5] px-2 py-0.5 text-[11px] font-semibold">
                    {t(`status.${q.status}`)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {resellOrder && (
        <ResellModal
          defaultCategory="vegetables"
          defaultVariety={resellOrder.variety}
          defaultPrice={resellOrder.unit_price_per_kg + 4}
          defaultQty={resellOrder.qty_kg}
          defaultPhoto={resellOrder.photo_url}
          onClose={() => setResellOrder(null)}
          onSubmit={handleResellSubmit}
        />
      )}
    </div>
  );
}
