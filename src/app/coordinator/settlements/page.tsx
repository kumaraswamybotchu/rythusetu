"use client";

import { useMemo, useState } from "react";
import { Banknote, CheckCircle2, Clock, Phone } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { markFarmerCodHandedOverEod } from "@/lib/marketplace-api";
import { formatInr } from "@/lib/format";

interface FarmerGroup {
  farmerId: string;
  farmerName: string;
  village: string;
  phone: string;
  orderCount: number;
  collectedAmount: number;
  handedOverAmount: number;
  settledAmount: number;
}

export default function CoordinatorSettlementsPage() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [feedback, setFeedback] = useState("");

  const groups = useMemo<FarmerGroup[]>(() => {
    if (!state || !profile) return [];
    const map = new Map<string, FarmerGroup>();
    state.orders
      .filter(
        (o) =>
          o.payment_method === "cod" &&
          o.fulfillment === "transporter_delivery" &&
          (o.coordinator_id === profile.id || !o.coordinator_id) &&
          o.cod_settlement !== "not_applicable" &&
          o.cod_settlement !== "pending_collection"
      )
      .forEach((order) => {
        const cropAmount = order.qty_kg * order.unit_price_per_kg;
        const existing = map.get(order.seller_id) ?? {
          farmerId: order.seller_id,
          farmerName: order.seller_name,
          village: order.seller_village,
          phone: order.seller_phone,
          orderCount: 0,
          collectedAmount: 0,
          handedOverAmount: 0,
          settledAmount: 0,
        };
        existing.orderCount += 1;
        if (order.cod_settlement === "collected_by_coordinator") {
          existing.collectedAmount += cropAmount;
        } else if (order.cod_settlement === "handed_over_eod") {
          existing.handedOverAmount += cropAmount;
        } else if (order.cod_settlement === "confirmed_by_farmer") {
          existing.settledAmount += cropAmount;
        }
        map.set(order.seller_id, existing);
      });
    return Array.from(map.values());
  }, [state, profile]);

  if (!state || !profile) return null;

  const totalPendingHandover = groups.reduce(
    (s, g) => s + g.collectedAmount,
    0
  );
  const totalHandedOver = groups.reduce((s, g) => s + g.handedOverAmount, 0);
  const totalSettled = groups.reduce((s, g) => s + g.settledAmount, 0);
  const totalCollected = totalPendingHandover + totalHandedOver + totalSettled;

  const handleHandover = (farmerId: string, farmerName: string) => {
    const amount = markFarmerCodHandedOverEod(farmerId, profile);
    if (amount > 0) {
      setFeedback(
        `Marked ${formatInr(amount)} handed over to ${farmerName}. Waiting for farmer confirmation.`
      );
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("coordinator.settlementsTitle")}
        </h1>
        <p className="text-sm text-[#526056]">
          {t("coordinator.settlementsSub")}
        </p>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm font-semibold text-[#B45309]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <Banknote className="h-4 w-4 text-[#B45309]" />
            {t("coordinator.codCollectedToday")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1C241E]">
            {formatInr(totalCollected)}
          </p>
        </div>

        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
            <Clock className="h-4 w-4" />
            {t("coordinator.pendingHandover")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#B45309]">
            {formatInr(totalPendingHandover)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <CheckCircle2 className="h-4 w-4 text-[#1B5E20]" />
            {t("coordinator.settledToday")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1B5E20]">
            {formatInr(totalSettled)}
          </p>
        </div>
      </section>

      {groups.length === 0 ? (
        <EmptyState
          icon={<Banknote className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="space-y-3.5">
          {groups.map((g) => (
            <article
              key={g.farmerId}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E6DE] bg-white p-4"
            >
              <div>
                <h3 className="text-base font-bold text-[#1C241E]">
                  {g.farmerName}
                </h3>
                <p className="text-xs text-[#526056]">
                  {g.village} · {g.orderCount} order(s)
                </p>
                <a
                  href={`tel:${g.phone}`}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E20]"
                >
                  <Phone className="h-3 w-3" />
                  {g.phone}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right">
                  {g.collectedAmount > 0 && (
                    <p className="text-base font-bold text-[#B45309]">
                      Due: {formatInr(g.collectedAmount)}
                    </p>
                  )}
                  {g.handedOverAmount > 0 && (
                    <p className="text-xs font-semibold text-[#526056]">
                      {t("coordinator.awaitingFarmerConfirm")}:{" "}
                      {formatInr(g.handedOverAmount)}
                    </p>
                  )}
                  {g.settledAmount > 0 && (
                    <p className="text-xs font-semibold text-[#1B5E20]">
                      {t("status.confirmed_by_farmer")}:{" "}
                      {formatInr(g.settledAmount)}
                    </p>
                  )}
                </div>

                {g.collectedAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleHandover(g.farmerId, g.farmerName)}
                    className="min-h-11 cursor-pointer rounded-lg bg-[#B45309] px-4 text-xs font-bold text-white hover:bg-[#92400E]"
                  >
                    {t("coordinator.markHandedOver")}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
