"use client";

import { useState } from "react";
import { Banknote, MapPin, Phone, Truck, X } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PoolCard } from "@/components/PoolCard";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import {
  updateOrderStatusByCoordinator,
  updatePoolStatus,
} from "@/lib/marketplace-api";
import { displayVariety, formatInr } from "@/lib/format";
import type { Order } from "@/types/marketplace";

export default function CoordinatorDeliveriesPage() {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [codOrderModal, setCodOrderModal] = useState<Order | null>(null);
  const [feedback, setFeedback] = useState("");

  if (!state || !profile) return null;

  const myPools = state.transport_pools.filter(
    (p) => p.coordinator_id === profile.id
  );
  const deliveries = state.orders.filter(
    (o) =>
      o.fulfillment === "transporter_delivery" &&
      (o.coordinator_id === profile.id || !o.coordinator_id)
  );

  const handleDeliverClick = (order: Order) => {
    if (order.payment_method === "cod") {
      setCodOrderModal(order);
    } else {
      updateOrderStatusByCoordinator({
        orderId: order.id,
        coordinator: profile,
        nextStatus: "delivered",
      });
      setFeedback(`Order #${order.id} marked delivered.`);
    }
  };

  const confirmCodDelivered = () => {
    if (!codOrderModal) return;
    updateOrderStatusByCoordinator({
      orderId: codOrderModal.id,
      coordinator: profile,
      nextStatus: "delivered",
      cashCollectedConfirmed: true,
    });
    setFeedback(
      `Cash collected (${formatInr(codOrderModal.total_amount)}) & delivery completed.`
    );
    setCodOrderModal(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("coordinator.deliveriesTitle")}
        </h1>
        <p className="text-sm text-[#526056]">
          {t("coordinator.deliveriesSub")}
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm font-semibold text-[#B45309]">
          {feedback}
        </div>
      )}

      {myPools.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#1C241E]">
            {t("nav.availablePools")} ({myPools.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {myPools.map((pool) => (
              <PoolCard
                key={pool.id}
                pool={pool}
                action={
                  pool.status !== "completed" ? (
                    <div className="flex flex-wrap gap-2">
                      {pool.status === "accepted" && (
                        <button
                          type="button"
                          onClick={() => updatePoolStatus(pool.id, "picked_up")}
                          className="min-h-10 flex-1 cursor-pointer rounded-lg bg-[#B45309] px-3 text-xs font-bold text-white"
                        >
                          {t("coordinator.markPickedUp")}
                        </button>
                      )}
                      {pool.status === "picked_up" && (
                        <button
                          type="button"
                          onClick={() =>
                            updatePoolStatus(pool.id, "out_for_delivery")
                          }
                          className="min-h-10 flex-1 cursor-pointer rounded-lg bg-[#B45309] px-3 text-xs font-bold text-white"
                        >
                          {t("coordinator.markOutForDelivery")}
                        </button>
                      )}
                      {pool.status === "out_for_delivery" && (
                        <button
                          type="button"
                          onClick={() => updatePoolStatus(pool.id, "completed")}
                          className="min-h-10 flex-1 cursor-pointer rounded-lg bg-[#1B5E20] px-3 text-xs font-bold text-white"
                        >
                          {t("coordinator.markDelivered")}
                        </button>
                      )}
                    </div>
                  ) : undefined
                }
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1C241E]">
          {t("consumer.transporterDelivery")} ({deliveries.length})
        </h2>

        {deliveries.length === 0 ? (
          <EmptyState
            icon={<Truck className="h-5 w-5" />}
            title={t("common.empty")}
          />
        ) : (
          <div className="space-y-3.5">
            {deliveries.map((order) => (
              <article
                key={order.id}
                className="rounded-xl border border-[#E2E6DE] bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#1C241E]">
                        {displayVariety(
                          order.variety,
                          state.daily_prices,
                          lang
                        )}{" "}
                        · {order.qty_kg} {t("common.kg")}
                      </h3>
                      <span className="rounded-full border border-[#E2E6DE] bg-[#F7F8F5] px-2.5 py-0.5 text-[11px] font-semibold">
                        {t(`status.${order.order_status}`)}
                      </span>
                      {order.payment_method === "cod" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                          <Banknote className="h-3 w-3" />
                          COD {formatInr(order.total_amount)}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#526056]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>
                        From {order.seller_name} ({order.seller_village}) →{" "}
                        {order.delivery_address}
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-3 text-xs">
                      <a
                        href={`tel:${order.seller_phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#1B5E20]"
                      >
                        <Phone className="h-3 w-3" />
                        Seller: {order.seller_phone}
                      </a>
                      <a
                        href={`tel:${order.buyer_phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8]"
                      >
                        <Phone className="h-3 w-3" />
                        Buyer: {order.buyer_phone}
                      </a>
                    </div>
                  </div>

                  {order.order_status !== "delivered" && (
                    <div className="flex flex-wrap gap-2">
                      {order.order_status === "placed" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatusByCoordinator({
                              orderId: order.id,
                              coordinator: profile,
                              nextStatus: "picked_up",
                            })
                          }
                          className="min-h-10 cursor-pointer rounded-lg bg-[#B45309] px-4 text-xs font-bold text-white"
                        >
                          {t("coordinator.markPickedUp")}
                        </button>
                      )}
                      {order.order_status === "picked_up" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatusByCoordinator({
                              orderId: order.id,
                              coordinator: profile,
                              nextStatus: "out_for_delivery",
                            })
                          }
                          className="min-h-10 cursor-pointer rounded-lg bg-[#B45309] px-4 text-xs font-bold text-white"
                        >
                          {t("coordinator.markOutForDelivery")}
                        </button>
                      )}
                      {order.order_status === "out_for_delivery" && (
                        <button
                          type="button"
                          onClick={() => handleDeliverClick(order)}
                          className="min-h-10 cursor-pointer rounded-lg bg-[#1B5E20] px-4 text-xs font-bold text-white"
                        >
                          {t("coordinator.markDelivered")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {codOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#E2E6DE] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1C241E]">
                {t("coordinator.confirmCashCollected")}
              </h2>
              <button
                type="button"
                onClick={() => setCodOrderModal(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6DE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#526056]">
              Confirm you collected{" "}
              <strong className="text-[#1C241E]">
                {formatInr(codOrderModal.total_amount)}
              </strong>{" "}
              cash from <strong>{codOrderModal.buyer_name}</strong> for order #
              {codOrderModal.id}.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setCodOrderModal(null)}
                className="min-h-11 flex-1 cursor-pointer rounded-lg border border-[#E2E6DE] text-sm font-semibold"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={confirmCodDelivered}
                className="min-h-11 flex-1 cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white"
              >
                {t("coordinator.confirmCashCollected")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
