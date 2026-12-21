"use client";

import { Building2, CreditCard, Landmark, Smartphone } from "lucide-react";
import { UpiAppSelector, type UpiAppId } from "./UpiAppSelector";
import { useLanguage } from "./LanguageProvider";

export type BulkPaymentMode = "upi" | "bank_transfer" | "netbanking" | "cod";
export type BankTransferRail = "NEFT" | "RTGS" | "IMPS";
export type NetBankingMethod = "bank" | "demo_card";

export const DEMO_BANKS = ["SBI", "HDFC", "ICICI", "Axis", "Kotak"] as const;
export type DemoBank = (typeof DEMO_BANKS)[number];

export interface BulkPaymentSelection {
  mode: BulkPaymentMode;
  upiApp: UpiAppId;
  customUpiId: string;
  bankRail: BankTransferRail;
  utrReference: string;
  netBankingMethod: NetBankingMethod;
  selectedBank: DemoBank;
}

export const DEFAULT_BULK_PAYMENT: BulkPaymentSelection = {
  mode: "upi",
  upiApp: "phonepe",
  customUpiId: "",
  bankRail: "NEFT",
  utrReference: "",
  netBankingMethod: "bank",
  selectedBank: "SBI",
};

export function describeBulkPayment(sel: BulkPaymentSelection, upiShortLabel: string): {
  paymentApp: string;
  paymentReference: string | null;
} {
  if (sel.mode === "upi") {
    const trimmed = sel.customUpiId.trim();
    return {
      paymentApp: trimmed ? `UPI (${upiShortLabel}, ${trimmed})` : `UPI (${upiShortLabel})`,
      paymentReference: trimmed || null,
    };
  }
  if (sel.mode === "bank_transfer") {
    const ref = sel.utrReference.trim();
    return {
      paymentApp: sel.bankRail,
      paymentReference: ref || null,
    };
  }
  if (sel.mode === "netbanking") {
    if (sel.netBankingMethod === "demo_card") {
      return {
        paymentApp: "Card (Demo •••• 4242)",
        paymentReference: "DEMO-CARD-4242",
      };
    }
    return {
      paymentApp: `Net Banking (${sel.selectedBank})`,
      paymentReference: `NB-${sel.selectedBank}-DEMO`,
    };
  }
  return { paymentApp: "", paymentReference: null };
}

export function PaymentModeSelector({
  selection,
  onChange,
  codAllowed,
  codUnavailableText,
  hideCod = false,
}: {
  selection: BulkPaymentSelection;
  onChange: (next: BulkPaymentSelection) => void;
  codAllowed: boolean;
  codUnavailableText: string;
  hideCod?: boolean;
}) {
  const { t } = useLanguage();
  const update = (patch: Partial<BulkPaymentSelection>) =>
    onChange({ ...selection, ...patch });

  const modeCards: Array<{
    id: BulkPaymentMode;
    label: string;
    desc: string;
    icon: typeof Smartphone;
    disabled?: boolean;
  }> = [
    {
      id: "upi",
      label: t("bulk.modeUpi"),
      desc: t("bulk.modeUpiDesc"),
      icon: Smartphone,
    },
    {
      id: "bank_transfer",
      label: t("bulk.modeBankTransfer"),
      desc: t("bulk.modeBankTransferDesc"),
      icon: Landmark,
    },
    {
      id: "netbanking",
      label: t("bulk.modeNetBanking"),
      desc: t("bulk.modeNetBankingDesc"),
      icon: Building2,
    },
  ];

  if (!hideCod) {
    modeCards.push({
      id: "cod",
      label: t("bulk.modeCod"),
      desc: codAllowed ? t("consumer.codPaymentDesc") : codUnavailableText,
      icon: CreditCard,
      disabled: !codAllowed,
    });
  }

  return (
    <div className="space-y-3">
      <div className={`grid grid-cols-1 gap-3 ${hideCod ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {modeCards.map((card) => {
          const Icon = card.icon;
          const active = selection.mode === card.id;
          return (
            <label
              key={card.id}
              className={`flex items-start gap-3 rounded-xl border-2 p-3.5 transition-colors ${
                card.disabled
                  ? "cursor-not-allowed border-[#E2E6DE] opacity-60"
                  : active
                    ? "cursor-pointer border-[#0F766E] bg-[#F0FDFA]"
                    : "cursor-pointer border-[#E2E6DE] bg-white hover:border-[#C7CEC2]"
              }`}
            >
              <input
                type="radio"
                name="bulk-payment-mode"
                disabled={card.disabled}
                checked={active}
                onChange={() => update({ mode: card.id })}
                className="mt-1 accent-[#0F766E]"
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-bold text-[#1C241E]">
                  <Icon className="h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>{card.label}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#526056]">{card.desc}</p>
              </div>
            </label>
          );
        })}
      </div>

      {selection.mode === "upi" && (
        <UpiAppSelector
          selectedApp={selection.upiApp}
          onSelectApp={(upiApp) => update({ upiApp })}
          customUpiId={selection.customUpiId}
          onCustomUpiIdChange={(customUpiId) => update({ customUpiId })}
          title={t("consumer.selectUpiApp")}
          otherUpiLabel={t("consumer.otherUpiId")}
          otherUpiPlaceholder={t("consumer.otherUpiPlaceholder")}
        />
      )}

      {selection.mode === "bank_transfer" && (
        <div className="space-y-3 rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#526056]">
              {t("bulk.demoBeneficiaryTitle")}
            </p>
            <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-bold text-[#B45309]">
              DEMO / SANDBOX
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-2 rounded-lg border border-[#E2E6DE] bg-white p-3 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-[#526056]">{t("bulk.accountName")}</dt>
              <dd className="font-bold text-[#1C241E]">
                RythuSetu Settlement (Demo)
              </dd>
            </div>
            <div>
              <dt className="text-[#526056]">{t("bulk.accountNumber")}</dt>
              <dd className="font-mono font-bold text-[#1C241E]">
                0000 1234 5678 90
              </dd>
            </div>
            <div>
              <dt className="text-[#526056]">{t("bulk.ifscCode")}</dt>
              <dd className="font-mono font-bold text-[#1C241E]">
                DEMO0001024
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2">
            {(["NEFT", "RTGS", "IMPS"] as const).map((rail) => {
              const active = selection.bankRail === rail;
              return (
                <button
                  key={rail}
                  type="button"
                  onClick={() => update({ bankRail: rail })}
                  aria-pressed={active}
                  className={`min-h-10 cursor-pointer rounded-lg border-2 px-4 text-xs font-bold transition-colors ${
                    active
                      ? "border-[#0F766E] bg-[#0F766E] text-white"
                      : "border-[#E2E6DE] bg-white text-[#1C241E] hover:border-[#0F766E]"
                  }`}
                >
                  {rail}
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="bulk-utr-ref"
              className="mb-1 block text-xs font-semibold text-[#1C241E]"
            >
              {t("bulk.utrLabel")}
            </label>
            <input
              id="bulk-utr-ref"
              type="text"
              value={selection.utrReference}
              onChange={(e) => update({ utrReference: e.target.value })}
              placeholder="e.g., UTR2026122200123"
              className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm text-[#1C241E] focus:border-[#0F766E] focus:outline-none"
            />
          </div>
        </div>
      )}

      {selection.mode === "netbanking" && (
        <div className="space-y-3 rounded-xl border border-[#E2E6DE] bg-[#F7F8F5] p-3.5 sm:p-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => update({ netBankingMethod: "bank" })}
              className={`min-h-10 cursor-pointer rounded-lg border-2 px-3 text-xs font-bold ${
                selection.netBankingMethod === "bank"
                  ? "border-[#0F766E] bg-[#0F766E] text-white"
                  : "border-[#E2E6DE] bg-white text-[#1C241E]"
              }`}
            >
              {t("bulk.netBankingOption")}
            </button>
            <button
              type="button"
              onClick={() => update({ netBankingMethod: "demo_card" })}
              className={`min-h-10 cursor-pointer rounded-lg border-2 px-3 text-xs font-bold ${
                selection.netBankingMethod === "demo_card"
                  ? "border-[#0F766E] bg-[#0F766E] text-white"
                  : "border-[#E2E6DE] bg-white text-[#1C241E]"
              }`}
            >
              {t("bulk.demoCardOption")}
            </button>
          </div>

          {selection.netBankingMethod === "bank" ? (
            <div>
              <label
                htmlFor="bulk-bank-select"
                className="mb-1 block text-xs font-semibold text-[#1C241E]"
              >
                {t("bulk.selectBank")}
              </label>
              <select
                id="bulk-bank-select"
                value={selection.selectedBank}
                onChange={(e) =>
                  update({ selectedBank: e.target.value as DemoBank })
                }
                className="min-h-11 w-full rounded-lg border border-[#E2E6DE] bg-white px-3 text-sm font-semibold text-[#1C241E] focus:border-[#0F766E] focus:outline-none"
              >
                {DEMO_BANKS.map((bank) => (
                  <option key={bank} value={bank}>
                    {bank} (Demo Corporate / Retail)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="rounded-lg border border-[#E2E6DE] bg-white p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold tracking-wider text-[#1C241E]">
                  •••• •••• •••• 4242
                </span>
                <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
                  DEMO CARD
                </span>
              </div>
              <p className="mt-1 text-[#526056]">
                {t("bulk.demoCardNote")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
