"use client";

import { Bell } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";
import { markAllNotificationsRead } from "@/lib/marketplace-api";
import { formatDate, formatTime } from "@/lib/format";

export function NotificationsView() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();

  if (!state || !profile) return null;

  const list = state.notifications.filter((n) => n.user_id === profile.id);
  const unreadCount = list.filter((n) => !n.is_read).length;

  return (
    <div className="rounded-xl border border-[#E2E6DE] bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-[#1C241E]">
          {t("nav.notifications")}{" "}
          {unreadCount > 0 ? `(${unreadCount})` : ""}
        </h1>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead(profile.id)}
            className="cursor-pointer text-xs font-semibold text-[#1B5E20] hover:underline"
          >
            {t("common.markAllRead")}
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="divide-y divide-[#E2E6DE]">
          {list.map((n) => (
            <div key={n.id} className={`py-3 ${n.is_read ? "opacity-75" : ""}`}>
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
    </div>
  );
}
