"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, X } from "lucide-react";
import { formatInr } from "@/lib/format";
import { getUpiAppById, UpiAppBadge, type UpiAppId } from "./UpiAppSelector";

export interface UpiPaymentSummaryItem {
  name: string;
  qtyKg: number;
  amount: number;
}

export function UpiPaymentModal({
  appId,
  customUpiId,
  amountInr,
  items,
  deliveryFee,
  processingLabel,
  successLabel,
  completeButtonLabel,
  cancelLabel,
  onClose,
  onConfirmPayment,
}: {
  appId: UpiAppId;
  customUpiId: string;
  amountInr: number;
  items: UpiPaymentSummaryItem[];
  deliveryFee: number;
  processingLabel: string;
  successLabel: string;
  completeButtonLabel: string;
  cancelLabel: string;
  onClose: () => void;
  onConfirmPayment: () => Promise<{ ok: boolean; error?: string }>;
}) {
  const app = getUpiAppById(appId);
  const [phase, setPhase] = useState<"ready" | "processing" | "success">("ready");
  const [error, setError] = useState("");

  const handlePay = async () => {
    setError("");
    setPhase("processing");

    // Brief realistic confirmation step while verifying payment.
    const delayPromise = new Promise<void>((resolve) =>
      window.setTimeout(resolve, 1200)
    );
    const result = await onConfirmPayment();
    await delayPromise;

    if (!result.ok) {
      setError(result.error || "Payment failed. Please try again.");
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
            <UpiAppBadge appId={app.id} />
            <div>
              <h2 className="text-base font-bold text-[#1C241E]">
                {app.label}
              </h2>
              <p className="text-xs text-[#526056]">
                {customUpiId.trim()
                  ? customUpiId.trim()
                  : "Simulated UPI Checkout"}
              </p>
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
            <span
              className="text-2xl font-bold"
              style={{ color: app.borderHex }}
            >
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
              <span>Demo mode — no real money will be deducted.</span>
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
                onClick={handlePay}
                className="min-h-11 flex-[1.5] cursor-pointer rounded-lg text-sm font-bold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: app.borderHex }}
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
              style={{ color: app.borderHex }}
            />
            <p className="text-sm font-semibold text-[#1C241E]">
              {processingLabel}
            </p>
          </div>
        )}

        {phase === "success" && (
          <div className="mt-5 flex flex-col items-center gap-2 py-2 text-center">
            <CheckCircle2 className="h-10 w-10 text-[#1B5E20]" />
            <p className="text-base font-bold text-[#1B5E20]">{successLabel}</p>
            <p className="text-xs text-[#526056]">
              {formatInr(amountInr)} via {app.label}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
