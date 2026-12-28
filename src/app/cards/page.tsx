"use client";

import React, { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import {
  SettingsIcon,
  ShieldIcon,
  TrashIcon,
} from "@/components/Icons";
import { RaccoonMascot } from "@/components/RaccoonMascot";
import {
  CARD_TIERS,
  CITIES,
  PAKISTAN_WALLETS,
  QUICK_ADD_ISSUERS,
} from "@/lib/constants";
import { getDealsByCitySync } from "@/lib/deals-api";
import { countDealsUnlockedByCard } from "@/lib/pricing";
import { formatAllowedDays, formatRs } from "@/lib/time";
import type { CardNetwork, CardTier, CardType } from "@/lib/types";

type WizardStep = 1 | 2 | 3 | 4;
type RuleFilter = "all" | "today" | "wallets";

export default function MyCardsPage() {
  const {
    cards,
    addCard,
    toggleCardEnabled,
    removeCard,
    preferences,
    pktNow,
    hydrated,
    setSettingsOpen,
  } = useApp();

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedIssuer, setSelectedIssuer] = useState<string>("HBL");
  const [isWallet, setIsWallet] = useState(false);
  const [selectedType, setSelectedType] = useState<CardType>("credit");
  const [selectedNetwork, setSelectedNetwork] = useState<CardNetwork>("Visa");
  const [ruleFilter, setRuleFilter] = useState<RuleFilter>("all");
  const [justAddedBanner, setJustAddedBanner] = useState<string | null>(null);

  const cityMeta = CITIES.find((c) => c.id === preferences.city) ?? CITIES[0];
  const cityDeals = useMemo(
    () => getDealsByCitySync(preferences.city),
    [preferences.city],
  );

  const cityBankPromos = useMemo(() => {
    const entries: Array<{
      id: string;
      brand: string;
      bank: string;
      label: string;
      typesText: string;
      tierText: string;
      cap: number;
      days: string;
      isWalletRule: boolean;
      matchesToday: boolean;
    }> = [];
    for (const deal of cityDeals) {
      for (const rule of deal.bankPromos) {
        entries.push({
          id: `${deal.id}-${rule.id}`,
          brand: deal.brand,
          bank: rule.bank,
          label:
            rule.discountType === "percent"
              ? `${rule.discountValue}% off`
              : `Rs. ${rule.discountValue} off`,
          typesText: rule.allowedTypes.join("/"),
          tierText: `${rule.minTier}+`,
          cap: rule.maxCap,
          days: formatAllowedDays(rule.allowedDays),
          isWalletRule:
            rule.allowedTypes.includes("wallet") ||
            PAKISTAN_WALLETS.includes(rule.bank),
          matchesToday: rule.allowedDays.includes(pktNow.dayOfWeek),
        });
      }
    }
    return entries;
  }, [cityDeals, pktNow.dayOfWeek]);

  const filteredRules = useMemo(() => {
    if (ruleFilter === "today") return cityBankPromos.filter((r) => r.matchesToday);
    if (ruleFilter === "wallets") return cityBankPromos.filter((r) => r.isWalletRule);
    return cityBankPromos;
  }, [cityBankPromos, ruleFilter]);

  const activeCountToday = cityBankPromos.filter((r) => r.matchesToday).length;
  const walletsRuleCount = cityBankPromos.filter((r) => r.isWalletRule).length;

  const handleSelectIssuer = (name: string, kind: "bank" | "wallet") => {
    setSelectedIssuer(name);
    if (kind === "wallet") {
      setIsWallet(true);
      setSelectedType("wallet");
      setSelectedNetwork(
        name === "SadaPay" ? "Mastercard" : name === "NayaPay" ? "Visa" : "Wallet",
      );
      addCard({
        bank: name,
        type: "wallet",
        network:
          name === "SadaPay" ? "Mastercard" : name === "NayaPay" ? "Visa" : "Wallet",
        tier: "Standard",
        nickname: `${name} Mobile Wallet`,
      });
      setJustAddedBanner(`Re-ranked ${cityDeals.length} deals with ${name}!`);
      setStep(1);
    } else {
      setIsWallet(false);
      setStep(2);
    }
  };

  const handleSelectType = (type: CardType) => {
    setSelectedType(type);
    setStep(3);
  };

  const handleSelectNetwork = (network: CardNetwork) => {
    setSelectedNetwork(network);
    setStep(4);
  };

  const handleSelectTier = (tier: CardTier) => {
    addCard({
      bank: selectedIssuer,
      type: selectedType,
      network: selectedNetwork,
      tier,
      nickname: `${selectedIssuer} ${selectedNetwork} ${tier} ${
        selectedType === "credit" ? "Credit" : "Debit"
      }`,
    });
    setJustAddedBanner(
      `Re-ranked ${cityDeals.length} deals with your cards — check live savings!`,
    );
    setStep(1);
  };

  return (
    <div className="mx-auto w-full max-w-[430px] md:max-w-[760px] px-4 pt-3 space-y-3.5">
      {/* Header matching Screen 5 */}
      <header className="flex items-center justify-between py-1">
        <h1 className="text-[24px] font-bold tracking-tight text-[#242a28]">
          My Cards
        </h1>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-full text-[#242a28] hover:bg-white transition cursor-pointer"
          aria-label="Open settings and backup"
        >
          <SettingsIcon size={20} />
        </button>
      </header>

      {/* Mint Zero-Knowledge Privacy Pill */}
      <div className="flex items-center gap-2 rounded-full border border-[#adebb3] bg-[#adebb359] px-3.5 py-2 text-[11.5px] font-semibold text-[#00210a]">
        <ShieldIcon size={15} className="shrink-0 text-[#245746]" />
        <span>Zero card numbers, CVV, expiry, or bank logins — ever.</span>
      </div>

      {/* Saved Card Rows */}
      {hydrated && cards.length > 0 && (
        <section className="space-y-2.5">
          {cards.map((card) => {
            const unlockedCount = countDealsUnlockedByCard(
              cityDeals,
              card,
              pktNow,
            );
            const badgeText =
              card.type === "credit"
                ? "CREDIT"
                : card.type === "debit"
                  ? "DEBIT"
                  : "WALLET";
            const badgeStyle =
              card.type === "credit"
                ? "bg-[#adebb380] text-[#00210a]"
                : card.type === "debit"
                  ? "bg-[#adebb359] text-[#00210a]"
                  : "bg-[#ecf2ef] text-[#57615c]";

            return (
              <article
                key={card.id}
                className="flex items-center justify-between gap-3 rounded-[18px] border border-[#cfd9d3] bg-white p-4 shadow-[var(--bb-shadow-sm)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badgeStyle}`}
                    >
                      {badgeText}
                    </span>
                    <span className="text-[11.5px] font-medium text-[#57615c] tabular-nums">
                      {unlockedCount} eligible {unlockedCount === 1 ? "deal" : "deals"}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-[15px] font-bold leading-snug text-[#242a28]">
                    {card.nickname || `${card.bank} ${card.network} ${card.tier}`}
                  </h2>
                  <p
                    className={`mt-0.5 text-[11.5px] font-medium ${
                      card.enabled ? "text-[#245746]" : "text-[#57615c]"
                    }`}
                  >
                    {card.enabled
                      ? unlockedCount > 0
                        ? `Active today · ${pktNow.dayShort} promos unlocked`
                        : "Active today"
                      : "Paused for ranking"}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={card.enabled}
                    onClick={() => toggleCardEnabled(card.id)}
                    aria-label={`Toggle ${card.nickname}`}
                    className={`relative h-7 w-12 rounded-full transition cursor-pointer ${
                      card.enabled ? "bg-[#245746]" : "bg-[#e2e8e4]"
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                        card.enabled ? "start-6" : "start-1"
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCard(card.id)}
                    className="grid h-7 w-7 place-items-center rounded-full text-[#57615c] hover:bg-[#ffedea] hover:text-[#410002] transition cursor-pointer"
                    aria-label={`Delete ${card.nickname}`}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* + Tap to Add Card — 4-Step Wizard matching Screen 5 */}
      <section className="rounded-[20px] border border-[#cfd9d3] bg-white p-4 shadow-[var(--bb-shadow-sm)] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#242a28]">
            + Tap to Add Card
          </h2>
          <span className="rounded-full bg-[#adebb359] px-2.5 py-0.5 text-[11px] font-bold text-[#00210a] tabular-nums">
            Step {step} of 4
          </span>
        </div>

        {/* Step pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto bb-no-scrollbar">
          {(
            [
              { n: 1, label: "1. Bank" },
              { n: 2, label: "2. Type" },
              { n: 3, label: "3. Network" },
              { n: 4, label: "4. Tier" },
            ] as Array<{ n: WizardStep; label: string }>
          ).map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => {
                if (s.n === 1 || (!isWallet && s.n <= step)) setStep(s.n);
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                step === s.n
                  ? "bg-[#245746] text-white"
                  : s.n < step
                    ? "bg-[#adebb34d] text-[#00210a]"
                    : "bg-[#ecf2ef] text-[#57615c]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Step Content */}
        {step === 1 && (
          <div className="space-y-2.5">
            <p className="text-[12px] font-bold text-[#242a28]">
              Tap your bank or wallet:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_ADD_ISSUERS.map((issuer) => (
                <button
                  key={issuer.name}
                  type="button"
                  onClick={() => handleSelectIssuer(issuer.name, issuer.kind)}
                  className="rounded-xl border border-[#cfd9d3] bg-[#ecf2ef]/55 px-3.5 py-3 text-start text-[13px] font-bold text-[#242a28] hover:border-[#245746] hover:bg-[#adebb326] transition cursor-pointer"
                >
                  {issuer.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-2.5">
            <p className="text-[12px] font-bold text-[#242a28]">
              Select card type for {selectedIssuer}:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["credit", "debit"] as CardType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleSelectType(t)}
                  className="rounded-xl border border-[#cfd9d3] bg-[#ecf2ef]/55 px-3.5 py-3 text-center text-[13px] font-bold capitalize text-[#242a28] hover:border-[#245746] hover:bg-[#adebb326] transition cursor-pointer"
                >
                  {t} Card
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-2.5">
            <p className="text-[12px] font-bold text-[#242a28]">
              Select network for {selectedIssuer} {selectedType}:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["Visa", "Mastercard", "UnionPay", "PayPak"] as CardNetwork[]).map(
                (net) => (
                  <button
                    key={net}
                    type="button"
                    onClick={() => handleSelectNetwork(net)}
                    className="rounded-xl border border-[#cfd9d3] bg-[#ecf2ef]/55 px-3.5 py-3 text-center text-[13px] font-bold text-[#242a28] hover:border-[#245746] hover:bg-[#adebb326] transition cursor-pointer"
                  >
                    {net}
                  </button>
                ),
              )}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-2.5">
            <p className="text-[12px] font-bold text-[#242a28]">
              Select tier for {selectedIssuer} {selectedNetwork}:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CARD_TIERS.filter((t) => t !== "Standard").map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleSelectTier(tier)}
                  className="rounded-xl border border-[#cfd9d3] bg-[#ecf2ef]/55 px-3.5 py-2.5 text-center text-[13px] font-bold text-[#242a28] hover:border-[#245746] hover:bg-[#adebb326] transition cursor-pointer"
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Dark Re-ranking Toast/Banner matching Screen 5 */}
      {(justAddedBanner || (hydrated && cards.length > 0)) && (
        <div className="flex items-center gap-3 rounded-full bg-[#242a28] px-3.5 py-2.5 text-white shadow-[var(--bb-shadow-md)]">
          <RaccoonMascot mood="brand" size={34} />
          <p className="text-[12px] font-semibold leading-snug">
            {justAddedBanner ??
              `Re-ranked ${cityDeals.length} deals in ${cityMeta.name} with your active cards.`}
          </p>
        </div>
      )}

      {/* Active Card & Wallet Rules Section matching Screen 5 bottom */}
      <section className="space-y-2.5 pt-2">
        <div>
          <h2 className="text-[16px] font-bold text-[#242a28]">
            Active Card &amp; Wallet Rules in {cityMeta.name}
          </h2>
          <p className="text-[12px] text-[#57615c]">
            Evaluated for {pktNow.dayShort} (Asia/PKT) — handy if you&apos;re deciding which family card to ask for!
          </p>
        </div>

        {/* Rule Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRuleFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold tabular-nums cursor-pointer transition ${
              ruleFilter === "all"
                ? "bg-[#245746] text-white"
                : "border border-[#cfd9d3] bg-white text-[#242a28]"
            }`}
          >
            All ({cityBankPromos.length})
          </button>
          <button
            type="button"
            onClick={() => setRuleFilter("today")}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold tabular-nums cursor-pointer transition ${
              ruleFilter === "today"
                ? "bg-[#245746] text-white"
                : "border border-[#cfd9d3] bg-white text-[#242a28]"
            }`}
          >
            Active {pktNow.dayShort} ({activeCountToday})
          </button>
          <button
            type="button"
            onClick={() => setRuleFilter("wallets")}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold tabular-nums cursor-pointer transition ${
              ruleFilter === "wallets"
                ? "bg-[#245746] text-white"
                : "border border-[#cfd9d3] bg-white text-[#242a28]"
            }`}
          >
            Wallets ({walletsRuleCount})
          </button>
        </div>

        {/* Grouped rules card */}
        <div className="overflow-hidden rounded-[20px] border border-[#cfd9d3] bg-white shadow-[var(--bb-shadow-sm)] divide-y divide-[#cfd9d3]">
          {filteredRules.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-[#242a28]">
                  {entry.bank} @ {entry.brand}
                </p>
                <p className="mt-0.5 text-[11px] text-[#57615c]">
                  {entry.typesText} · {entry.tierText} · {entry.days}
                </p>
              </div>

              <div className="shrink-0 text-end tabular-nums">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    entry.matchesToday
                      ? "bg-[#adebb3] text-[#00210a]"
                      : "bg-[#ecf2ef] text-[#57615c]"
                  }`}
                >
                  {entry.label}
                </span>
                <span className="mt-0.5 block text-[10.5px] font-medium text-[#57615c]">
                  Cap {formatRs(entry.cap)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
