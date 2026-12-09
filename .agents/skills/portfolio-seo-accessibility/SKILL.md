---
name: portfolio-seo-accessibility
description: >-
  Use this skill when wiring HTML semantics, metadata, keyboard accessibility,
  ARIA labels for SVG/Canvas charts, contrast checks across light/dark OKLab
  surfaces, or Core Web Vitals font-loading for the portfolio website.
---

# Portfolio Accessibility, Contrast & SEO

High visual density must never compromise keyboard navigation, screen-reader clarity, or contrast.

## Accessibility Checklist

1. **Dual-Theme & OKLab Contrast**:
   - Body copy (`--g700`) and primary ink (`--ink`) on `--paper` must pass **WCAG AA (>= 4.5:1)** in **both** Light (`#ffffff`) and Dark (`#0a0a0a`) modes.
   - Inside OKLab heatmap tiles, switch text automatically to `--pol-up-on` / `--pol-down-on` once tint intensity crosses `55%` so dark-on-deep-blue or dark-on-vermilion never fails contrast.
2. **Sharp `0px` Keyboard Focus Rings**:
   - Never use `outline: none` without replacement. Apply a crisp `2px solid rgb(var(--ink))` outline with `outline-offset: 2px` on `:focus-visible`.
   - Every tooltip badge in the Stack Matrix must be a focusable `<button>` or `<a href>` with `aria-label` (never a bare `<div>` or `<span>` with `onMouseEnter` only).
3. **Accessible Data Visualizations**:
   - Decorative `<canvas>` water strips must have `aria-hidden="true"`.
   - Every SVG histogram and proportional stain chart must include `role="img"` and a descriptive `aria-label`, plus a visually hidden (`sr-only`) summary or HTML table of the underlying values.
4. **Reduced Motion**:
   - Respect `@media (prefers-reduced-motion: reduce)` in CSS and `window.matchMedia('(prefers-reduced-motion: reduce)')` in JS (disabling View Transitions, `.fill-sweep` animations, and canvas animation loops).

## Performance & Metadata

- **Zero Theme Flash**: Inline a tiny synchronous script in `<head>` reading `localStorage.getItem('portfolio-theme')` (falling back to `prefers-color-scheme`) before first paint.
- **Font Loading**: Preload the primary sans and display `<h1>` fonts with `font-display: swap` to eliminate invisible text and layout shift.
- **Structured SEO**: Set per-route `<title>`, `<meta name="description">`, canonical URL, OpenGraph tags, and JSON-LD `Person` + `CreativeWork` schema.
