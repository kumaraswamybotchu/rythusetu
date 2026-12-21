"use client";

import {
  Calendar,
  MapPin,
  Phone,
  Truck,
  Users,
  Weight,
  CheckCircle2,
} from "lucide-react";
import type { TransportPool } from "@/types/marketplace";
import { formatDate, formatInr } from "@/lib/format";
import { useLanguage } from "./LanguageProvider";

export function PoolCard({
  pool,
  currentUserId,
  action,
}: {
  pool: TransportPool;
  currentUserId?: string;
  action?: React.ReactNode;
}) {
  const { t } = useLanguage();
  const memberCount = pool.members.length || 1;
  const splitCost = pool.estimated_vehicle_cost / memberCount;
  const savings = Math.max(0, pool.solo_transport_cost - splitCost);
  const alreadyJoined = currentUserId
    ? pool.members.some((m) => m.farmer_id === currentUserId)
    : false;

  const statusColors: Record<TransportPool["status"], string> = {
    open: "bg-[#E8F5E9] text-[#1B5E20] border-[#C8E6C9]",
    accepted: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    picked_up: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    out_for_delivery: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
    completed: "bg-[#F7F8F5] text-[#526056] border-[#E2E6DE]",
  };

  return (
    <article className="flex flex-col rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#526056]">
            {pool.mandal}
          </p>
          <h3 className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-[#1C241E]">
            <MapPin className="h-4 w-4 text-[#1B5E20]" />
            <span>{pool.hotspot_name}</span>
          </h3>
        </div>
        <span
          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusColors[pool.status]}`}
        >
          {t(`status.${pool.status}`)}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 text-sm sm:grid-cols-4">
        <div className="rounded-lg bg-[#F7F8F5] p-2.5">
          <p className="flex items-center gap-1 text-xs text-[#526056]">
            <Calendar className="h-3.5 w-3.5" />
            {t("farmer.pickupDate")}
          </p>
          <p className="mt-0.5 font-semibold text-[#1C241E]">
            {formatDate(pool.pickup_date)}
          </p>
        </div>
        <div className="rounded-lg bg-[#F7F8F5] p-2.5">
          <p className="flex items-center gap-1 text-xs text-[#526056]">
            <Users className="h-3.5 w-3.5" />
            {t("farmer.joinedFarmers")}
          </p>
          <p className="mt-0.5 font-semibold text-[#1C241E]">
            {pool.members.length}
          </p>
        </div>
        <div className="rounded-lg bg-[#F7F8F5] p-2.5">
          <p className="flex items-center gap-1 text-xs text-[#526056]">
            <Weight className="h-3.5 w-3.5" />
            {t("farmer.combinedWeight")}
          </p>
          <p className="mt-0.5 font-semibold text-[#1C241E]">
            {pool.total_weight_kg} {t("common.kg")}
          </p>
        </div>
        <div className="rounded-lg bg-[#F7F8F5] p-2.5">
          <p className="text-xs text-[#526056]">{t("farmer.vehicleCost")}</p>
          <p className="mt-0.5 font-semibold text-[#1C241E]">
            {formatInr(pool.estimated_vehicle_cost)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#C8E6C9] bg-[#F1F8F2] px-3.5 py-2.5">
        <div>
          <p className="text-xs font-medium text-[#1B5E20]">
            {t("farmer.splitCostPerFarmer")}
          </p>
          <p className="text-lg font-bold text-[#1B5E20]">
            {formatInr(splitCost)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#526056]">
            {t("farmer.soloCost")}:{" "}
            <span className="line-through">
              {formatInr(pool.solo_transport_cost)}
            </span>
          </p>
          {savings > 0 && (
            <p className="text-xs font-bold text-[#1B5E20]">
              {t("farmer.youSave")} {formatInr(savings)}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 border-t border-[#E2E6DE] pt-3">
        <p className="mb-1.5 text-xs font-semibold text-[#526056]">
          {t("farmer.joinedFarmers")} ({pool.members.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {pool.members.map((m) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E6DE] bg-[#F7F8F5] px-2.5 py-1 text-xs text-[#1C241E]"
            >
              <span className="font-semibold">{m.farmer_name}</span>
              <span className="text-[#526056]">
                · {m.village} · {m.weight_kg} {t("common.kg")}
              </span>
            </span>
          ))}
        </div>
      </div>

      {pool.coordinator_name ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-sm">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#B45309]" />
            <div>
              <p className="font-semibold text-[#1C241E]">
                {pool.coordinator_name}
              </p>
              <p className="text-xs text-[#526056]">
                {pool.coordinator_vehicle || t("farmer.assignedCoordinator")}
              </p>
            </div>
          </div>
          {pool.coordinator_phone && (
            <a
              href={`tel:${pool.coordinator_phone}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-white px-3 text-xs font-semibold text-[#B45309]"
            >
              <Phone className="h-3.5 w-3.5" />
              {pool.coordinator_phone}
            </a>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-[#526056]">
          {t("farmer.waitingCoordinator")}
        </p>
      )}

      {alreadyJoined && !action && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20]">
          <CheckCircle2 className="h-4 w-4" />
          {t("farmer.alreadyJoined")}
        </p>
      )}

      {action && <div className="mt-3 pt-1">{action}</div>}
    </article>
  );
}
