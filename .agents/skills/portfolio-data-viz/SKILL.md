---
name: portfolio-data-viz
description: >-
  Use this skill when building charts, skill matrices, activity histograms,
  proportional domain bars, OKLab heatmap cards, or generative canvas strips
  for the portfolio. Implements library-free pure SVG and HTML5 Canvas
  micro-visualizations modeled directly on tally.bio.
---

# Portfolio Data Visualization Patterns

All visualizations on the portfolio are **pure SVG or HTML5 `<canvas>`** (zero bloated charting dependencies), adhere strictly to `0px` bar/tile geometry (except `9999px` entity badges), and carry transparent methodology captions.

## The Five Signature Visualizations

1. **Generative Water-Ink `<canvas>` Strip**:
   - `14px` tall, full-width, `1px solid rgb(var(--ink))` frame, placed `28px` below the hero `<h1>` (and `6px` tall inside sidebar promo cards).
   - Renders a smooth, subtle procedural oceanic wave/dither field interpolating `--water-pale` through `--water-2` to `--water-deep` (reacts cleanly to theme switch and respects `prefers-reduced-motion` by rendering a static frame).

2. **Skill & Stack Domain Matrix (Overview Col 1)**:
   - Groups capabilities into two tiers separated by a `1px` hairline rule (e.g., **Core Engineering & Frontend** above the rule; **Systems, AI & Infrastructure** below).
   - Each row displays a concise domain label on the left and 4–7 circular `9999px` monogram/icon badges on the right (`bg-white ring-1 ring-inset ring-[rgb(var(--g200))]` so icons stay crisp in Dark Mode).
   - Hovering/focusing any badge opens a floating `0px` tooltip (`--tip` / `--tip-ink`) and links to matching projects.

3. **Shipping Velocity / Activity Histogram (Overview Col 2)**:
   - 24–25 vertical SVG bars (`--water-2`) tracking monthly commits, releases, or shipped milestones.
   - Headline KPI (`e.g., 42 releases across 18 projects`) paired with a live hover readout showing the hovered period (`Nov 2026 · 6 releases`).
   - **In-Progress Period Pattern**: The current/partial month uses a **45° diagonal-hatched SVG `<pattern>`** so incomplete data is visually honest at a glance.

4. **Proportional-Height Domain Stain Bars (Overview Col 3)**:
   - **Bar height** (not width!) encodes relative magnitude (e.g., project count or hours shipped in each domain: `Design Systems`, `AI Agents`, `Full-Stack`, `Data Viz`).
   - Each bar has a `6px` solid left stripe (`--stain-*`) and a `10%` OKLab background wash, separated by `3px` vertical gaps, followed by `"and N more areas →"`.

5. **Asymmetric Masonry Heatmap Matrix (Section 2)**:
   - Left (`2fr`, `columns-4`) + Right (`1fr`, `columns-2`) CSS multi-column masonry of capability/project cluster cards.
   - Each card (`p-2`, `break-inside: avoid`) displays cluster title + count + `→` on left, cluster average/score on right, and a `3×2` grid of `0px` rectangular sub-tiles (5 items + `+N` overflow trigger).
   - **OKLab Intensity Coloring**: Both container ground (`~8%` tint) and individual tiles (`0%` to `100%` intensity) compute perceptually uniform washes via `color-mix(in oklab, var(--pol-up) <pct>%, rgb(var(--paper)))`, paired with a dynamic diverging legend bar (`-20` to `+20`, or rescaling dynamically when switching windows).

## Reference

- Read [viz-patterns.md](./references/viz-patterns.md) for exact SVG `<pattern>` hatch code, proportional bar height formulas, OKLab color-mixing formulas, and the generative canvas strip implementation.
