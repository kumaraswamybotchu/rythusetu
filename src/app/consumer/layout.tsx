"use client";

import type { ReactNode } from "react";
import { Bell, ShoppingBag, ShoppingCart, Store, User } from "lucide-react";
import { PortalShell, type PortalNavItem } from "@/components/PortalShell";
import { ConsumerLiveRedirectListener } from "@/components/ConsumerLiveRedirectListener";
import { useMarketplace } from "@/components/useMarketplace";

export default function ConsumerLayout({ children }: { children: ReactNode }) {
  const { state, profile } = useMarketplace();
  const cartCount =
    state && profile ? (state.carts[profile.id] ?? []).length : 0;
  const unread =
    state && profile
      ? state.notifications.filter((n) => n.user_id === profile.id && !n.is_read)
          .length
      : 0;

  const navItems: PortalNavItem[] = [
    {
      href: "/consumer/marketplace",
      labelKey: "nav.marketplace",
      icon: <Store className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/consumer/cart",
      labelKey: "nav.myCart",
      icon: <ShoppingCart className="h-4 w-4 shrink-0" />,
      badge: cartCount,
    },
    {
      href: "/consumer/orders",
      labelKey: "nav.myOrders",
      icon: <ShoppingBag className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/consumer/profile",
      labelKey: "nav.profile",
      icon: <User className="h-4 w-4 shrink-0" />,
    },
    {
      href: "/consumer/notifications",
      labelKey: "nav.notifications",
      icon: <Bell className="h-4 w-4 shrink-0" />,
      badge: unread,
    },
  ];

  return (
    <PortalShell role="consumer" navItems={navItems} allowFarmerPreview>
      <ConsumerLiveRedirectListener />
      {children}
    </PortalShell>
  );
}
