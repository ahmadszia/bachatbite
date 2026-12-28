"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  buildBackupPayload,
  clearAllLocalData,
  DEFAULT_PREFERENCES,
  loadCards,
  loadMismatchReports,
  loadPlaybooks,
  loadPreferences,
  parseBackupPayload,
  saveCards,
  saveMismatchReports,
  savePlaybooks,
  savePreferences,
} from "@/lib/storage";
import { formatPKTTimestamp, getPKTNow, type PKTNow } from "@/lib/time";
import type {
  CityId,
  MismatchReason,
  MismatchReport,
  SavedCard,
  SavedPlaybook,
  UserPreferences,
} from "@/lib/types";

interface ToastMessage {
  id: number;
  text: string;
  tone?: "emerald" | "bandit" | "neutral";
}

interface AppContextValue {
  hydrated: boolean;
  pktNow: PKTNow;
  isOffline: boolean;
  preferences: UserPreferences;
  cards: SavedCard[];
  playbooks: SavedPlaybook[];
  mismatchReports: MismatchReport[];
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  setCity: (city: CityId) => void;
  setServings: (servings: number) => void;
  setPickupThreshold: (amount: number) => void;
  dismissCardBanner: () => void;
  addCard: (card: Omit<SavedCard, "id" | "addedAt" | "enabled">) => void;
  toggleCardEnabled: (id: string) => void;
  removeCard: (id: string) => void;
  savePlaybook: (playbook: Omit<SavedPlaybook, "id" | "savedAtISO" | "savedAtPKTLabel" | "used">) => SavedPlaybook;
  togglePlaybookUsed: (id: string) => void;
  removePlaybook: (id: string) => void;
  submitMismatchReport: (input: {
    dealId: string;
    dealTitle: string;
    brand: string;
    reason: MismatchReason;
    note: string;
  }) => void;
  removeMismatchReport: (id: string) => void;
  exportBackupJSON: () => void;
  importBackupJSON: (rawText: string) => { ok: boolean; message: string };
  resetAllData: () => void;
  showToast: (text: string, tone?: ToastMessage["tone"]) => void;
  toast: ToastMessage | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [playbooks, setPlaybooks] = useState<SavedPlaybook[]>([]);
  const [mismatchReports, setMismatchReports] = useState<MismatchReport[]>([]);
  const [pktNow, setPktNow] = useState<PKTNow>(() => getPKTNow());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (text: string, tone: ToastMessage["tone"] = "emerald") => {
      const id = Date.now();
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 2800);
    },
    [],
  );

  // Hydrate client localStorage + register offline service worker
  useEffect(() => {
    const hydrateTimer = window.setTimeout(() => {
      setPreferences(loadPreferences());
      setCards(loadCards());
      setPlaybooks(loadPlaybooks());
      setMismatchReports(loadMismatchReports());
      setPktNow(getPKTNow());
      setIsOffline(!navigator.onLine);
      setHydrated(true);
    }, 0);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const clockTimer = window.setInterval(() => {
      setPktNow(getPKTNow());
    }, 30_000);

    if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in dev environments
      });
    }

    return () => {
      window.clearTimeout(hydrateTimer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.clearInterval(clockTimer);
    };
  }, []);

  const updatePreferences = useCallback(
    (updater: (prev: UserPreferences) => UserPreferences) => {
      setPreferences((prev) => {
        const next = updater(prev);
        savePreferences(next);
        return next;
      });
    },
    [],
  );

  const setCity = useCallback(
    (city: CityId) => {
      updatePreferences((p) => ({ ...p, city }));
    },
    [updatePreferences],
  );

  const setServings = useCallback(
    (servings: number) => {
      const clamped = Math.max(1, Math.min(10, Math.round(servings)));
      updatePreferences((p) => ({ ...p, servings: clamped }));
    },
    [updatePreferences],
  );

  const setPickupThreshold = useCallback(
    (amount: number) => {
      const clamped = Math.max(50, Math.min(1000, Math.round(amount)));
      updatePreferences((p) => ({ ...p, pickupThresholdRs: clamped }));
    },
    [updatePreferences],
  );

  const dismissCardBanner = useCallback(() => {
    updatePreferences((p) => ({ ...p, dismissedCardBanner: true }));
  }, [updatePreferences]);

  const addCard = useCallback(
    (input: Omit<SavedCard, "id" | "addedAt" | "enabled">) => {
      const newCard: SavedCard = {
        ...input,
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        enabled: true,
        addedAt: new Date().toISOString(),
      };
      setCards((prev) => {
        const next = [newCard, ...prev];
        saveCards(next);
        return next;
      });
      showToast(`Added ${newCard.bank} ${newCard.tier} locally — zero card numbers stored.`);
    },
    [showToast],
  );

  const toggleCardEnabled = useCallback((id: string) => {
    setCards((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c));
      saveCards(next);
      return next;
    });
  }, []);

  const removeCard = useCallback(
    (id: string) => {
      setCards((prev) => {
        const next = prev.filter((c) => c.id !== id);
        saveCards(next);
        return next;
      });
      showToast("Card removed from this device.", "neutral");
    },
    [showToast],
  );

  const savePlaybook = useCallback(
    (
      input: Omit<SavedPlaybook, "id" | "savedAtISO" | "savedAtPKTLabel" | "used">,
    ): SavedPlaybook => {
      const nowISO = new Date().toISOString();
      const created: SavedPlaybook = {
        ...input,
        id: `pb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        savedAtISO: nowISO,
        savedAtPKTLabel: formatPKTTimestamp(nowISO),
        used: false,
      };
      setPlaybooks((prev) => {
        // Avoid duplicating exact same deal + mode + servings if not used
        const filtered = prev.filter(
          (p) => !(p.dealId === input.dealId && p.mode === input.mode && !p.used),
        );
        const next = [created, ...filtered];
        savePlaybooks(next);
        return next;
      });
      showToast(`Saved Playbook! Ready offline for ${created.brand}.`, "bandit");
      return created;
    },
    [showToast],
  );

  const togglePlaybookUsed = useCallback(
    (id: string) => {
      setPlaybooks((prev) => {
        const next = prev.map((p) => {
          if (p.id !== id) return p;
          const nextUsed = !p.used;
          if (nextUsed) {
            showToast(`Boom! Logged Rs. ${Math.round(p.totalSavings).toLocaleString("en-PK")} bachat.`, "emerald");
          }
          return {
            ...p,
            used: nextUsed,
            usedAtISO: nextUsed ? new Date().toISOString() : undefined,
          };
        });
        savePlaybooks(next);
        return next;
      });
    },
    [showToast],
  );

  const removePlaybook = useCallback(
    (id: string) => {
      setPlaybooks((prev) => {
        const next = prev.filter((p) => p.id !== id);
        savePlaybooks(next);
        return next;
      });
      showToast("Playbook deleted.", "neutral");
    },
    [showToast],
  );

  const submitMismatchReport = useCallback(
    (input: {
      dealId: string;
      dealTitle: string;
      brand: string;
      reason: MismatchReason;
      note: string;
    }) => {
      const nowISO = new Date().toISOString();
      const report: MismatchReport = {
        id: `rep-${Date.now()}`,
        ...input,
        reportedAtISO: nowISO,
        reportedAtPKTLabel: formatPKTTimestamp(nowISO),
      };
      setMismatchReports((prev) => {
        const next = [report, ...prev];
        saveMismatchReports(next);
        return next;
      });
      showToast("Raccoon flagged it! Saved to your local mismatch log.", "bandit");
    },
    [showToast],
  );

  const removeMismatchReport = useCallback((id: string) => {
    setMismatchReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveMismatchReports(next);
      return next;
    });
  }, []);

  const exportBackupJSON = useCallback(() => {
    const payload = buildBackupPayload({
      preferences,
      cards,
      playbooks,
      mismatchReports,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bachatbite-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    updatePreferences((p) => ({ ...p, lastBackupISO: payload.exportedAtISO }));
    showToast("Exported local backup JSON!", "emerald");
  }, [cards, mismatchReports, playbooks, preferences, showToast, updatePreferences]);

  const importBackupJSON = useCallback(
    (rawText: string) => {
      const result = parseBackupPayload(rawText);
      if (!result.ok) {
        return { ok: false, message: result.error };
      }
      setPreferences(result.payload.preferences);
      setCards(result.payload.cards);
      setPlaybooks(result.payload.playbooks);
      setMismatchReports(result.payload.mismatchReports);
      savePreferences(result.payload.preferences);
      saveCards(result.payload.cards);
      savePlaybooks(result.payload.playbooks);
      saveMismatchReports(result.payload.mismatchReports);
      showToast(
        `Restored ${result.payload.cards.length} cards & ${result.payload.playbooks.length} playbooks.`,
        "emerald",
      );
      return {
        ok: true,
        message: `Restored ${result.payload.cards.length} cards and ${result.payload.playbooks.length} saved playbooks.`,
      };
    },
    [showToast],
  );

  const resetAllData = useCallback(() => {
    clearAllLocalData();
    setPreferences(DEFAULT_PREFERENCES);
    setCards([]);
    setPlaybooks([]);
    setMismatchReports([]);
    showToast("Local device data wiped clean.", "neutral");
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      pktNow,
      isOffline,
      preferences,
      cards,
      playbooks,
      mismatchReports,
      settingsOpen,
      setSettingsOpen,
      setCity,
      setServings,
      setPickupThreshold,
      dismissCardBanner,
      addCard,
      toggleCardEnabled,
      removeCard,
      savePlaybook,
      togglePlaybookUsed,
      removePlaybook,
      submitMismatchReport,
      removeMismatchReport,
      exportBackupJSON,
      importBackupJSON,
      resetAllData,
      showToast,
      toast,
    }),
    [
      hydrated,
      pktNow,
      isOffline,
      preferences,
      cards,
      playbooks,
      mismatchReports,
      settingsOpen,
      setCity,
      setServings,
      setPickupThreshold,
      dismissCardBanner,
      addCard,
      toggleCardEnabled,
      removeCard,
      savePlaybook,
      togglePlaybookUsed,
      removePlaybook,
      submitMismatchReport,
      removeMismatchReport,
      exportBackupJSON,
      importBackupJSON,
      resetAllData,
      showToast,
      toast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
