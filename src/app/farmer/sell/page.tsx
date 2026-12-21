"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, CheckCircle2, ImagePlus, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useMarketplace } from "@/components/useMarketplace";
import { createListing } from "@/lib/marketplace-api";
import { getCropFallbackImage, uploadProduceImage } from "@/lib/image-upload";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  MANDALS,
  cleanPhone,
  formatInr,
  getTranslatedCropName,
} from "@/lib/format";
import type { ProduceCategory } from "@/types/marketplace";

export default function FarmerSellPage() {
  const { lang, t } = useLanguage();
  const { state, profile } = useMarketplace();

  const [category, setCategory] = useState<ProduceCategory>("vegetables");
  const [variety, setVariety] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [village, setVillage] = useState(profile?.village || "");
  const [mandal, setMandal] = useState<string>(profile?.mandal || MANDALS[0]);
  const [phone, setPhone] = useState(profile?.phone || "");
  const [codEnabled, setCodEnabled] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const deviceInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const varieties = useMemo(() => {
    if (!state) return [];
    return state.daily_prices.filter((d) => d.category === category);
  }, [state, category]);

  if (!state || !profile) return null;

  const selectedRef =
    varieties.find((v) => v.item_name_en === variety) || varieties[0];
  const effectiveVariety = variety || selectedRef?.item_name_en || "";
  const defaultCropImage =
    selectedRef?.image_url || getCropFallbackImage(effectiveVariety, category);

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
    // Reset input immediately so the user can re-select the exact same photo later.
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

    const numPrice = Number(price);
    const numQty = Number(qty);
    if (!effectiveVariety) {
      setError("Please select a harvested variety.");
      return;
    }
    if (!numPrice || numPrice <= 0) {
      setError("Enter a valid price per kg.");
      return;
    }
    if (!numQty || numQty <= 0) {
      setError("Enter a valid available quantity in kg.");
      return;
    }
    if (!village.trim()) {
      setError("Please confirm your village name.");
      return;
    }

    let finalPhotoUrl = defaultCropImage;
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

    const sellerPhone = cleanPhone(phone) || profile.phone;
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { error: insertError } = await supabase
          .from("produce_listings")
          .insert({
            seller_id: user.id,
            category,
            variety: effectiveVariety.trim(),
            price_per_kg: numPrice,
            qty_available_kg: numQty,
            village: village.trim(),
            mandal,
            seller_phone: sellerPhone,
            photo_url: finalPhotoUrl,
            cod_enabled: codEnabled,
            is_reseller_listing: false,
            status: "active",
          });
        if (insertError) {
          setError(
            insertError.message || "Photo uploaded, but failed to save listing."
          );
          return;
        }
      }
    }

    createListing({
      seller: profile,
      category,
      variety: effectiveVariety,
      price_per_kg: numPrice,
      qty_available_kg: numQty,
      village: village.trim(),
      mandal,
      seller_phone: sellerPhone,
      photo_url: finalPhotoUrl,
      cod_enabled: codEnabled,
    });

    setPrice("");
    setQty("");
    removePhoto();
    setSuccess(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1C241E]">
          {t("farmer.sellTitle")}
        </h1>
        <p className="text-sm text-[#526056]">{t("farmer.sellSub")}</p>
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C8E6C9] bg-[#E8F5E9] px-4 py-3 text-sm font-semibold text-[#1B5E20]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{t("farmer.listingPublished")}</span>
        </div>
      )}

      <form
        onSubmit={handlePublish}
        className="space-y-4 rounded-xl border border-[#E2E6DE] bg-white p-5"
      >
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1C241E]">
            {t("farmer.selectCategory")}
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {(["vegetables", "fruits"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setVariety("");
                  removePhoto();
                }}
                className={`min-h-11 cursor-pointer rounded-lg border text-sm font-semibold transition-colors ${
                  category === cat
                    ? "border-[#1B5E20] bg-[#E8F5E9] text-[#1B5E20]"
                    : "border-[#E2E6DE] bg-[#F7F8F5] text-[#526056]"
                }`}
              >
                {t(`common.${cat}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
            {t("farmer.selectVariety")}
          </label>
          <select
            value={effectiveVariety}
            onChange={(e) => setVariety(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
          >
            {varieties.map((v) => (
              <option key={v.id} value={v.item_name_en}>
                {getTranslatedCropName(v, lang)}
              </option>
            ))}
          </select>
          {selectedRef && (
            <p className="mt-1.5 text-xs font-semibold text-[#1B5E20]">
              {t("farmer.todayRefRate")}:{" "}
              {formatInr(selectedRef.today_price_per_kg)}
              {t("common.perKg")}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.pricePerKg")}
            </label>
            <input
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={
                selectedRef ? String(selectedRef.today_price_per_kg) : "25"
              }
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.quantity")}
            </label>
            <input
              type="number"
              min={1}
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="150"
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.village")}
            </label>
            <input
              type="text"
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.mandal")}
            </label>
            <select
              value={mandal}
              onChange={(e) => setMandal(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            >
              {MANDALS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
              {t("common.phone")}
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(cleanPhone(e.target.value))}
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1C241E]">
            {t("farmer.uploadPhoto")}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-[#E2E6DE] bg-[#F7F8F5]">
              <img
                src={photoPreview || defaultCropImage}
                alt={effectiveVariety}
                className="h-full w-full object-cover"
              />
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
                  <span>Take Photo</span>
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
                  <span>Choose from Device</span>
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
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {uploadingPhoto && (
            <p className="mt-2 text-xs font-semibold text-[#1B5E20]">
              Uploading photo...
            </p>
          )}
          <p className="mt-1.5 text-xs text-[#526056]">
            {t("farmer.photoHelper")}
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] p-3.5">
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
            <p className="text-xs text-[#526056]">{t("farmer.offerCodDesc")}</p>
          </div>
        </label>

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
          {uploadingPhoto ? "Uploading photo..." : t("farmer.publishListing")}
        </button>
      </form>
    </div>
  );
}
