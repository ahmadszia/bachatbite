import type { CardTier, CityId, Cuisine, Channel, MismatchReason } from "./types";

export const CITIES: Array<{
  id: CityId;
  name: string;
  areaLabel: string;
  province: string;
  taxLabel: string;
}> = [
  {
    id: "lahore",
    name: "Lahore",
    areaLabel: "Johar Town",
    province: "Punjab",
    taxLabel: "PRA",
  },
  {
    id: "karachi",
    name: "Karachi",
    areaLabel: "Clifton",
    province: "Sindh",
    taxLabel: "SRB",
  },
  {
    id: "islamabad",
    name: "Islamabad",
    areaLabel: "F-7 Markaz",
    province: "ICT",
    taxLabel: "ICT",
  },
  {
    id: "rawalpindi",
    name: "Rawalpindi",
    areaLabel: "Saddar",
    province: "Punjab",
    taxLabel: "PRA",
  },
  {
    id: "faisalabad",
    name: "Faisalabad",
    areaLabel: "D-Ground",
    province: "Punjab",
    taxLabel: "PRA",
  },
];

export const CATEGORY_CAROUSEL: Array<{
  id: Cuisine;
  label: string;
  imageUrl: string;
}> = [
  { id: "Pizza", label: "Pizza", imageUrl: "/assets/figma/cat-pizza.png" },
  { id: "Burgers", label: "Burgers", imageUrl: "/assets/figma/cat-burgers.png" },
  { id: "Desi", label: "Desi", imageUrl: "/assets/figma/cat-desi.png" },
  { id: "Chinese", label: "Chinese", imageUrl: "/assets/figma/cat-chinese.png" },
  { id: "Biryani", label: "Biryani", imageUrl: "/assets/figma/cat-biryani.png" },
];

export const PAKISTAN_BANKS = [
  "HBL",
  "Meezan Bank",
  "Bank Alfalah",
  "UBL",
  "MCB",
  "Standard Chartered PK",
  "HabibMetro",
  "Faysal Bank",
  "Askari Bank",
  "Allied Bank",
  "JS Bank",
  "Bank of Punjab",
  "Silkbank",
];

export const PAKISTAN_WALLETS = ["JazzCash", "Easypaisa", "SadaPay", "NayaPay"];

export const QUICK_ADD_ISSUERS: Array<{ name: string; kind: "bank" | "wallet" }> = [
  { name: "HBL", kind: "bank" },
  { name: "Meezan Bank", kind: "bank" },
  { name: "Bank Alfalah", kind: "bank" },
  { name: "UBL", kind: "bank" },
  { name: "MCB", kind: "bank" },
  { name: "JazzCash", kind: "wallet" },
  { name: "Easypaisa", kind: "wallet" },
  { name: "SadaPay", kind: "wallet" },
];

export const CARD_TIERS: CardTier[] = [
  "Standard",
  "Classic",
  "Gold",
  "Platinum",
  "Titanium",
  "Signature",
  "Infinite",
  "World",
];

export const CARD_TIER_RANK: Record<CardTier, number> = {
  Standard: 0,
  Classic: 1,
  Gold: 2,
  Platinum: 3,
  Titanium: 4,
  Signature: 5,
  World: 6,
  Infinite: 7,
};

export const CUISINES: Cuisine[] = [
  "Pizza",
  "Burgers",
  "Desi",
  "Chinese",
  "Biryani",
  "Chicken",
];

export const CHANNELS: Array<{ id: Channel; label: string }> = [
  { id: "direct_app", label: "Direct App" },
  { id: "counter", label: "Counter Pickup" },
  { id: "foodpanda", label: "Foodpanda" },
];

export const MISMATCH_REASONS: MismatchReason[] = [
  "Price higher than shown",
  "Promo code failed / expired",
  "Card discount rejected",
  "Hidden fee changed",
  "Branch closed / unavailable",
];

export const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_NAMES_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
