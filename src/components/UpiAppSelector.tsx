"use client";

export type UpiAppId = "phonepe" | "gpay" | "navi" | "paytm" | "bhim";

export interface UpiAppOption {
  id: UpiAppId;
  label: string;
  shortLabel: string;
  borderHex: string;
  softBgHex: string;
  badgeBgHex: string;
}

export const UPI_APPS: UpiAppOption[] = [
  {
    id: "phonepe",
    label: "PhonePe",
    shortLabel: "PhonePe",
    borderHex: "#5F259F",
    softBgHex: "#F5F0FB",
    badgeBgHex: "#5F259F",
  },
  {
    id: "gpay",
    label: "Google Pay (GPay)",
    shortLabel: "GPay",
    borderHex: "#1A73E8",
    softBgHex: "#EFF6FF",
    badgeBgHex: "#1A73E8",
  },
  {
    id: "navi",
    label: "Navi",
    shortLabel: "Navi",
    borderHex: "#059669",
    softBgHex: "#ECFDF5",
    badgeBgHex: "#059669",
  },
  {
    id: "paytm",
    label: "Paytm",
    shortLabel: "Paytm",
    borderHex: "#0284C7",
    softBgHex: "#F0F9FF",
    badgeBgHex: "#00BAF2",
  },
  {
    id: "bhim",
    label: "BHIM UPI",
    shortLabel: "BHIM",
    borderHex: "#EA580C",
    softBgHex: "#FFF7ED",
    badgeBgHex: "#F58220",
  },
];

export function UpiAppBadge({
  appId,
  size = "md",
}: {
  appId: UpiAppId;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-8 w-8" : "h-10 w-10";

  if (appId === "phonepe") {
    return (
      <span
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#5F259F] text-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M8.5 6.5h6a3.5 3.5 0 0 1 0 7H11v4.5M8.5 10h8"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (appId === "gpay") {
    return (
      <span
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl border border-[#DCE6F7] bg-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5">
          <path
            d="M21 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.1c-.2 1.2-.9 2.2-2 2.9v2.4h3.2c1.9-1.7 2.7-4.3 2.7-7.2Z"
            fill="#4285F4"
          />
          <path
            d="M12 21.5c2.5 0 4.7-.8 6.2-2.2l-3.2-2.4c-.8.6-1.9.9-3 .9-2.3 0-4.3-1.6-5-3.7H3.7v2.5A9.5 9.5 0 0 0 12 21.5Z"
            fill="#34A853"
          />
          <path
            d="M7 14.1a5.7 5.7 0 0 1 0-3.6V8H3.7a9.5 9.5 0 0 0 0 8.6L7 14.1Z"
            fill="#FBBC05"
          />
          <path
            d="M12 6.8c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9.5 9.5 0 0 0 3.7 8L7 10.5c.7-2.1 2.7-3.7 5-3.7Z"
            fill="#EA4335"
          />
        </svg>
      </span>
    );
  }

  if (appId === "navi") {
    return (
      <span
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M6.5 17.5V6.5l11 11V6.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (appId === "paytm") {
    return (
      <span
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#00BAF2] text-white`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M7 17.5v-11h5a3.5 3.5 0 0 1 0 7H7"
            stroke="#002E6E"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17.5" cy="15.5" r="2" fill="#FFFFFF" />
        </svg>
      </span>
    );
  }

  return (
    <span
      className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#F58220] text-white`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path
          d="M7 6.5 13 12l-6 5.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 6.5 18.5 12l-6 5.5"
          stroke="#007934"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function getUpiAppById(id: UpiAppId): UpiAppOption {
  return UPI_APPS.find((app) => app.id === id) ?? UPI_APPS[0];
}

export function UpiAppSelector({
  selectedApp,
  onSelectApp,
  customUpiId,
  onCustomUpiIdChange,
  title,
  otherUpiLabel,
  otherUpiPlaceholder,
}: {
  selectedApp: UpiAppId;
  onSelectApp: (id: UpiAppId) => void;
  customUpiId: string;
  onCustomUpiIdChange: (value: string) => void;
  title: string;
  otherUpiLabel: string;
  otherUpiPlaceholder: string;
}) {
  return (
    <div className="mt-4 space-y-3 rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] p-3.5 sm:p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-[#526056]">
        {title}
      </p>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {UPI_APPS.map((app) => {
          const active = selectedApp === app.id;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() => onSelectApp(app.id)}
              aria-pressed={active}
              className={`flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                active ? "shadow-xs" : "border-[#E2E6DE] bg-white hover:border-[#C7CEC2]"
              }`}
              style={
                active
                  ? {
                      borderColor: app.borderHex,
                      backgroundColor: app.softBgHex,
                    }
                  : undefined
              }
            >
              <UpiAppBadge appId={app.id} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-[#1C241E] sm:text-sm">
                  {app.label}
                </span>
                <span
                  className="block text-[10px] font-semibold"
                  style={{ color: active ? app.borderHex : "#526056" }}
                >
                  {active ? "Selected" : "UPI"}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="pt-1">
        <label
          htmlFor="custom-upi-id"
          className="mb-1 block text-xs font-semibold text-[#1C241E]"
        >
          {otherUpiLabel}
        </label>
        <input
          id="custom-upi-id"
          type="text"
          value={customUpiId}
          onChange={(e) => onCustomUpiIdChange(e.target.value)}
          placeholder={otherUpiPlaceholder}
          className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm text-[#1C241E] focus:border-[#1D4ED8] focus:outline-none"
        />
      </div>
    </div>
  );
}
