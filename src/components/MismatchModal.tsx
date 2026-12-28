"use client";

import React, { useState } from "react";
import { MISMATCH_REASONS } from "@/lib/constants";
import type { EvaluatedDeal, MismatchReason } from "@/lib/types";
import { useApp } from "./AppProvider";
import { FlagIcon, XIcon } from "./Icons";

interface MismatchModalProps {
  item: EvaluatedDeal | null;
  onClose: () => void;
}

export function MismatchModal({ item, onClose }: MismatchModalProps) {
  const { submitMismatchReport } = useApp();
  const [reason, setReason] = useState<MismatchReason>(MISMATCH_REASONS[0]);
  const [note, setNote] = useState("");

  if (!item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMismatchReport({
      dealId: item.deal.id,
      dealTitle: item.deal.title,
      brand: item.deal.brand,
      reason,
      note: note.trim(),
    });
    setNote("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242a2866] backdrop-blur-[1px] sm:items-center sm:p-4 bb-animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Flag price or rule mismatch"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[390px] overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white shadow-[var(--bb-shadow-lg)] bb-animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-[#bfc9c3]" />
        </div>

        <div className="flex items-center justify-between border-b border-[#cfd9d3] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ffedea] text-[#410002]">
              <FlagIcon size={15} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-[#242a28]">
                Flag mismatch
              </h2>
              <p className="truncate text-[11.5px] text-[#57615c]">
                {item.deal.brand} · {item.deal.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#242a28] hover:bg-[#ecf2ef] cursor-pointer"
            aria-label="Close mismatch dialog"
          >
            <XIcon size={16} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="space-y-1.5">
            {MISMATCH_REASONS.map((opt) => (
              <label
                key={opt}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[12.5px] font-semibold cursor-pointer transition ${
                  reason === opt
                    ? "border-[#ba1a1a40] bg-[#ffedea] text-[#410002]"
                    : "border-[#cfd9d3] text-[#242a28] hover:bg-[#ecf2ef]"
                }`}
              >
                <input
                  type="radio"
                  name="mismatch-reason"
                  value={opt}
                  checked={reason === opt}
                  onChange={() => setReason(opt)}
                  className="accent-[#410002]"
                />
                {opt}
              </label>
            ))}
          </div>

          <div>
            <label
              htmlFor="mismatch-note"
              className="block text-[12px] font-bold text-[#242a28] mb-1"
            >
              Quick note (optional)
            </label>
            <textarea
              id="mismatch-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g., Cashier charged Rs. 2,340 instead of Rs. 2,116..."
              className="w-full rounded-xl border border-[#bfc9c3] bg-[#ecf2ef]/50 px-3 py-2 text-[12.5px] text-[#242a28] focus:border-[#245746] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#410002] py-3 text-[13.5px] font-bold text-white hover:opacity-90 transition cursor-pointer"
          >
            Submit flag locally
          </button>
        </div>
      </form>
    </div>
  );
}
