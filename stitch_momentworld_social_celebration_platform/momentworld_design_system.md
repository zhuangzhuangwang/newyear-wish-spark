---
name: "MomentWorld — Magical Midnight"
description: "Magical Midnight design system for MomentWorld's 12-door interactive countdown calendar across New Year, Valentine's Day, and Graduation themes."
---

## Overview

MomentWorld is an interactive digital celebration experience where friends gather around a shared 12-door countdown calendar to hide secret wishes and open surprises together. The **Magical Midnight** aesthetic pairs deep cosmic navy and purple atmospheres with warm champagne-gold light trails, rich burgundy wooden advent doors, antique golden hardware, and floating warm ivory parchment envelopes sealed with embossed golden wax.

The interface is calm, tactile, and emotionally resonant. Rather than flat cards or excessive holiday clutter, every screen centers on independent wooden door components, layered golden hardware, reusable parchment envelopes, and smooth 1.8-second CSS 3D reveal animations.

## Colors

The palette pairs deep midnight surfaces (`#10152F` and `#211B42`) with warm ivory parchment (`#FFF1D8`), soft lavender accents (`#B9A6ED`), rich burgundy red wooden doors (`#792B38`), and champagne gold hardware and light trails (`#E8BF73`).

- **Primary (`#B9A6ED`)**: Soft lavender for interactive focus rings, subtle secondary highlights, and readable muted text.
- **Secondary (`#F58DBB`)**: Warm rose accent for Valentine's theme, heart seals, and affectionate gift moments.
- **Gold (`#E8BF73`)**: Champagne gold for primary CTAs, antique door number plates, hinges, locks, wax seals, and celebratory light trails.
- **Burgundy (`#792B38`)**: Rich burgundy red wood for the 12-door advent calendar frames and planked doors.
- **Surfaces (`#10152F`, `#211B42`, `#2A2252`)**: Deep midnight navy and deep purple layers that frame the warm wooden doors without harsh borders.

```yaml
colors:
  primary: "#B9A6ED"
  on-primary: "#10152F"
  primary-container: "#382B66"
  on-primary-container: "#EDE6FF"
  secondary: "#F58DBB"
  on-secondary: "#10152F"
  secondary-container: "#5D2142"
  on-secondary-container: "#FFD8E6"
  gold: "#E8BF73"
  on-gold: "#10152F"
  gold-light: "#F7DFA8"
  gold-dark: "#B68C41"
  burgundy: "#792B38"
  burgundy-light: "#963949"
  burgundy-dark: "#541B25"
  parchment: "#FFF1D8"
  parchment-ink: "#2A1E24"
  background: "#10152F"
  on-background: "#FFF1D8"
  surface: "#211B42"
  on-surface: "#FFF1D8"
  surface-container: "#2A2252"
  surface-container-high: "#342B63"
  on-surface-variant: "#B9A6ED"
  outline: "#514477"
  outline-subtle: "#362D54"
  error: "#FFB4AB"
  on-error: "#690005"
  success: "#7CE0B5"
  on-success: "#073824"
  scrim: "#09071A"
```

## Typography

**Playfair Display** brings editorial warmth and celebratory elegance to hero titles and room headings, paired with **Inter** for crisp, readable body copy, form inputs, prices, and action buttons.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 52px
    fontWeight: 700
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop layouts center content within a **1100px** maximum width with generous vertical breathing room, placing the six wish slots in a balanced **3-column × 2-row** grid. Mobile layouts (`< 640px`) reorganize into a single-column flow with compact headers, comfortable touch targets (minimum `44px`), and a fixed bottom action bar that respects iOS safe-area insets.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
```

## Elevation & Depth

Depth is conveyed through subtle tonal layering from deep midnight (`#100E2B`) to elevated twilight cards (`#1B1740` and `#241F52`), paired with `1px` low-contrast lavender borders (`#514477`) and soft, diffused golden or purple ambient glows on hover and focus. Avoid harsh drop shadows or heavy glassmorphism blurs.

## Shapes

Rounded, welcoming geometry reinforces the friendly gift-giving tone. Cards and modals use generous `24px` corners, interactive wish slots use `16px`, inputs use `12px`, and primary pill buttons use full rounding (`9999px`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 24px
  full: 9999px
```

## Motion & Micro-interaction

Animations are lightweight, smooth, and respectful of `prefers-reduced-motion`. Hovering an envelope gently scales (`1.03`) with a soft glow; opening a wish plays a crisp `500–900ms` reveal; and toast confirmations enter and exit cleanly.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
  envelope-open:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  modal-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is warm, concise, and celebratory—never clinical or corporate. Use sentence case for descriptions and title case for key actions and room titles. Keep button labels action-oriented (`Create Your Wish Party`, `Send My Wish`, `Invite Your Friends`), and use friendly, reassuring error and empty-state messages.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
