"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { PoolCard } from "@/components/PoolCard";
import { EmptyState } from "@/components/EmptyState";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { acceptPoolByCoordinator } from "@/lib/marketplace-api";

export default function CoordinatorPoolsPage() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();
  const [feedback, setFeedback] = useState("");

  if (!state || !profile) return null;

  const openPools = state.transport_pools.filter((p) => p.status === "open");

  const handleAccept = (poolId: string) => {
    acceptPoolByCoordinator(poolId, profile);
    setFeedback(t("coordinator.poolAccepted"));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("coordinator.poolsTitle")}
        </h1>
        <p className="text-sm text-[#526056]">{t("coordinator.poolsSub")}</p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm font-semibold text-[#B45309]">
          {feedback}
        </div>
      )}

      {openPools.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {openPools.map((pool) => (
            <PoolCard
              key={pool.id}
              pool={pool}
              action={
                <button
                  type="button"
                  onClick={() => handleAccept(pool.id)}
                  className="min-h-11 w-full cursor-pointer rounded-lg bg-[#B45309] text-sm font-bold text-white hover:bg-[#92400E]"
                >
                  {t("coordinator.acceptPool")}
                </button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
