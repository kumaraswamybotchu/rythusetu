"use client";

import { useState } from "react";
import { Banknote, CheckCircle2, Clock, CreditCard } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { confirmCodCashReceived } from "@/lib/marketplace-api";
import { displayVariety, formatDate, formatInr } from "@/lib/format";

export default function FarmerEarningsPage() {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [feedback, setFeedback] = useState("");

  if (!state || !profile) return null;

  const orders = state.orders.filter((o) => o.seller_id === profile.id);

  const onlineTotal = orders
    .filter((o) => o.payment_method === "online")
    .reduce((sum, o) => sum + o.qty_kg * o.unit_price_per_kg, 0);

  const codSettled = orders
    .filter(
      (o) =>
        o.payment_method === "cod" && o.cod_settlement === "confirmed_by_farmer"
    )
    .reduce((sum, o) => sum + o.qty_kg * o.unit_price_per_kg, 0);

  const pendingEodCod = orders
    .filter(
      (o) =>
        o.payment_method === "cod" && o.cod_settlement !== "confirmed_by_farmer"
    )
    .reduce((sum, o) => sum + o.qty_kg * o.unit_price_per_kg, 0);

  const handleConfirm = (orderId: string) => {
    confirmCodCashReceived(orderId);
    setFeedback("Cash receipt confirmed! Settlement completed.");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("nav.myEarnings")}
        </h1>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C8E6C9] bg-[#E8F5E9] px-4 py-3 text-sm font-semibold text-[#1B5E20]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <CreditCard className="h-4 w-4 text-[#1D4ED8]" />
            {t("farmer.onlinePayouts")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1C241E]">
            {formatInr(onlineTotal)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <Banknote className="h-4 w-4 text-[#1B5E20]" />
            {t("farmer.codSettled")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1B5E20]">
            {formatInr(codSettled)}
          </p>
        </div>

        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
            <Clock className="h-4 w-4" />
            {t("farmer.pendingEodCod")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#B45309]">
            {formatInr(pendingEodCod)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
        <h2 className="mb-3 text-lg font-bold text-[#1C241E]">
          {t("farmer.transactions")}
        </h2>

        {orders.length === 0 ? (
          <EmptyState
            icon={<Banknote className="h-5 w-5" />}
            title={t("common.empty")}
          />
        ) : (
          <div className="divide-y divide-[#E2E6DE]">
            {orders.map((order) => {
              const amount = order.qty_kg * order.unit_price_per_kg;
              const needsConfirm = order.cod_settlement === "handed_over_eod";
              return (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1C241E]">
                      {displayVariety(order.variety, state.daily_prices, lang)} ·{" "}
                      {order.qty_kg} {t("common.kg")}
                    </p>
                    <p className="text-xs text-[#526056]">
                      {order.buyer_name} · {formatDate(order.created_at)}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#526056]">
                      {order.payment_method === "online"
                        ? t("status.paid")
                        : t(`status.${order.cod_settlement}`)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-base font-bold text-[#1C241E]">
                      {formatInr(amount)}
                    </span>
                    {needsConfirm && (
                      <button
                        type="button"
                        onClick={() => handleConfirm(order.id)}
                        className="min-h-11 cursor-pointer rounded-lg bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
                      >
                        {t("farmer.confirmCashReceived")}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
