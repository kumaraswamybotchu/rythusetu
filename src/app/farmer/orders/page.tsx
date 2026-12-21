"use client";

import { useState } from "react";
import { Phone, ShoppingBag, MessageSquareQuote } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { CropImage } from "@/components/CropImage";
import { OrderTimeline } from "@/components/OrderTimeline";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import {
  markSelfPickupCompleted,
  respondToBulkQuotation,
} from "@/lib/marketplace-api";
import { displayVariety, formatDate, formatInr } from "@/lib/format";

export default function FarmerOrdersPage() {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [tab, setTab] = useState<"orders" | "quotes">("orders");
  const [feedback, setFeedback] = useState("");

  if (!state || !profile) return null;

  const orders = state.orders.filter((o) => o.seller_id === profile.id);
  const quotes = state.bulk_quotations.filter(
    (q) => q.farmer_id === profile.id
  );
  const pendingCount = quotes.filter((q) => q.status === "pending").length;

  const handleQuote = (quoteId: string, action: "accepted" | "declined") => {
    const res = respondToBulkQuotation({ quoteId, action });
    if (res.ok) {
      setFeedback(
        action === "accepted"
          ? "Quotation accepted — order created and stock updated."
          : "Quotation declined."
      );
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("nav.myOrders")}
        </h1>
      </div>

      <div className="inline-flex rounded-lg border border-[#E2E6DE] bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`min-h-10 cursor-pointer rounded-md px-4 text-sm font-semibold ${
            tab === "orders"
              ? "bg-[#1B5E20] text-white"
              : "text-[#526056] hover:text-[#1C241E]"
          }`}
        >
          {t("farmer.directOrdersTab")} ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("quotes")}
          className={`min-h-10 cursor-pointer rounded-md px-4 text-sm font-semibold ${
            tab === "quotes"
              ? "bg-[#1B5E20] text-white"
              : "text-[#526056] hover:text-[#1C241E]"
          }`}
        >
          {t("farmer.bulkQuotesTab")}{" "}
          {pendingCount > 0 ? `(${pendingCount})` : ""}
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#C8E6C9] bg-[#E8F5E9] px-4 py-3 text-sm font-semibold text-[#1B5E20]">
          {feedback}
        </div>
      )}

      {tab === "orders" ? (
        orders.length === 0 ? (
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
                        {order.buyer_name} · {formatDate(order.created_at)}
                      </p>
                      <a
                        href={`tel:${order.buyer_phone}`}
                        className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E20]"
                      >
                        <Phone className="h-3 w-3" />
                        {order.buyer_phone}
                      </a>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-[#1C241E]">
                      {formatInr(order.qty_kg * order.unit_price_per_kg)}
                    </p>
                    <p className="text-xs font-semibold text-[#526056]">
                      {order.fulfillment === "self_pickup"
                        ? t("consumer.selfPickup")
                        : t("consumer.transporterDelivery")}
                    </p>
                    <span className="mt-1 inline-flex rounded-full border border-[#E2E6DE] bg-[#F7F8F5] px-2 py-0.5 text-[11px] font-semibold text-[#1C241E]">
                      {t(`status.${order.payment_status}`)}
                    </span>
                  </div>
                </div>

                <OrderTimeline
                  status={order.order_status}
                  fulfillment={order.fulfillment}
                />

                {order.fulfillment === "self_pickup" &&
                  order.order_status !== "delivered" && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => markSelfPickupCompleted(order.id)}
                        className="min-h-10 cursor-pointer rounded-lg bg-[#1B5E20] px-4 text-xs font-bold text-white"
                      >
                        Mark Handed Over to Buyer
                      </button>
                    </div>
                  )}
              </article>
            ))}
          </div>
        )
      ) : quotes.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="space-y-3.5">
          {quotes.map((q) => (
            <article
              key={q.id}
              className="rounded-xl border border-[#E2E6DE] bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#1C241E]">
                    {displayVariety(q.variety, state.daily_prices, lang)} ·{" "}
                    {q.requested_qty_kg} {t("common.kg")}
                  </h3>
                  <p className="text-xs text-[#526056]">
                    {q.buyer_name} ({q.buyer_mandal})
                  </p>
                  <a
                    href={`tel:${q.buyer_phone}`}
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E20]"
                  >
                    <Phone className="h-3 w-3" />
                    {q.buyer_phone}
                  </a>
                  {q.note && (
                    <p className="mt-2 rounded-lg bg-[#F7F8F5] px-3 py-1.5 text-xs text-[#526056]">
                      “{q.note}”
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-xs text-[#526056]">
                    {t("farmer.offeredRate")}
                  </p>
                  <p className="text-lg font-bold text-[#0F766E]">
                    {formatInr(q.offered_price_per_kg)}
                    {t("common.perKg")}
                  </p>
                  <p className="text-xs font-semibold text-[#526056]">
                    {t("common.total")}:{" "}
                    {formatInr(q.offered_price_per_kg * q.requested_qty_kg)}
                  </p>
                  <span className="mt-1 inline-flex rounded-full border border-[#E2E6DE] bg-[#F7F8F5] px-2.5 py-0.5 text-xs font-semibold">
                    {t(`status.${q.status}`)}
                  </span>
                </div>
              </div>

              {q.status === "pending" && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuote(q.id, "accepted")}
                    className="min-h-11 flex-1 cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718]"
                  >
                    {t("farmer.acceptQuote")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuote(q.id, "declined")}
                    className="min-h-11 flex-1 cursor-pointer rounded-lg border border-[#E2E6DE] bg-white text-sm font-semibold text-[#1C241E] hover:bg-[#F7F8F5]"
                  >
                    {t("farmer.declineQuote")}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
