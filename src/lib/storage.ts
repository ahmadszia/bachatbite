import type {
  BackupPayload,
  MismatchReport,
  SavedCard,
  SavedPlaybook,
  UserPreferences,
} from "./types";

const KEYS = {
  preferences: "bachatbite.v1.preferences",
  cards: "bachatbite.v1.cards",
  playbooks: "bachatbite.v1.playbooks",
  reports: "bachatbite.v1.reports",
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  city: "lahore",
  servings: 4,
  pickupThresholdRs: 130,
  dismissedCardBanner: false,
  lastBackupISO: null,
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJSON<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota full or disabled; ignore gracefully
  }
}

export function loadPreferences(): UserPreferences {
  const stored = readJSON<Partial<UserPreferences>>(KEYS.preferences, {});
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
  };
}

export function savePreferences(prefs: UserPreferences): void {
  writeJSON(KEYS.preferences, prefs);
}

export function loadCards(): SavedCard[] {
  const cards = readJSON<SavedCard[]>(KEYS.cards, []);
  return Array.isArray(cards) ? cards : [];
}

export function saveCards(cards: SavedCard[]): void {
  writeJSON(KEYS.cards, cards);
}

export function loadPlaybooks(): SavedPlaybook[] {
  const playbooks = readJSON<SavedPlaybook[]>(KEYS.playbooks, []);
  return Array.isArray(playbooks) ? playbooks : [];
}

export function savePlaybooks(playbooks: SavedPlaybook[]): void {
  writeJSON(KEYS.playbooks, playbooks);
}

export function loadMismatchReports(): MismatchReport[] {
  const reports = readJSON<MismatchReport[]>(KEYS.reports, []);
  return Array.isArray(reports) ? reports : [];
}

export function saveMismatchReports(reports: MismatchReport[]): void {
  writeJSON(KEYS.reports, reports);
}

export function buildBackupPayload(data: {
  preferences: UserPreferences;
  cards: SavedCard[];
  playbooks: SavedPlaybook[];
  mismatchReports: MismatchReport[];
}): BackupPayload {
  return {
    schemaVersion: 1,
    exportedAtISO: new Date().toISOString(),
    app: "BachatBite",
    preferences: data.preferences,
    cards: data.cards,
    playbooks: data.playbooks,
    mismatchReports: data.mismatchReports,
  };
}

export function parseBackupPayload(rawText: string): {
  ok: true;
  payload: BackupPayload;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
    if (!parsed || parsed.app !== "BachatBite" || parsed.schemaVersion !== 1) {
      return {
        ok: false,
        error: "That file doesn't look like a BachatBite v1 backup JSON.",
      };
    }
    if (!Array.isArray(parsed.cards) || !Array.isArray(parsed.playbooks)) {
      return {
        ok: false,
        error: "Backup file is missing cards or playbooks arrays.",
      };
    }
    return {
      ok: true,
      payload: {
        schemaVersion: 1,
        exportedAtISO: parsed.exportedAtISO ?? new Date().toISOString(),
        app: "BachatBite",
        preferences: {
          ...DEFAULT_PREFERENCES,
          ...(parsed.preferences ?? {}),
        },
        cards: parsed.cards,
        playbooks: parsed.playbooks,
        mismatchReports: Array.isArray(parsed.mismatchReports)
          ? parsed.mismatchReports
          : [],
      },
    };
  } catch {
    return { ok: false, error: "Could not read JSON. Check the file and try again." };
  }
}

export function clearAllLocalData(): void {
  if (!canUseStorage()) return;
  Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
}
