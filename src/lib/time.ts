import { DAY_NAMES_SHORT } from "./constants";
import type { FreshnessStatus } from "./types";

const PKT_TZ = "Asia/Karachi";

export interface PKTNow {
  date: Date;
  dayOfWeek: number; // 0=Sun..6=Sat
  dayShort: string;
  hour: number;
  minute: number;
  decimalHour: number;
  formattedTime: string;
  formattedDateTime: string;
}

const dayMap: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getPKTNow(reference: Date = new Date()): PKTNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PKT_TZ,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(reference);

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  let hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const dayOfWeek = dayMap[weekday] ?? 1;

  const formattedTime = new Intl.DateTimeFormat("en-PK", {
    timeZone: PKT_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(reference);

  const formattedDateTime = `${DAY_NAMES_SHORT[dayOfWeek]} • ${formattedTime} PKT`;

  return {
    date: reference,
    dayOfWeek,
    dayShort: DAY_NAMES_SHORT[dayOfWeek],
    hour,
    minute,
    decimalHour: hour + minute / 60,
    formattedTime,
    formattedDateTime,
  };
}

export function formatPKTTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown PKT";
  const parts = new Intl.DateTimeFormat("en-PK", {
    timeZone: PKT_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
  return `${parts} PKT`;
}

export function getFreshnessInfo(
  hoursAgoVerified: number,
  now: Date = new Date(),
): {
  status: FreshnessStatus;
  verifiedAtISO: string;
  relativeLabel: string;
  pktLabel: string;
} {
  const verifiedDate = new Date(now.getTime() - hoursAgoVerified * 3600 * 1000);
  const verifiedAtISO = verifiedDate.toISOString();

  let status: FreshnessStatus = "Fresh";
  if (hoursAgoVerified > 72) status = "Stale";
  else if (hoursAgoVerified >= 24) status = "Aging";

  let relativeLabel: string;
  if (hoursAgoVerified < 1) {
    const mins = Math.max(5, Math.round(hoursAgoVerified * 60));
    relativeLabel = `${mins}m ago`;
  } else if (hoursAgoVerified < 24) {
    relativeLabel = `${Math.round(hoursAgoVerified)}h ago`;
  } else {
    const days = Math.floor(hoursAgoVerified / 24);
    relativeLabel = days === 1 ? "1d ago" : `${days}d ago`;
  }

  return {
    status,
    verifiedAtISO,
    relativeLabel,
    pktLabel: formatPKTTimestamp(verifiedAtISO),
  };
}

export function isBranchOpenNow(
  openHourPKT: number,
  closeHourPKT: number,
  pktNow: PKTNow,
): boolean {
  const current = pktNow.decimalHour;
  if (closeHourPKT <= 24) {
    return current >= openHourPKT && current < closeHourPKT;
  }
  // Post-midnight close, e.g. open 12, close 26 (2:00 AM next day)
  const wrappedClose = closeHourPKT - 24;
  return current >= openHourPKT || current < wrappedClose;
}

export function formatAllowedDays(days: number[]): string {
  if (days.length === 7) return "Every day";
  if (days.length === 5 && !days.includes(0) && !days.includes(6)) {
    return "Mon–Fri";
  }
  if (days.length === 2 && days.includes(0) && days.includes(6)) {
    return "Weekends";
  }
  return days.map((d) => DAY_NAMES_SHORT[d]).join(", ");
}

export function formatRs(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}
