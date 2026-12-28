"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { CompareSheet } from "@/components/CompareSheet";
import { DealCard } from "@/components/DealCard";
import { FilterDrawer } from "@/components/FilterDrawer";
import {
  ArrowRightIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
  SlidersIcon,
  XIcon,
} from "@/components/Icons";
import { MismatchModal } from "@/components/MismatchModal";
import { PlaybookSheet } from "@/components/PlaybookSheet";
import { RaccoonMascot } from "@/components/RaccoonMascot";
import { CATEGORY_CAROUSEL, CITIES } from "@/lib/constants";
import { getDealByIdSync, getDealsByCitySync } from "@/lib/deals-api";
import { evaluateAndScoreDeals, filterDeals, sortDeals } from "@/lib/pricing";
import type {
  BankPromoRule,
  CityId,
  Cuisine,
  EvaluatedDeal,
  FilterState,
  SortOption,
} from "@/lib/types";

const DEFAULT_FILTERS: FilterState = {
  search: "",
  minBudget: null,
  maxBudget: null,
  priceRangeMode: "total",
  fulfillment: "both",
  maxDistanceKm: null,
  cuisines: [],
  openNowOnly: false,
  eligibleOnly: false,
  channels: [],
};

const SORT_PILLS: Array<{ id: SortOption; label: string }> = [
  { id: "value_index", label: "Best Value" },
  { id: "lowest_total", label: "Lowest Total" },
  { id: "lowest_per_serving", label: "Lowest /Serving" },
  { id: "distance", label: "Nearest" },
  { id: "best_macros", label: "Macros" },
];

function UsersIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function MicIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}

function DealsFeedInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    hydrated,
    preferences,
    setCity,
    setServings,
    cards,
    pktNow,
    addCard,
    dismissCardBanner,
    mismatchReports,
    showToast,
  } = useApp();

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>("value_index");
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [activePlaybookMode, setActivePlaybookMode] = useState<"pickup" | "delivery">("pickup");
  const [flagItem, setFlagItem] = useState<EvaluatedDeal | null>(null);

  const activePlaybookDealId = searchParams.get("deal");
  const cityMeta = CITIES.find((c) => c.id === preferences.city) ?? CITIES[0];

  const handleAddPromoCard = (promo: BankPromoRule) => {
    const type = promo.allowedTypes.find((candidate) => candidate !== "wallet") ??
      promo.allowedTypes[0];
    const network = promo.allowedNetworks[0];
    const typeLabel =
      type === "credit" ? "Credit" : type === "debit" ? "Debit" : "Wallet";

    addCard({
      bank: promo.bank,
      type,
      network,
      tier: promo.minTier,
      nickname: `${promo.bank} ${network} ${promo.minTier} ${typeLabel}`,
    });
  };

  const evaluatedDeals = useMemo(() => {
    const raw = getDealsByCitySync(preferences.city);
    return evaluateAndScoreDeals(
      raw,
      preferences.servings,
      cards,
      preferences.pickupThresholdRs,
      pktNow,
    );
  }, [preferences.city, preferences.servings, cards, preferences.pickupThresholdRs, pktNow]);

  const visibleDeals = useMemo(() => {
    const filtered = filterDeals(evaluatedDeals, filters);
    return sortDeals(filtered, sortBy, filters.fulfillment);
  }, [evaluatedDeals, filters, sortBy]);

  useEffect(() => {
    if (!activePlaybookDealId) return;
    const found = getDealByIdSync(activePlaybookDealId);
    if (found && found.city !== preferences.city) {
      setCity(found.city);
    }
  }, [activePlaybookDealId, preferences.city, setCity]);

  const activePlaybookItem = useMemo(
    () => evaluatedDeals.find((d) => d.deal.id === activePlaybookDealId) ?? null,
    [evaluatedDeals, activePlaybookDealId],
  );

  const pinnedItems = useMemo(
    () =>
      pinnedIds
        .map((id) => evaluatedDeals.find((d) => d.deal.id === id))
        .filter((x): x is EvaluatedDeal => Boolean(x)),
    [pinnedIds, evaluatedDeals],
  );

  const flaggedSet = useMemo(
    () => new Set(mismatchReports.map((r) => r.dealId)),
    [mismatchReports],
  );

  const activeFilterCount =
    (filters.minBudget !== null || filters.maxBudget !== null ? 1 : 0) +
    (filters.fulfillment !== "both" ? 1 : 0) +
    (filters.maxDistanceKm !== null ? 1 : 0) +
    filters.channels.length +
    (filters.openNowOnly ? 1 : 0) +
    (filters.eligibleOnly ? 1 : 0);

  const toggleCategory = (cuisine: Cuisine) => {
    setFilters((prev) => {
      const exists = prev.cuisines.includes(cuisine);
      return {
        ...prev,
        cuisines: exists
          ? prev.cuisines.filter((c) => c !== cuisine)
          : [...prev.cuisines, cuisine],
      };
    });
  };

  const handleTogglePin = (dealId: string) => {
    if (!pinnedIds.includes(dealId) && pinnedIds.length >= 4) {
      showToast("Remove one to compare (max 4/4 pinned)", "bandit");
      return;
    }
    setPinnedIds((prev) =>
      prev.includes(dealId) ? prev.filter((id) => id !== dealId) : [...prev, dealId],
    );
  };

  const handleOpenPlaybook = (
    item: EvaluatedDeal,
    mode: "pickup" | "delivery" = "pickup",
  ) => {
    setActivePlaybookMode(mode);
    router.replace(`/?deal=${encodeURIComponent(item.deal.id)}`, { scroll: false });
  };

  const handleClosePlaybook = () => {
    router.replace("/", { scroll: false });
  };

  // Build selected tags list (matches Screen 1 row below categories)
  const hasAnyTag =
    filters.cuisines.length > 0 ||
    filters.maxDistanceKm !== null ||
    filters.openNowOnly ||
    filters.eligibleOnly ||
    filters.maxBudget !== null ||
    filters.fulfillment !== "both";

  return (
    <div className="mx-auto w-full max-w-[430px] md:max-w-[820px]">
      {/* 1. Compact Header Row matching Figma */}
      <header className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 bg-[#eef2f0]">
        <div className="flex items-center gap-1.5 shrink-0">
          <RaccoonMascot mood="brand" size={26} />
          <span className="text-[18px] font-bold tracking-[-0.025em] text-[#242a28]">
            BachatBite
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* City / Area pill dropdown */}
          <div className="relative flex items-center">
            <MapPinIcon
              size={13}
              className="pointer-events-none absolute start-2.5 text-[#57615c]"
            />
            <select
              value={preferences.city}
              onChange={(e) => setCity(e.target.value as CityId)}
              aria-label="Change city or area"
              className="h-9 appearance-none rounded-full border border-[#bfc9c3] bg-white ps-7 pe-6 text-[12px] font-semibold text-[#242a28] shadow-[var(--bb-shadow-sm)] focus:border-[#245746] focus:outline-none cursor-pointer"
            >
              {CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.areaLabel}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute end-2.5 text-[10px] text-[#57615c]">
              ▾
            </span>
          </div>

          {/* People serving pill stepper */}
          <div
            className="flex h-9 items-center rounded-full border border-[#bfc9c3] bg-white px-1.5 shadow-[var(--bb-shadow-sm)]"
            role="group"
            aria-label="People serving"
          >
            <button
              type="button"
              onClick={() => setServings(preferences.servings - 1)}
              disabled={preferences.servings <= 1}
              className="grid h-6 w-6 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] disabled:opacity-35 cursor-pointer"
              aria-label="Decrease people"
            >
              <MinusIcon size={13} />
            </button>
            <span className="inline-flex items-center gap-1 px-1 text-[12px] tabular-nums">
              <UsersIcon size={13} />
              <strong className="font-bold text-[#242a28]">
                {preferences.servings}
              </strong>
              <span className="text-[#57615c] font-medium">ppl</span>
            </span>
            <button
              type="button"
              onClick={() => setServings(preferences.servings + 1)}
              disabled={preferences.servings >= 10}
              className="grid h-6 w-6 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] disabled:opacity-35 cursor-pointer"
              aria-label="Increase people"
            >
              <PlusIcon size={13} />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Search + Filter Row */}
      <div className="flex items-center gap-2 px-4 pb-2.5">
        <div className="relative flex-1 min-w-0">
          <SearchIcon
            size={17}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[#57615c]"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search pizza, burgers, combos..."
            className="h-11 w-full rounded-full border border-[#bfc9c3] bg-white ps-10 pe-10 text-[13.5px] text-[#242a28] placeholder:text-[#57615c] shadow-[var(--bb-shadow-sm)] focus:border-[#245746] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => showToast("Voice search coming soon — type any brand or dish!", "neutral")}
            className="absolute end-1.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-full text-[#57615c] hover:bg-[#ecf2ef] cursor-pointer"
            aria-label="Voice search"
          >
            <MicIcon size={17} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFilterDrawerOpen(true)}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-[#bfc9c3] bg-white px-3.5 text-[13px] font-semibold text-[#242a28] shadow-[var(--bb-shadow-sm)] hover:bg-[#ecf2ef] transition cursor-pointer"
        >
          <SlidersIcon size={16} />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-[#245746]" />
              <span className="font-mono text-[12px] font-semibold text-[#245746] tabular-nums">
                {activeFilterCount}
              </span>
            </>
          )}
        </button>
      </div>

      {/* 3. Sticky Sort Pills Row */}
      <nav
        aria-label="Sort deals"
        className="sticky top-0 z-20 border-b border-[#cfd9d3] bg-[#eef2f0]/95 backdrop-blur-sm px-4 py-2"
      >
        <div className="flex items-center gap-2 overflow-x-auto bb-no-scrollbar">
          {SORT_PILLS.map((pill) => {
            const active = sortBy === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSortBy(pill.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                  active
                    ? "bg-[#245746] text-white shadow-[var(--bb-shadow-sm)]"
                    : "border border-[#cfd9d3] bg-white text-[#242a28] hover:bg-[#ecf2ef]"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Stack */}
      <div className="space-y-3 pt-3 px-4">
        {/* 4. Circular Food Categories Carousel using exact Figma photography */}
        <section aria-label="Categories" className="-mx-4 overflow-x-auto bb-no-scrollbar px-4 pt-1">
          <div className="flex items-start gap-4 w-max">
            {CATEGORY_CAROUSEL.map((cat) => {
              const selected = filters.cuisines.includes(cat.id);
              return (
                <div
                  key={cat.id}
                  className="relative flex w-14 flex-col items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`relative h-14 w-14 overflow-hidden rounded-full bg-white transition cursor-pointer ${
                      selected
                        ? "shadow-[0_0_0_2px_#eef2f0,0_0_0_4px_#245746,0_1px_2px_rgba(0,0,0,0.08)]"
                        : "border border-[#bfc9c3] shadow-[var(--bb-shadow-sm)] hover:border-[#245746]"
                    }`}
                    aria-pressed={selected}
                  >
                    <img
                      src={cat.imageUrl}
                      alt={cat.label}
                      width={56}
                      height={56}
                      className="h-full w-full object-cover"
                    />
                  </button>

                  {selected && (
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className="absolute -top-1 -start-1 grid h-5 w-5 place-items-center rounded-full border border-white bg-[#242a28] text-white shadow-sm cursor-pointer"
                      aria-label={`Remove ${cat.label}`}
                    >
                      <XIcon size={11} />
                    </button>
                  )}

                  <span
                    className={`text-[12px] leading-tight ${
                      selected
                        ? "font-semibold text-[#245746]"
                        : "font-medium text-[#242a28]"
                    }`}
                  >
                    {cat.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Selected Tags Row */}
        {hasAnyTag && (
          <section
            aria-label="Selected filters"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filters.cuisines.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggleCategory(c)}
                className="inline-flex items-center gap-1 rounded-full bg-[#245746] px-2.5 py-1 text-[12px] font-medium text-white cursor-pointer"
              >
                <span>{c}</span>
                <XIcon size={12} />
              </button>
            ))}

            {filters.maxDistanceKm !== null && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, maxDistanceKm: null })}
                className="inline-flex items-center gap-1 rounded-full border border-[#bfc9c3] bg-white px-2.5 py-1 text-[12px] font-medium text-[#242a28] cursor-pointer"
              >
                <span>Max {filters.maxDistanceKm} km</span>
                <XIcon size={12} />
              </button>
            )}

            {filters.openNowOnly && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, openNowOnly: false })}
                className="inline-flex items-center gap-1 rounded-full border border-[#bfc9c3] bg-white px-2.5 py-1 text-[12px] font-medium text-[#242a28] cursor-pointer"
              >
                <span>Open now</span>
                <XIcon size={12} />
              </button>
            )}

            {filters.eligibleOnly && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, eligibleOnly: false })}
                className="inline-flex items-center gap-1 rounded-full border border-[#bfc9c3] bg-white px-2.5 py-1 text-[12px] font-medium text-[#242a28] cursor-pointer"
              >
                <span>My cards only</span>
                <XIcon size={12} />
              </button>
            )}

            {filters.fulfillment !== "both" && (
              <button
                type="button"
                onClick={() => setFilters({ ...filters, fulfillment: "both" })}
                className="inline-flex items-center gap-1 rounded-full border border-[#bfc9c3] bg-white px-2.5 py-1 text-[12px] font-medium capitalize text-[#242a28] cursor-pointer"
              >
                <span>{filters.fulfillment}</span>
                <XIcon size={12} />
              </button>
            )}

            {filters.maxBudget !== null && (
              <button
                type="button"
                onClick={() =>
                  setFilters({ ...filters, minBudget: null, maxBudget: null })
                }
                className="inline-flex items-center gap-1 rounded-full border border-[#bfc9c3] bg-white px-2.5 py-1 text-[12px] font-medium text-[#242a28] cursor-pointer tabular-nums"
              >
                <span>≤ Rs. {filters.maxBudget.toLocaleString("en-PK")}</span>
                <XIcon size={12} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="px-2 py-1 text-[12px] font-semibold text-[#245746] hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </section>
        )}

        {/* 6. Dismissible Deal Bandit Card-Savings Banner */}
        {hydrated && cards.length === 0 && !preferences.dismissedCardBanner && (
          <section className="flex items-center gap-2.5 rounded-[16px] border border-[#bfc9c3] bg-white px-3 py-2.5 shadow-[var(--bb-shadow-sm)]">
            <RaccoonMascot mood="brand" size={40} />
            <p className="flex-1 text-[12px] leading-snug text-[#242a28]">
              <strong className="font-bold">Bandit tip:</strong> Drop your bank
              &amp; tier (no numbers) to sniff out hidden card deals.
            </p>
            <Link
              href="/cards"
              className="shrink-0 text-[12px] font-bold text-[#245746] hover:underline whitespace-nowrap"
            >
              Add →
            </Link>
            <button
              type="button"
              onClick={dismissCardBanner}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#57615c] hover:bg-[#ecf2ef] cursor-pointer"
              aria-label="Dismiss card banner"
            >
              <XIcon size={15} />
            </button>
          </section>
        )}

        {/* 7. Live Deals Feed */}
        {visibleDeals.length > 0 ? (
          <section
            aria-label="Live deals"
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
          >
            {visibleDeals.map((item, idx) => (
              <DealCard
                key={item.deal.id}
                item={item}
                isBestPick={idx === 0 && sortBy === "value_index"}
                fulfillmentFilter={filters.fulfillment}
                pinned={pinnedIds.includes(item.deal.id)}
                flaggedByUser={flaggedSet.has(item.deal.id)}
                onTogglePin={handleTogglePin}
                onOpenPlaybook={handleOpenPlaybook}
                onAddCard={handleAddPromoCard}
              />
            ))}
          </section>
        ) : (
          /* Exact Figma Empty State (Screen 8) */
          <section className="rounded-[20px] border border-[#cfd9d3] bg-white px-6 py-12 text-center shadow-[var(--bb-shadow-sm)]">
            <RaccoonMascot mood="empty" size={64} className="mx-auto" />
            <p className="mt-4 mx-auto max-w-[260px] text-[14px] font-medium leading-snug text-[#242a28]">
              No deals caught here in {cityMeta.name} — widen your radius or clear a filter.
            </p>
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="mt-4 rounded-full bg-[#245746] px-6 py-2.5 text-[13px] font-bold text-white hover:bg-[#1c4738] transition cursor-pointer"
            >
              Clear filters
            </button>
          </section>
        )}
      </div>

      {/* Floating Compare Tray matching Figma Screen 3 & Screen 8 */}
      {pinnedItems.length > 0 && (
        <div className="fixed inset-x-4 bottom-[78px] z-30 flex justify-center pointer-events-none">
          <div className="pointer-events-auto flex w-full max-w-[358px] items-center justify-between gap-2 rounded-full bg-[#242a28] px-3 py-2.5 text-white shadow-[var(--bb-shadow-lg)] bb-animate-pop">
            <button
              type="button"
              disabled={pinnedItems.length < 2}
              onClick={() => setCompareOpen(true)}
              className="flex flex-1 items-center gap-2.5 text-start disabled:cursor-default cursor-pointer"
            >
              <span className="grid h-6 min-w-[24px] place-items-center rounded-full bg-[#adebb3] px-1.5 font-mono text-[12px] font-bold text-[#00210a] tabular-nums">
                {pinnedItems.length}
              </span>
              <span className="text-[13px] font-bold truncate">
                {pinnedItems.length === 1
                  ? "1 pinned · Pick 1 more to compare"
                  : `Compare ${pinnedItems.length} deals`}
              </span>
              {pinnedItems.length >= 2 && (
                <ArrowRightIcon size={14} className="shrink-0 text-white/90" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setPinnedIds([])}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
              aria-label="Clear compare tray"
            >
              <XIcon size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Overlay Sheets */}
      <FilterDrawer
        open={filterDrawerOpen}
        filters={filters}
        servings={preferences.servings}
        onServingsChange={setServings}
        allDeals={evaluatedDeals}
        hasCards={cards.length > 0}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        onClose={() => setFilterDrawerOpen(false)}
        resultCount={visibleDeals.length}
      />

      <CompareSheet
        open={compareOpen}
        items={pinnedItems}
        onClose={() => setCompareOpen(false)}
        onRemovePin={(id) => setPinnedIds((prev) => prev.filter((x) => x !== id))}
        onClearAll={() => {
          setPinnedIds([]);
          setCompareOpen(false);
        }}
        onOpenPlaybook={handleOpenPlaybook}
      />

      <PlaybookSheet
        key={`${activePlaybookItem?.deal.id ?? "none"}-${activePlaybookMode}`}
        item={activePlaybookItem}
        initialMode={activePlaybookMode}
        pinned={activePlaybookItem ? pinnedIds.includes(activePlaybookItem.deal.id) : false}
        onTogglePin={handleTogglePin}
        onClose={handleClosePlaybook}
        onOpenFlag={(deal) => setFlagItem(deal)}
      />

      <MismatchModal item={flagItem} onClose={() => setFlagItem(null)} />
    </div>
  );
}

export default function DealsPage() {
  return (
    <Suspense
      fallback={
        /* Exact Figma Loading Skeleton State (Screen 8) */
        <div className="mx-auto max-w-[430px] px-4 pt-6 space-y-3">
          <div className="rounded-[20px] border border-[#cfd9d3] bg-white p-4 space-y-3 shadow-[var(--bb-shadow-sm)]">
            <div className="flex items-center gap-2.5">
              <RaccoonMascot mood="detective" size={28} />
              <p className="text-[13px] font-semibold text-[#245746]">
                Sniffing out hidden delivery fees...
              </p>
            </div>
            <div className="flex items-center gap-3 bb-skeleton">
              <div className="h-12 w-12 rounded-[12px] bg-[#e2e8e4]" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 rounded-full bg-[#e2e8e4]" />
                <div className="h-3 w-1/2 rounded-full bg-[#e2e8e4]" />
              </div>
            </div>
            <div className="h-12 w-full rounded-xl bg-[#ecf2ef] bb-skeleton" />
          </div>
        </div>
      }
    >
      <DealsFeedInner />
    </Suspense>
  );
}
