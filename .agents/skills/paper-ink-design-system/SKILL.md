---
name: paper-ink-design-system
description: >-
  Use this skill whenever designing, styling, or theming any page or component
  of the portfolio website. Enforces the "Ink on Paper" editorial terminal
  design system inspired by tally.bio: RGB-triplet neutral tokens, light/dark
  polarity, zero-elevation hairline geometry, strict 0px/9999px border-radius
  discipline, OKLab perceptual color mixing, and dot-matrix + geometric sans
  typography.
---

# Paper & Ink Design System

This skill defines the visual grammar for the portfolio: **Swiss-print editorial clarity meets a modern engineering terminal**. Every surface, border, color, and typeface follows strict, non-negotiable rules so every page feels authored by a single hand.

## Core Design Principles

1. **Zero Elevation (`box-shadow: none`)**: Never use drop shadows on cards, buttons, dropdowns, tooltips, or modals. Create hierarchy exclusively through:
   - `1px` solid hairline borders (`rgb(var(--ink))` for primary structural boundaries, `rgb(var(--g200))` for internal dividers).
   - Subtle tonal steps (`--paper`, `--g50`, `--g75`, `--g100`) and OKLab-mixed color washes.
   - Generous whitespace (`56px` desktop column gaps, `80px` vertical section spacing).
2. **Border-Radius Discipline**:
   - **`0px` everywhere** for UI geometry: buttons, inputs, cards, tiles, tooltips, modals, bars, and tags.
   - **`9999px` (`rounded-full`) exclusively** for circular entity/project/stack badges and avatars—always backed with `#ffffff` and a `1px` `rgb(var(--g200))` inset ring so marks remain legible in Dark Mode.
3. **Typography Contrast**:
   - Pair a **bitmap / dot-matrix display typeface** exclusively for top-level page `<h1>` titles with a **crisp geometric neo-grotesque sans** for all UI, headings, body text, micro-labels, and tabular data.
   - Use `font-variant-numeric: tabular-nums` on every number, date, metric, and percentage.
4. **Perceptual OKLab Polarity & Stains**:
   - Avoid clichéd traffic-light green/red palettes. Use **Oceanic Water Blues** (`--water-0` to `--water-4`) for primary highlights and positive momentum, **Vermilion** (`--pol-down`) for contrast/alerts, and the **8-color categorical Stain palette** (`6px` solid left border + `10%` fill wash) for domains.
   - Compute heatmap intensity washes with `color-mix(in oklab, <color> <pct>%, rgb(var(--paper)))`.

## Reference Files

- Read [tokens.css](./references/tokens.css) for the complete Light (`:root` / `html[data-skin="paper"]`) and Dark (`.dark`) CSS custom properties, View Transition rules, and `.fill-sweep` / dot-pulse utilities.
- Read [typography-scale.md](./references/typography-scale.md) for the exact type scale, tracking, line-heights, and font-loading fallbacks.

## Verification Checklist

Before finalizing any stylesheet or component:
- Confirm `box-shadow` is `none` across all components.
- Confirm only entity/logo badges use `rounded-full` (all UI containers are `0px`).
- Confirm both Light (`#ffffff` / `#000000`) and Dark (`#0a0a0a` / `#f0f1ef`) modes resolve via CSS variables with zero hardcoded hex values inside component styles.
- Confirm `prefers-reduced-motion: reduce` disables sweep and pulse transitions.
