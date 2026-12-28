"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import {
  CopyIcon,
  FlagIcon,
  SettingsIcon,
  TrashIcon,
} from "@/components/Icons";
import { RaccoonMascot } from "@/components/RaccoonMascot";
import { formatRs } from "@/lib/time";

type TabKey = "active" | "bookmarks" | "redeemed";

export default function PlaybooksPage() {
  const {
    playbooks,
    mismatchReports,
    togglePlaybookUsed,
    removePlaybook,
    removeMismatchReport,
    submitMismatchReport,
    setSettingsOpen,
    showToast,
    hydrated,
  } = useApp();

  const [tab, setTab] = useState<TabKey>("active");

  const activeList = useMemo(
    () => playbooks.filter((p) => !p.used),
    [playbooks],
  );
  const redeemedList = useMemo(
    () => playbooks.filter((p) => p.used),
    [playbooks],
  );

  const totalSaved = useMemo(
    () => redeemedList.reduce((sum, p) => sum + p.totalSavings, 0),
    [redeemedList],
  );

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Copied ${code}!`, "emerald");
    } catch {
      showToast(`Code: ${code}`, "neutral");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[430px] md:max-w-[760px] px-4 pt-3 space-y-4">
      {/* Header matching Screen 6 */}
      <header className="flex items-center justify-between py-1">
        <h1 className="text-[24px] font-bold tracking-tight text-[#242a28]">
          Saved
        </h1>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-full text-[#242a28] hover:bg-white transition cursor-pointer"
          aria-label="Open settings and backup"
        >
          <SettingsIcon size={20} />
        </button>
      </header>

      {/* Bandit Stash Summary Card matching Screen 6 */}
      <section className="flex items-center justify-between gap-3 rounded-[20px] border border-[#cfd9d3] bg-white p-4 shadow-[var(--bb-shadow-sm)]">
        <div className="flex items-center gap-3 min-w-0">
          <RaccoonMascot mood="celebrate" size={50} />
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium text-[#57615c]">
              Bandit stash saved locally
            </p>
            <p className="text-[22px] font-bold leading-tight text-[#245746] tabular-nums">
              {hydrated ? `${formatRs(totalSaved)} Saved` : "Rs. 0 Saved"}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-[#ffaaea] px-3 py-1 text-[11.5px] font-bold text-[#390034] tabular-nums">
          {hydrated ? redeemedList.length : 0}{" "}
          {redeemedList.length === 1 ? "steal" : "steals"}
        </span>
      </section>

      {/* 3-Way Segmented Control: Active | Bookmarks | Redeemed */}
      <div className="grid grid-cols-3 rounded-full bg-[#ecf2ef] p-1">
        {(
          [
            { id: "active", label: "Active" },
            { id: "bookmarks", label: "Bookmarks" },
            { id: "redeemed", label: "Redeemed" },
          ] as Array<{ id: TabKey; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full py-2 text-[12.5px] font-semibold transition cursor-pointer ${
              tab === item.id
                ? "bg-white text-[#242a28] shadow-xs"
                : "text-[#57615c]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ACTIVE / REDEEMED: Offline-ready Playbook Step Cards */}
      {(tab === "active" || tab === "redeemed") && (
        <section className="space-y-3">
          {(tab === "active" ? activeList : redeemedList).length > 0 ? (
            (tab === "active" ? activeList : redeemedList).map((pb) => (
              <article
                key={pb.id}
                className="rounded-[20px] border border-[#cfd9d3] bg-white p-4 shadow-[var(--bb-shadow-sm)] space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#adebb3] px-2.5 py-0.5 text-[10.5px] font-bold text-[#00210a]">
                      ✓ Offline-ready Playbook
                    </span>
                    <h2 className="mt-1.5 text-[16px] font-bold leading-snug text-[#242a28]">
                      {pb.brand} · {pb.units}× {pb.title}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#57615c] capitalize">
                      {pb.branch} · {pb.mode}
                    </p>
                  </div>

                  <p className="shrink-0 text-[18px] font-bold text-[#242a28] tabular-nums">
                    {formatRs(pb.netTotal)}
                  </p>
                </div>

                <div className="h-px bg-[#cfd9d3]" />

                {/* Numbered Checklist Steps 1–6 matching Screen 6 */}
                <ol className="space-y-2.5 text-[13px] text-[#242a28]">
                  <li className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[11px] font-bold text-[#245746]">
                      1
                    </span>
                    <span>
                      Head to {pb.brand} {pb.branch} counter (or order{" "}
                      <span className="capitalize">{pb.mode}</span> in{" "}
                      {pb.channelLabel}).
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[11px] font-bold text-[#245746]">
                      2
                    </span>
                    <span>
                      Add{" "}
                      <strong>
                        {pb.units}× {pb.title}
                      </strong>{" "}
                      ({pb.items.join(", ")}).
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[11px] font-bold text-[#245746]">
                        3
                      </span>
                      <span>
                        {pb.promoCode ? "Apply promo code:" : "No promo code needed."}
                      </span>
                    </span>
                    {pb.promoCode && (
                      <button
                        type="button"
                        onClick={() => handleCopy(pb.promoCode!)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#bfc9c3] bg-[#ecf2ef] px-3 py-1 font-mono text-[11.5px] font-bold text-[#245746] cursor-pointer"
                      >
                        {pb.promoCode}
                        <CopyIcon size={12} />
                      </button>
                    )}
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[11px] font-bold text-[#245746]">
                      4
                    </span>
                    <span>
                      Confirm PKT promo window &amp; minimum spend before checkout.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[11px] font-bold text-[#245746]">
                      5
                    </span>
                    <span>
                      Pay with{" "}
                      <span className="inline-block rounded-md bg-[#ecf2ef] px-2 py-0.5 text-[12px] font-bold text-[#242a28]">
                        {pb.winningCardLabel ?? "Digital Card / Wallet"}
                      </span>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ecf2ef] text-[11px] font-bold text-[#245746]">
                      6
                    </span>
                    <span>
                      Verify final bill is <strong>{formatRs(pb.netTotal)}</strong>{" "}
                      before tapping pay.
                    </span>
                  </li>
                </ol>

                <div className="h-px bg-[#cfd9d3]" />

                {/* Bottom 2-button split matching Screen 6 */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => togglePlaybookUsed(pb.id)}
                    className="rounded-full bg-[#245746] py-2.5 text-[13px] font-bold text-white hover:bg-[#1c4738] transition cursor-pointer"
                  >
                    {pb.used ? "Move to Active" : "Got this deal"}
                  </button>

                  {!pb.used ? (
                    <button
                      type="button"
                      onClick={() =>
                        submitMismatchReport({
                          dealId: pb.dealId,
                          dealTitle: pb.title,
                          brand: pb.brand,
                          reason: "Price higher than shown",
                          note: `Flagged from Playbook (${formatRs(pb.netTotal)})`,
                        })
                      }
                      className="rounded-full border border-[#bfc9c3] bg-white py-2.5 text-[13px] font-semibold text-[#242a28] hover:bg-[#ffedea] hover:border-[#ba1a1a40] hover:text-[#410002] transition cursor-pointer"
                    >
                      Price didn&apos;t match
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removePlaybook(pb.id)}
                      className="rounded-full border border-[#bfc9c3] bg-white py-2.5 text-[13px] font-semibold text-[#410002] hover:bg-[#ffedea] transition cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-[20px] border border-[#cfd9d3] bg-white px-6 py-12 text-center shadow-[var(--bb-shadow-sm)]">
              <RaccoonMascot mood="empty" size={60} className="mx-auto" />
              <p className="mt-3 text-[14px] font-bold text-[#242a28]">
                {tab === "active"
                  ? "No active playbooks yet"
                  : "No redeemed deals yet"}
              </p>
              <p className="mt-1 text-[12px] text-[#57615c] max-w-[260px] mx-auto">
                {tab === "active"
                  ? 'Tap any deal and hit "Steal This Deal" to keep step-by-step instructions offline.'
                  : 'Tap "Got this deal" on an active playbook to log your bachat!'}
              </p>
              <Link
                href="/"
                className="mt-4 inline-block rounded-full bg-[#245746] px-5 py-2.5 text-[12.5px] font-bold text-white"
              >
                Browse deals
              </Link>
            </div>
          )}
        </section>
      )}

      {/* BOOKMARKS: Live Deal Shortcuts + Flagged Mismatch Log */}
      {tab === "bookmarks" && (
        <section className="space-y-3">
          {playbooks.length > 0 && (
            <div className="overflow-hidden rounded-[20px] border border-[#cfd9d3] bg-white divide-y divide-[#cfd9d3] shadow-[var(--bb-shadow-sm)]">
              {playbooks.map((pb) => (
                <div
                  key={pb.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <Link
                    href={`/?deal=${encodeURIComponent(pb.dealId)}`}
                    className="min-w-0 flex-1"
                  >
                    <p className="truncate text-[13.5px] font-bold text-[#242a28]">
                      {pb.brand} · {pb.title}
                    </p>
                    <p className="text-[11.5px] text-[#57615c] tabular-nums">
                      {formatRs(pb.netTotal)} · Saves {formatRs(pb.totalSavings)}
                    </p>
                  </Link>
                  <Link
                    href={`/?deal=${encodeURIComponent(pb.dealId)}`}
                    className="shrink-0 rounded-full bg-[#ecf2ef] px-3 py-1 text-[11.5px] font-bold text-[#245746]"
                  >
                    Open →
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* Flagged Mismatches */}
          <div className="space-y-2">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#57615c] px-1">
              Flagged Mismatches ({mismatchReports.length})
            </h2>
            {mismatchReports.length > 0 ? (
              <div className="space-y-2">
                {mismatchReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[#ba1a1a40] bg-[#ffedea] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#410002]">
                        <FlagIcon size={13} />
                        {rep.brand} · {rep.dealTitle}
                      </p>
                      <p className="mt-0.5 text-[11.5px] font-medium text-[#410002]/85">
                        {rep.reason} — {rep.reportedAtPKTLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMismatchReport(rep.id)}
                      className="text-[#410002]/70 hover:text-[#410002] cursor-pointer"
                      aria-label="Remove flag"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#cfd9d3] bg-white p-5 text-center text-[12px] text-[#57615c]">
                No flagged price mismatches yet.
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
