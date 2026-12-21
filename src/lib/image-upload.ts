import type { ProduceCategory } from "@/types/marketplace";
import { createSupabaseBrowserClient } from "./supabase/client";

export const PRODUCE_IMAGES_BUCKET = "produce-images";
const MAX_DIMENSION_PX = 1200;
const JPEG_QUALITY = 0.8;

const CROP_FALLBACK_RULES: Array<{ keyword: string; path: string }> = [
  { keyword: "tomato", path: "/crops/tomato.jpg" },
  { keyword: "onion", path: "/crops/onion.jpg" },
  { keyword: "chilli", path: "/crops/chilli.jpg" },
  { keyword: "chili", path: "/crops/chilli.jpg" },
  { keyword: "brinjal", path: "/crops/brinjal.jpg" },
  { keyword: "okra", path: "/crops/okra.jpg" },
  { keyword: "mango", path: "/crops/mango.jpg" },
  { keyword: "banana", path: "/crops/banana.jpg" },
];

export function getCropFallbackImage(
  variety: string,
  category?: ProduceCategory
): string {
  const lower = variety.trim().toLowerCase();
  const match = CROP_FALLBACK_RULES.find((r) => lower.includes(r.keyword));
  if (match) return match.path;
  return category === "fruits" ? "/crops/mango.jpg" : "/crops/tomato.jpg";
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          "Your browser cannot decode this photo format (for example, some HEIC files). Please choose a JPEG, PNG, or WebP image."
        )
      );
    };
    img.src = objectUrl;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read compressed image."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read compressed image."));
    reader.readAsDataURL(blob);
  });
}

// Resizes large phone camera shots to <= 1200px and re-encodes as JPEG (~0.8)
// so uploads stay fast and well under the 5 MB Supabase Free tier bucket limit.
export async function compressImageToJpeg(file: File): Promise<Blob> {
  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error(
      "Could not read image dimensions. Please choose a JPEG, PNG, or WebP photo."
    );
  }

  const longest = Math.max(srcWidth, srcHeight);
  const scale = longest > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / longest : 1;
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to prepare image canvas in this browser.");
  }

  // Paint white behind transparent PNG/WebP inputs before JPEG encoding.
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(
            new Error(
              "Could not convert image to JPEG. Please choose a JPEG, PNG, or WebP photo."
            )
          );
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      JPEG_QUALITY
    );
  });
}

function makeUniquePath(): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Math.random().toString(36).slice(2)}-${Date.now()}`;
  return `listings/${Date.now()}-${uuid}.jpg`;
}

export async function uploadProduceImage(file: File): Promise<string> {
  const fileBlob = await compressImageToJpeg(file);
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    // Pure local demo mode (no Supabase env configured).
    return blobToDataUrl(fileBlob);
  }

  const uniquePath = makeUniquePath();
  const { data, error } = await supabase.storage
    .from(PRODUCE_IMAGES_BUCKET)
    .upload(uniquePath, fileBlob, {
      contentType: "image/jpeg",
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || "Failed to upload photo to Supabase Storage.");
  }

  const { data: publicUrlData } = supabase.storage
    .from(PRODUCE_IMAGES_BUCKET)
    .getPublicUrl(data.path);

  if (!publicUrlData?.publicUrl) {
    throw new Error("Photo uploaded, but could not generate its public URL.");
  }

  return publicUrlData.publicUrl;
}
