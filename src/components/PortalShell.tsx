"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getRoleAccent } from "@/lib/format";
import type { UserRole } from "@/types/marketplace";
import { useMarketplace } from "./useMarketplace";
import { useLanguage } from "./LanguageProvider";

export interface PortalNavItem {
  href: string;
  labelKey: string;
  icon: ReactNode;
  badge?: number;
}

function PortalShellInner({
  role,
  navItems,
  allowFarmerPreview = false,
  children,
}: {
  role: UserRole;
  navItems: PortalNavItem[];
  allowFarmerPreview?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, ready } = useMarketplace();
  const { t } = useLanguage();
  const accent = getRoleAccent(role);

  const isFarmerPreview =
    allowFarmerPreview &&
    role === "consumer" &&
    pathname === "/consumer/marketplace" &&
    searchParams.get("from") === "farmer" &&
    profile?.role === "farmer";

  useEffect(() => {
    if (ready && !profile) {
      router.replace(`/login/${role}`);
    } else if (ready && profile && profile.role !== role && !isFarmerPreview) {
      router.replace(getRoleAccent(profile.role).homePath);
    }
  }, [ready, profile, role, router, isFarmerPreview]);

  if (!ready || !profile || (profile.role !== role && !isFarmerPreview)) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#526056]">
        {t("common.loading")}
      </div>
    );
  }

  if (isFarmerPreview) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 pb-12 pt-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C8E6C9] bg-[#E8F5E9] px-4 py-3 text-sm text-[#1B5E20]">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{t("consumer.farmerPreviewBanner")}</span>
          </span>
          <Link
            href="/farmer/dashboard"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#1B5E20] px-4 text-xs font-bold text-white hover:bg-[#144718]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t("consumer.backToFarmerDashboard")}</span>
          </Link>
        </div>

        {children}
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-24 pt-5 sm:px-6 lg:flex-row lg:pb-12">
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-20 rounded-xl border border-[#E2E6DE] bg-white p-3">
          <div className="mb-3 border-b border-[#E2E6DE] px-2 pb-3">
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${accent.badgeClass}`}
            >
              {t(`roles.${role}.title`)}
            </span>
            <p className="mt-1.5 text-sm font-semibold text-[#1C241E]">
              {profile.business_name || profile.full_name}
            </p>
            <p className="text-xs text-[#526056]">
              {profile.village && profile.village !== profile.mandal
                ? `${profile.village}, ${profile.mandal}`
                : profile.mandal}
            </p>
          </div>

          <nav aria-label="Portal navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
                    active
                      ? `${accent.bgClass} text-white`
                      : "text-[#1C241E] hover:bg-[#F7F8F5]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{t(item.labelKey)}</span>
                  </span>
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-[#F7F8F5] text-[#1C241E]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>

      <nav
        aria-label="Mobile portal navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E6DE] bg-white lg:hidden"
      >
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${Math.min(navItems.length, 6)}, minmax(0, 1fr))`,
          }}
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                  active ? accent.textClass : "text-[#526056]"
                }`}
              >
                {item.icon}
                <span className="max-w-full truncate leading-tight">
                  {t(item.labelKey)}
                </span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`absolute right-2 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${accent.bgClass}`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PortalShell(props: {
  role: UserRole;
  navItems: PortalNavItem[];
  allowFarmerPreview?: boolean;
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#526056]">
          Loading...
        </div>
      }
    >
      <PortalShellInner {...props} />
    </Suspense>
  );
}
