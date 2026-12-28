"use client";

import React, { useRef, useState } from "react";
import { CITIES } from "@/lib/constants";
import type { CityId } from "@/lib/types";
import { useApp } from "./AppProvider";
import {
  CheckIcon,
  DownloadIcon,
  ShieldIcon,
  UploadIcon,
  XIcon,
} from "./Icons";

export function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    preferences,
    setCity,
    setServings,
    exportBackupJSON,
    importBackupJSON,
    resetAllData,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!settingsOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJSON(text);
    setImportFeedback({ ok: res.ok, text: res.message });
    e.target.value = "";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242a2866] backdrop-blur-[1px] sm:items-center sm:p-4 bb-animate-fade"
      onClick={() => setSettingsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Settings and Data"
    >
      <div
        className="w-full max-w-[390px] sm:max-w-[420px] max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white shadow-[var(--bb-shadow-lg)] bb-animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-[#bfc9c3]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#cfd9d3] px-5 py-3.5">
          <h2 className="text-[18px] font-bold tracking-tight text-[#242a28]">
            Settings &amp; Data
          </h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] transition cursor-pointer"
            aria-label="Close settings"
          >
            <XIcon size={18} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* DEFAULTS grouped card matching Figma Screen 7 */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#57615c]">
              Defaults
            </h3>
            <div className="overflow-hidden rounded-2xl border border-[#cfd9d3] bg-[#ecf2ef]">
              <div className="flex items-center justify-between gap-3 border-b border-[#cfd9d3] px-4 py-3">
                <span className="text-sm font-medium text-[#242a28]">
                  Default City / Area
                </span>
                <select
                  value={preferences.city}
                  onChange={(e) => setCity(e.target.value as CityId)}
                  aria-label="Default City / Area"
                  className="bg-transparent text-end text-sm font-bold text-[#245746] focus:outline-none cursor-pointer"
                >
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.areaLabel}, {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm font-medium text-[#242a28]">
                  Default Servings
                </span>
                <select
                  value={preferences.servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  aria-label="Default Servings"
                  className="bg-transparent text-end text-sm font-bold text-[#242a28] focus:outline-none cursor-pointer tabular-nums"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "person" : "people"}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* LOCAL WALLET & PLAYBOOKS */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#57615c]">
              Local Wallet &amp; Playbooks
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={exportBackupJSON}
                className="flex items-center justify-center gap-2 rounded-full border border-[#bfc9c3] bg-white px-4 py-2.5 text-sm font-semibold text-[#242a28] hover:bg-[#ecf2ef] transition cursor-pointer"
              >
                <DownloadIcon size={16} />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-full border border-[#bfc9c3] bg-white px-4 py-2.5 text-sm font-semibold text-[#242a28] hover:bg-[#ecf2ef] transition cursor-pointer"
              >
                <UploadIcon size={16} />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {importFeedback && (
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                  importFeedback.ok
                    ? "bg-[#adebb34d] text-[#00210a]"
                    : "bg-[#ffedea] text-[#410002]"
                }`}
              >
                {importFeedback.ok && <CheckIcon size={14} />}
                <span>{importFeedback.text}</span>
              </div>
            )}
          </section>

          {/* Mint Privacy Callout */}
          <section className="rounded-2xl border border-[#adebb3] bg-[#adebb34d] p-4 space-y-1">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#00210a]">
              <ShieldIcon size={16} className="text-[#245746]" />
              Zero card numbers stored
            </p>
            <p className="text-xs leading-relaxed text-[#00210a]/85">
              Your card bank/tier preferences and Saved Playbooks live 100% locally on your device. Deal feeds refresh in Asia/PKT.
            </p>
          </section>

          {/* Action Buttons matching Figma bottom */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                showToast("Sniffing out latest PKT deals... Feed is fresh!", "emerald");
                setSettingsOpen(false);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#ecf2ef] px-4 py-3 text-sm font-semibold text-[#242a28] hover:bg-[#e2e8e4] transition cursor-pointer"
            >
              <span aria-hidden="true">↻</span>
              Refresh Pakistan Deal Feed
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full rounded-full bg-[#ffedea] px-4 py-3 text-sm font-bold text-[#410002] hover:opacity-90 transition cursor-pointer"
              >
                Clear all local data
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#ba1a1a40] bg-[#ffedea] p-3">
                <span className="text-xs font-bold text-[#410002]">
                  Wipe all cards &amp; playbooks?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#242a28] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                      setConfirmReset(false);
                      setSettingsOpen(false);
                    }}
                    className="rounded-full bg-[#410002] px-3 py-1 text-xs font-bold text-white cursor-pointer"
                  >
                    Wipe
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
