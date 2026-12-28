"use client";

import React from "react";

type MascotMood = "brand" | "detective" | "celebrate" | "empty" | "privacy";

interface RaccoonMascotProps {
  mood?: MascotMood;
  size?: number;
  className?: string;
}

/**
 * Uses the exact Deal Bandit raccoon artwork exported from Figma.
 */
export function RaccoonMascot({
  mood = "brand",
  size = 40,
  className = "",
}: RaccoonMascotProps) {
  const src =
    mood === "celebrate"
      ? "/assets/figma/raccoon-stash.png"
      : "/assets/figma/raccoon-bandit.png";

  const borderClass =
    mood === "celebrate"
      ? "border-[#ffaaea]/80 bg-white"
      : mood === "brand"
        ? "border-[#242a28]/20 bg-white"
        : "border-[#cfd9d3] bg-white";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border ${borderClass} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
