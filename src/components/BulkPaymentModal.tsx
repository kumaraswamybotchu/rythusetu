"use client";

import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatInr } from "@/lib/format";
import { getUpiAppById, UpiAppBadge } from "./UpiAppSelector";
import type { BulkPaymentSelection } from "./PaymentModeSelector";

export interface BulkPaymentSummaryItem {
  name: string;
  qtyKg: number;
  amount: number;
}

export function BulkPaymentModal({
  selection,
  amountInr,
  items,
  deliveryFee,
  processingText,
  successText,
  completeButtonLabel,
  cancelLabel,
  onClose,
  onConfirmPayment,
}: {
  selection: BulkPaymentSelection;
  amountInr: number;
  items: BulkPaymentSummaryItem[];
  deliveryFee: number;
  processingText: string;
  successText: string;
  completeButtonLabel: string;
  cancelLabel: string;
  onClose: () => void;
  onConfirmPayment: () => Promise<{ ok: boolean; error?: string }>;
}) {
  const [phase, setPhase] = useState<"ready" | "processing" | "success">("ready");
  const [error, setError] = useState("");

  const upiApp = getUpiAppById(selection.upiApp);
  const accentHex = selection.mode === "upi" ? upiApp.borderHex : "#0F766E";

  let title = upiApp.label;
  let subtitle = selection.customUpiId.trim() || "Simulated UPI Checkout";
  if (selection.mode === "bank_transfer") {
    title = `Bank Transfer (${selection.bankRail})`;
    subtitle = selection.utrReference.trim()
      ? `Ref: ${selection.utrReference.trim()}`
      : "RythuSetu Settlement (Demo)";
  } else if (selection.mode === "netbanking") {
    title =
      selection.netBankingMethod === "demo_card"
        ? "Demo Corporate Card"
        : `Net Banking (${selection.selectedBank})`;
    subtitle =
      selection.netBankingMethod === "demo_card"
        ? "Masked Card •••• 4242"
        : "Demo Bank Authorization";
  }

  const handleConfirm = async () => {
    setError("");
    setPhase("processing");

    const delayPromise = new Promise<void>((resolve) =>
      window.setTimeout(resolve, 1200)
    );
    const res = await onConfirmPayment();
    await delayPromise;

    if (!res.ok) {
      setError(res.error || "Payment failed. Please try again.");
      setPhase("ready");
      return;
    }

    setPhase("success");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6DE] bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {selection.mode === "upi" ? (
              <UpiAppBadge appId={upiApp.id} />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                {selection.mode === "bank_transfer" ? (
                  <Landmark className="h-5 w-5" />
                ) : selection.netBankingMethod === "demo_card" ? (
                  <CreditCard className="h-5 w-5" />
                ) : (
                  <Building2 className="h-5 w-5" />
                )}
              </span>
            )}
            <div>
              <h2 className="text-base font-bold text-[#1C241E]">{title}</h2>
              <p className="text-xs text-[#526056]">{subtitle}</p>
            </div>
          </div>

          {phase === "ready" && (
            <button
              type="button"
              onClick={onClose}
              aria-label={cancelLabel}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6DE] text-[#526056] hover:bg-[#F7F8F5]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#526056]">
              Payable Amount
            </span>
            <span className="text-2xl font-bold" style={{ color: accentHex }}>
              {formatInr(amountInr)}
            </span>
          </div>

          <div className="mt-3 space-y-1.5 border-t border-[#E2E6DE] pt-2.5 text-xs text-[#526056]">
            {items.map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="flex justify-between">
                <span>
                  {item.name} ({item.qtyKg} kg)
                </span>
                <span className="font-semibold text-[#1C241E]">
                  {formatInr(item.amount)}
                </span>
              </div>
            ))}
            {deliveryFee > 0 && (
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="font-semibold text-[#1C241E]">
                  {formatInr(deliveryFee)}
                </span>
              </div>
            )}
          </div>
        </div>

        {phase === "ready" && (
          <div className="mt-4 space-y-3">
            <p className="flex items-center gap-1.5 text-xs text-[#526056]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B5E20]" />
              <span>Demo mode — no real funds will be debited.</span>
            </p>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 flex-1 cursor-pointer rounded-lg border border-[#E2E6DE] bg-white text-sm font-semibold text-[#1C241E] hover:bg-[#F7F8F5]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="min-h-11 flex-[1.6] cursor-pointer rounded-lg text-sm font-bold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: accentHex }}
              >
                {completeButtonLabel}
              </button>
            </div>
          </div>
        )}

        {phase === "processing" && (
          <div className="mt-5 flex flex-col items-center gap-2 py-3 text-center">
            <Loader2
              className="h-8 w-8 animate-spin"
              style={{ color: accentHex }}
            />
            <p className="text-sm font-semibold text-[#1C241E]">
              {processingText}
            </p>
          </div>
        )}

        {phase === "success" && (
          <div className="mt-5 flex flex-col items-center gap-2 py-2 text-center">
            <CheckCircle2 className="h-10 w-10 text-[#1B5E20]" />
            <p className="text-base font-bold text-[#1B5E20]">{successText}</p>
            <p className="text-xs text-[#526056]">
              {formatInr(amountInr)} · {title}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
