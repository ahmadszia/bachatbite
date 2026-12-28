"use client";

import React, { useState } from "react";
import { formatAllowedDays, formatRs } from "@/lib/time";
import type { EvaluatedDeal } from "@/lib/types";
import { XIcon } from "./Icons";

interface CompareSheetProps {
  open: boolean;
  items: EvaluatedDeal[];
  onClose: () => void;
  onRemovePin: (dealId: string) => void;
  onClearAll: () => void;
  onOpenPlaybook: (item: EvaluatedDeal, mode: "pickup" | "delivery") => void;
}

export function CompareSheet({
  open,
  items,
  onClose,
  onRemovePin,
  onOpenPlaybook,
}: CompareSheetProps) {
  const [mode, setMode] = useState<"pickup" | "delivery">("pickup");

  if (!open) return null;

  const getBreakdown = (item: EvaluatedDeal) =>
    mode === "pickup" ? item.pickup : item.delivery;

  const lowestTotal =
    items.length > 0 ? Math.min(...items.map((i) => getBreakdown(i).netTotal)) : 0;
  const lowestPerServing =
    items.length > 0
      ? Math.min(...items.map((i) => getBreakdown(i).pricePerServing))
      : 0;
  const lowestCoreCost =
    items.length > 0
      ? Math.min(...items.map((i) => getBreakdown(i).approxCostPerCoreItem))
      : 0;
  const shortestDist =
    items.length > 0 ? Math.min(...items.map((i) => i.deal.distanceKm)) : 0;
  const bestProtein =
    items.length > 0
      ? Math.max(
          ...items.map((i) =>
            i.deal.macros.proteinG !== null
              ? Math.round((i.deal.macros.proteinG * i.units) / Math.max(1, i.requestedServings))
              : -1,
          ),
        )
      : -1;
  const bestValue =
    items.length > 0 ? Math.max(...items.map((i) => i.valueIndex)) : 0;

  const winner =
    items.find((i) => getBreakdown(i).netTotal === lowestTotal) ?? items[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242a2866] backdrop-blur-[1px] sm:items-center sm:p-4 bb-animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Compare deals"
    >
      <div
        className="w-full max-w-[430px] sm:max-w-[680px] max-h-[90vh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white shadow-[var(--bb-shadow-lg)] bb-animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-[#bfc9c3]" />
        </div>

        <div className="flex items-center justify-between px-5 py-3">
          <h2 className="text-[19px] font-bold tracking-tight text-[#242a28]">
            Compare {items.length} deals
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] cursor-pointer"
            aria-label="Close compare sheet"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Pickup / Delivery segmented toggle matching Screen 3 */}
        <div className="px-5 pb-3">
          <div className="grid grid-cols-2 rounded-full bg-[#ecf2ef] p-1">
            <button
              type="button"
              onClick={() => setMode("pickup")}
              className={`rounded-full py-2 text-[13px] font-bold transition cursor-pointer ${
                mode === "pickup"
                  ? "bg-[#245746] text-white"
                  : "text-[#57615c]"
              }`}
            >
              Pickup
            </button>
            <button
              type="button"
              onClick={() => setMode("delivery")}
              className={`rounded-full py-2 text-[13px] font-bold transition cursor-pointer ${
                mode === "delivery"
                  ? "bg-[#245746] text-white"
                  : "text-[#57615c]"
              }`}
            >
              Delivery
            </button>
          </div>
        </div>

        {/* Comparison Table with Mint Winning Cells */}
        <div className="flex-1 overflow-auto border-t border-[#cfd9d3]">
          <table className="w-full border-collapse text-start">
            <thead>
              <tr className="border-b border-[#cfd9d3]">
                <th className="w-[110px] p-3 text-start text-[11px] font-semibold text-[#57615c] align-top">
                  Metric ({items[0]?.requestedServings ?? 4} servings)
                </th>
                {items.map((item) => {
                  const isWinner = getBreakdown(item).netTotal === lowestTotal;
                  return (
                    <th
                      key={item.deal.id}
                      className={`min-w-[138px] border-s border-[#cfd9d3] p-3 text-start align-top ${
                        isWinner ? "bg-[#adebb326]" : "bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[13px] font-bold text-[#242a28]">
                          {item.deal.brand}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemovePin(item.deal.id)}
                          className="text-[#57615c] hover:text-[#410002] cursor-pointer"
                          aria-label={`Remove ${item.deal.brand}`}
                        >
                          <XIcon size={13} />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-[#57615c] truncate">
                        {item.units}× {item.deal.title}
                      </p>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cfd9d3] text-[12.5px] tabular-nums">
              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  Net Total
                </td>
                {items.map((item) => {
                  const b = getBreakdown(item);
                  const win = b.netTotal === lowestTotal;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 text-[15px] font-bold ${
                        win ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      {formatRs(b.netTotal)}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  /Serving
                </td>
                {items.map((item) => {
                  const b = getBreakdown(item);
                  const win = b.pricePerServing === lowestPerServing;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 font-bold ${
                        win ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      {formatRs(b.pricePerServing)}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  ~Main Item
                </td>
                {items.map((item) => {
                  const b = getBreakdown(item);
                  const win = b.approxCostPerCoreItem === lowestCoreCost;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 font-semibold ${
                        win ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      ~{formatRs(b.approxCostPerCoreItem)}/{item.deal.coreItem.singularLabel}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  Value
                </td>
                {items.map((item) => {
                  const win = item.valueIndex === bestValue;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 font-bold ${
                        win ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      {win ? "Best Pick" : item.valueIndex >= 70 ? "Strong" : "Fair"}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  Distance / ETA
                </td>
                {items.map((item) => {
                  const win = item.deal.distanceKm === shortestDist;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 font-semibold ${
                        win ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      {item.deal.distanceKm} km · {item.deal.etaMinutes ?? 20}m
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  Est. Macros
                </td>
                {items.map((item) => {
                  const p =
                    item.deal.macros.proteinG !== null
                      ? Math.round(
                          (item.deal.macros.proteinG * item.units) /
                            Math.max(1, item.requestedServings),
                        )
                      : null;
                  const win = p !== null && p === bestProtein && bestProtein > 0;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 font-semibold ${
                        win ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      {p !== null ? (
                        `~${p}g protein`
                      ) : (
                        <span className="italic text-[#57615c] font-normal">
                          Not published
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  Freshness
                </td>
                {items.map((item) => (
                  <td
                    key={item.deal.id}
                    className="border-s border-[#cfd9d3] p-3 font-medium text-[#242a28]"
                  >
                    Verified {item.verifiedRelativeLabel}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 text-[11.5px] font-medium text-[#57615c]">
                  Eligibility
                </td>
                {items.map((item) => {
                  const b = getBreakdown(item);
                  const noCard = !b.bestOwnedCard;
                  return (
                    <td
                      key={item.deal.id}
                      className={`border-s border-[#cfd9d3] p-3 text-[11.5px] font-semibold ${
                        noCard ? "bg-[#adebb359] text-[#00210a]" : "text-[#242a28]"
                      }`}
                    >
                      {b.bestOwnedCard
                        ? `${b.bestOwnedCard.bank} ${b.bestOwnedCard.network}${
                            b.bestOwnedPromo && b.bestOwnedPromo.allowedDays.length < 7
                              ? ` · ${formatAllowedDays(b.bestOwnedPromo.allowedDays)}`
                              : ""
                          }`
                        : "No card needed"}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Sticky Winner CTA */}
        {winner && (
          <div className="border-t border-[#cfd9d3] bg-white px-5 py-3.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPlaybook(winner, mode);
              }}
              className="w-full rounded-full bg-[#245746] py-3.5 text-[14px] font-bold text-white hover:bg-[#1c4738] transition cursor-pointer tabular-nums"
            >
              Steal Winner ({winner.deal.brand} · {formatRs(getBreakdown(winner).netTotal)}) →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
