import { useEffect, useRef } from 'react';

interface WaterStripProps {
  height?: number;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [26, 125, 184];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * Interactive oceanic ink-wash <canvas> strip modeled on tally.bio.
 * Renders a smooth horizontal gradient drift with a subtle carrier wave
 * that responds gently to cursor movement and Light/Dark polarity.
 */
export function WaterStrip({ height = 16, className = '' }: WaterStripProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef(0.5);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let phase = 0;
    let lastDraw = 0;

    const readPalette = () => {
      const styles = getComputedStyle(document.documentElement);
      return {
        pale: hexToRgb(styles.getPropertyValue('--water-pale') || '#dce7ea'),
        mid: hexToRgb(styles.getPropertyValue('--water-2') || '#1a7db8'),
        deep: hexToRgb(styles.getPropertyValue('--water-deep') || '#2488c4'),
      };
    };

    let palette = readPalette();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };

    const drawFrame = (tOffset: number) => {
      const w = canvas.width;
      const h = canvas.height;
      if (w <= 0 || h <= 0) return;

      const step = Math.max(2, Math.floor(w / 240));
      for (let x = 0; x < w; x += step) {
        const nx = x / w;
        const drift = Math.sin(nx * 5.5 + tOffset) * 0.09;
        const t = Math.max(0, Math.min(1, nx * 0.84 + 0.08 + drift));
        const r = Math.round(
          t < 0.5
            ? lerp(palette.pale[0], palette.mid[0], t * 2)
            : lerp(palette.mid[0], palette.deep[0], (t - 0.5) * 2)
        );
        const g = Math.round(
          t < 0.5
            ? lerp(palette.pale[1], palette.mid[1], t * 2)
            : lerp(palette.mid[1], palette.deep[1], (t - 0.5) * 2)
        );
        const b = Math.round(
          t < 0.5
            ? lerp(palette.pale[2], palette.mid[2], t * 2)
            : lerp(palette.mid[2], palette.deep[2], (t - 0.5) * 2)
        );
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, 0, step + 1, h);
      }

      // Subtle fluid hairline carrier wave
      const focus = pointerRef.current;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const nx = x / w;
        const env = Math.exp(-Math.abs(nx - focus) * 7);
        const amp = h * (0.16 + env * 0.18);
        const y = h * 0.5 + Math.sin(nx * 18 - tOffset * 2.1) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = Math.max(1, h * 0.055);
      ctx.stroke();
    };

    resize();
    drawFrame(0);

    const onThemeChange = () => {
      palette = readPalette();
      drawFrame(phase);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) {
        pointerRef.current = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('themechange', onThemeChange);
    canvas.addEventListener('pointermove', onPointer);

    if (!reduceMotion) {
      const loop = (now: number) => {
        if (now - lastDraw >= 36) {
          phase += 0.038;
          drawFrame(phase);
          lastDraw = now;
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('themechange', onThemeChange);
      canvas.removeEventListener('pointermove', onPointer);
    };
  }, [height]);

  return (
    <div
      className={`w-full border border-ink overflow-hidden ${className}`}
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full cursor-crosshair" />
    </div>
  );
}
