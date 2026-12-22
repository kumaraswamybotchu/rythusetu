"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, ArrowRight, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLanguage } from "./LanguageProvider";
import { useMarketplace } from "./useMarketplace";

interface InsertedListingPayload {
  id: string;
  variety?: string | null;
  mandal?: string | null;
  created_at?: string | null;
}

function normalizeMandal(value: string): string {
  return value.trim().toLowerCase();
}

function getActiveConsumerMandal(userId: string, profileMandal: string): string {
  if (typeof window === "undefined") return profileMandal;
  try {
    return (
      window.localStorage.getItem(`rythusetu_mandal_${userId}`) ||
      profileMandal ||
      ""
    );
  } catch {
    return profileMandal || "";
  }
}

export function ConsumerLiveRedirectListener() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const { profile } = useMarketplace();

  const [pendingBanner, setPendingBanner] = useState<{
    href: string;
    label: string;
  } | null>(null);

  const pathnameRef = useRef(pathname);
  const lastSeenRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const handleIncomingListing = useCallback(
    (row: InsertedListingPayload) => {
      if (!profile || profile.role !== "consumer" || !row.id) return;

      const consumerMandal = getActiveConsumerMandal(
        profile.id,
        profile.mandal
      );
      const targetNorm = normalizeMandal(consumerMandal);
      const incomingMandal = (row.mandal || "").trim();
      const incomingNorm = normalizeMandal(incomingMandal);

      if (!targetNorm || incomingNorm !== targetNorm) return;

      if (row.created_at && row.created_at > lastSeenRef.current) {
        lastSeenRef.current = row.created_at;
      }

      const href = `/consumer/marketplace?new=${encodeURIComponent(
        row.id
      )}&mandal=${encodeURIComponent(incomingMandal)}`;
      const label = `${t("consumer.newItemFromToast")} ${incomingMandal}: ${
        row.variety || "Fresh Produce"
      }`;

      const onCheckoutScreen = pathnameRef.current.startsWith("/consumer/cart");
      if (onCheckoutScreen) {
        // Never interrupt active checkout / UPI payment modal.
        setPendingBanner({ href, label });
        return;
      }

      if (pathnameRef.current !== "/consumer/marketplace") {
        router.push(href);
      }
    },
    [profile, router, t]
  );

  useEffect(() => {
    if (!profile || profile.role !== "consumer") return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("consumer_portal_live_redirect")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "produce_listings" },
        (payload) => {
          handleIncomingListing(payload.new as InsertedListingPayload);
        }
      )
      .subscribe();

    const checkMissedInserts = async () => {
      const consumerMandal = getActiveConsumerMandal(
        profile.id,
        profile.mandal
      ).trim();
      if (!consumerMandal) return;

      const { data } = await supabase
        .from("produce_listings")
        .select("id, variety, mandal, created_at")
        .gt("created_at", lastSeenRef.current)
        .order("created_at", { ascending: false })
        .limit(1);

      if (data && data.length > 0) {
        handleIncomingListing(data[0] as InsertedListingPayload);
      }
    };

    const onFocus = () => {
      void checkMissedInserts();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void checkMissedInserts();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      void supabase.removeChannel(channel);
    };
  }, [profile, handleIncomingListing]);

  if (!pendingBanner) return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-sm text-[#1D4ED8]"
    >
      <span className="flex items-center gap-2 font-semibold">
        <Bell className="h-4 w-4 shrink-0" />
        <span>{pendingBanner.label}</span>
      </span>

      <div className="flex items-center gap-2">
        <Link
          href={pendingBanner.href}
          onClick={() => setPendingBanner(null)}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-xs font-bold text-white"
        >
          <span>{t("consumer.viewNewItem")}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={() => setPendingBanner(null)}
          aria-label={t("common.close")}
          className="cursor-pointer rounded-md p-1 hover:bg-white/60"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
