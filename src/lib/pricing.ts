import { CARD_TIER_RANK, DAY_NAMES_SHORT } from "./constants";
import { getFreshnessInfo, isBranchOpenNow, type PKTNow } from "./time";
import type {
  BankPromoRule,
  Deal,
  EvaluatedDeal,
  FilterState,
  FulfillmentBreakdown,
  SavedCard,
  SortOption,
} from "./types";

function computeDiscountAmount(
  subtotal: number,
  discountType: "percent" | "flat",
  discountValue: number,
  maxCap: number,
): number {
  const raw =
    discountType === "percent" ? (subtotal * discountValue) / 100 : discountValue;
  return Math.min(raw, maxCap, subtotal);
}

function cardMatchesRule(
  card: SavedCard,
  rule: BankPromoRule,
  subtotal: number,
  mode: "pickup" | "delivery",
  pktDay: number,
): { ok: boolean; reason?: string } {
  if (!card.enabled) return { ok: false, reason: "Card paused in My Cards" };
  if (card.bank !== rule.bank) return { ok: false, reason: `Requires ${rule.bank}` };
  if (!rule.fulfillments.includes(mode)) {
    return {
      ok: false,
      reason: mode === "delivery" ? "Pickup only rule" : "Delivery only rule",
    };
  }
  if (!rule.allowedDays.includes(pktDay)) {
    const daysLabel = rule.allowedDays.map((d) => DAY_NAMES_SHORT[d]).join("/");
    return {
      ok: false,
      reason: `Valid ${daysLabel} only (today is ${DAY_NAMES_SHORT[pktDay]} PKT)`,
    };
  }
  if (!rule.allowedTypes.includes(card.type)) {
    return {
      ok: false,
      reason: rule.allowedTypes.includes("credit")
        ? "Credit-only (debit excluded)"
        : `${rule.allowedTypes.join("/")} only`,
    };
  }
  if (!rule.allowedNetworks.includes(card.network)) {
    return {
      ok: false,
      reason: `Requires ${rule.allowedNetworks.join("/")}`,
    };
  }
  if (CARD_TIER_RANK[card.tier] < CARD_TIER_RANK[rule.minTier]) {
    return {
      ok: false,
      reason: `Needs ${rule.minTier}+ tier (you have ${card.tier})`,
    };
  }
  if (subtotal < rule.minSpend) {
    return {
      ok: false,
      reason: `Min spend Rs. ${rule.minSpend.toLocaleString("en-PK")}`,
    };
  }
  return { ok: true };
}

function computeFulfillmentBreakdown(
  deal: Deal,
  units: number,
  requestedServings: number,
  mode: "pickup" | "delivery",
  cards: SavedCard[],
  pktNow: PKTNow,
): FulfillmentBreakdown {
  const { pricing } = deal;
  const baseSubtotal = pricing.baseInStorePrice * units;
  const applyMarkup = mode === "delivery" || pricing.markupAppliesToPickup;
  const markupAmount = applyMarkup
    ? Math.round((baseSubtotal * pricing.onlineMarkupPct) / 100)
    : 0;
  const menuSubtotal = baseSubtotal + markupAmount;

  // Promo code evaluation
  let promoDiscount = 0;
  let promoAppliedLabel: string | null = null;
  let promoRejectedReason: string | null = null;

  if (deal.promo) {
    const p = deal.promo;
    if (!p.fulfillments.includes(mode)) {
      promoRejectedReason = `${p.code} is ${p.fulfillments.join("/")} only`;
    } else if (p.allowedDays && !p.allowedDays.includes(pktNow.dayOfWeek)) {
      promoRejectedReason = `${p.code} invalid today (${pktNow.dayShort} PKT)`;
    } else if (menuSubtotal < p.minSpend) {
      promoRejectedReason = `${p.code} needs Rs. ${p.minSpend.toLocaleString("en-PK")}+`;
    } else {
      promoDiscount = Math.round(
        computeDiscountAmount(menuSubtotal, p.discountType, p.discountValue, p.maxCap),
      );
      promoAppliedLabel = p.label;
    }
  }

  // Bank promo evaluation across owned cards AND best unowned rule
  let bestOwnedCard: SavedCard | null = null;
  let bestOwnedPromo: BankPromoRule | null = null;
  let bestOwnedDiscount = 0;
  let bestUnownedPromo: BankPromoRule | null = null;
  let bestUnownedDiscount = 0;
  let firstCatchReason: string | null = null;

  for (const rule of deal.bankPromos) {
    // Check hypothetical unowned potential (ignoring card ownership, respecting day/mode/spend)
    if (
      rule.fulfillments.includes(mode) &&
      rule.allowedDays.includes(pktNow.dayOfWeek) &&
      menuSubtotal >= rule.minSpend
    ) {
      const potential = Math.round(
        computeDiscountAmount(menuSubtotal, rule.discountType, rule.discountValue, rule.maxCap),
      );
      if (potential > bestUnownedDiscount) {
        bestUnownedDiscount = potential;
        bestUnownedPromo = rule;
      }
    }

    // Check against user's locally saved cards
    for (const card of cards) {
      const check = cardMatchesRule(card, rule, menuSubtotal, mode, pktNow.dayOfWeek);
      if (check.ok) {
        const amt = Math.round(
          computeDiscountAmount(menuSubtotal, rule.discountType, rule.discountValue, rule.maxCap),
        );
        if (amt > bestOwnedDiscount) {
          bestOwnedDiscount = amt;
          bestOwnedCard = card;
          bestOwnedPromo = rule;
        }
      } else if (card.bank === rule.bank && card.enabled && !firstCatchReason) {
        firstCatchReason = check.reason ?? null;
      }
    }

    if (!firstCatchReason && !rule.fulfillments.includes(mode)) {
      firstCatchReason = `${rule.bank} promo is ${rule.fulfillments.join("/")} only`;
    } else if (!firstCatchReason && !rule.allowedDays.includes(pktNow.dayOfWeek)) {
      firstCatchReason = `${rule.bank} promo excludes ${pktNow.dayShort} (PKT)`;
    } else if (!firstCatchReason && rule.allowedTypes.length === 1 && rule.allowedTypes[0] === "credit") {
      firstCatchReason = `${rule.bank} promo is credit-only`;
    }
  }

  // Non-stacking rule: apply the single highest eligible discount (owned card vs promo code)
  let effectivePromoDiscount = promoDiscount;
  let effectiveCardDiscount = bestOwnedDiscount;
  let effectivePromoLabel = promoAppliedLabel;

  if (effectivePromoDiscount > 0 && effectiveCardDiscount > 0) {
    if (effectiveCardDiscount >= effectivePromoDiscount) {
      effectivePromoDiscount = 0;
      effectivePromoLabel = `${deal.promo?.code} skipped (bank card saves more)`;
    } else {
      effectiveCardDiscount = 0;
      bestOwnedCard = null;
      bestOwnedPromo = null;
    }
  }

  const packagingFee = pricing.packagingFee * units;
  const serviceFee =
    mode === "delivery" || !pricing.serviceFeeDeliveryOnly ? pricing.serviceFee : 0;
  const smallOrderFee =
    mode === "delivery" &&
    pricing.smallOrderThreshold > 0 &&
    menuSubtotal < pricing.smallOrderThreshold
      ? pricing.smallOrderFee
      : 0;
  const deliveryFee = mode === "delivery" ? pricing.deliveryFee : 0;

  const discountedMenuSubtotal = Math.max(
    0,
    menuSubtotal - effectivePromoDiscount - effectiveCardDiscount,
  );
  const taxableAmount = discountedMenuSubtotal;
  const digitalTax = Math.round((taxableAmount * pricing.digitalTaxPct) / 100);
  const cashTaxBase = Math.max(0, menuSubtotal - effectivePromoDiscount);
  const cashTax = Math.round((cashTaxBase * pricing.cashTaxPct) / 100);

  const nonTaxFees = packagingFee + serviceFee + smallOrderFee + deliveryFee;
  const netTotal = Math.round(discountedMenuSubtotal + digitalTax + nonTaxFees);
  const cashEquivalentTotal = Math.round(cashTaxBase + cashTax + nonTaxFees);
  const undiscountedTotal = Math.round(
    menuSubtotal + Math.round((menuSubtotal * pricing.cashTaxPct) / 100) + nonTaxFees,
  );

  const cashTaxPenalty = Math.max(0, cashEquivalentTotal - netTotal);
  const totalSavings = Math.max(0, undiscountedTotal - netTotal);

  const effectiveServings = Math.max(1, requestedServings);
  const pricePerServing = Math.round(netTotal / effectiveServings);

  const coreItemTotalCount = deal.coreItem.countPerUnit * units;
  const approxCostPerCoreItem = Math.round(
    (netTotal * deal.coreItem.coreWeightRatio) / Math.max(1, coreItemTotalCount),
  );

  return {
    mode,
    units,
    baseSubtotal,
    markupAmount,
    menuSubtotal,
    promoDiscount: effectivePromoDiscount,
    promoAppliedLabel: effectivePromoLabel,
    promoRejectedReason,
    cardDiscount: effectiveCardDiscount,
    bestOwnedCard,
    bestOwnedPromo,
    bestUnownedPromo: bestOwnedPromo ? null : bestUnownedPromo,
    cardRejectedReason: bestOwnedPromo ? null : firstCatchReason,
    packagingFee,
    serviceFee,
    smallOrderFee,
    deliveryFee,
    taxableAmount,
    digitalTax,
    cashTax,
    cashTaxPenalty,
    netTotal,
    cashEquivalentTotal,
    undiscountedTotal,
    totalSavings,
    pricePerServing,
    approxCostPerCoreItem,
    coreItemTotalCount,
  };
}

export function evaluateDeal(
  deal: Deal,
  requestedServings: number,
  cards: SavedCard[],
  pickupThresholdRs: number,
  pktNow: PKTNow,
): EvaluatedDeal {
  // Compute optimal units to feed requestedServings (always at least 1, capped at maxUnitsPerOrder)
  const rawUnits = Math.ceil(requestedServings / Math.max(1, deal.servesCount));
  const units = Math.max(1, Math.min(deal.maxUnitsPerOrder, rawUnits));
  const servingsCovered = units * deal.servesCount;

  const pickup = computeFulfillmentBreakdown(
    deal,
    units,
    requestedServings,
    "pickup",
    cards,
    pktNow,
  );
  const delivery = computeFulfillmentBreakdown(
    deal,
    units,
    requestedServings,
    "delivery",
    cards,
    pktNow,
  );

  const pickupSavingsDelta = delivery.netTotal - pickup.netTotal;
  const meetsPickupThreshold = pickupSavingsDelta >= pickupThresholdRs;
  const isEligibleWithOwnedCard = Boolean(
    pickup.bestOwnedCard || delivery.bestOwnedCard,
  );
  const isEligibleWithPromo = pickup.promoDiscount > 0 || delivery.promoDiscount > 0;
  const isOpenNow = isBranchOpenNow(
    deal.openHours.openHourPKT,
    deal.openHours.closeHourPKT,
    pktNow,
  );
  const freshnessInfo = getFreshnessInfo(deal.hoursAgoVerified, pktNow.date);

  const bestMode: "pickup" | "delivery" =
    pickup.netTotal <= delivery.netTotal ? "pickup" : "delivery";
  const bestBreakdown = bestMode === "pickup" ? pickup : delivery;
  const bestPricePerServing = bestBreakdown.pricePerServing;

  const proteinPer100Rs =
    deal.macros.proteinG !== null
      ? Number((((deal.macros.proteinG * units) / Math.max(1, bestBreakdown.netTotal)) * 100).toFixed(1))
      : null;

  const caloriesPer100Rs =
    deal.macros.calories !== null
      ? Math.round(((deal.macros.calories * units) / Math.max(1, bestBreakdown.netTotal)) * 100)
      : null;

  return {
    deal,
    units,
    servingsCovered,
    requestedServings,
    pickup,
    delivery,
    pickupSavingsDelta,
    meetsPickupThreshold,
    isEligibleWithOwnedCard,
    isEligibleWithPromo,
    isOpenNow,
    freshness: freshnessInfo.status,
    verifiedAtISO: freshnessInfo.verifiedAtISO,
    verifiedRelativeLabel: freshnessInfo.relativeLabel,
    verifiedPKTLabel: freshnessInfo.pktLabel,
    valueIndex: 0, // Populated in batch scoring relative to city median
    proteinPer100Rs,
    caloriesPer100Rs,
    bestPricePerServing,
    bestMode,
  };
}

export function evaluateAndScoreDeals(
  deals: Deal[],
  requestedServings: number,
  cards: SavedCard[],
  pickupThresholdRs: number,
  pktNow: PKTNow,
): EvaluatedDeal[] {
  const evaluated = deals.map((deal) =>
    evaluateDeal(deal, requestedServings, cards, pickupThresholdRs, pktNow),
  );
  if (evaluated.length === 0) return [];

  const prices = evaluated.map((e) => e.bestPricePerServing).sort((a, b) => a - b);
  const medianPrice = prices[Math.floor(prices.length / 2)] || 500;

  return evaluated.map((item) => {
    // Price efficiency (up to 48 pts)
    const priceRatio = medianPrice / Math.max(100, item.bestPricePerServing);
    const priceScore = Math.max(8, Math.min(48, Math.round(priceRatio * 34)));

    // Card / Promo unlock & hidden-fee hygiene (up to 22 pts)
    const feePenalty =
      item.deal.pricing.onlineMarkupPct >= 20 ? -8 : item.deal.pricing.onlineMarkupPct > 0 ? -3 : 4;
    const discountBoost = item.isEligibleWithOwnedCard
      ? 14
      : item.isEligibleWithPromo
        ? 8
        : 0;
    const coverageBoost = item.servingsCovered >= item.requestedServings ? 8 : -10;

    // Freshness & distance (up to 18 pts)
    const freshnessScore =
      item.freshness === "Fresh" ? 10 : item.freshness === "Aging" ? 4 : -6;
    const distanceScore = Math.max(0, Math.round(8 - item.deal.distanceKm * 1.1));

    // Pickup savings delta bonus (up to 8 pts)
    const deltaScore = item.meetsPickupThreshold ? 8 : Math.max(0, Math.round(item.pickupSavingsDelta / 60));

    const valueIndex = Math.max(
      18,
      Math.min(
        99,
        priceScore + feePenalty + discountBoost + coverageBoost + freshnessScore + distanceScore + deltaScore,
      ),
    );

    return {
      ...item,
      valueIndex,
    };
  });
}

export function filterDeals(
  items: EvaluatedDeal[],
  filters: FilterState,
): EvaluatedDeal[] {
  const query = filters.search.trim().toLowerCase();

  return items.filter((item) => {
    const modePrice =
      filters.fulfillment === "pickup"
        ? item.pickup.netTotal
        : filters.fulfillment === "delivery"
          ? item.delivery.netTotal
          : Math.min(item.pickup.netTotal, item.delivery.netTotal);

    const modePerServing =
      filters.fulfillment === "pickup"
        ? item.pickup.pricePerServing
        : filters.fulfillment === "delivery"
          ? item.delivery.pricePerServing
          : item.bestPricePerServing;

    const rangeMetric =
      filters.priceRangeMode === "per_serving" ? modePerServing : modePrice;

    if (query) {
      const hay = [
        item.deal.brand,
        item.deal.title,
        item.deal.cuisine,
        item.deal.branch,
        item.deal.channelLabel,
        item.deal.promo?.code ?? "",
        ...item.deal.items,
        ...item.deal.bankPromos.map((b) => b.bank),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }

    if (filters.minBudget !== null && rangeMetric < filters.minBudget) {
      return false;
    }
    if (filters.maxBudget !== null && rangeMetric > filters.maxBudget) {
      return false;
    }
    if (
      filters.maxDistanceKm !== null &&
      item.deal.distanceKm > filters.maxDistanceKm
    ) {
      return false;
    }
    if (
      filters.cuisines.length > 0 &&
      !filters.cuisines.includes(item.deal.cuisine)
    ) {
      return false;
    }
    if (filters.openNowOnly && !item.isOpenNow) {
      return false;
    }
    if (
      filters.eligibleOnly &&
      !(item.isEligibleWithOwnedCard || item.isEligibleWithPromo)
    ) {
      return false;
    }
    if (
      filters.channels.length > 0 &&
      !filters.channels.includes(item.deal.channel)
    ) {
      return false;
    }
    return true;
  });
}

export function sortDeals(
  items: EvaluatedDeal[],
  sort: SortOption,
  fulfillment: FilterState["fulfillment"],
): EvaluatedDeal[] {
  const copy = [...items];
  const priceFor = (e: EvaluatedDeal) =>
    fulfillment === "pickup"
      ? e.pickup.netTotal
      : fulfillment === "delivery"
        ? e.delivery.netTotal
        : Math.min(e.pickup.netTotal, e.delivery.netTotal);

  const perServingFor = (e: EvaluatedDeal) =>
    fulfillment === "pickup"
      ? e.pickup.pricePerServing
      : fulfillment === "delivery"
        ? e.delivery.pricePerServing
        : e.bestPricePerServing;

  copy.sort((a, b) => {
    switch (sort) {
      case "lowest_total":
        return priceFor(a) - priceFor(b);
      case "lowest_per_serving":
        return perServingFor(a) - perServingFor(b);
      case "distance":
        return a.deal.distanceKm - b.deal.distanceKm;
      case "best_macros": {
        const aP = a.proteinPer100Rs ?? -1;
        const bP = b.proteinPer100Rs ?? -1;
        if (bP !== aP) return bP - aP;
        return b.valueIndex - a.valueIndex;
      }
      case "value_index":
      default:
        return b.valueIndex - a.valueIndex;
    }
  });
  return copy;
}

export function countDealsUnlockedByCard(
  deals: Deal[],
  card: SavedCard,
  pktNow: PKTNow,
): number {
  let count = 0;
  for (const deal of deals) {
    const matched = deal.bankPromos.some((rule) => {
      const checkPickup = cardMatchesRule(
        card,
        rule,
        deal.pricing.baseInStorePrice,
        "pickup",
        pktNow.dayOfWeek,
      );
      const checkDelivery = cardMatchesRule(
        card,
        rule,
        deal.pricing.baseInStorePrice,
        "delivery",
        pktNow.dayOfWeek,
      );
      return checkPickup.ok || checkDelivery.ok;
    });
    if (matched) count += 1;
  }
  return count;
}
