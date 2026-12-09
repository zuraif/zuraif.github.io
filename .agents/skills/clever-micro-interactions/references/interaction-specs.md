# Interaction Specifications & Snippets

## 1. Zero-Flash View Transition Theme Toggle

```ts
export function toggleThemeWithTransition(nextDark?: boolean) {
  const root = document.documentElement;
  const apply = () => {
    const isDark = nextDark ?? !root.classList.contains('dark');
    root.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('portfolio-theme', isDark ? 'dark' : 'light');
    } catch {}
    window.dispatchEvent(new CustomEvent('themechange', { detail: { isDark } }));
  };

  if (
    typeof document !== 'undefined' &&
    'startViewTransition' in document &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(apply);
  } else {
    apply();
  }
}
```

## 2. Global `Cmd/Ctrl + K` Listener Rules

- Bind `keydown` on `window`: trigger when `(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'`.
- Call `e.preventDefault()` so browser address-bar focus doesn't hijack `Ctrl+K`.
- Trap focus inside the open modal, restore focus to the trigger button on `Esc`, and close on backdrop click.

## 3. Mad-Libs Fit Scout State Model

```ts
export interface FitScoutQuery {
  role: 'Product Engineer' | 'Design Systems Lead' | 'AI Systems Architect' | 'Not set';
  scope: '0-to-1 Product' | 'Design System' | 'AI Agent Workflow' | 'Data Terminal' | 'Not set';
  stage: 'Early Startup' | 'Growth Team' | 'Research Lab' | 'Not set';
  timeline: 'Immediate' | 'This Quarter' | 'Advisory' | 'Not set';
}
```

- Every project record in the portfolio data layer should declare matching tags (`roles`, `scopes`, `stages`) plus 1–2 concrete outcome metrics so `/scout` always produces truthful, non-empty matches—or states plainly `"0 exact matches — widen Scope or Stage"` (never fake matches).

## 4. `SHARE` / Copy-Link Feedback

- Clicking `SHARE` on any section copies the deep-linked URL (including query params such as `?window=1Y&view=map`) to the clipboard and swaps the uppercase micro-label from `SHARE` to `COPIED ✓` for `1800ms`.
