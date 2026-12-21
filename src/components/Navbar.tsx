"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Sprout } from "lucide-react";
import { logoutUser } from "@/lib/auth";
import { getRoleAccent } from "@/lib/format";
import { LanguageToggle } from "./LanguageToggle";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";

export function Navbar() {
  const { t } = useLanguage();
  const { profile, ready } = useMarketplace();
  const router = useRouter();

  const handleLogout = async () => {
    await logoutUser();
    router.push("/");
  };

  const accent = profile ? getRoleAccent(profile.role) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6DE] bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <Link
          href={accent ? accent.homePath : "/"}
          className="flex min-h-11 items-center gap-2.5 text-[#1C241E]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1B5E20] text-white">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-bold leading-tight tracking-tight">
              {t("brand")}
            </span>
            <span className="hidden text-[11px] font-medium text-[#526056] sm:block">
              {t("tagline")}
            </span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <LanguageToggle />

          {ready && profile && accent && (
            <div className="flex items-center gap-2 border-l border-[#E2E6DE] pl-2 sm:gap-3 sm:pl-3">
              <div className="hidden text-right md:block">
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-sm font-semibold text-[#1C241E]">
                    {profile.business_name || profile.full_name}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${accent.badgeClass}`}
                  >
                    {t(`roles.${profile.role}.short`)}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1 text-xs text-[#526056]">
                  <MapPin className="h-3 w-3" />
                  <span>
                    {profile.village && profile.village !== profile.mandal
                      ? `${profile.village}, ${profile.mandal}`
                      : profile.mandal}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E6DE] bg-white px-3 text-xs font-semibold text-[#1C241E] hover:bg-[#F7F8F5] sm:text-sm"
                title={t("common.logout")}
              >
                <LogOut className="h-4 w-4 text-[#526056]" />
                <span className="hidden sm:inline">{t("common.logout")}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
