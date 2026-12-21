import type { Language, Profile, UserRole } from "@/types/marketplace";
import { cleanPhone, isValidPhone } from "./format";
import { createSupabaseBrowserClient } from "./supabase/client";
import { getDemoOtp, isSupabaseConfigured } from "./supabase/config";
import { loadState, saveState } from "./demo-store";

// Supabase Auth requires an email/password pair for non-OTP login; we map
// 10-digit Indian mobile numbers to an internal email without showing it in UI.
export function phoneToSyntheticEmail(phone: string): string {
  return `91${cleanPhone(phone)}@rythusetu.local`;
}

const SESSION_KEY = "rythusetu_session_user_id";
const PASSWORDS_KEY = "rythusetu_demo_passwords";

const DEFAULT_DEMO_PASSWORDS: Record<string, string> = {
  "9000155667": "demo1234",
  "9701266778": "demo1234",
  "9866077889": "demo1234",
};

function readDemoPasswords(): Record<string, string> {
  if (typeof window === "undefined") return { ...DEFAULT_DEMO_PASSWORDS };
  try {
    const raw = window.localStorage.getItem(PASSWORDS_KEY);
    if (!raw) return { ...DEFAULT_DEMO_PASSWORDS };
    return { ...DEFAULT_DEMO_PASSWORDS, ...(JSON.parse(raw) as Record<string, string>) };
  } catch {
    return { ...DEFAULT_DEMO_PASSWORDS };
  }
}

function writeDemoPassword(phone: string, password: string): void {
  if (typeof window === "undefined") return;
  const current = readDemoPasswords();
  current[cleanPhone(phone)] = password;
  window.localStorage.setItem(PASSWORDS_KEY, JSON.stringify(current));
}

export function getActiveUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_KEY);
}

export function setActiveUserId(userId: string | null): void {
  if (typeof window === "undefined") return;
  if (userId) {
    window.localStorage.setItem(SESSION_KEY, userId);
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
  window.dispatchEvent(new Event("rythusetu:session"));
}

export function getActiveProfile(): Profile | null {
  const userId = getActiveUserId();
  if (!userId) return null;
  const state = loadState();
  return state.profiles.find((p) => p.id === userId) ?? null;
}

export interface AuthResult {
  ok: boolean;
  profile?: Profile;
  errorKey?: string;
  errorMessage?: string;
}

export async function sendFarmerOtp(phoneInput: string): Promise<{ ok: boolean; errorKey?: string; demo?: boolean }> {
  const phone = cleanPhone(phoneInput);
  if (!isValidPhone(phone)) {
    return { ok: false, errorKey: "auth.invalidPhone" };
  }

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseBrowserClient();
    if (supabase && process.env.NEXT_PUBLIC_ENABLE_SMS_OTP === "true") {
      const { error } = await supabase.auth.signInWithOtp({ phone: `+91${phone}` });
      if (error) {
        return { ok: false, errorKey: "auth.invalidPhone" };
      }
      return { ok: true, demo: false };
    }
  }

  return { ok: true, demo: true };
}

export async function verifyFarmerOtpLogin(params: {
  phone: string;
  otp: string;
  isRegister: boolean;
  fullName?: string;
  village?: string;
  mandal?: string;
  language?: Language;
}): Promise<AuthResult> {
  const phone = cleanPhone(params.phone);
  if (!isValidPhone(phone)) {
    return { ok: false, errorKey: "auth.invalidPhone" };
  }
  if (params.otp.trim() !== getDemoOtp()) {
    if (isSupabaseConfigured() && process.env.NEXT_PUBLIC_ENABLE_SMS_OTP === "true") {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const { data, error } = await supabase.auth.verifyOtp({
          phone: `+91${phone}`,
          token: params.otp.trim(),
          type: "sms",
        });
        if (error || !data.user) {
          return { ok: false, errorKey: "auth.invalidOtp" };
        }
        const profileData: Profile = {
          id: data.user.id,
          role: "farmer",
          full_name: params.fullName?.trim() || "Farmer",
          phone,
          village: params.village?.trim() || "",
          mandal: params.mandal || "Kotabommali",
          is_verified: true,
          language_pref: params.language || "en",
          created_at: new Date().toISOString(),
        };
        await supabase.from("profiles").upsert(profileData);
        const state = loadState();
        const existingIdx = state.profiles.findIndex((p) => p.id === profileData.id);
        if (existingIdx >= 0) state.profiles[existingIdx] = profileData;
        else state.profiles.push(profileData);
        saveState(state);
        setActiveUserId(profileData.id);
        return { ok: true, profile: profileData };
      }
    }
    return { ok: false, errorKey: "auth.invalidOtp" };
  }

  const state = loadState();
  const existing = state.profiles.find((p) => p.phone === phone && p.role === "farmer");
  if (existing) {
    setActiveUserId(existing.id);
    return { ok: true, profile: existing };
  }

  if (!params.isRegister) {
    // Allow seamless demo sign-in for a new farmer number if they typed name later,
    // or create a minimal profile so OTP-first farmers never get stuck.
    const created: Profile = {
      id: `u-farmer-${Date.now()}`,
      role: "farmer",
      full_name: params.fullName?.trim() || `Farmer ${phone.slice(-4)}`,
      phone,
      village: params.village?.trim() || "Kotabommali",
      mandal: params.mandal || "Kotabommali",
      is_verified: true,
      language_pref: params.language || "en",
      created_at: new Date().toISOString(),
    };
    state.profiles.push(created);
    saveState(state);
    setActiveUserId(created.id);
    return { ok: true, profile: created };
  }

  const created: Profile = {
    id: `u-farmer-${Date.now()}`,
    role: "farmer",
    full_name: params.fullName?.trim() || "Farmer",
    phone,
    village: params.village?.trim() || "",
    mandal: params.mandal || "Kotabommali",
    is_verified: true,
    language_pref: params.language || "en",
    created_at: new Date().toISOString(),
  };
  state.profiles.push(created);
  saveState(state);
  setActiveUserId(created.id);
  return { ok: true, profile: created };
}

export async function loginWithPhonePassword(params: {
  role: Exclude<UserRole, "farmer">;
  phone: string;
  password: string;
}): Promise<AuthResult> {
  const phone = cleanPhone(params.phone);
  if (!isValidPhone(phone)) {
    return { ok: false, errorKey: "auth.invalidPhone" };
  }
  if (params.password.length < 4) {
    return { ok: false, errorKey: "auth.passwordMin" };
  }

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: phoneToSyntheticEmail(phone),
        password: params.password,
      });
      if (!error && data.user) {
        const { data: row } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .single();
        if (row) {
          const profile = row as Profile;
          setActiveUserId(profile.id);
          return { ok: true, profile };
        }
      }
    }
  }

  const state = loadState();
  const profile = state.profiles.find((p) => p.phone === phone && p.role === params.role);
  const passwords = readDemoPasswords();
  if (!profile || passwords[phone] !== params.password) {
    return { ok: false, errorKey: "auth.invalidCredentials" };
  }
  setActiveUserId(profile.id);
  return { ok: true, profile };
}

export async function registerWithPhonePassword(params: {
  role: Exclude<UserRole, "farmer">;
  fullName: string;
  businessName?: string;
  phone: string;
  password: string;
  mandal: string;
  village?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  language?: Language;
}): Promise<AuthResult> {
  const phone = cleanPhone(params.phone);
  if (!isValidPhone(phone)) {
    return { ok: false, errorKey: "auth.invalidPhone" };
  }
  if (params.password.length < 4) {
    return { ok: false, errorKey: "auth.passwordMin" };
  }

  const state = loadState();
  const exists = state.profiles.some((p) => p.phone === phone && p.role === params.role);
  if (exists) {
    return { ok: false, errorKey: "auth.phoneExists" };
  }

  let newId = `u-${params.role}-${Date.now()}`;
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: phoneToSyntheticEmail(phone),
        password: params.password,
      });
      if (!error && data.user) {
        newId = data.user.id;
        const profilePayload: Profile = {
          id: newId,
          role: params.role,
          full_name: params.fullName.trim(),
          business_name: params.businessName?.trim() || null,
          phone,
          village: params.village?.trim() || params.mandal,
          mandal: params.mandal,
          vehicle_type: params.vehicleType?.trim() || null,
          vehicle_number: params.vehicleNumber?.trim() || null,
          is_verified: true,
          language_pref: params.language || "en",
          created_at: new Date().toISOString(),
        };
        await supabase.from("profiles").insert(profilePayload);
      }
    }
  }

  const created: Profile = {
    id: newId,
    role: params.role,
    full_name: params.fullName.trim(),
    business_name: params.businessName?.trim() || null,
    phone,
    village: params.village?.trim() || params.mandal,
    mandal: params.mandal,
    vehicle_type: params.vehicleType?.trim() || null,
    vehicle_number: params.vehicleNumber?.trim() || null,
    is_verified: true,
    language_pref: params.language || "en",
    created_at: new Date().toISOString(),
  };
  writeDemoPassword(phone, params.password);
  state.profiles.push(created);
  saveState(state);
  setActiveUserId(created.id);
  return { ok: true, profile: created };
}

export async function logoutUser(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }
  setActiveUserId(null);
}
