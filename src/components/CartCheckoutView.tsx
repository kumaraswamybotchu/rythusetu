"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  Phone,
  ShoppingCart,
  Trash2,
  Truck,
} from "lucide-react";
import { EmptyState } from "./EmptyState";
import { CropImage } from "./CropImage";
import {
  UpiAppSelector,
  getUpiAppById,
  type UpiAppId,
} from "./UpiAppSelector";
import { UpiPaymentModal } from "./UpiPaymentModal";
import {
  DEFAULT_BULK_PAYMENT,
  PaymentModeSelector,
  describeBulkPayment,
  type BulkPaymentSelection,
} from "./PaymentModeSelector";
import { BulkPaymentModal } from "./BulkPaymentModal";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";
import { placeCartOrders, setCartItemQty } from "@/lib/marketplace-api";
import { DELIVERY_FEE_INR, displayVariety, formatInr } from "@/lib/format";
import type { FulfillmentType, PaymentMethod } from "@/types/marketplace";

export function CartCheckoutView({ mode }: { mode: "consumer" | "bulk" }) {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();
  const accentHex = mode === "bulk" ? "#0F766E" : "#1D4ED8";
  const marketplaceHref =
    mode === "bulk" ? "/bulk/marketplace" : "/consumer/marketplace";
  const ordersHref = mode === "bulk" ? "/bulk/orders" : "/consumer/orders";

  const [fulfillment, setFulfillment] =
    useState<FulfillmentType>("transporter_delivery");
  const [address, setAddress] = useState(
    profile ? `${profile.village || profile.mandal}, ${profile.mandal}` : ""
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("online");
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId>("phonepe");
  const [customUpiId, setCustomUpiId] = useState("");
  const [bulkPayment, setBulkPayment] =
    useState<BulkPaymentSelection>(DEFAULT_BULK_PAYMENT);
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [paidAppLabel, setPaidAppLabel] = useState<string | null>(null);
  const [paidRefLabel, setPaidRefLabel] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderDone, setOrderDone] = useState(false);

  if (!state || !profile) return null;

  const cart = state.carts[profile.id] ?? [];
  const rows = cart
    .map((item) => {
      const listing = state.produce_listings.find(
        (l) => l.id === item.listing_id
      );
      if (!listing) return null;
      return { item, listing };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const subtotal = rows.reduce(
    (sum, r) => sum + r.item.qty_kg * r.listing.price_per_kg,
    0
  );
  const deliveryFee =
    rows.length > 0 && fulfillment === "transporter_delivery"
      ? DELIVERY_FEE_INR
      : 0;
  const grandTotal = subtotal + deliveryFee;
  const allAllowCod = rows.every((r) => r.listing.cod_enabled);
  const activeUpiApp = getUpiAppById(selectedUpiApp);
  const activeBulkUpiApp = getUpiAppById(bulkPayment.upiApp);
  const showUpiApps = mode === "consumer" && paymentMethod === "online";
  const isBulkMode = mode === "bulk";

  const bulkButtonLabel = (() => {
    if (bulkPayment.mode === "cod") return t("bulk.placeBulkOrderCod");
    if (bulkPayment.mode === "upi") {
      return `${t("consumer.payLabel")} ${formatInr(grandTotal)} ${t("consumer.viaLabel")} ${activeBulkUpiApp.shortLabel}`;
    }
    if (bulkPayment.mode === "bank_transfer") {
      return `${t("bulk.confirmDemoTransfer")} ${bulkPayment.bankRail} ${t("bulk.transferWord")}`;
    }
    return bulkPayment.netBankingMethod === "demo_card"
      ? `${t("consumer.payLabel")} ${formatInr(grandTotal)} ${t("consumer.viaLabel")} Card`
      : `${t("consumer.payLabel")} ${formatInr(grandTotal)} ${t("consumer.viaLabel")} Net Banking`;
  })();

  const completeOnlinePaymentAndOrder = async (
    paymentAppLabel?: string,
    paymentReference?: string | null
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountInr: grandTotal }),
      });
      const orderData = (await orderRes.json()) as {
        mode?: "razorpay" | "sandbox";
        orderId?: string;
        error?: string;
      };
      if (!orderRes.ok || !orderData.orderId) {
        return { ok: false, error: orderData.error || "Unable to start payment." };
      }

      const verifyRes = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: orderData.mode || "sandbox",
          razorpay_order_id: orderData.orderId,
          razorpay_payment_id: `pay_sim_${Date.now()}`,
        }),
      });
      const verifyData = (await verifyRes.json()) as {
        verified?: boolean;
        orderId?: string;
        paymentId?: string;
      };
      if (!verifyRes.ok || !verifyData.verified) {
        return { ok: false, error: "Payment verification failed. Please retry." };
      }

      const result = placeCartOrders({
        buyer: profile,
        fulfillment,
        deliveryAddress: address,
        paymentMethod: "online",
        paymentApp: paymentAppLabel,
        paymentReference: paymentReference || null,
        razorpayOrderId: verifyData.orderId,
        razorpayPaymentId: verifyData.paymentId,
      });

      if (!result.ok) {
        return { ok: false, error: result.error || "Could not place order." };
      }

      setPaidAppLabel(paymentAppLabel || null);
      setPaidRefLabel(paymentReference || null);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while placing order. Please try again." };
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (rows.length === 0) return;
    if (fulfillment === "transporter_delivery" && !address.trim()) {
      setError("Please enter a delivery address.");
      return;
    }

    if (isBulkMode) {
      if (bulkPayment.mode === "cod") {
        if (!allAllowCod) {
          setError(t("consumer.codUnavailable"));
          return;
        }
        setSubmitting(true);
        const result = placeCartOrders({
          buyer: profile,
          fulfillment,
          deliveryAddress: address,
          paymentMethod: "cod",
        });
        setSubmitting(false);
        if (!result.ok) {
          setError(result.error || "Could not place order.");
        } else {
          setPaidAppLabel(null);
          setPaidRefLabel(null);
          setOrderDone(true);
        }
        return;
      }
      setShowBulkModal(true);
      return;
    }

    if (paymentMethod === "cod" && !allAllowCod) {
      setError(t("consumer.codUnavailable"));
      return;
    }

    if (showUpiApps) {
      setShowUpiModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const result = placeCartOrders({
        buyer: profile,
        fulfillment,
        deliveryAddress: address,
        paymentMethod,
      });

      if (!result.ok) {
        setError(result.error || "Could not place order.");
      } else {
        setPaidAppLabel(null);
        setPaidRefLabel(null);
        setOrderDone(true);
      }
    } catch {
      setError("Network error while placing order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (orderDone) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[#C8E6C9] bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#1B5E20]" />
        <h1 className="mt-3 text-xl font-bold text-[#1C241E]">
          {t("consumer.orderSuccess")}
        </h1>
        {paidAppLabel && (
          <p className="mt-2 inline-flex rounded-full border border-[#C8E6C9] bg-[#E8F5E9] px-3 py-1 text-xs font-semibold text-[#1B5E20]">
            {t("consumer.paidViaLabel")}: {paidAppLabel}
            {paidRefLabel && !paidAppLabel.includes(paidRefLabel)
              ? ` (Ref: ${paidRefLabel})`
              : ""}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href={ordersHref}
            className="inline-flex min-h-11 items-center rounded-lg px-5 text-sm font-bold text-white"
            style={{ backgroundColor: accentHex }}
          >
            {t("nav.myOrders")}
          </Link>
          <Link
            href={marketplaceHref}
            className="inline-flex min-h-11 items-center rounded-lg border border-[#E2E6DE] px-5 text-sm font-semibold text-[#1C241E]"
          >
            {t("nav.marketplace")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#1C241E]">
        {t("consumer.cartTitle")}
      </h1>

      {rows.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-5 w-5" />}
          title={t("consumer.cartEmpty")}
          action={
            <Link
              href={marketplaceHref}
              className="inline-flex min-h-11 items-center rounded-lg px-5 text-sm font-bold text-white"
              style={{ backgroundColor: accentHex }}
            >
              {t("nav.marketplace")}
            </Link>
          }
        />
      ) : (
        <form
          onSubmit={handleCheckout}
          className="grid grid-cols-1 gap-5 lg:grid-cols-3"
        >
          <div className="space-y-4 lg:col-span-2">
            <div className="divide-y divide-[#E2E6DE] rounded-xl border border-[#E2E6DE] bg-white">
              {rows.map(({ item, listing }) => (
                <div
                  key={listing.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="flex items-center gap-3">
                    <CropImage
                      src={listing.photo_url}
                      alt={displayVariety(
                        listing.variety,
                        state.daily_prices,
                        lang
                      )}
                      variety={listing.variety}
                      category={listing.category}
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                    <div>
                      <h3 className="font-bold text-[#1C241E]">
                        {displayVariety(
                          listing.variety,
                          state.daily_prices,
                          lang
                        )}
                      </h3>
                      <p className="text-xs text-[#526056]">
                        {listing.seller_name} · {listing.village},{" "}
                        {listing.mandal}
                      </p>
                      <a
                        href={`tel:${listing.seller_phone}`}
                        className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E20]"
                      >
                        <Phone className="h-3 w-3" />
                        {listing.seller_phone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      max={listing.qty_available_kg}
                      value={item.qty_kg}
                      onChange={(e) =>
                        setCartItemQty(
                          profile.id,
                          listing.id,
                          Number(e.target.value) || 1
                        )
                      }
                      className="min-h-10 w-16 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-2 text-center text-sm font-semibold"
                    />
                    <span className="min-w-20 text-right font-bold text-[#1C241E]">
                      {formatInr(item.qty_kg * listing.price_per_kg)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCartItemQty(profile.id, listing.id, 0)}
                      aria-label={t("common.remove")}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6DE] text-[#526056] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
              <h2 className="mb-3 text-base font-bold text-[#1C241E]">
                {t("consumer.fulfillmentTitle")}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 ${
                    fulfillment === "self_pickup"
                      ? "bg-[#F7F8F5]"
                      : "border-[#E2E6DE]"
                  }`}
                  style={
                    fulfillment === "self_pickup"
                      ? { borderColor: accentHex }
                      : undefined
                  }
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    checked={fulfillment === "self_pickup"}
                    onChange={() => setFulfillment("self_pickup")}
                    className="mt-1"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C241E]">
                      <MapPin className="h-4 w-4" />
                      {t("consumer.selfPickup")}
                    </p>
                    <p className="mt-0.5 text-xs text-[#526056]">
                      {t("consumer.selfPickupDesc")}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 ${
                    fulfillment === "transporter_delivery"
                      ? "bg-[#F7F8F5]"
                      : "border-[#E2E6DE]"
                  }`}
                  style={
                    fulfillment === "transporter_delivery"
                      ? { borderColor: accentHex }
                      : undefined
                  }
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    checked={fulfillment === "transporter_delivery"}
                    onChange={() => setFulfillment("transporter_delivery")}
                    className="mt-1"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C241E]">
                      <Truck className="h-4 w-4" />
                      {t("consumer.transporterDelivery")}
                    </p>
                    <p className="mt-0.5 text-xs text-[#526056]">
                      {t("consumer.transporterDeliveryDesc")}
                    </p>
                  </div>
                </label>
              </div>

              {fulfillment === "transporter_delivery" && (
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                    {t("consumer.deliveryAddress")}
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat, Street, Area, Mandal"
                    className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:outline-none"
                  />
                </div>
              )}
            </section>

            <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
              <h2 className="mb-3 text-base font-bold text-[#1C241E]">
                {t("consumer.paymentTitle")}
              </h2>

              {isBulkMode ? (
                <PaymentModeSelector
                  selection={bulkPayment}
                  onChange={setBulkPayment}
                  codAllowed={allAllowCod}
                  codUnavailableText={t("consumer.codUnavailable")}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 ${
                        paymentMethod === "online"
                          ? "bg-[#F7F8F5]"
                          : "border-[#E2E6DE]"
                      }`}
                      style={
                        paymentMethod === "online"
                          ? { borderColor: accentHex }
                          : undefined
                      }
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === "online"}
                        onChange={() => setPaymentMethod("online")}
                        className="mt-1"
                      />
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C241E]">
                          <CreditCard className="h-4 w-4" />
                          {t("consumer.onlinePayment")}
                        </p>
                        <p className="mt-0.5 text-xs text-[#526056]">
                          {t("consumer.onlinePaymentDesc")}
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 rounded-xl border-2 p-3.5 ${
                        allAllowCod
                          ? "cursor-pointer"
                          : "cursor-not-allowed opacity-60"
                      } ${paymentMethod === "cod" ? "bg-[#F7F8F5]" : "border-[#E2E6DE]"}`}
                      style={
                        paymentMethod === "cod"
                          ? { borderColor: accentHex }
                          : undefined
                      }
                    >
                      <input
                        type="radio"
                        name="payment"
                        disabled={!allAllowCod}
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="mt-1"
                      />
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C241E]">
                          <Banknote className="h-4 w-4" />
                          {t("consumer.codPayment")}
                        </p>
                        <p className="mt-0.5 text-xs text-[#526056]">
                          {allAllowCod
                            ? t("consumer.codPaymentDesc")
                            : t("consumer.codUnavailable")}
                        </p>
                      </div>
                    </label>
                  </div>

                  {showUpiApps && (
                    <UpiAppSelector
                      selectedApp={selectedUpiApp}
                      onSelectApp={setSelectedUpiApp}
                      customUpiId={customUpiId}
                      onCustomUpiIdChange={setCustomUpiId}
                      title={t("consumer.selectUpiApp")}
                      otherUpiLabel={t("consumer.otherUpiId")}
                      otherUpiPlaceholder={t("consumer.otherUpiPlaceholder")}
                    />
                  )}
                </>
              )}
            </section>
          </div>

          <aside className="h-fit rounded-xl border border-[#E2E6DE] bg-white p-5">
            <h2 className="text-base font-bold text-[#1C241E]">
              {t("common.total")}
            </h2>
            <div className="mt-3 space-y-2 border-b border-[#E2E6DE] pb-3 text-sm">
              <div className="flex justify-between text-[#526056]">
                <span>{t("consumer.subtotal")}</span>
                <span className="font-semibold text-[#1C241E]">
                  {formatInr(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#526056]">
                <span>{t("consumer.deliveryFee")}</span>
                <span className="font-semibold text-[#1C241E]">
                  {formatInr(deliveryFee)}
                </span>
              </div>
            </div>
            <div className="mt-3 flex justify-between text-lg font-bold text-[#1C241E]">
              <span>{t("common.total")}</span>
              <span>{formatInr(grandTotal)}</span>
            </div>

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-4 min-h-12 w-full cursor-pointer rounded-lg text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{
                backgroundColor: showUpiApps
                  ? activeUpiApp.borderHex
                  : isBulkMode && bulkPayment.mode === "upi"
                    ? activeBulkUpiApp.borderHex
                    : accentHex,
              }}
            >
              {submitting
                ? t("common.loading")
                : isBulkMode
                  ? bulkButtonLabel
                  : showUpiApps
                    ? `${t("consumer.payLabel")} ${formatInr(grandTotal)} ${t("consumer.viaLabel")} ${activeUpiApp.shortLabel}`
                    : t("consumer.placeOrder")}
            </button>
          </aside>
        </form>
      )}

      {showBulkModal && (
        <BulkPaymentModal
          selection={bulkPayment}
          amountInr={grandTotal}
          deliveryFee={deliveryFee}
          items={rows.map(({ item, listing }) => ({
            name: displayVariety(listing.variety, state.daily_prices, lang),
            qtyKg: item.qty_kg,
            amount: item.qty_kg * listing.price_per_kg,
          }))}
          processingText={t("bulk.demoProcessing")}
          successText={t("bulk.demoPaymentSuccess")}
          completeButtonLabel={t("consumer.completeDemoPayment")}
          cancelLabel={t("common.cancel")}
          onClose={() => setShowBulkModal(false)}
          onConfirmPayment={async () => {
            const { paymentApp, paymentReference } = describeBulkPayment(
              bulkPayment,
              activeBulkUpiApp.shortLabel
            );
            const res = await completeOnlinePaymentAndOrder(
              paymentApp,
              paymentReference
            );
            if (res.ok) {
              window.setTimeout(() => {
                setShowBulkModal(false);
                setOrderDone(true);
              }, 900);
            }
            return res;
          }}
        />
      )}

      {showUpiModal && (
        <UpiPaymentModal
          appId={selectedUpiApp}
          customUpiId={customUpiId}
          amountInr={grandTotal}
          deliveryFee={deliveryFee}
          items={rows.map(({ item, listing }) => ({
            name: displayVariety(listing.variety, state.daily_prices, lang),
            qtyKg: item.qty_kg,
            amount: item.qty_kg * listing.price_per_kg,
          }))}
          processingLabel={`${t("consumer.upiProcessing")} ${activeUpiApp.shortLabel}...`}
          successLabel={t("consumer.upiSuccess")}
          completeButtonLabel={t("consumer.completeDemoPayment")}
          cancelLabel={t("common.cancel")}
          onClose={() => setShowUpiModal(false)}
          onConfirmPayment={async () => {
            const label = customUpiId.trim()
              ? `${activeUpiApp.shortLabel} (${customUpiId.trim()})`
              : activeUpiApp.shortLabel;
            const res = await completeOnlinePaymentAndOrder(label);
            if (res.ok) {
              window.setTimeout(() => {
                setShowUpiModal(false);
                setOrderDone(true);
              }, 900);
            }
            return res;
          }}
        />
      )}
    </div>
  );
}
