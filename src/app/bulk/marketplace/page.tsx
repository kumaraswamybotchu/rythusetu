import { Suspense } from "react";
import { MarketplaceView } from "@/components/MarketplaceView";

export default function BulkMarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-[#526056]">
          Loading marketplace...
        </div>
      }
    >
      <MarketplaceView mode="bulk" />
    </Suspense>
  );
}
