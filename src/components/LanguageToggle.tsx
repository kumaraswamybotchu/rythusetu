"use client";

import { useLanguage } from "./LanguageProvider";
import type { Language } from "@/types/marketplace";

const OPTIONS: Array<{ code: Language; label: string }> = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
];

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center rounded-full border border-[#E2E6DE] bg-[#F7F8F5] p-0.5"
    >
      {OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLang(opt.code)}
            aria-pressed={active}
            className={`min-h-9 cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors sm:min-h-10 sm:px-3.5 sm:text-sm ${
              active
                ? "bg-[#1C241E] text-white shadow-xs"
                : "text-[#526056] hover:text-[#1C241E]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
