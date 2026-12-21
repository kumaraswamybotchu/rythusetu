"use client";

import { useEffect, useState } from "react";
import type { ProduceCategory } from "@/types/marketplace";
import { getCropFallbackImage } from "@/lib/image-upload";

export function CropImage({
  src,
  alt,
  variety,
  category,
  className,
}: {
  src?: string | null;
  alt: string;
  variety: string;
  category?: ProduceCategory;
  className?: string;
}) {
  const fallback = getCropFallbackImage(variety, category);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const effectiveSrc = !src || failed ? fallback : src;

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
