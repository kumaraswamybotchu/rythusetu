"use client";

import { CheckCircle2 } from "lucide-react";
import type { FulfillmentType, OrderStatus } from "@/types/marketplace";
import { useLanguage } from "./LanguageProvider";

export function OrderTimeline({
  status,
  fulfillment,
}: {
  status: OrderStatus;
  fulfillment: FulfillmentType;
}) {
  const { t } = useLanguage();
  const steps: OrderStatus[] =
    fulfillment === "self_pickup"
      ? ["placed", "ready_for_pickup", "delivered"]
      : ["placed", "picked_up", "out_for_delivery", "delivered"];

  const activeIdx = steps.indexOf(status);

  return (
    <ol className="flex flex-wrap items-center gap-2 pt-2">
      {steps.map((step, idx) => {
        const done = activeIdx >= idx || status === "delivered";
        return (
          <li key={step} className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                done
                  ? "bg-[#E8F5E9] text-[#1B5E20]"
                  : "bg-[#F7F8F5] text-[#526056]"
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {t(`status.${step}`)}
            </span>
            {idx < steps.length - 1 && (
              <span className="h-px w-3 bg-[#E2E6DE]" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
