---
name: "Haajari Voice AI — Design System"
description: "High-contrast, voice-first industrial SaaS design system built for Indian construction contractors and site supervisors in outdoor environments."
---

## Overview

Haajari Voice AI (**Speak. Manage. Build.**) by Deep IT Labs is a voice-first construction workforce management platform designed for small and medium Indian contractors, site supervisors, and daily wage workers. The interface balances the clarity of Apple, the structural precision of Linear, and the rugged high-contrast legibility required on dusty, sunlit construction sites.

Every workflow prioritizes natural voice interaction in Hindi, Marathi, and English over traditional form entry. Large touch targets (minimum 48px), unambiguous status indicators pairing color with icons and text, and zero decorative clutter ensure immediate usability for users with varying digital literacy.

## Colors

The palette anchors on **Industrial Navy** (`#0F172A`) for authority and outdoor contrast, paired with **Construction Amber** (`#F59E0B`) exclusively for primary voice actions, active navigation states, and key highlights. Amber buttons always carry Industrial Navy (`#0F172A`) text for maximum legibility in bright sunlight.

- **Industrial Navy (`primary`):** `#0F172A` — primary text, structural headers, dark brand surfaces, and text on amber controls.
- **Construction Amber (`accent`):** `#F59E0B` — microphone orbs, primary CTAs, active navigation indicators, and voice rings.
- **Soft White (`background`):** `#F8FAFC` — main application canvas background.
- **Pure White (`surface`):** `#FFFFFF` — elevated cards, sheets, modals, and sidebar surface.
- **Semantic Status:** Green (`#16A34A`) for Present / Saved, Red (`#DC2626`) for Absent / Error, and Amber (`#F59E0B`) for Half-Day / Listening states.

```yaml
colors:
  primary: "#0F172A"
  on-primary: "#FFFFFF"
  accent: "#F59E0B"
  on-accent: "#0F172A"
  accent-tint: "#FFEEDE"
  on-accent-tint: "#653E00"
  accent-ring: "#FFDDB8"
  background: "#F8FAFC"
  on-background: "#0F172A"
  surface: "#FFFFFF"
  on-surface: "#0F172A"
  surface-subtle: "#F1F0F8"
  on-surface-subtle: "#3F465C"
  text-secondary: "#3F465C"
  text-muted: "#565E74"
  border: "#E2E2E9"
  border-strong: "#C6C6CD"
  success: "#16A34A"
  on-success: "#002109"
  success-tint: "#C5FFC8"
  on-success-tint: "#005320"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-tint: "#FFEDEA"
  on-error-tint: "#93000B"
```

## Typography

**Inter** handles all English UI copy, numbers, and worker IDs (always paired with `tabular-nums` for wages, counts, and timestamps). **Noto Sans Devanagari** renders Hindi and Marathi voice commands, transcripts, and spoken responses with generous line height so matras and conjuncts never clip.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  kpi-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  kpi-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  devanagari-lg:
    fontFamily: "Noto Sans Devanagari"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  devanagari-md:
    fontFamily: "Noto Sans Devanagari"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: 0px
```

## Layout & Spacing

A strict 4px/8px spacing scale governs every component and layout grid:

- **Desktop (1440px / 1280px):** Fixed `240px` left sidebar with a sticky top header (`64px`–`72px`) containing the site selector, date, language switcher, and contractor profile. Main content uses a 12-column fluid grid with `24px` gutters and `32px` page padding.
- **Tablet (768px):** Collapsible navigation rail/drawer and 2-column responsive card grids.
- **Mobile (390px):** Compact top header, single-column scrollable content prioritizing the Voice AI card above KPIs, and a fixed bottom navigation bar featuring a raised central Construction Amber microphone button.

```yaml
spacing:
  xs: 4px
  sm: 8px
  compact: 12px
  md: 16px
  lg: 24px
  xl: 32px
  section: 48px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast** (`background` `#F8FAFC` vs `surface` `#FFFFFF`) and crisp `1px` neutral borders (`#E2E2E9`), paired with subtle, low-opacity shadows only on floating elements (active voice orb, bottom navigation dock, modals, and bottom sheets). Heavy drop shadows, glassmorphism blurs, and decorative gradients are strictly avoided so text remains sharp in bright sunlight.

## Shapes

Consistent, approachable geometry with generous touch targets:

- **Cards & Modals:** `16px` (`lg`)
- **Buttons:** `12px` (`md`) with minimum `48px` height (`52px` for primary actions)
- **Inputs & Chips:** `10px` (`DEFAULT`) for inputs, `9999px` (`full`) for pills and microphone orbs

```yaml
rounded:
  sm: 4px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is functional and restrained: only `transform`, `opacity`, and color properties animate. The active listening microphone orb uses concentric amber ring pulses to give immediate acoustic feedback on noisy sites.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  voice-pulse:
    duration: 1400ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone:** Direct, respectful, and practical. Speaks like a trusted site assistant, never a playful chatbot.
- **Multilingual Parity:** Language selection uses native scripts (`English`, `हिंदी`, `मराठी`) so users do not need English literacy to start.
- **Action Labels:** Clear verb-first labels (`Get Started`, `Confirm and Save`, `Record Payment by Voice`, `Tap to Speak`).
- **Numbers & Currency:** Indian Rupee (`₹`) with Indian comma grouping where applicable (`₹15,400`, `₹3,500`, `₹700`) and `tabular-nums` alignment.
- **Non-Banking Clarity:** Payment copy always says "Recorded" or "Saved" rather than implying bank transfers.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
