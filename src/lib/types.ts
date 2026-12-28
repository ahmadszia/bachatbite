export type CityId =
  | "lahore"
  | "karachi"
  | "islamabad"
  | "rawalpindi"
  | "faisalabad";

export type FulfillmentMode = "both" | "pickup" | "delivery";
export type Channel = "foodpanda" | "direct_app" | "counter";
export type Cuisine =
  | "Pizza"
  | "Burgers"
  | "Desi"
  | "Chinese"
  | "Biryani"
  | "Chicken";

export type SortOption =
  | "value_index"
  | "lowest_total"
  | "lowest_per_serving"
  | "distance"
  | "best_macros";

export type CardType = "debit" | "credit" | "wallet";
export type CardNetwork =
  | "Visa"
  | "Mastercard"
  | "UnionPay"
  | "PayPak"
  | "Wallet";

export type CardTier =
  | "Standard"
  | "Classic"
  | "Gold"
  | "Platinum"
  | "Titanium"
  | "Signature"
  | "Infinite"
  | "World";

export interface SavedCard {
  id: string;
  bank: string;
  type: CardType;
  network: CardNetwork;
  tier: CardTier;
  nickname: string;
  enabled: boolean;
  addedAt: string;
}

export interface BankPromoRule {
  id: string;
  bank: string;
  allowedTypes: CardType[];
  allowedNetworks: CardNetwork[];
  minTier: CardTier;
  /** 0 = Sunday ... 6 = Saturday evaluated in Asia/PKT */
  allowedDays: number[];
  discountType: "percent" | "flat";
  discountValue: number;
  maxCap: number;
  minSpend: number;
  fulfillments: Array<"pickup" | "delivery">;
  /** Optional cautionary note if dine-in variant exists with higher % */
  dineInCatch?: string;
  finePrint: string;
}

export interface PromoCodeRule {
  code: string;
  label: string;
  discountType: "percent" | "flat";
  discountValue: number;
  maxCap: number;
  minSpend: number;
  allowedDays?: number[];
  fulfillments: Array<"pickup" | "delivery">;
  finePrint: string;
}

export interface DealPricingConfig {
  baseInStorePrice: number;
  /** Online aggregator or app markup % over in-store counter price */
  onlineMarkupPct: number;
  /** Does the markup apply to pickup orders placed in this channel too? */
  markupAppliesToPickup: boolean;
  packagingFee: number;
  serviceFee: number;
  serviceFeeDeliveryOnly: boolean;
  smallOrderThreshold: number;
  smallOrderFee: number;
  deliveryFee: number;
  /** Provincial sales tax when paying digitally (card/wallet) */
  digitalTaxPct: number;
  /** Provincial sales tax when paying cash (higher in PK provinces!) */
  cashTaxPct: number;
  taxAuthority: string;
}

export interface DealMacros {
  calories: number | null;
  proteinG: number | null;
  source: "published" | "estimated" | "missing";
  note?: string;
}

export interface Deal {
  id: string;
  city: CityId;
  brand: string;
  brandInitials: string;
  brandColor: string;
  logoUrl?: string;
  branch: string;
  address: string;
  distanceKm: number;
  etaMinutes?: number;
  cuisine: Cuisine;
  title: string;
  description: string;
  channel: Channel;
  channelLabel: string;
  servesCount: number;
  maxUnitsPerOrder: number;
  openHours: {
    openHourPKT: number;
    closeHourPKT: number; // May be > 24 for post-midnight e.g. 26 = 2:00 AM
    label: string;
  };
  coreItem: {
    singularLabel: string;
    countPerUnit: number;
    /** Weight assigned to main core items (0.65 - 1.0); rest goes to extras */
    coreWeightRatio: number;
    explanation: string;
  };
  items: string[];
  extras: string[];
  pricing: DealPricingConfig;
  promo: PromoCodeRule | null;
  bankPromos: BankPromoRule[];
  macros: DealMacros;
  /** Hours ago this deal was last verified in PKT (converted relative to runtime) */
  hoursAgoVerified: number;
  hiddenFeeWarnings: string[];
  checkoutTip: string;
  sourceLabel: string;
}

export type FreshnessStatus = "Fresh" | "Aging" | "Stale";

export interface FulfillmentBreakdown {
  mode: "pickup" | "delivery";
  units: number;
  baseSubtotal: number;
  markupAmount: number;
  menuSubtotal: number;
  promoDiscount: number;
  promoAppliedLabel: string | null;
  promoRejectedReason: string | null;
  cardDiscount: number;
  bestOwnedCard: SavedCard | null;
  bestOwnedPromo: BankPromoRule | null;
  bestUnownedPromo: BankPromoRule | null;
  cardRejectedReason: string | null;
  packagingFee: number;
  serviceFee: number;
  smallOrderFee: number;
  deliveryFee: number;
  taxableAmount: number;
  digitalTax: number;
  cashTax: number;
  cashTaxPenalty: number;
  /** Final net payable bill assuming optimal digital payment (or cash if lower/no digital benefit) */
  netTotal: number;
  /** Total if paying cash without digital card benefit */
  cashEquivalentTotal: number;
  /** Total before discounts (markup + all fees + tax) */
  undiscountedTotal: number;
  totalSavings: number;
  pricePerServing: number;
  approxCostPerCoreItem: number;
  coreItemTotalCount: number;
}

export interface EvaluatedDeal {
  deal: Deal;
  units: number;
  servingsCovered: number;
  requestedServings: number;
  pickup: FulfillmentBreakdown;
  delivery: FulfillmentBreakdown;
  /** Positive means pickup is cheaper than delivery by this many Rs. */
  pickupSavingsDelta: number;
  meetsPickupThreshold: boolean;
  isEligibleWithOwnedCard: boolean;
  isEligibleWithPromo: boolean;
  isOpenNow: boolean;
  freshness: FreshnessStatus;
  verifiedAtISO: string;
  verifiedRelativeLabel: string;
  verifiedPKTLabel: string;
  valueIndex: number;
  proteinPer100Rs: number | null;
  caloriesPer100Rs: number | null;
  bestPricePerServing: number;
  bestMode: "pickup" | "delivery";
}

export interface FilterState {
  search: string;
  minBudget: number | null;
  maxBudget: number | null;
  priceRangeMode: "total" | "per_serving";
  fulfillment: FulfillmentMode;
  maxDistanceKm: number | null;
  cuisines: Cuisine[];
  openNowOnly: boolean;
  eligibleOnly: boolean;
  channels: Channel[];
}

export interface SavedPlaybook {
  id: string;
  dealId: string;
  title: string;
  brand: string;
  brandInitials: string;
  brandColor: string;
  logoUrl?: string;
  city: CityId;
  branch: string;
  address: string;
  channelLabel: string;
  mode: "pickup" | "delivery";
  servings: number;
  units: number;
  netTotal: number;
  pricePerServing: number;
  pickupSavingsDelta: number;
  totalSavings: number;
  cashTaxPenaltySaved: number;
  promoCode: string | null;
  promoLabel: string | null;
  winningCardLabel: string | null;
  winningCardFinePrint: string | null;
  items: string[];
  extras: string[];
  hiddenFeeWarnings: string[];
  checkoutTip: string;
  savedAtISO: string;
  savedAtPKTLabel: string;
  used: boolean;
  usedAtISO?: string;
}

export type MismatchReason =
  | "Price higher than shown"
  | "Promo code failed / expired"
  | "Card discount rejected"
  | "Hidden fee changed"
  | "Branch closed / unavailable";

export interface MismatchReport {
  id: string;
  dealId: string;
  dealTitle: string;
  brand: string;
  reason: MismatchReason;
  note: string;
  reportedAtISO: string;
  reportedAtPKTLabel: string;
}

export interface UserPreferences {
  city: CityId;
  servings: number;
  pickupThresholdRs: number;
  dismissedCardBanner: boolean;
  lastBackupISO: string | null;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAtISO: string;
  app: "BachatBite";
  preferences: UserPreferences;
  cards: SavedCard[];
  playbooks: SavedPlaybook[];
  mismatchReports: MismatchReport[];
}
