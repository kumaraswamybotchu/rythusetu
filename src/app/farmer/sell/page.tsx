"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ImagePlus,
  MapPin,
  Sprout,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { CropImage } from "@/components/CropImage";
import { createListing, updateProfileMandal } from "@/lib/marketplace-api";
import { getCropFallbackImage, uploadProduceImage } from "@/lib/image-upload";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { MANDALS, cleanPhone, findCropByVariety, formatDate, formatInr } from "@/lib/format";
import type {
  ListingStatus,
  ProduceCategory,
  ProduceListing,
} from "@/types/marketplace";

function inferCategory(name: string): ProduceCategory {
  const lower = name.trim().toLowerCase();
  if (lower.includes("mango") || lower.includes("banana")) return "fruits";
  return "vegetables";
}

export default function FarmerSellPage() {
  const { t } = useLanguage();
  const { state, profile } = useMarketplace();

  // Essential visible fields only (unit automatically defaults to kg).
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");

  // Optional fields with safe defaults.
  const [categoryOverride, setCategoryOverride] = useState<"" | ProduceCategory>("");
  const [village, setVillage] = useState("");
  const [mandal, setMandal] = useState("");
  const [phone, setPhone] = useState("");
  const [codEnabled, setCodEnabled] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [returnedRows, setReturnedRows] = useState<ProduceListing[]>([]);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const deviceInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile?.mandal && !mandal) {
      setMandal(profile.mandal);
    }
  }, [profile?.mandal, mandal]);

  useEffect(() => {
    return () => {
      if (photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const matchedRef = useMemo(() => {
    if (!state || !productName.trim()) return undefined;
    return findCropByVariety(state.daily_prices, productName);
  }, [state, productName]);

  const myListings = useMemo(() => {
    if (!state || !profile) return [];
    const map = new Map<string, ProduceListing>();
    for (const item of state.produce_listings) {
      if (item.seller_id === profile.id) map.set(item.id, item);
    }
    for (const item of returnedRows) {
      map.set(item.id, item);
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [state, profile, returnedRows]);

  if (!state || !profile) return null;

  const trimmedName = productName.trim();
  const localFallback = trimmedName
    ? matchedRef?.image_url || getCropFallbackImage(trimmedName)
    : null;
  const previewSrc = photoPreview || localFallback;

  const clearInputs = () => {
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (deviceInputRef.current) deviceInputRef.current.value = "";
  };

  const removePhoto = () => {
    if (photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setSelectedFile(null);
    setPhotoPreview("");
    clearInputs();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input immediately so the user can re-select the same photo later.
    e.target.value = "";
    if (!file) return;

    setError("");
    if (photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setSelectedFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const name = productName.trim();
    const numPrice = Number(price);
    const numQty = Number(qty);

    if (!name) {
      setError(t("farmer.productNameRequired"));
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError("Enter a valid price per kg.");
      return;
    }
    if (!Number.isFinite(numQty) || numQty <= 0) {
      setError("Enter a valid quantity in kg.");
      return;
    }

    // Only default to a local crop photo when it matches one of the 7 bundled assets.
    let finalPhotoUrl = matchedRef?.image_url || getCropFallbackImage(name) || "";
    if (selectedFile) {
      setUploadingPhoto(true);
      try {
        finalPhotoUrl = await uploadProduceImage(selectedFile);
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Could not upload photo. Please try again.";
        setError(message);
        setUploadingPhoto(false);
        return;
      } finally {
        setUploadingPhoto(false);
      }
    }

    // Category enum in public.produce_listings accepts only 'vegetables' or 'fruits'.
    const resolvedCategory: ProduceCategory =
      categoryOverride || matchedRef?.category || inferCategory(name);
    const resolvedVillage = village.trim() || profile.village || "";
    const resolvedMandal = (mandal || profile.mandal || "").trim();
    const resolvedPhone = cleanPhone(phone) || profile.phone || "";

    const supabase = createSupabaseBrowserClient();
    let insertedFromDb: ProduceListing | null = null;
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: insertedRow, error: insertError } = await supabase
          .from("produce_listings")
          .insert({
            seller_id: user.id,
            category: resolvedCategory,
            variety: name,
            price_per_kg: numPrice,
            qty_available_kg: numQty,
            village: resolvedVillage,
            mandal: resolvedMandal,
            seller_phone: resolvedPhone,
            photo_url: finalPhotoUrl,
            cod_enabled: codEnabled,
            is_reseller_listing: false,
            status: "active",
          })
          .select(
            "id, seller_id, category, variety, price_per_kg, qty_available_kg, village, mandal, seller_phone, photo_url, cod_enabled, is_reseller_listing, status, created_at"
          )
          .single();
        if (insertError) {
          setError(
            insertError.message || "Photo uploaded, but failed to save listing."
          );
          return;
        }
        if (insertedRow) {
          const r = insertedRow as {
            id: string;
            seller_id: string;
            category: ProduceCategory | null;
            variety: string;
            price_per_kg: number | string;
            qty_available_kg: number | string;
            village: string | null;
            mandal: string | null;
            seller_phone: string | null;
            photo_url: string | null;
            cod_enabled: boolean | null;
            is_reseller_listing: boolean | null;
            status: ListingStatus | null;
            created_at: string;
          };
          insertedFromDb = {
            id: r.id,
            seller_id: r.seller_id,
            seller_name: profile.full_name,
            seller_role: "farmer",
            seller_verified: profile.is_verified,
            category: r.category === "fruits" ? "fruits" : "vegetables",
            variety: r.variety,
            price_per_kg: Number(r.price_per_kg) || numPrice,
            qty_available_kg: Number(r.qty_available_kg) || numQty,
            village: r.village || resolvedVillage,
            mandal: (r.mandal || resolvedMandal).trim(),
            seller_phone: r.seller_phone || resolvedPhone,
            photo_url: r.photo_url || finalPhotoUrl,
            cod_enabled: r.cod_enabled ?? codEnabled,
            is_reseller_listing: Boolean(r.is_reseller_listing),
            status: r.status || "active",
            created_at: r.created_at || new Date().toISOString(),
          };
        }
      }
    }

    const localItem = createListing({
      seller: profile,
      category: resolvedCategory,
      variety: name,
      price_per_kg: numPrice,
      qty_available_kg: numQty,
      village: resolvedVillage,
      mandal: resolvedMandal,
      seller_phone: resolvedPhone,
      photo_url: finalPhotoUrl,
      cod_enabled: codEnabled,
    });

    setReturnedRows((prev) => {
      const next = insertedFromDb || localItem;
      return [next, ...prev.filter((item) => item.id !== next.id)];
    });

    if (resolvedMandal && !profile.mandal.trim()) {
      void updateProfileMandal(profile.id, resolvedMandal);
    }

    // Stay in the Farmer module: reset form & preview, show inline success.
    setProductName("");
    setPrice("");
    setQty("");
    setCategoryOverride("");
    removePhoto();
    setSuccess(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("farmer.sellTitle")}
        </h1>
        <p className="text-sm text-[#526056]">{t("farmer.sellSub")}</p>
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#C8E6C9] bg-[#E8F5E9] px-4 py-3 text-sm font-semibold text-[#1B5E20]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{t("farmer.listingPublishedLive")}</span>
        </div>
      )}

      <form
        onSubmit={handlePublish}
        className="space-y-4 rounded-xl border border-[#E2E6DE] bg-white p-5"
      >
        <div>
          <label
            htmlFor="product-name"
            className="mb-1 block text-xs font-semibold text-[#1C241E]"
          >
            {t("farmer.productNameLabel")}
          </label>
          <input
            id="product-name"
            type="text"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder={t("farmer.productNamePlaceholder")}
            className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
          />
          {matchedRef && (
            <p className="mt-1.5 text-xs font-semibold text-[#1B5E20]">
              {t("farmer.todayRefRate")}:{" "}
              {formatInr(matchedRef.today_price_per_kg)}
              {t("common.perKg")}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="product-price"
              className="mb-1 block text-xs font-semibold text-[#1C241E]"
            >
              {t("farmer.priceKgLabel")}
            </label>
            <input
              id="product-price"
              type="number"
              min={1}
              step="any"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={
                matchedRef ? String(matchedRef.today_price_per_kg) : "25"
              }
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="product-qty"
              className="mb-1 block text-xs font-semibold text-[#1C241E]"
            >
              {t("farmer.qtyKgLabel")}
            </label>
            <input
              id="product-qty"
              type="number"
              min={1}
              step="any"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="50"
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            />
          </div>
        </div>
        <p className="-mt-2 text-xs text-[#526056]">{t("farmer.autoUnitHint")}</p>

        <div>
          <label
            htmlFor="listing-mandal"
            className="mb-1 block text-xs font-semibold text-[#1C241E]"
          >
            {t("common.mandal")} ({t("common.optional")})
          </label>
          <input
            id="listing-mandal"
            type="text"
            list="rythusetu-mandals-list"
            value={mandal}
            onChange={(e) => setMandal(e.target.value)}
            placeholder={profile.mandal || "e.g., Kotabommali"}
            className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
          />
          <datalist id="rythusetu-mandals-list">
            {MANDALS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1C241E]">
            {t("farmer.photoOptional")}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] text-[#526056]">
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt={trimmedName || t("farmer.photoOptional")}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Sprout className="h-8 w-8 opacity-50" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#1B5E20] bg-[#E8F5E9] px-4 text-sm font-semibold text-[#1B5E20] hover:bg-[#D7ECD9] disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" />
                  <span>{t("farmer.takePhoto")}</span>
                </button>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelected}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => deviceInputRef.current?.click()}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-4 text-sm font-semibold text-[#1C241E] hover:bg-[#ECEFE8] disabled:opacity-60"
                >
                  <ImagePlus className="h-4 w-4 text-[#1B5E20]" />
                  <span>{t("farmer.chooseFromDevice")}</span>
                </button>
                <input
                  ref={deviceInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </div>

              {selectedFile && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#526056]">
                  <span className="max-w-52 truncate font-medium text-[#1C241E]">
                    {selectedFile.name}
                  </span>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={removePhoto}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-[#E2E6DE] bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t("farmer.removePhoto")}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {uploadingPhoto && (
            <p className="mt-2 text-xs font-semibold text-[#1B5E20]">
              {t("farmer.uploadingPhoto")}
            </p>
          )}
          <p className="mt-1.5 text-xs text-[#526056]">
            {t("farmer.photoHelper")}
          </p>
        </div>

        <details className="group rounded-xl border border-[#E2E6DE] bg-[#F7F8F5]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-semibold text-[#1C241E]">
            <span>{t("farmer.moreOptionsOptional")}</span>
            <ChevronDown className="h-4 w-4 text-[#526056] transition-transform group-open:rotate-180" />
          </summary>

          <div className="space-y-3.5 border-t border-[#E2E6DE] bg-white p-4">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#1C241E]">
                {t("farmer.selectCategory")}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(["vegetables", "fruits"] as const).map((cat) => {
                  const active =
                    (categoryOverride ||
                      matchedRef?.category ||
                      inferCategory(trimmedName)) === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryOverride(cat)}
                      className={`min-h-10 cursor-pointer rounded-lg border text-sm font-semibold transition-colors ${
                        active
                          ? "border-[#1B5E20] bg-[#E8F5E9] text-[#1B5E20]"
                          : "border-[#E2E6DE] bg-[#F7F8F5] text-[#526056]"
                      }`}
                    >
                      {t(`common.${cat}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                  {t("common.village")}
                </label>
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder={profile.village || ""}
                  className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                  {t("common.phone")}
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(cleanPhone(e.target.value))}
                  placeholder={profile.phone || ""}
                  className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] p-3">
              <input
                type="checkbox"
                checked={codEnabled}
                onChange={(e) => setCodEnabled(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[#1B5E20]"
              />
              <div>
                <p className="text-sm font-semibold text-[#1C241E]">
                  {t("farmer.offerCod")}
                </p>
                <p className="text-xs text-[#526056]">
                  {t("farmer.offerCodDesc")}
                </p>
              </div>
            </label>
          </div>
        </details>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={uploadingPhoto}
          className="min-h-12 w-full cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718] disabled:opacity-60"
        >
          {uploadingPhoto
            ? t("farmer.uploadingPhoto")
            : t("farmer.publishListing")}
        </button>
      </form>

      {myListings.length > 0 && (
        <section className="rounded-xl border border-[#E2E6DE] bg-white p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold text-[#1C241E]">
            {t("farmer.myListingsTitle")} ({myListings.length})
          </h2>
          <div className="divide-y divide-[#E2E6DE]">
            {myListings.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <CropImage
                    src={item.photo_url}
                    alt={item.variety}
                    variety={item.variety}
                    category={item.category}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#1C241E]">
                      {item.variety}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-[#526056]">
                      <MapPin className="h-3 w-3" />
                      <span>
                        {item.mandal || item.village} ·{" "}
                        {formatDate(item.created_at)}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#1B5E20]">
                    {formatInr(item.price_per_kg)}
                    {t("common.perKg")}
                  </p>
                  <p className="text-xs text-[#526056]">
                    {item.qty_available_kg} {t("common.kg")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
