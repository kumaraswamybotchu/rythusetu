"use client";

import type { ReactNode } from "react";
import {
  Bell,
  LayoutDashboard,
  PlusCircle,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/PortalShell";
import { useMarketplace } from "@/components/useMarketplace";

export default function FarmerLayout({ children }: { children: ReactNode }) {
  const { state, profile } = useMarketplace();
  const unread =
    state && profile
      ? state.notifications.filter((n) => n.user_id === profile.id && !n.is_read)
          .length
      : 0;
  const pendingQuotes =
    state && profile
      ? state.bulk_quotations.filter(
          (q) => q.farmer_id === profile.id && q.status === "pending"
        ).length
      : 0;

  const navItems: PortalNavItem[] = [
    {
      href: "/farmer/dashboard",
      labelKey: "nav.dashboard",
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/farmer/sell",
      labelKey: "nav.sellProduce",
      icon: <PlusCircle className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/farmer/grouping",
      labelKey: "nav.farmerGrouping",
      icon: <Users className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/farmer/orders",
      labelKey: "nav.myOrders",
      icon: <ShoppingBag className="h-4 w-4 shrink-0" />,
      badge: pendingQuotes,
    },
    {
      href: "/farmer/earnings",
      labelKey: "nav.myEarnings",
      icon: <Wallet className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/farmer/profile",
      labelKey: "nav.profileNotifications",
      icon: <Bell className="h-4 w-4 shrink-0" />,
      badge: unread,
    },
  ];

  return (
    <PortalShell role="farmer" navItems={navItems}>
      {children}
    </PortalShell>
  );
}
