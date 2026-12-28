"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProvider";
import { CardIcon, TagIcon } from "./Icons";
import { SettingsModal } from "./SettingsModal";

function SavedListIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3 7 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="m3 17 2 2 4-4" />
      <path d="M13 16h8" />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { cards, isOffline, toast, hydrated } = useApp();

  const normalizedPath = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  const activeCardsCount = cards.filter((c) => c.enabled).length;

  const navItems = [
    { href: "/", label: "Deals", icon: TagIcon, showDot: false },
    {
      href: "/cards",
      label: "Cards",
      icon: CardIcon,
      showDot: hydrated && activeCardsCount === 0,
    },
    { href: "/playbooks", label: "Saved", icon: SavedListIcon, showDot: false },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#eef2f0] text-[#242a28]">
      {/* Exact Figma Offline Mode Banner (Screen 8) */}
      {hydrated && isOffline && (
        <div className="sticky top-0 z-40 mx-auto w-full max-w-2xl px-4 pt-2">
          <div className="flex items-center justify-between gap-2 rounded-full bg-[#242a28] px-4 py-2 text-xs font-semibold text-white shadow-sm">
            <span className="inline-flex items-center gap-2">
              <span className="text-[#f6ca83]" aria-hidden="true">⚠</span>
              <span>Offline — showing cached deals</span>
            </span>
            <span className="text-[#adebb3] font-bold">Playbooks ready</span>
          </div>
        </div>
      )}

      {/* Main page content — mobile-first centered layout with room on desktop */}
      <main className="flex-1 bb-main-pad">{children}</main>

      {/* Bottom 3-tab navigation bar matching Figma exactly */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#cfd9d3] bg-white/95 backdrop-blur-md bb-safe-bottom"
        aria-label="Primary navigation"
      >
        <div className="mx-auto grid max-w-[460px] grid-cols-3 px-4 pt-2 pb-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = normalizedPath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  isActive ? "text-[#245746]" : "text-[#57615c]"
                }`}
              >
                <span
                  className={`relative grid h-8 w-14 place-items-center rounded-full transition ${
                    isActive ? "bg-[#adebb380]" : "hover:bg-[#ecf2ef]"
                  }`}
                >
                  <Icon size={19} />
                  {item.showDot && (
                    <span
                      className="absolute top-0.5 end-2 h-2 w-2 rounded-full bg-[#ffaaea] ring-2 ring-white"
                      aria-label="Add cards"
                    />
                  )}
                </span>
                <span className={isActive ? "font-bold" : "font-medium"}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Toast notification matching Figma cap toast style */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-[86px] z-[60] flex justify-center pointer-events-none"
        >
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-[var(--bb-shadow-md)] bb-animate-pop ${
              toast.tone === "bandit"
                ? "border-[#242a28] bg-[#242a28] text-white"
                : toast.tone === "neutral"
                  ? "border-[#bfc9c3] bg-white text-[#242a28]"
                  : "border-[#245746] bg-[#245746] text-white"
            }`}
          >
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <SettingsModal />
    </div>
  );
}
