"use client";

import React from "react";
import { formatAllowedDays, formatRs } from "@/lib/time";
import type {
  BankPromoRule,
  EvaluatedDeal,
  FulfillmentMode,
} from "@/lib/types";
import {
  AlertIcon,
  ArrowRightIcon,
  CardIcon,
  CheckIcon,
  ClockIcon,
  PlusIcon,
} from "./Icons";

interface DealCardProps {
  item: EvaluatedDeal;
  isBestPick?: boolean;
  fulfillmentFilter: FulfillmentMode;
  pinned: boolean;
  flaggedByUser: boolean;
  onTogglePin: (dealId: string) => void;
  onOpenPlaybook: (item: EvaluatedDeal, initialMode?: "pickup" | "delivery") => void;
  onAddCard: (promo: BankPromoRule) => void;
}

export function DealCard({
  item,
  isBestPick = false,
  fulfillmentFilter,
  pinned,
  flaggedByUser,
  onTogglePin,
  onOpenPlaybook,
  onAddCard,
}: DealCardProps) {
  const { deal, pickup, delivery, pickupSavingsDelta } = item;
  const active = fulfillmentFilter === "delivery" ? delivery : pickup;
  const isStale = item.freshness === "Stale" || flaggedByUser;
  const isAging = item.freshness === "Aging";

  const bestOwnedCard = pickup.bestOwnedCard ?? delivery.bestOwnedCard;
  const bestOwnedPromo = pickup.bestOwnedPromo ?? delivery.bestOwnedPromo;
  const bestUnownedPromo = pickup.bestUnownedPromo ?? delivery.bestUnownedPromo;

  const extraSavingsEstimate = bestUnownedPromo
    ? Math.min(
        bestUnownedPromo.maxCap,
        bestUnownedPromo.discountType === "percent"
          ? Math.round((pickup.menuSubtotal * bestUnownedPromo.discountValue) / 100)
          : bestUnownedPromo.discountValue,
      )
    : 0;

  const itemsSummary = deal.items
    .map((line) => line.replace("×", ""))
    .join(" · ");

  return (
    <article
      className={`overflow-hidden rounded-[16px] bg-white shadow-[var(--bb-shadow-sm)] transition hover:shadow-[var(--bb-shadow-md)] ${
        isBestPick
          ? "border-2 border-[#245746]"
          : "border border-[#cfd9d3]"
      }`}
    >
      {/* Upper 3 zones */}
      <div className="p-4 space-y-3">
        {/* Zone 1: Brand header + freshness/Best Pick badge */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {deal.logoUrl ? (
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[12px] border border-[#cfd9d3] bg-white">
                <img
                  src={deal.logoUrl}
                  alt={deal.brand}
                  width={48}
                  height={48}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] text-xs font-bold text-white"
                style={{ backgroundColor: deal.brandColor }}
                aria-hidden="true"
              >
                {deal.brandInitials}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="text-[16px] font-bold leading-snug text-[#242a28]">
                {deal.brand}
              </h2>
              <p className="text-[12px] text-[#57615c] tabular-nums">
                {deal.distanceKm} km ·{" "}
                {isStale ? deal.branch : `Verified ${item.verifiedRelativeLabel}`}
              </p>
            </div>
          </div>

          {isBestPick && !isStale ? (
            <span className="shrink-0 rounded-full bg-[#adebb3] px-2.5 py-0.5 text-[11px] font-bold text-[#00210a]">
              Best Pick
            </span>
          ) : isStale ? (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#ba1a1a40] bg-[#ffedea] px-2.5 py-0.5 text-[11px] font-bold text-[#410002]">
              <ClockIcon size={11} />
              Checked {item.verifiedRelativeLabel}
            </span>
          ) : isAging ? (
            <span className="shrink-0 rounded-full bg-[#f6ca8373] px-2.5 py-0.5 text-[11px] font-semibold text-[#422c00]">
              Aging · {item.verifiedRelativeLabel}
            </span>
          ) : null}
        </header>

        {/* Zone 2: Qty + Title + Hero unit price */}
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenPlaybook(item, fulfillmentFilter === "delivery" ? "delivery" : "pickup")}
            className="min-w-0 flex-1 text-start cursor-pointer"
          >
            <h3 className="flex items-start gap-1.5 text-[15px] font-bold leading-snug text-[#242a28]">
              <span className="mt-0.5 shrink-0 rounded-md bg-[#ecf2ef] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#245746] tabular-nums">
                {item.units}×
              </span>
              <span>{deal.title}</span>
            </h3>
            <p className="mt-1 text-[12px] text-[#57615c]">
              {itemsSummary}
            </p>
          </button>

          <div className="shrink-0 text-end tabular-nums">
            <p className="text-[18px] font-bold leading-none text-[#242a28]">
              {formatRs(active.pricePerServing)}{" "}
              <span className="text-[11px] font-medium text-[#57615c]">
                /person
              </span>
            </p>
            <div className="my-1 h-px w-full bg-[#cfd9d3]" />
            <p className="text-[11px] font-medium text-[#57615c]">
              ~{formatRs(active.approxCostPerCoreItem)}/{deal.coreItem.singularLabel}
            </p>
          </div>
        </div>

        {/* Zone 3: Eligibility chip + Compare pin button */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {bestOwnedCard ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecf2ef] px-2.5 py-1 text-[11px] font-semibold text-[#242a28]">
              <CardIcon size={13} className="shrink-0 text-[#57615c]" />
              <span>
                {bestOwnedCard.bank} {bestOwnedCard.network} {bestOwnedCard.type === "credit" ? "Credit" : bestOwnedCard.type === "debit" ? "Debit" : "Wallet"}
                {bestOwnedPromo && bestOwnedPromo.allowedDays.length < 7
                  ? ` · ${formatAllowedDays(bestOwnedPromo.allowedDays)}`
                  : ""}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#ecf2ef] px-2.5 py-1 text-[11px] font-semibold text-[#57615c]">
              No card needed
            </span>
          )}

          <button
            type="button"
            onClick={() => onTogglePin(deal.id)}
            className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold transition cursor-pointer ${
              pinned
                ? "bg-[#245746] text-white"
                : "border border-[#bfc9c3] bg-white text-[#242a28] hover:bg-[#ecf2ef]"
            }`}
            aria-pressed={pinned}
          >
            {pinned ? <CheckIcon size={13} /> : <PlusIcon size={13} />}
            <span>{pinned ? "Pinned" : "Compare"}</span>
          </button>
        </div>

        {/* Optional soft amber card-upsell nudge matching 14th Street Pizza card in Figma */}
        {!bestOwnedCard && bestUnownedPromo && extraSavingsEstimate > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#f6ca83] bg-[#f6ca8373] px-3 py-2 text-[11px] font-semibold text-[#422c00]">
            <span className="flex items-start gap-1.5 leading-snug">
              <AlertIcon size={14} className="shrink-0 mt-0.5 text-[#422c00]" />
              <span>
                Add {bestUnownedPromo.bank} card to save {formatRs(extraSavingsEstimate)} more (~
                {formatRs(Math.round(extraSavingsEstimate / Math.max(1, item.requestedServings)))}/person)
              </span>
            </span>
            <button
              type="button"
              onClick={() => onAddCard(bestUnownedPromo)}
              className="shrink-0 rounded-full bg-[#422c00] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#633f00] transition cursor-pointer"
            >
              Add
            </button>
          </div>
        )}
      </div>

      {/* Zone 4: Exact 50/50 Pickup vs Delivery Footer */}
      <footer className="grid grid-cols-2 border-t border-[#cfd9d3]">
        {/* Pickup Column */}
        <button
          type="button"
          onClick={() => onOpenPlaybook(item, "pickup")}
          className="flex items-center justify-between gap-2 border-e border-[#cfd9d3] bg-[#ecf2ef80] px-3.5 py-3 text-start hover:bg-[#adebb333] transition cursor-pointer"
        >
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold text-[#245746]">
              Pickup
            </span>
            <span className="mt-0.5 block text-[16px] font-bold leading-tight text-[#242a28] tabular-nums">
              {formatRs(pickup.netTotal)}
            </span>
            {pickupSavingsDelta > 0 ? (
              <span className="mt-1 inline-block rounded-full bg-[#adebb3] px-2 py-0.5 text-[10px] font-bold text-[#00210a] tabular-nums">
                Save {formatRs(pickupSavingsDelta)}
              </span>
            ) : (
              <span className="mt-1 inline-block text-[10px] font-medium text-[#57615c]">
                Best bill
              </span>
            )}
          </div>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#245746] text-white">
            <ArrowRightIcon size={15} />
          </span>
        </button>

        {/* Delivery Column */}
        <button
          type="button"
          onClick={() => onOpenPlaybook(item, "delivery")}
          className="flex items-center justify-between gap-2 bg-white px-3.5 py-3 text-start hover:bg-[#ecf2ef55] transition cursor-pointer"
        >
          <div className="min-w-0">
            <span className="block text-[11px] font-medium text-[#57615c]">
              Delivery · {deal.channel === "foodpanda" ? "Foodpanda" : deal.channelLabel}
            </span>
            <span className="mt-0.5 block text-[16px] font-bold leading-tight text-[#242a28] tabular-nums">
              {formatRs(delivery.netTotal)}
            </span>
            <span className="mt-1 block text-[10px] font-medium text-[#57615c] tabular-nums">
              {pickupSavingsDelta > 0
                ? `+${formatRs(pickupSavingsDelta)}`
                : "Free rider"}
            </span>
          </div>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[#242a28]">
            <ArrowRightIcon size={15} />
          </span>
        </button>
      </footer>
    </article>
  );
}
