---
name: clever-micro-interactions
description: >-
  Use this skill when implementing interactive behaviors, keyboard shortcuts,
  theme transitions, tooltips, steppers, segmented controls, or interactive
  project/fit matchers in the portfolio. Translates tally.bio's crisp terminal
  micro-interactions into fast, restrained, keyboard-first portfolio UX.
---

# Clever Micro-Interactions

Every interactive detail should feel **sharp, instantaneous, and earned**—never bouncy, glassy, or distracting.

## Signature Interactive Patterns

1. **Global `Cmd / Ctrl + K` Command Palette**:
   - Triggered by clicking the top utility bar's `Search...` input or pressing `⌘K` / `Ctrl+K`.
   - Renders a sharp `0px` modal dialog (`1px solid rgb(var(--ink))`, `box-shadow: none`) with instant filtering across **Projects**, **Skills/Stack**, **Case Studies**, **Timeline Events**, and **Quick Actions** (Toggle Theme, Copy Email, Jump to Fit Scout).
   - Full keyboard support: `↑`/`↓` selection, `Enter` navigate/execute, `Esc` dismiss.

2. **View-Transition Light / Dark Theme Toggle**:
   - Wraps `document.documentElement.classList.toggle('dark')` in `document.startViewTransition(...)` (with clean fallback when unsupported) for a smooth `0.2s` root crossfade without layout shift.
   - Persists preference in `localStorage` and initializes pre-paint in `<head>` to avoid theme flash.

3. **Natural-Language "Mad-Libs" Fit Scout (`/scout`)**:
   - Modeled directly on `tally.bio/scout`: presents an inline sentence with interactive `0px` dropdown tokens:
     `WE NEED A [ROLE] TO BUILD [SYSTEM] FOR [STAGE] ON A [TIMELINE] TIMELINE`
   - Selecting any token immediately filters a **2-column hairline-ruled ledger** below showing the most relevant past projects, metrics, and a one-click `"Copy scoped brief"` / `"Start conversation →"` action.

4. **Dynamic Segmented Switchers & Density Steppers**:
   - **Window / Scope Switcher** (e.g., `6M | 1Y | 3Y | ALL` or `ALL | AI | DESIGN SYSTEMS | FULL-STACK`): immediately recalculates visible tiles, cluster averages, active counts, and legend bounds.
   - **Inline Density Stepper** (`PER CELL [ - 6 + ]`): lets visitors adjust how many items render per domain row in the Projects Map without leaving the page.

5. **Crisp `0px` Floating Tooltips & `.fill-sweep` Controls**:
   - Tooltips use `--tip` / `--tip-ink` with `--tip-border`, `0px` radius, `12px` text, and appear cleanly on hover **and** keyboard `:focus-visible`.
   - Primary text links/buttons may use `.fill-sweep` (left-to-right `0.3s ease-out` inverted ink wipe) rather than generic background color fades.

## Reference

- See [interaction-specs.md](./references/interaction-specs.md) for the View Transition helper, `Cmd/Ctrl+K` keyboard handler, and Mad-Libs Fit Scout state schema.
