export function getCurrentTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function toggleThemeWithTransition(nextDark?: boolean) {
  const root = document.documentElement;
  const apply = () => {
    const isDark = nextDark ?? !root.classList.contains('dark');
    root.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('zuraif-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('themechange', { detail: { isDark } }));
  };

  const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof doc.startViewTransition === 'function' && !reduceMotion) {
    doc.startViewTransition(apply);
  } else {
    apply();
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
