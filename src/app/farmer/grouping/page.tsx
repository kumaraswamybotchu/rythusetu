"use client";

import { useState } from "react";
import { Plus, Users, X } from "lucide-react";
import { PoolCard } from "@/components/PoolCard";
import { EmptyState } from "@/components/EmptyState";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { joinTransportPool, startTransportPool } from "@/lib/marketplace-api";

export default function FarmerGroupingPage() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();

  const [joinPoolId, setJoinPoolId] = useState<string | null>(null);
  const [joinWeight, setJoinWeight] = useState("100");
  const [showNewModal, setShowNewModal] = useState(false);
  const [hotspotId, setHotspotId] = useState("hs-srikakulam");
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [newWeight, setNewWeight] = useState("120");
  const [feedback, setFeedback] = useState("");

  if (!state || !profile) return null;

  const pools = [...state.transport_pools].sort((a, b) => {
    const aMatch = a.mandal === profile.mandal ? 0 : 1;
    const bMatch = b.mandal === profile.mandal ? 0 : 1;
    return aMatch - bMatch;
  });

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinPoolId) return;
    const res = joinTransportPool({
      poolId: joinPoolId,
      farmer: profile,
      weightKg: Number(joinWeight) || 50,
    });
    if (res.ok) {
      setFeedback("Joined shared transport pool! Split cost recalculated.");
      setJoinPoolId(null);
    } else {
      setFeedback(res.error || "Could not join pool.");
    }
  };

  const handleStartPool = (e: React.FormEvent) => {
    e.preventDefault();
    startTransportPool({
      farmer: profile,
      hotspotId,
      pickupDate,
      weightKg: Number(newWeight) || 100,
    });
    setShowNewModal(false);
    setFeedback("New shared transport pool created and open for neighbors.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C241E]">
            {t("farmer.groupingTitle")}
          </h1>
          <p className="text-sm text-[#526056]">{t("farmer.groupingSub")}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-[#1B5E20] px-4 text-sm font-bold text-white hover:bg-[#144718]"
        >
          <Plus className="h-4 w-4" />
          <span>{t("farmer.startNewPool")}</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#C8E6C9] bg-[#E8F5E9] px-4 py-3 text-sm font-semibold text-[#1B5E20]">
          {feedback}
        </div>
      )}

      {pools.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={t("common.empty")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {pools.map((pool) => {
            const joined = pool.members.some(
              (m) => m.farmer_id === profile.id
            );
            const canJoin = pool.status === "open" && !joined;

            return (
              <PoolCard
                key={pool.id}
                pool={pool}
                currentUserId={profile.id}
                action={
                  canJoin ? (
                    <button
                      type="button"
                      onClick={() => {
                        setJoinPoolId(pool.id);
                        setJoinWeight("100");
                      }}
                      className="min-h-11 w-full cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718]"
                    >
                      {t("farmer.joinPool")}
                    </button>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}

      {joinPoolId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#E2E6DE] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1C241E]">
                {t("farmer.joinPool")}
              </h2>
              <button
                type="button"
                onClick={() => setJoinPoolId(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6DE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleJoin} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                  {t("farmer.yourWeight")}
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={joinWeight}
                  onChange={(e) => setJoinWeight(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-11 w-full cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718]"
              >
                {t("common.confirm")}
              </button>
            </form>
          </div>
        </div>
      )}

      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E2E6DE] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1C241E]">
                {t("farmer.startNewPool")}
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6DE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleStartPool} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                  {t("farmer.hotspotDestination")}
                </label>
                <select
                  value={hotspotId}
                  onChange={(e) => setHotspotId(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                >
                  {state.hotspots.map((hs) => (
                    <option key={hs.id} value={hs.id}>
                      {hs.name} ({hs.mandal})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                    {t("farmer.pickupDate")}
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                    {t("farmer.yourWeight")}
                  </label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-11 w-full cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718]"
              >
                {t("farmer.startNewPool")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
