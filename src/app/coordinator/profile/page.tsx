"use client";

import { Bell, MapPin, Phone, Truck } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { markAllNotificationsRead } from "@/lib/marketplace-api";
import { formatDate, formatTime } from "@/lib/format";

export default function CoordinatorProfilePage() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();

  if (!state || !profile) return null;

  const completedTrips =
    state.orders.filter(
      (o) => o.coordinator_id === profile.id && o.order_status === "delivered"
    ).length +
    state.transport_pools.filter(
      (p) => p.coordinator_id === profile.id && p.status === "completed"
    ).length;

  const notifications = state.notifications.filter(
    (n) => n.user_id === profile.id
  );
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-[#E2E6DE] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#1C241E]">
              {profile.full_name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-[#526056]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-[#B45309]" />
                {profile.vehicle_type} · {profile.vehicle_number}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {profile.mandal}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4" />
                +91 {profile.phone}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-center">
            <p className="text-xs font-semibold text-[#B45309]">
              {t("coordinator.completedTrips")}
            </p>
            <p className="text-xl font-bold text-[#B45309]">{completedTrips}</p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E6DE] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#1C241E]">
            <Bell className="h-5 w-5 text-[#B45309]" />
            <span>
              {t("nav.notifications")}{" "}
              {unreadCount > 0 ? `(${unreadCount})` : ""}
            </span>
          </h2>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(profile.id)}
              className="cursor-pointer text-xs font-semibold text-[#B45309] hover:underline"
            >
              {t("common.markAllRead")}
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title={t("common.empty")}
          />
        ) : (
          <div className="divide-y divide-[#E2E6DE]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`py-3 ${n.is_read ? "opacity-75" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#1C241E]">{n.title}</p>
                  <span className="shrink-0 text-[11px] text-[#526056]">
                    {formatDate(n.created_at)} {formatTime(n.created_at)}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-[#526056]">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
