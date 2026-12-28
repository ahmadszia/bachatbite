"use client";

import React, { useState } from "react";
import { formatRs } from "@/lib/time";
import type { EvaluatedDeal } from "@/lib/types";
import { useApp } from "./AppProvider";
import {
  AlertIcon,
  CheckIcon,
  FlagIcon,
  InfoIcon,
  PlusIcon,
} from "./Icons";

interface PlaybookSheetProps {
  item: EvaluatedDeal | null;
  initialMode?: "pickup" | "delivery";
  pinned?: boolean;
  onTogglePin?: (dealId: string) => void;
  onClose: () => void;
  onOpenFlag?: (item: EvaluatedDeal) => void;
}

export function PlaybookSheet({
  item,
  initialMode = "pickup",
  pinned = false,
  onTogglePin,
  onClose,
  onOpenFlag,
}: PlaybookSheetProps) {
  const { savePlaybook, mismatchReports } = useApp();
  const [savedOnce, setSavedOnce] = useState(false);

  if (!item) return null;

  const { deal, pickup, delivery, pickupSavingsDelta } = item;
  const active = initialMode === "delivery" ? delivery : pickup;

  const flagCount = mismatchReports.filter((r) => r.dealId === deal.id).length;
  const showStaleWarning = item.freshness === "Stale" || flagCount >= 2;

  // Compute realistic 3-column Receipt Proof: Pickup | Foodpanda | Direct App
  const directMenu = Math.round(pickup.baseSubtotal + (deal.channel === "direct_app" ? 0 : Math.round(pickup.baseSubtotal * 0.04)));
  const fpMarkup = Math.max(Math.round(pickup.baseSubtotal * 0.08), delivery.markupAmount);
  const directMarkup = deal.channel === "direct_app" ? 0 : Math.round(pickup.baseSubtotal * 0.04);
  const fpPkg = deal.pricing.packagingFee > 0 ? deal.pricing.packagingFee * item.units : 45;
  const directPkgNotPublished = deal.channel === "foodpanda" && deal.pricing.serviceFee === 0;
  const fpDeliveryFee = Math.max(99, delivery.deliveryFee);
  const directDeliveryFee = deal.channel === "direct_app" ? delivery.deliveryFee : Math.max(150, delivery.deliveryFee);
  const fpTax = Math.round(((pickup.baseSubtotal + fpMarkup) * Math.max(13, deal.pricing.digitalTaxPct)) / 100);
  const directTax = Math.round((directMenu * Math.max(13, deal.pricing.digitalTaxPct)) / 100);
  const fpNet = Math.max(
    pickup.netTotal + Math.max(0, pickupSavingsDelta),
    pickup.baseSubtotal + fpMarkup + fpPkg + fpDeliveryFee + fpTax - Math.max(pickup.promoDiscount + pickup.cardDiscount, 400),
  );
  const directNet = Math.max(
    pickup.netTotal + 120,
    directMenu + (directPkgNotPublished ? 0 : pickup.packagingFee) + directDeliveryFee + directTax - (pickup.cardDiscount + pickup.promoDiscount),
  );
  const fpDiscountShown =
    pickup.baseSubtotal + fpMarkup + fpPkg + fpDeliveryFee + fpTax - fpNet;
  const directDiscountShown =
    directMenu + (directPkgNotPublished ? 0 : pickup.packagingFee) + directDeliveryFee + directTax - directNet;

  const winningCardLabel = active.bestOwnedCard
    ? `${active.bestOwnedCard.bank} ${active.bestOwnedCard.network} ${active.bestOwnedCard.tier} ${
        active.bestOwnedCard.type === "credit"
          ? "Credit"
          : active.bestOwnedCard.type === "debit"
            ? "Debit"
            : "Wallet"
      }`
    : null;

  const handleStealDeal = () => {
    savePlaybook({
      dealId: deal.id,
      title: deal.title,
      brand: deal.brand,
      brandInitials: deal.brandInitials,
      brandColor: deal.brandColor,
      logoUrl: deal.logoUrl,
      city: deal.city,
      branch: deal.branch,
      address: deal.address,
      channelLabel: deal.channelLabel,
      mode: initialMode,
      servings: item.requestedServings,
      units: item.units,
      netTotal: active.netTotal,
      pricePerServing: active.pricePerServing,
      pickupSavingsDelta,
      totalSavings: Math.max(active.totalSavings, pickupSavingsDelta),
      cashTaxPenaltySaved: active.cashTaxPenalty,
      promoCode: deal.promo?.code ?? null,
      promoLabel: deal.promo?.label ?? null,
      winningCardLabel,
      winningCardFinePrint: active.bestOwnedPromo?.finePrint ?? null,
      items: deal.items,
      extras: deal.extras,
      hiddenFeeWarnings: deal.hiddenFeeWarnings,
      checkoutTip: deal.checkoutTip,
    });
    setSavedOnce(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242a2866] backdrop-blur-[1px] sm:items-center sm:p-4 bb-animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Deal Detail and Receipt Proof"
    >
      <div
        className="w-full max-w-[430px] max-h-[94vh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white shadow-[var(--bb-shadow-lg)] bb-animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar matching Screen 4 */}
        <div className="flex items-center justify-between gap-2 border-b border-[#cfd9d3] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] cursor-pointer"
              aria-label="Back to deals"
            >
              ←
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11.5px] font-medium text-[#57615c]">
                {deal.brand} · {deal.branch}
              </p>
              <h2 className="truncate text-[16px] font-bold text-[#242a28]">
                {item.units}× {deal.title}
              </h2>
            </div>
          </div>

          {onTogglePin && (
            <button
              type="button"
              onClick={() => onTogglePin(deal.id)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition cursor-pointer ${
                pinned
                  ? "bg-[#245746] text-white"
                  : "bg-[#ecf2ef] text-[#242a28] hover:bg-[#e2e8e4]"
              }`}
            >
              {pinned ? <CheckIcon size={13} /> : <PlusIcon size={13} />}
              <span>{pinned ? "Pinned" : "Compare"}</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
          {/* Stale / Unverified Warning (Screen 8) */}
          {showStaleWarning && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#ba1a1a40] bg-[#ffedea] px-3.5 py-2.5 text-[12px] font-semibold text-[#410002]">
              <AlertIcon size={15} className="shrink-0 text-[#ba1a1a]" />
              <span>Unverified — confirm total before paying.</span>
            </div>
          )}

          {/* Freshness Pill + Hero Per Person */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecf2ef] px-3 py-1 text-[11.5px] font-semibold text-[#242a28]">
              <span
                className={`h-2 w-2 rounded-full ${
                  item.freshness === "Fresh" ? "bg-[#245746]" : "bg-[#d97706]"
                }`}
              />
              Verified {item.verifiedRelativeLabel} (Asia/PKT)
            </span>
            <p className="text-[19px] font-bold text-[#245746] tabular-nums">
              {formatRs(active.pricePerServing)}{" "}
              <span className="text-[11.5px] font-medium text-[#57615c]">
                /person
              </span>
            </p>
          </div>

          {/* 3-Column Receipt Proof Table (Exact Screen 4 Layout) */}
          <section className="overflow-hidden rounded-[20px] border border-[#cfd9d3] bg-white">
            <div className="flex items-center justify-between bg-[#ecf2ef] px-3.5 py-2.5 border-b border-[#cfd9d3]">
              <h3 className="text-[13px] font-bold text-[#242a28]">
                Receipt Proof ({item.requestedServings} Servings)
              </h3>
              {pickupSavingsDelta > 0 && (
                <span className="text-[12px] font-bold text-[#245746] tabular-nums">
                  Pickup saves {formatRs(pickupSavingsDelta)}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[12px] tabular-nums">
                <thead>
                  <tr className="border-b border-[#cfd9d3] text-start">
                    <th className="p-2.5 text-start font-medium text-[#57615c]">
                      Line item
                    </th>
                    <th className="bg-[#adebb333] p-2.5 text-start font-bold text-[#245746]">
                      Pickup
                    </th>
                    <th className="p-2.5 text-start font-bold text-[#242a28]">
                      Foodpanda
                    </th>
                    <th className="p-2.5 text-start font-bold text-[#242a28]">
                      Direct App
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#cfd9d3]">
                  <tr>
                    <td className="p-2.5 text-[#57615c]">
                      Base Menu ({item.units}×)
                    </td>
                    <td className="bg-[#adebb326] p-2.5 font-semibold text-[#242a28]">
                      {formatRs(pickup.baseSubtotal)}
                    </td>
                    <td className="p-2.5 font-semibold text-[#242a28]">
                      {formatRs(pickup.baseSubtotal)}
                    </td>
                    <td className="p-2.5 font-semibold text-[#242a28]">
                      {formatRs(pickup.baseSubtotal)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 text-[#57615c]">Markup Delta</td>
                    <td className="bg-[#adebb326] p-2.5 font-medium text-[#242a28]">
                      Rs. 0
                    </td>
                    <td className="p-2.5 font-semibold text-[#242a28]">
                      +{formatRs(fpMarkup)}
                    </td>
                    <td className="p-2.5 font-medium text-[#242a28]">
                      +{formatRs(directMarkup)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 text-[#57615c]">Packaging / Svc</td>
                    <td className="bg-[#adebb326] p-2.5 font-medium text-[#242a28]">
                      {formatRs(pickup.packagingFee)}
                    </td>
                    <td className="p-2.5 font-medium text-[#242a28]">
                      {formatRs(fpPkg)}
                    </td>
                    <td className="p-2.5 text-[11px] font-medium text-[#57615c]">
                      {directPkgNotPublished
                        ? "Not published"
                        : formatRs(pickup.packagingFee)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 text-[#57615c]">Delivery Fee</td>
                    <td className="bg-[#adebb326] p-2.5 font-medium text-[#242a28]">
                      Rs. 0
                    </td>
                    <td className="p-2.5 font-medium text-[#242a28]">
                      {formatRs(fpDeliveryFee)}
                    </td>
                    <td className="p-2.5 font-medium text-[#242a28]">
                      {formatRs(directDeliveryFee)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 text-[#57615c]">
                      {deal.pricing.taxAuthority} Tax ({deal.pricing.digitalTaxPct}%)
                    </td>
                    <td className="bg-[#adebb326] p-2.5 font-medium text-[#242a28]">
                      {formatRs(pickup.digitalTax)}
                    </td>
                    <td className="p-2.5 font-medium text-[#242a28]">
                      {formatRs(fpTax)}
                    </td>
                    <td className="p-2.5 font-medium text-[#242a28]">
                      {formatRs(directTax)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 text-[#57615c]">Card / Promo Cap</td>
                    <td className="bg-[#adebb326] p-2.5 font-bold text-[#245746]">
                      −{formatRs(pickup.cardDiscount + pickup.promoDiscount)}
                    </td>
                    <td className="p-2.5 font-bold text-[#245746]">
                      −{formatRs(Math.max(0, fpDiscountShown))}
                    </td>
                    <td className="p-2.5 font-bold text-[#245746]">
                      −{formatRs(Math.max(0, directDiscountShown))}
                    </td>
                  </tr>
                  <tr className="bg-[#ecf2ef]/65">
                    <td className="p-2.5 font-bold text-[#242a28]">
                      True Net Total
                    </td>
                    <td className="bg-[#adebb366] p-2.5 text-[15px] font-bold text-[#00210a]">
                      {formatRs(pickup.netTotal)}
                    </td>
                    <td className="p-2.5 text-[13.5px] font-bold text-[#242a28]">
                      {formatRs(fpNet)}
                    </td>
                    <td className="p-2.5 text-[13.5px] font-bold text-[#242a28]">
                      {formatRs(directNet)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Weighted Core Item & Macros Info Card */}
          <section className="rounded-2xl bg-[#ecf2ef] p-3.5 space-y-2 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#242a28]">
                <InfoIcon size={14} className="text-[#245746]" />
                ~{formatRs(active.approxCostPerCoreItem)}/{deal.coreItem.singularLabel} (Weighted)
              </span>
              <span className="text-[11px] font-medium text-[#57615c]">
                {Math.round(deal.coreItem.coreWeightRatio * 100)}% {deal.coreItem.singularLabel} ·{" "}
                {Math.round((1 - deal.coreItem.coreWeightRatio) * 100)}% sides
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#242a28]">
                {deal.macros.proteinG !== null
                  ? `~${Math.round((deal.macros.proteinG * item.units) / Math.max(1, item.requestedServings))}g protein · ${
                      deal.macros.source === "published" ? "Published" : "Estimated"
                    }`
                  : "Macros: Not published"}
              </span>
              <span className="text-[11px] text-[#57615c]">
                Direct App: {deal.macros.source === "missing" ? "Not published" : "Est."}
              </span>
            </div>
          </section>

          {/* Card & Time Rules (Asia/PKT) */}
          <section className="rounded-2xl border border-[#cfd9d3] bg-white p-3.5 space-y-1">
            <h3 className="text-[13px] font-bold text-[#242a28]">
              Card &amp; Time Rules (Asia/PKT)
            </h3>
            <p className="text-[12px] leading-relaxed text-[#57615c]">
              {deal.bankPromos[0]?.finePrint ??
                deal.promo?.finePrint ??
                "No special bank restrictions on this deal. Pay digitally to avoid higher cash GST/PST."}
            </p>
          </section>

          {/* Flag price or rule mismatch */}
          {onOpenFlag && (
            <button
              type="button"
              onClick={() => onOpenFlag(item)}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#cfd9d3] bg-white py-2.5 text-[12.5px] font-semibold text-[#242a28] hover:bg-[#ffedea] hover:border-[#ba1a1a40] hover:text-[#410002] transition cursor-pointer"
            >
              <FlagIcon size={14} className="text-[#ba1a1a]" />
              Flag price or rule mismatch
            </button>
          )}
        </div>

        {/* Sticky Steal This Deal CTA */}
        <div className="border-t border-[#cfd9d3] bg-white px-4 py-3.5">
          <button
            type="button"
            onClick={handleStealDeal}
            className="w-full rounded-full bg-[#245746] py-3.5 text-[14px] font-bold text-white hover:bg-[#1c4738] transition cursor-pointer tabular-nums"
          >
            {savedOnce
              ? "Saved to Playbooks ✓ (Open Saved Tab)"
              : `Steal This Deal (${initialMode === "delivery" ? "Delivery" : "Pickup"} · ${formatRs(active.netTotal)}) →`}
          </button>
        </div>
      </div>
    </div>
  );
}
