"use client";

import { MapPin, Phone, User } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";
import { getRoleAccent } from "@/lib/format";

export function ProfileView() {
  const { t } = useLanguage();
  const { profile } = useMarketplace();

  if (!profile) return null;
  const accent = getRoleAccent(profile.role);

  return (
    <div className="max-w-xl rounded-xl border border-[#E2E6DE] bg-white p-5">
      <div className="flex items-center gap-3">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: accent.hex }}
        >
          <User className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#1C241E]">
            {profile.business_name || profile.full_name}
          </h1>
          <span
            className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${accent.badgeClass}`}
          >
            {t(`roles.${profile.role}.title`)}
          </span>
        </div>
      </div>

      <dl className="mt-5 space-y-3 border-t border-[#E2E6DE] pt-4 text-sm">
        <div className="flex items-center gap-2 text-[#1C241E]">
          <Phone className="h-4 w-4 text-[#526056]" />
          <span>+91 {profile.phone}</span>
        </div>
        <div className="flex items-center gap-2 text-[#1C241E]">
          <MapPin className="h-4 w-4 text-[#526056]" />
          <span>
            {profile.village && profile.village !== profile.mandal
              ? `${profile.village}, ${profile.mandal}`
              : profile.mandal}
          </span>
        </div>
      </dl>
    </div>
  );
}
