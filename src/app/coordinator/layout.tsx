"use client";

import type { ReactNode } from "react";
import { Banknote, Bell, Truck, Users } from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/PortalShell";
import { useMarketplace } from "@/components/useMarketplace";

export default function CoordinatorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { state, profile } = useMarketplace();
  const openPools = state
    ? state.transport_pools.filter((p) => p.status === "open").length
    : 0;
  const unread =
    state && profile
      ? state.notifications.filter((n) => n.user_id === profile.id && !n.is_read)
          .length
      : 0;

  const navItems: PortalNavItem[] = [
    {
      href: "/coordinator/pools",
      labelKey: "nav.availablePools",
      icon: <Users className="h-4 w-4 shrink-0" />,
      badge: openPools,
    },
    {
      href: "/coordinator/deliveries",
      labelKey: "nav.activeDeliveries",
      icon: <Truck className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/coordinator/settlements",
      labelKey: "nav.codSettlements",
      icon: <Banknote className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/coordinator/profile",
      labelKey: "nav.profileNotifications",
      icon: <Bell className="h-4 w-4 shrink-0" />,
      badge: unread,
    },
  ];

  return (
    <PortalShell role="coordinator" navItems={navItems}>
      {children}
    </PortalShell>
  );
}
