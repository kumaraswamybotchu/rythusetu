"use client";

import { useEffect, useState } from "react";
import { Sprout } from "lucide-react";
import type { ProduceCategory } from "@/types/marketplace";
import { getCropFallbackImage } from "@/lib/image-upload";

export function CropImage({
  src,
  alt,
  variety,
  className,
}: {
  src?: string | null;
  alt: string;
  variety: string;
  category?: ProduceCategory;
  className?: string;
}) {
  const fallback = getCropFallbackImage(variety);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const effectiveSrc = !src || failed ? fallback : src;

  if (!effectiveSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-[#ECEFE8] text-[#526056] ${className ?? ""}`}
      >
        <Sprout className="h-7 w-7 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
