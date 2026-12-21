"use client";

import Link from "next/link";
import {
  ArrowRight,
  Handshake,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Store,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { UserRole } from "@/types/marketplace";

const ROLE_CARDS: Array<{
  role: UserRole;
  accent: string;
  softBg: string;
  borderHover: string;
  icon: typeof Sprout;
}> = [
  {
    role: "farmer",
    accent: "#1B5E20",
    softBg: "#E8F5E9",
    borderHover: "hover:border-[#1B5E20]",
    icon: Sprout,
  },
  {
    role: "consumer",
    accent: "#1D4ED8",
    softBg: "#EFF6FF",
    borderHover: "hover:border-[#1D4ED8]",
    icon: ShoppingBasket,
  },
  {
    role: "bulk",
    accent: "#0F766E",
    softBg: "#F0FDFA",
    borderHover: "hover:border-[#0F766E]",
    icon: Store,
  },
  {
    role: "coordinator",
    accent: "#B45309",
    softBg: "#FFFBEB",
    borderHover: "hover:border-[#B45309]",
    icon: Truck,
  },
];

export default function LandingPage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <section className="mb-8 max-w-3xl sm:mb-10">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[#C8E6C9] bg-[#E8F5E9] px-3 py-1 text-xs font-semibold text-[#1B5E20]">
          <Handshake className="h-3.5 w-3.5" />
          <span>{t("tagline")}</span>
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#1C241E] sm:text-4xl">
          {t("landing.headline")}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-[#526056]">
          {t("landing.subhead")}
        </p>
      </section>

      <section aria-labelledby="role-selection-heading">
        <h2
          id="role-selection-heading"
          className="mb-4 text-sm font-semibold uppercase tracking-wide text-[#526056]"
        >
          {t("landing.chooseRole")}
        </h2>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.role}
                href={`/login/${card.role}`}
                className={`group flex min-h-52 flex-col rounded-xl border-2 border-[#E2E6DE] bg-white p-4 transition-colors sm:p-5 ${card.borderHover}`}
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl"
                  style={{ backgroundColor: card.softBg, color: card.accent }}
                >
                  <Icon className="h-6 w-6" />
                </div>

                <h3 className="mt-4 text-base font-bold text-[#1C241E] sm:text-lg">
                  {t(`roles.${card.role}.title`)}
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#526056] sm:text-sm">
                  {t(`roles.${card.role}.desc`)}
                </p>

                <span
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold sm:text-sm"
                  style={{ color: card.accent }}
                >
                  <span>{t("common.login")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-10 grid grid-cols-1 gap-3.5 border-t border-[#E2E6DE] pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "landing.pillar1Title",
            desc: "landing.pillar1Desc",
            icon: Sprout,
          },
          {
            title: "landing.pillar2Title",
            desc: "landing.pillar2Desc",
            icon: Truck,
          },
          {
            title: "landing.pillar3Title",
            desc: "landing.pillar3Desc",
            icon: Store,
          },
          {
            title: "landing.pillar4Title",
            desc: "landing.pillar4Desc",
            icon: ShieldCheck,
          },
        ].map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="rounded-xl border border-[#E2E6DE] bg-white p-4"
            >
              <Icon className="h-5 w-5 text-[#1B5E20]" />
              <h3 className="mt-2.5 text-sm font-bold text-[#1C241E]">
                {t(pillar.title)}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526056]">
                {t(pillar.desc)}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
