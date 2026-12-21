import type {
  DailyPrice,
  Hotspot,
  Language,
  ProduceCategory,
  UserRole,
} from "@/types/marketplace";

export const MANDALS = [
  "Kotabommali",
  "Tekkali",
  "Srikakulam",
  "Vizianagaram",
  "Visakhapatnam",
] as const;

export const DELIVERY_FEE_INR = 40;

export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getTranslatedCropName(
  item: Pick<DailyPrice, "item_name_en" | "item_name_te" | "item_name_hi">,
  lang: Language
): string {
  if (lang === "te") return item.item_name_te;
  if (lang === "hi") return item.item_name_hi;
  return item.item_name_en;
}

export function findCropByVariety(
  prices: DailyPrice[],
  variety: string
): DailyPrice | undefined {
  const normalized = variety.trim().toLowerCase();
  return prices.find(
    (p) =>
      p.item_name_en.toLowerCase() === normalized ||
      p.item_name_te.toLowerCase() === normalized ||
      p.item_name_hi.toLowerCase() === normalized ||
      normalized.includes(p.item_name_en.toLowerCase())
  );
}

export function displayVariety(
  variety: string,
  prices: DailyPrice[],
  lang: Language
): string {
  const match = findCropByVariety(prices, variety);
  return match ? getTranslatedCropName(match, lang) : variety;
}

export function getRoleAccent(role: UserRole): {
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
  homePath: string;
} {
  switch (role) {
    case "farmer":
      return {
        hex: "#1B5E20",
        bgClass: "bg-[#1B5E20]",
        textClass: "text-[#1B5E20]",
        borderClass: "border-[#1B5E20]",
        badgeClass: "bg-[#E8F5E9] text-[#1B5E20] border-[#C8E6C9]",
        homePath: "/farmer/dashboard",
      };
    case "consumer":
      return {
        hex: "#1D4ED8",
        bgClass: "bg-[#1D4ED8]",
        textClass: "text-[#1D4ED8]",
        borderClass: "border-[#1D4ED8]",
        badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
        homePath: "/consumer/marketplace",
      };
    case "bulk":
      return {
        hex: "#0F766E",
        bgClass: "bg-[#0F766E]",
        textClass: "text-[#0F766E]",
        borderClass: "border-[#0F766E]",
        badgeClass: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
        homePath: "/bulk/marketplace",
      };
    case "coordinator":
      return {
        hex: "#B45309",
        bgClass: "bg-[#B45309]",
        textClass: "text-[#B45309]",
        borderClass: "border-[#B45309]",
        badgeClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
        homePath: "/coordinator/pools",
      };
  }
}

export function isValidPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone.replace(/\D/g, ""));
}

export function cleanPhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(0, 10);
}

export function categoryPhotoFallback(category: ProduceCategory): string {
  return category === "fruits" ? "/crops/mango.jpg" : "/crops/tomato.jpg";
}

export function findHotspotById(
  hotspots: Hotspot[],
  id: string
): Hotspot | undefined {
  return hotspots.find((h) => h.id === id);
}
