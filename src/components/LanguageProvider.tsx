"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import en from "@/i18n/en.json";
import te from "@/i18n/te.json";
import hi from "@/i18n/hi.json";
import type { Language } from "@/types/marketplace";

type Dictionary = typeof en;

const DICTIONARIES: Record<Language, Dictionary> = { en, te, hi };
const LANG_KEY = "rythusetu_lang";

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (path: string) => string;
  dict: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLang(): Language {
  if (typeof window === "undefined") return "en";
  const fromStorage = window.localStorage.getItem(LANG_KEY);
  if (fromStorage === "en" || fromStorage === "te" || fromStorage === "hi") {
    return fromStorage;
  }
  const match = document.cookie.match(/(?:^|; )rythusetu_lang=(en|te|hi)/);
  if (match && (match[1] === "en" || match[1] === "te" || match[1] === "hi")) {
    return match[1];
  }
  return "en";
}

function resolveKey(obj: unknown, path: string): string {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === "string" ? current : path;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    const initial = readInitialLang();
    setLangState(initial);
    document.documentElement.lang = initial;
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(LANG_KEY, next);
      document.cookie = `rythusetu_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
  }, []);

  const dict = DICTIONARIES[lang];

  const t = useCallback(
    (path: string): string => {
      const value = resolveKey(dict, path);
      if (value !== path) return value;
      return resolveKey(en, path);
    },
    [dict]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t, dict }),
    [lang, setLang, t, dict]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
