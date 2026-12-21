"use client";

import Link from "next/link";
import { Package, ShoppingBag, Wallet, ArrowRight } from "lucide-react";
import { PriceBoard } from "@/components/PriceBoard";
import { CropImage } from "@/components/CropImage";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { displayVariety, formatDate, formatInr } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";

export default function FarmerDashboardPage() {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();

  if (!state || !profile) return null;

  const myListings = state.produce_listings.filter(
    (l) => l.seller_id === profile.id && l.status === "active"
  );
  const availableStockKg = myListings.reduce(
    (sum, l) => sum + l.qty_available_kg,
    0
  );

  const myOrders = state.orders.filter((o) => o.seller_id === profile.id);
  const totalEarnings = myOrders.reduce(
    (sum, o) => sum + o.qty_kg * o.unit_price_per_kg,
    0
  );

  const recentOrders = myOrders.slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C241E]">
            {profile.full_name}
          </h1>
          <p className="text-sm text-[#526056]">
            {profile.village}, {profile.mandal}
          </p>
        </div>
        <Link
          href="/farmer/sell"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1B5E20] px-4 text-sm font-bold text-white hover:bg-[#144718]"
        >
          <span>{t("nav.sellProduce")}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <Package className="h-4 w-4 text-[#1B5E20]" />
            {t("farmer.availableStock")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1C241E]">
            {availableStockKg} {t("common.kg")}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <ShoppingBag className="h-4 w-4 text-[#1B5E20]" />
            {t("farmer.ordersReceived")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1C241E]">
            {myOrders.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#526056]">
            <Wallet className="h-4 w-4 text-[#1B5E20]" />
            {t("farmer.totalEarnings")}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1B5E20]">
            {formatInr(totalEarnings)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1C241E]">
            {t("farmer.recentOrders")}
          </h2>
          <Link
            href="/farmer/orders"
            className="text-xs font-semibold text-[#1B5E20] hover:underline"
          >
            {t("nav.myOrders")} →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title={t("common.empty")}
          />
        ) : (
          <div className="divide-y divide-[#E2E6DE]">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <CropImage
                    src={order.photo_url}
                    alt={displayVariety(order.variety, state.daily_prices, lang)}
                    variety={order.variety}
                    className="h-11 w-11 rounded-lg object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1C241E]">
                      {displayVariety(order.variety, state.daily_prices, lang)} ·{" "}
                      {order.qty_kg} {t("common.kg")}
                    </p>
                    <p className="text-xs text-[#526056]">
                      {order.buyer_name} · {formatDate(order.created_at)}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm font-bold text-[#1C241E]">
                    {formatInr(order.qty_kg * order.unit_price_per_kg)}
                  </p>
                  <p className="text-xs font-semibold text-[#526056]">
                    {t(`status.${order.payment_status}`)} ·{" "}
                    {t(`status.${order.order_status}`)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <PriceBoard prices={state.daily_prices} />
    </div>
  );
}
