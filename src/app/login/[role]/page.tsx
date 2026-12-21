"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Store,
  Truck,
} from "lucide-react";
import {
  loginWithPhonePassword,
  registerWithPhonePassword,
  sendFarmerOtp,
  verifyFarmerOtpLogin,
} from "@/lib/auth";
import { MANDALS, cleanPhone, getRoleAccent } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import type { UserRole } from "@/types/marketplace";

const VALID_ROLES: UserRole[] = ["farmer", "consumer", "bulk", "coordinator"];

const ROLE_ICON: Record<UserRole, typeof Sprout> = {
  farmer: Sprout,
  consumer: ShoppingBasket,
  bulk: Store,
  coordinator: Truck,
};

export default function RoleLoginPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const { lang, t } = useLanguage();

  const role: UserRole = VALID_ROLES.includes(params.role as UserRole)
    ? (params.role as UserRole)
    : "farmer";
  const accent = getRoleAccent(role);
  const Icon = ROLE_ICON[role];

  const [mode, setMode] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [fullName, setFullName] = useState("");
  const [village, setVillage] = useState("");
  const [mandal, setMandal] = useState<string>(MANDALS[0]);
  const [vehicleType, setVehicleType] = useState("Mahindra Bolero Pickup");
  const [vehicleNumber, setVehicleNumber] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "register" && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    setLoading(true);
    const res = await sendFarmerOtp(phone);
    setLoading(false);
    if (!res.ok) {
      setError(t(res.errorKey || "auth.invalidPhone"));
      return;
    }
    setOtpSent(true);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await verifyFarmerOtpLogin({
      phone,
      otp,
      isRegister: mode === "register",
      fullName,
      village,
      mandal,
      language: lang,
    });
    setLoading(false);
    if (!res.ok) {
      setError(t(res.errorKey || "auth.invalidOtp"));
      return;
    }
    router.push(accent.homePath);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (role === "farmer") {
      setLoading(false);
      return;
    }

    const res =
      mode === "login"
        ? await loginWithPhonePassword({ role, phone, password })
        : await registerWithPhonePassword({
            role,
            fullName,
            businessName: role === "bulk" ? fullName : undefined,
            phone,
            password,
            mandal,
            village: role === "consumer" ? village || mandal : mandal,
            vehicleType: role === "coordinator" ? vehicleType : undefined,
            vehicleNumber: role === "coordinator" ? vehicleNumber : undefined,
            language: lang,
          });

    setLoading(false);
    if (!res.ok) {
      setError(t(res.errorKey || "auth.invalidCredentials"));
      return;
    }
    router.push(accent.homePath);
  };

  const fillDemoAccount = () => {
    setError("");
    setMode("login");
    if (role === "farmer") {
      setPhone("9848011223");
      setOtpSent(true);
      setOtp("123456");
    } else if (role === "consumer") {
      setPhone("9000155667");
      setPassword("demo1234");
    } else if (role === "bulk") {
      setPhone("9701266778");
      setPassword("demo1234");
    } else {
      setPhone("9866077889");
      setPassword("demo1234");
    }
  };

  const demoHintKey =
    role === "farmer"
      ? "auth.demoFarmerHint"
      : role === "consumer"
        ? "auth.demoConsumerHint"
        : role === "bulk"
          ? "auth.demoBulkHint"
          : "auth.demoCoordHint";

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <Link
        href="/"
        className="mb-5 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[#526056] hover:text-[#1C241E]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t("common.backHome")}</span>
      </Link>

      <div className="rounded-xl border border-[#E2E6DE] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: accent.hex }}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1C241E]">
              {t(`roles.${role}.title`)}
            </h1>
            <p className="text-xs text-[#526056]">
              {t(`roles.${role}.desc`)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] p-0.5">
          {(["login", "register"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setError("");
                setOtpSent(false);
              }}
              className={`min-h-10 cursor-pointer rounded-md text-sm font-semibold transition-colors ${
                mode === tab
                  ? "bg-white text-[#1C241E] shadow-xs"
                  : "text-[#526056]"
              }`}
            >
              {t(tab === "login" ? "common.login" : "common.register")}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-[#E2E6DE] bg-[#F7F8F5] px-3 py-2.5 text-xs text-[#526056]">
          <div className="flex items-center justify-between gap-2">
            <span>{t(demoHintKey)}</span>
            <button
              type="button"
              onClick={fillDemoAccount}
              className="shrink-0 cursor-pointer font-bold underline"
              style={{ color: accent.hex }}
            >
              {t("auth.demoLogin")}
            </button>
          </div>
        </div>

        {role === "farmer" ? (
          <div className="mt-4 space-y-4">
            <p className="flex items-start gap-2 rounded-lg bg-[#E8F5E9] px-3 py-2 text-xs text-[#1B5E20]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t("auth.farmerOtpNote")}</span>
            </p>

            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-3.5">
                {mode === "register" && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                        {t("common.fullName")}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Venkata Rao K."
                        className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:border-[#1B5E20] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                          {t("common.village")}
                        </label>
                        <input
                          type="text"
                          required
                          value={village}
                          onChange={(e) => setVillage(e.target.value)}
                          placeholder="e.g., Jalumuru"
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
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                    {t("common.phone")}
                  </label>
                  <div className="flex items-center rounded-lg border border-[#E2E6DE] bg-white focus-within:border-[#1B5E20]">
                    <span className="border-r border-[#E2E6DE] px-3 text-sm font-semibold text-[#526056]">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(cleanPhone(e.target.value))}
                      placeholder="9848011223"
                      className="min-h-11 w-full px-3 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-12 w-full cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718] disabled:opacity-60"
                >
                  {loading ? t("common.loading") : t("auth.sendOtp")}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <div className="flex items-center justify-between text-xs text-[#526056]">
                  <span>
                    {t("auth.otpSentTo")} <strong>+91 {phone}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                    }}
                    className="cursor-pointer font-semibold text-[#1B5E20] underline"
                  >
                    {t("auth.changeNumber")}
                  </button>
                </div>

                <p className="rounded-lg border border-[#C8E6C9] bg-[#F1F8F2] px-3 py-2 text-xs text-[#1B5E20]">
                  {t("auth.demoOtpHint")}
                </p>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                    {t("auth.enterOtp")}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="123456"
                    className="min-h-12 w-full rounded-lg border border-[#E2E6DE] px-3 text-center text-lg font-bold tracking-[0.4em] focus:border-[#1B5E20] focus:outline-none"
                  />
                </div>

                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-12 w-full cursor-pointer rounded-lg bg-[#1B5E20] text-sm font-bold text-white hover:bg-[#144718] disabled:opacity-60"
                >
                  {loading ? t("common.loading") : t("auth.verifyOtp")}
                </button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
            {mode === "register" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                  {role === "bulk"
                    ? t("common.businessName")
                    : t("common.fullName")}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    role === "bulk"
                      ? "e.g., Sri Sai Wholesale"
                      : "e.g., Ananya Reddy"
                  }
                  className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                {t("common.phone")}
              </label>
              <div className="flex items-center rounded-lg border border-[#E2E6DE] bg-white">
                <span className="border-r border-[#E2E6DE] px-3 text-sm font-semibold text-[#526056]">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(cleanPhone(e.target.value))}
                  placeholder="98XXXXXXXX"
                  className="min-h-11 w-full px-3 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                {t("common.password")}
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:outline-none"
              />
            </div>

            {mode === "register" && (
              <>
                {role === "coordinator" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                        {t("common.vehicleType")}
                      </label>
                      <input
                        type="text"
                        required
                        value={vehicleType}
                        onChange={(e) => setVehicleType(e.target.value)}
                        className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                        {t("common.vehicleNumber")}
                      </label>
                      <input
                        type="text"
                        required
                        value={vehicleNumber}
                        onChange={(e) => setVehicleNumber(e.target.value)}
                        placeholder="AP 30 TX 4482"
                        className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                    {role === "consumer"
                      ? t("common.areaMandal")
                      : role === "coordinator"
                        ? t("common.operatingMandal")
                        : t("common.mandal")}
                  </label>
                  <select
                    value={mandal}
                    onChange={(e) => setMandal(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm focus:outline-none"
                  >
                    {MANDALS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {role === "consumer" && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1C241E]">
                      {t("common.village")} / Area ({t("common.optional")})
                    </label>
                    <input
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder="e.g., MVP Colony"
                      className="min-h-11 w-full rounded-lg border border-[#E2E6DE] px-3 text-sm focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-12 w-full cursor-pointer rounded-lg text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: accent.hex }}
            >
              {loading
                ? t("common.loading")
                : t(mode === "login" ? "common.login" : "common.register")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
