---
name: editorial-terminal-shell
description: >-
  Use this skill when structuring page layouts, navigation, sidebars, top utility
  bars, responsive grids, or route architecture for the portfolio website.
  Replicates tally.bio's collapsible 232px terminal rail, 52px search/theme header,
  1280px editorial main canvas, 3-column overview grid, asymmetric 2:1 masonry
  section, and linked portfolio views (Projects Map, Case Studies, Fit Scout).
---

# Editorial Terminal Shell

This skill defines the structural skeleton of the portfolio so every route shares the same crisp, terminal-like editorial rhythm.

## Shell Anatomy

1. **Left Navigation Rail (`<aside>`)**:
   - Width: `232px` sticky (`h-[100dvh]`), bordered on the right by `1px solid rgb(var(--g200))`.
   - Collapsible on desktop via `"Hide navigation"` toggle (and drawer on mobile `< 768px`).
   - Top brand mark + vertical navigation list (`14px`, weight `500`).
   - **Active state**: Full-width solid inverted block (`bg-[rgb(var(--ink))] text-[rgb(var(--paper))]`, `0px` radius).
   - **Expandable groups**: Accordion groups (e.g., `Work`, `Writing`, `Lab`) reveal indented sub-links smoothly inline.
   - **Bottom anchor**: Compact `"AVAILABILITY"` or `"NOTE"` card topped by a mini `6px` water-strip accent, plus quick links (`Resume / CV`, `Email` or `GitHub`).

2. **Top Utility Bar (`<header>`)**:
   - Fixed/sticky `52px` height, `1px solid rgb(var(--g200))` bottom border.
   - Full-width `Search...` trigger button (`1px solid rgb(var(--g200))`, `0px` radius) showing `⌘K` / `Ctrl K` shortcut badge on the right.
   - Right-aligned utility cluster: Light/Dark theme toggle button (using View Transitions) + uppercase micro-label status link (e.g., `OPEN FOR ROLES · @HANDLE`).

3. **Main Canvas (`<main>`)**:
   - Centered `max-w-[1280px]` container with `px-6 md:px-10` (`40px` desktop horizontal padding).
   - **Hero Header**: `pt-10 md:pt-14` (`56px` top padding), dot-matrix `<h1>`, followed `28px` (`mt-7`) below by the `14px`-tall `1px`-bordered generative water `<canvas>` strip.

## Core Page Sections & Route Map

1. **Overview Home (`/`)**:
   - **Section 1 — 3-Column Editorial Overview Grid** (`mt-9`, `min-[1360px]:grid-cols-3`, `gap-x-14` = `56px`, vertical stack `gap-y-16` below `1360px`):
     - *Column 1*: Stack & Capability Matrix + 2 Q&A navigation rows.
     - *Column 2*: Shipping Velocity / Timeline Histogram + 3–4 Q&A navigation rows.
     - *Column 3*: Proportional Domain Experience Bars + `"and N more areas →"` + 2 Q&A navigation rows.
   - **Section 2 — Asymmetric `2fr : 1fr` Interactive Matrix (`mt-20` = `80px`)**:
     - Header + segmented filter/window bar (`1Y | 3Y | ALL` or domain filter) + scale legend + share/copy-link button.
     - Left (`2fr`): `columns-4` CSS multi-column masonry (`column-gap: 10px`, `break-inside-avoid`) of core systems/projects.
     - Right (`1fr`): `columns-2` CSS multi-column masonry of experiments/open-source/side-builds.
   - **Section 3 — Ruled Ship Log / Experience Ledger (`mt-20` = `80px`)**:
     - `3-column` (`min-[1360px]:grid-cols-3`, `gap-x-14`) hairline-ruled list (`border-t border-[rgb(var(--ink))]`, `border-b border-[rgb(var(--g200))]`, `py-4`).

2. **Linked Portfolio Sub-Views** (must preserve exact same shell and typography):
   - **`/projects` (Projects Market Map)**: Dot-matrix `<h1>`, inline underlined view tabs (`Map View | List View`), 3-stat KPI strip, inline `PER CELL [ - 6 + ]` stepper, full-width water strip header.
   - **`/scout` (Fit & Collaboration Scout)**: Natural-language prompt + inline mad-libs dropdowns + 2-column ruled preview of matching projects/capabilities.
   - **`/projects/[slug]` (Project Case Study)**: Dot-matrix `<h1>` next to `9999px` circular monogram/icon, `0px` uppercase metadata tags, 4-column KPI strip, hairline-ruled outcomes/architecture tables.

## Reference

- Consult [layout-blueprints.md](./references/layout-blueprints.md) for responsive breakpoint rules, exact spacing tokens, and wireframe ASCII blueprints.
