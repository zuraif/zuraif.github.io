# Visualization Implementation Reference

## 1. 45° Diagonal-Hatched SVG Pattern (Current/Partial Period)

Use inside the Shipping Velocity / Activity Histogram for the active month so visitors immediately distinguish complete periods from the current in-progress period:

```xml
<defs>
  <pattern id="tally-hatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
    <rect width="6" height="6" fill="color-mix(in oklab, var(--water-2) 16%, transparent)" />
    <line x1="0" y1="0" x2="0" y2="6" stroke="var(--water-2)" stroke-width="2" />
  </pattern>
</defs>
```

Apply `fill="url(#tally-hatch)"` and `stroke="var(--water-2)" stroke-width="1"` on the final bar, and `fill="var(--water-2)"` on completed bars.

## 2. Proportional-Height Stain Bar Formula

Instead of horizontal bar charts, encode magnitude in **bar height** (`minHeight = 22px` so labels always fit cleanly, `maxHeight = 98px` for the largest category):

```ts
export function computeStainBarHeight(value: number, maxValue: number): number {
  const MIN_H = 22;
  const MAX_H = 98;
  if (maxValue <= 0) return MIN_H;
  const ratio = Math.max(0, Math.min(1, value / maxValue));
  return Math.round(MIN_H + ratio * (MAX_H - MIN_H));
}
```

- Vertical gap between bars: `3px`.
- Left accent border: `6px solid var(--stain-<name>)`.
- Fill: `color-mix(in oklab, var(--stain-<name>) 10%, rgb(var(--paper)))`.
- Inside layout: Flex row (`align-items: center; justify-content: space-between; padding: 0 12px`), domain title on left (`13px` medium), formatted count on right (`13px tabular-nums`).

## 3. Perceptual OKLab Heatmap Coloring

Use OKLab mixing so tile saturation scales perceptually without muddy midtones:

```ts
export function getTileStyle(score: number, maxAbsScale: number, polarity: 'up' | 'down' | 'flat') {
  if (polarity === 'flat' || maxAbsScale <= 0) {
    return { backgroundColor: 'rgb(var(--g75))', color: 'rgb(var(--ink))' };
  }
  const intensity = Math.min(100, Math.round((Math.abs(score) / maxAbsScale) * 100));
  const token = polarity === 'up' ? 'var(--pol-up)' : 'var(--pol-down)';
  const onToken = polarity === 'up' ? 'var(--pol-up-on)' : 'var(--pol-down-on)';
  return {
    backgroundColor: `color-mix(in oklab, ${token} ${intensity}%, rgb(var(--paper)))`,
    color: intensity >= 55 ? onToken : 'rgb(var(--ink))',
  };
}
```

- Segment card container uses a restrained `8%` tint (`color-mix(in oklab, var(--pol-up) 8%, rgb(var(--paper)))`) with `1px solid rgb(var(--g200))` border and `8px` (`p-2`) padding.
- Keep tile labels compact (`11px` `font-semibold tracking-[-0.02em]`) above a `10px` `tabular-nums` value.

## 4. Generative Water-Ink `<canvas>` Strip

- Render a `100% × 14px` `<canvas>` inside a `1px solid rgb(var(--ink))` wrapper.
- Sample CSS variables `--water-pale`, `--water-0`, `--water-2`, and `--water-deep` via `getComputedStyle(document.documentElement)` whenever the theme toggles.
- Draw subtle horizontal sine-modulated scanlines or micro-dither columns (`2px`–`4px` steps) at `requestAnimationFrame` throttled (~24fps), or render a single deterministic frame if `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is true.
