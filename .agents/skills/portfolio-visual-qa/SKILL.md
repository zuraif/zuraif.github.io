---
name: portfolio-visual-qa
description: >-
  Use this skill after building or updating any portfolio page or component to
  run a systematic visual, responsive, interactive, and theme-polarity QA audit
  in a real browser across desktop, mid-width, and mobile viewports.
---

# Portfolio Visual & Interactive QA

After generating or editing any portfolio page, verify the rendered site in a live browser before declaring work complete.

## Audit Matrix

Inspect every route across **6 core states**:
1. **Desktop (`1440×900`) — Light Mode** (`html[data-skin="paper"]`)
2. **Desktop (`1440×900`) — Dark Mode** (`html[data-skin="paper"].dark`)
3. **Mid-Width (`960×900` & `< 1360px`)** — verify 3-column overview grid stacks cleanly without cramped columns or horizontal overflow.
4. **Mobile (`390×844`)** — verify sidebar collapses into drawer, water strip scales cleanly, and masonry/ledgers remain single-column with zero horizontal scroll.

## Visual & Structural Checks

- [ ] **Zero Shadow Leak**: Computed `box-shadow` is `none` on cards, buttons, modals, and tooltips.
- [ ] **Radius Discipline**: All UI cards, inputs, bars, and tiles are `0px`; only circular badges/avatars are `9999px` with visible `#ffffff` backing in Dark Mode.
- [ ] **Typography**: `<h1>` renders in the dot-matrix display face (`font-weight: 400`); all numbers align with `tabular-nums`; micro-labels are `12px` uppercase `0.08em`.
- [ ] **Visualizations**: Water `<canvas>` strip renders in both themes; current-month histogram bar displays the `45°` diagonal hatch; stain bars show `6px` solid left border + `10%` wash.

## Interactive & Console Checks

- [ ] Press `⌘K` / `Ctrl+K` → search modal opens, arrow keys move selection, `Esc` closes and restores focus.
- [ ] Toggle Light/Dark theme → switches cleanly without flicker or unreadable SVG/badge text.
- [ ] Switch segmented window controls (`1Y` / `ALL` etc.) → tile intensities, averages, counts, and legend scale update together.
- [ ] Hover/focus badges → crisp `0px` `--tip` tooltip appears cleanly without clipping viewport edges.
- [ ] Confirm **0 console errors** and **0 failed network/asset requests**.
