---
name: "CodeBattle Arena System"
description: "High-contrast obsidian and molten ember design system for CodeBattle, built around angular condensed display type, diagonal combat framing, and crisp monospace telemetry."
---

## Overview

CodeBattle is an active competitive coding arena where developers forge daily streaks and duel rivals using code as their weapon. The design system pairs a deep obsidian ground with a fiery crimson perimeter glow, molten ember action accents, and electric volt-lime display ink. Every surface is sharp, unboxed, and high-contrast—using negative space, diagonal geometry, and corner-bracket reticles instead of heavy cards.

- **Audience:** Early-career and competitive developers sharpening problem-solving speed against peers.
- **Mood:** Fiery, urgent, athletic, and unapologetically competitive.
- **Default Mode:** Dark obsidian arena (`#09090D` ground).

## Colors

The palette is anchored in a near-black obsidian canvas (`surface`) lit from the perimeter by a deep crimson edge glow (`secondary`). Molten ember (`primary`) drives primary sign-up actions, while electric volt-lime (`accent`) cuts through the dark for high-stakes display headlines and live battle indicators.

- **Surface & Ink:** `#09090D` obsidian ground paired with `#E5E7EB` crisp light ink and `#ADAAB0` muted telemetry ink.
- **Primary (Molten Ember):** `#FF5A1F` with `#09090D` dark ink for maximum punch on primary triggers.
- **Secondary (Crimson Edge-Glow):** `#A20900` with `#FFEDEA` blush-white ink for fiery atmospheric blooms and active challenge states.
- **Accent (Volt Spark):** `#C2FA63` with `#09090D` dark ink for high-contrast display emphasis and inverted micro-labels.
- **Status:** Functional semantic colors (`success`, `warning`, `error`) reserved strictly for battle outcomes and validation states.

```yaml
colors:
  surface: "#09090D"
  on-surface: "#E5E7EB"
  on-surface-muted: "#ADAAB0"
  surface-container: "#13131A"
  on-surface-container: "#E5E7EB"
  surface-container-high: "#1B1B1F"
  primary: "#FF5A1F"
  on-primary: "#09090D"
  primary-glow: "#D84100"
  secondary: "#A20900"
  on-secondary: "#FFEDEA"
  accent: "#C2FA63"
  on-accent: "#09090D"
  outline: "#47464B"
  outline-variant: "#303035"
  success: "#4ADE80"
  on-success: "#09090D"
  warning: "#FBBF24"
  on-warning: "#09090D"
  error: "#FF5449"
  on-error: "#09090D"
```

## Typography

**Barlow Condensed** drives both monumental uppercase battle headlines and tight athletic body copy, creating an unmistakable fight-poster presence. **Source Code Pro** handles tabular battle timers, live rival coordinates, and micro-HUD labels.

```yaml
typography:
  display-xl:
    fontFamily: "Barlow Condensed"
    fontSize: 84px
    fontWeight: 800
    lineHeight: 80px
    letterSpacing: -1.5px
  display-xl-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.5px
  display-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 64px
    fontWeight: 800
    lineHeight: 62px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 30px
    fontWeight: 800
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: 0.5px
  headline-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0.25px
  title-md:
    fontFamily: "Barlow Condensed"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0.5px
  body-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0.25px
  body-md:
    fontFamily: "Barlow Condensed"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0.25px
  label-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 1.2px
  label-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 1.5px
  mono-hud:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.5px
```

## Layout & Spacing

A full-bleed, edge-to-edge **12-column Fluid Arena Grid** on desktop (`max-w-[1440px]` inner safe rail with `40px` outer gutters) built on a strict `4px` / `8px` spacing scale. Above-the-fold hero compositions keep the center stage open for animated combat visuals and character duels, anchoring navigation in the top bar and headlines along strong perimeter sightlines.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 40px
```

## Elevation & Depth

Flat obsidian planes replace drop-shadowed cards. Hierarchy comes from **perimeter crimson edge-glows**, **subtle film grain**, **1px coordinate hairlines**, and **corner-bracket reticles** that frame the primary battle stage without enclosing it in heavy boxes.

## Shapes

Architectural, razor-sharp geometry (`0px` to `2px` corners) paired with **acute diagonal parallelogram slices** for battle imagery. Interactive triggers use sharp rectangular or clipped-corner silhouettes—never soft pill bubbles.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 2px
  md: 4px
  lg: 6px
  full: 9999px
```

## Motion & Micro-interaction

Motion is kinetic, crisp, and combat-inspired. Button and reticle states snap within `100ms`, while ember sparks and syntax-blade projectiles stream continuously across the battleground canvas at 60fps. All animations respect `prefers-reduced-motion` and animate `transform` and `opacity` only.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  slash-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  glow-pulse:
    duration: 1800ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone:** Direct, charged, and peer-driven—like a live tournament announcer or rival calling you out. Never corporate or fluffy.
- **Capitalisation:** Uppercase `Barlow Condensed` for display headlines and primary action triggers; sentence case for supporting context; uppercase `Source Code Pro` for HUD coordinates and inverted micro-labels.
- **Terminology:** Use *Arena*, *Duel*, *Daily Quest*, *Streak*, *Rivals*, and *Syntax Blade*—never "webinar", "course", or "solution".
- **Action Labels:** Crisp verb-first triggers (`Enter Arena`, `Log In`, `Sign Up`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
