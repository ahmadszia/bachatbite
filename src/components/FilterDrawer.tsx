"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { formatRs } from "@/lib/time";
import type { EvaluatedDeal, FilterState, FulfillmentMode } from "@/lib/types";
import { XIcon } from "./Icons";

interface FilterDrawerProps {
  open: boolean;
  filters: FilterState;
  servings: number;
  onServingsChange: (next: number) => void;
  allDeals: EvaluatedDeal[];
  hasCards: boolean;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onClose: () => void;
  resultCount: number;
}

const SLIDER_MIN = 200;
const SLIDER_MAX = 6000;
const SLIDER_STEP = 100;
const BAR_WEIGHTS = [0.22, 0.42, 0.65, 0.85, 0.98, 0.82, 0.62, 0.44, 0.28, 0.16];

export function FilterDrawer({
  open,
  filters,
  servings,
  onServingsChange,
  allDeals,
  hasCards,
  onChange,
  onReset,
  onClose,
  resultCount,
}: FilterDrawerProps) {
  const effectiveMax = useMemo(() => {
    if (allDeals.length === 0) return SLIDER_MAX;
    const vals = allDeals.map((d) =>
      filters.priceRangeMode === "per_serving"
        ? d.bestPricePerServing
        : Math.min(d.pickup.netTotal, d.delivery.netTotal),
    );
    const highest = Math.max(...vals);
    return Math.max(
      filters.priceRangeMode === "per_serving" ? 1500 : 3500,
      Math.ceil(highest / 500) * 500,
    );
  }, [allDeals, filters.priceRangeMode]);

  const effectiveMin = filters.priceRangeMode === "per_serving" ? 100 : SLIDER_MIN;
  const currentMin = filters.minBudget ?? effectiveMin;
  const currentMax = filters.maxBudget ?? effectiveMax;

  if (!open) return null;

  const span = Math.max(100, effectiveMax - effectiveMin);
  const leftPct = Math.max(0, Math.min(100, ((currentMin - effectiveMin) / span) * 100));
  const rightPct = Math.max(0, Math.min(100, ((currentMax - effectiveMin) / span) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242a2866] backdrop-blur-[1px] sm:items-center sm:p-4 bb-animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
    >
      <div
        className="w-full max-w-[390px] sm:max-w-[430px] max-h-[92vh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white shadow-[var(--bb-shadow-lg)] bb-animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-[#bfc9c3]" />
        </div>

        {/* Header matching Screen 2 */}
        <div className="flex items-center justify-between border-b border-[#cfd9d3] px-5 py-3">
          <button
            type="button"
            onClick={onReset}
            className="text-[13px] font-semibold text-[#245746] hover:underline cursor-pointer"
          >
            Clear all
          </button>
          <h2 className="text-[16px] font-bold text-[#242a28]">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] cursor-pointer"
            aria-label="Close filters"
          >
            <XIcon size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Deals for (Servings) */}
          <section className="space-y-2.5">
            <h3 className="text-[13px] font-bold text-[#242a28]">
              Deals for (Servings)
            </h3>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const active = num === 7 ? servings >= 7 : servings === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => onServingsChange(num)}
                    className={`h-10 rounded-full text-[13px] font-bold tabular-nums transition cursor-pointer ${
                      active
                        ? "bg-[#245746] text-white"
                        : "bg-[#ecf2ef] text-[#242a28] hover:bg-[#e2e8e4]"
                    }`}
                  >
                    {num === 7 ? "7+" : num}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Price range (PKR) with histogram */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-bold text-[#242a28]">
                Price range (PKR)
              </h3>
              <div className="inline-flex rounded-full bg-[#ecf2ef] p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...filters,
                      priceRangeMode: "total",
                      minBudget: null,
                      maxBudget: null,
                    })
                  }
                  className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                    filters.priceRangeMode === "total"
                      ? "bg-white text-[#242a28] shadow-xs"
                      : "text-[#57615c]"
                  }`}
                >
                  Total bill
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...filters,
                      priceRangeMode: "per_serving",
                      minBudget: null,
                      maxBudget: null,
                    })
                  }
                  className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                    filters.priceRangeMode === "per_serving"
                      ? "bg-white text-[#242a28] shadow-xs"
                      : "text-[#57615c]"
                  }`}
                >
                  Per serving
                </button>
              </div>
            </div>

            {/* Histogram + dual range */}
            <div className="pt-1">
              <div className="flex h-12 items-end justify-between gap-1.5 px-1">
                {BAR_WEIGHTS.map((w, i) => {
                  const barPct = ((i + 0.5) / BAR_WEIGHTS.length) * 100;
                  const inRange = barPct >= leftPct && barPct <= rightPct;
                  return (
                    <span
                      key={i}
                      className="flex-1 rounded-t-sm transition-colors"
                      style={{
                        height: `${Math.round(w * 100)}%`,
                        backgroundColor: inRange ? "#245746" : "#e2e8e4",
                        opacity: inRange ? 0.55 + w * 0.45 : 1,
                      }}
                    />
                  );
                })}
              </div>

              <div className="relative h-6 flex items-center">
                <div className="absolute inset-x-0 h-1.5 rounded-full bg-[#e2e8e4]" />
                <div
                  className="absolute h-1.5 rounded-full bg-[#245746]"
                  style={{
                    insetInlineStart: `${leftPct}%`,
                    insetInlineEnd: `${100 - rightPct}%`,
                  }}
                />
                <input
                  type="range"
                  min={effectiveMin}
                  max={effectiveMax}
                  step={filters.priceRangeMode === "per_serving" ? 50 : SLIDER_STEP}
                  value={currentMin}
                  onChange={(e) => {
                    const next = Math.min(Number(e.target.value), currentMax - 100);
                    onChange({
                      ...filters,
                      minBudget: next <= effectiveMin ? null : next,
                    });
                  }}
                  aria-label="Minimum price"
                  className="bb-range-thumb absolute inset-x-0 w-full h-6 z-20"
                />
                <input
                  type="range"
                  min={effectiveMin}
                  max={effectiveMax}
                  step={filters.priceRangeMode === "per_serving" ? 50 : SLIDER_STEP}
                  value={currentMax}
                  onChange={(e) => {
                    const next = Math.max(Number(e.target.value), currentMin + 100);
                    onChange({
                      ...filters,
                      maxBudget: next >= effectiveMax ? null : next,
                    });
                  }}
                  aria-label="Maximum price"
                  className="bb-range-thumb absolute inset-x-0 w-full h-6 z-20"
                />
              </div>

              <div className="mt-2 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#cfd9d3] bg-[#ecf2ef] px-3 py-2">
                  <span className="block text-[10px] font-medium text-[#57615c]">
                    Min
                  </span>
                  <span className="block text-[14px] font-bold text-[#242a28] tabular-nums">
                    {formatRs(currentMin)}
                  </span>
                </div>
                <div className="rounded-xl border border-[#cfd9d3] bg-[#ecf2ef] px-3 py-2">
                  <span className="block text-[10px] font-medium text-[#57615c]">
                    Max
                  </span>
                  <span className="block text-[14px] font-bold text-[#242a28] tabular-nums">
                    {formatRs(currentMax)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Fulfillment */}
          <section className="space-y-2">
            <h3 className="text-[13px] font-bold text-[#242a28]">Fulfillment</h3>
            <div className="grid grid-cols-3 rounded-full bg-[#ecf2ef] p-1">
              {(
                [
                  { id: "both", label: "Both" },
                  { id: "pickup", label: "Pickup" },
                  { id: "delivery", label: "Delivery" },
                ] as Array<{ id: FulfillmentMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...filters, fulfillment: opt.id })}
                  className={`rounded-full py-2 text-[12.5px] font-semibold transition cursor-pointer ${
                    filters.fulfillment === opt.id
                      ? "bg-white text-[#242a28] shadow-xs"
                      : "text-[#57615c]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Max distance */}
          <section className="space-y-2">
            <h3 className="text-[13px] font-bold text-[#242a28]">Max distance</h3>
            <div className="flex flex-wrap gap-2">
              {[1, 3, 5, 10, null].map((km) => {
                const active = filters.maxDistanceKm === km;
                return (
                  <button
                    key={String(km)}
                    type="button"
                    onClick={() => onChange({ ...filters, maxDistanceKm: km })}
                    className={`rounded-full px-4 py-1.5 text-[12.5px] font-semibold tabular-nums transition cursor-pointer ${
                      active
                        ? "bg-[#245746] text-white"
                        : "bg-[#ecf2ef] text-[#242a28] hover:bg-[#e2e8e4]"
                    }`}
                  >
                    {km === null ? "Any" : `${km} km`}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Availability & Cards toggles */}
          <section className="space-y-3">
            <h3 className="text-[13px] font-bold text-[#242a28]">
              Availability &amp; Cards
            </h3>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-medium text-[#242a28]">
                  Open now
                </p>
                <p className="text-[11px] text-[#57615c]">
                  Evaluated in Asia/PKT
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={filters.openNowOnly}
                onClick={() =>
                  onChange({ ...filters, openNowOnly: !filters.openNowOnly })
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${
                  filters.openNowOnly ? "bg-[#245746]" : "bg-[#e2e8e4]"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                    filters.openNowOnly ? "start-6" : "start-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-medium text-[#242a28]">
                  Eligible with my cards only
                </p>
                {!hasCards && (
                  <Link
                    href="/cards"
                    onClick={onClose}
                    className="text-[11px] font-semibold text-[#245746] hover:underline"
                  >
                    Add cards first →
                  </Link>
                )}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={filters.eligibleOnly}
                onClick={() =>
                  onChange({ ...filters, eligibleOnly: !filters.eligibleOnly })
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${
                  filters.eligibleOnly ? "bg-[#245746]" : "bg-[#e2e8e4]"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                    filters.eligibleOnly ? "start-6" : "start-1"
                  }`}
                />
              </button>
            </div>
          </section>
        </div>

        {/* Sticky bottom CTA matching Screen 2 */}
        <div className="border-t border-[#cfd9d3] bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full bg-[#245746] py-3.5 text-[14px] font-bold text-white hover:bg-[#1c4738] transition cursor-pointer tabular-nums"
          >
            Show {resultCount} {resultCount === 1 ? "deal" : "deals"}
          </button>
        </div>
      </div>
    </div>
  );
}
