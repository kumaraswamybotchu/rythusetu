"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Bell, Check, MapPin, Phone } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import {
  markAllNotificationsRead,
  updateProfileMandal,
} from "@/lib/marketplace-api";
import { MANDALS, formatDate, formatTime } from "@/lib/format";

export default function FarmerProfilePage() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [mandalInput, setMandalInput] = useState("");
  const [savedMandal, setSavedMandal] = useState(false);

  useEffect(() => {
    if (profile?.mandal) {
      setMandalInput(profile.mandal);
    }
  }, [profile?.mandal]);

  if (!state || !profile) return null;

  const handleSaveMandal = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileMandal(profile.id, mandalInput);
    setSavedMandal(true);
    window.setTimeout(() => setSavedMandal(false), 2000);
  };

  const notifications = state.notifications.filter(
    (n) => n.user_id === profile.id
  );
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-[#E2E6DE] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[#1C241E]">
                {profile.full_name}
              </h1>
              {profile.is_verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2.5 py-0.5 text-xs font-semibold text-[#1B5E20]">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {t("common.verifiedFarmer")}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-[#526056]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {profile.village}, {profile.mandal}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4" />
                +91 {profile.phone}
              </span>
            </div>
          </div>

          <form
            onSubmit={handleSaveMandal}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              list="farmer-profile-mandals"
              value={mandalInput}
              onChange={(e) => setMandalInput(e.target.value)}
              placeholder={t("common.mandal")}
              aria-label={t("common.mandal")}
              className="min-h-10 w-44 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 text-sm focus:border-[#1B5E20] focus:bg-white focus:outline-none"
            />
            <datalist id="farmer-profile-mandals">
              {MANDALS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <button
              type="submit"
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[#1B5E20] px-3.5 text-xs font-bold text-white hover:bg-[#144718]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{savedMandal ? t("consumer.mandalSaved") : t("common.save")}</span>
            </button>
          </form>
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E6DE] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#1C241E]">
            <Bell className="h-5 w-5 text-[#1B5E20]" />
            <span>
              {t("nav.notifications")}{" "}
              {unreadCount > 0 ? `(${unreadCount} ${t("common.unread")})` : ""}
            </span>
          </h2>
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
