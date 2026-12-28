---
name: "BachatBite"
description: "Calm, high-trust fintech-grade takeout deal optimizer for Pakistan nationwide with Raccoon ('Deal Bandit') accents."
---

## Overview

BachatBite is a mobile-first takeout deal-optimization utility built for budget-driven solo and group eaters across Pakistan. The interface feels like a sharp modern fintech or transit app rather than a noisy coupon flyer: airy spacing, clean 60-30-10 surface contrast, tabular rupee alignment, and disciplined emerald accents. A cheeky, street-smart **Raccoon ("Deal Bandit")** mascot appears subtly in banners, loading states, empty states, and savings celebrations—never cluttering price rows.

- **Visual Mood:** Calm, fast, high-trust utility with crisp hairline boundaries and zero nested heavy boxes.
- **Target Device:** `390×844` mobile-first artboard (safe down to `360×800` with zero horizontal clipping).
- **Formatting:** PKR as comma-separated integers with no decimals (`Rs. 2,116`), `~` prefix for derived unit costs and estimated macros, `"Not published"` for missing data, and `Asia/PKT` for all time/weekday rules.

## Colors

The palette preserves the brand's exact hexes (`#245746`, `#adebb3`, `#242a28`, `#78827d`, `#f6ca83`, `#ffaaea`) within a disciplined 60-30-10 light-mode hierarchy: ~60% soft cool-gray canvas (`#EEF2F0`), ~30% crisp white cards (`#FFFFFF`), and ~10% deep pine emerald (`#245746`) reserved for active pills, cheapest channel highlights, savings chips, and primary CTAs.

- **Deep Pine (`primary` / `#245746`):** Active pills, primary CTAs, pinned states, and cheapest channel emphasis.
- **Mint Savings (`mint-savings` / `#ADEBB3`):** Soft savings tint chips (`Save Rs. 130`) and winning comparison cells, paired with `#00210A` text.
- **Charcoal (`charcoal` / `#242A28`):** Headlines, brand names, and primary rupee totals.
- **Slate Gray (`slate-gray` / `#78827D`):** Subtle icons and secondary strokes; `on-surface-muted` (`#57615C`) guarantees 4.5:1 AA contrast for metadata text.
- **Aging Amber (`aging-amber` / `#F6CA83`):** Strictly for Aging (`24–72h`) deal verification pills, paired with `#422C00` text.
- **Stale Red (`stale-red` / `#BA1A1A`):** Strictly for Stale (`>72h`), expired, or mismatch warnings—never used for discounts.
- **Bandit Pink (`bandit-pink` / `#FFAAEA`):** Subtle Raccoon mascot badge and savings celebration highlight, paired with `#390034` text.

```yaml
colors:
  primary: "#245746"
  on-primary: "#FFFFFF"
  mint-savings: "#ADEBB3"
  on-mint-savings: "#00210A"
  charcoal: "#242A28"
  slate-gray: "#78827D"
  aging-amber: "#F6CA83"
  on-aging-amber: "#422C00"
  bandit-pink: "#FFAAEA"
  on-bandit-pink: "#390034"
  stale-red: "#BA1A1A"
  on-stale-red: "#FFFFFF"
  stale-container: "#FFEDEA"
  on-stale-container: "#410002"
  light:
    surface: "#EEF2F0"
    surface-card: "#FFFFFF"
    surface-muted: "#ECF2EF"
    surface-subtle: "#E2E8E4"
    on-surface: "#242A28"
    on-surface-muted: "#57615C"
    outline: "#CFD9D3"
    outline-strong: "#BFC9C3"
```

## Typography

Clean geometric and neo-grotesque sans-serif pairing with `tabular-nums` on all rupee totals, per-person hero prices, unit costs, and timestamps so numbers align vertically across cards and comparison tables.

```yaml
typography:
  display-sm:
    fontFamily: "Google Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Google Sans"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.2px
  price-hero:
    fontFamily: "Google Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
    fontFeature: "tnum"
  title-md:
    fontFamily: "Google Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  price-total:
    fontFamily: "Google Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    fontFeature: "tnum"
  body-md:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-strong:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Radio Canada Big"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
  label-sm:
    fontFamily: "Radio Canada Big"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  mono-sm:
    fontFamily: "Fira Code"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    fontFeature: "tnum"
```

## Layout & Spacing

4-column mobile grid on a `390×844` artboard (`360px` minimum safe width) with `16px` left/right margins and a strict `8px` spacing scale (`4px` half-step for micro-adjustments, `12px` vertical gap between cards). Fixed bottom navigation is `64px` tall plus `env(safe-area-inset-bottom)`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  card-gap: 12px
  page-margin: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  nav-height: 64px
```

## Elevation & Depth

Flat tonal layering with crisp `1px` hairline borders (`outline`) on white cards (`surface-card`) over the soft off-white canvas (`surface`). No heavy drop shadows or nested bordered boxes; only floating trays and bottom sheets use a soft ambient shadow (`0 8px 24px rgba(36, 42, 40, 0.12)`) to separate from the feed beneath.

## Shapes

Consistent rounded geometry: `16px` corner radius for Deal Cards and vault tiles, `12px` for brand logo slots and inner containers, `24px` top corner radius for bottom sheets, and `full` (`9999px`) for pills, chips, and circular `→` action buttons.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Fast, understated feedback (`100ms`) for pill toggles and stepper taps; smooth deceleration (`220ms`) for bottom sheets and floating tray entrance. Only `transform`, `opacity`, and color are animated, honoring `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  sheet-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  sheet-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Straight-talking, street-smart, unapologetically frugal. Price rows and receipt tables stay clinical and scannable; Raccoon ("Deal Bandit") voice appears only in dismissible banners, loading skeletons, empty states, toasts, and savings celebrations.

- **Capitalisation:** Sentence case for all buttons, pills, and card titles; uppercase avoided except for card network abbreviations (`HBL`, `PKR`, `PKT`).
- **Numbers & Units:** Comma-separated PKR integers (`Rs. 2,116`), `~` prefix for derived unit prices (`~Rs. 423/burger`) and estimated macros (`~42g protein · Estimated`), `"Not published"` for missing values.
- **Tap Targets:** Minimum `44×44px` on all interactive controls.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
