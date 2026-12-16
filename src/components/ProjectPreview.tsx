import { useEffect, useRef, useState } from 'react';
import type { LoadedProject } from '../utils/contentLoader';
import { CardSpark } from './CardSpark';

interface ProjectPreviewProps {
  project: LoadedProject;
  compact?: boolean;
}

/**
 * Progressive visual preview for project cards:
 * 1. Displays uploaded project photography / HD renders when present.
 * 2. Otherwise renders a domain-tailored animated canvas trace (`observer`, `ecg`, `sensors`, `path`).
 * 3. Falls back cleanly to the lightweight SVG `<CardSpark />` while loading, on error, or under reduced motion.
 */
export function ProjectPreview({ project, compact = false }: ProjectPreviewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const staticImage =
    project.images[0]?.src ??
    (project.slug === 'lastlink-lora-mesh'
      ? `${import.meta.env.BASE_URL}assets/lastlink/lastlink_enclosure_assembled.png`
      : null);

  const useCanvas = compact || !staticImage || imgFailed;

  useEffect(() => {
    if (!useCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    let raf = 0;
    let t = 0;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(160, rect.width);
      const h = Math.max(56, rect.height);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, w, h);

      // Faint baseline grid
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 20; x < w; x += 24) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      ctx.stroke();

      const accent =
        project.slug === 'ecg-cardiac-ml'
          ? isDark
            ? '#f87171'
            : '#dc2626'
          : project.slug === 'smart-waste-iot'
            ? isDark
              ? '#fbbf24'
              : '#d97706'
            : project.slug === 'eyantra-robotics'
              ? isDark
                ? '#a78bfa'
                : '#7c3aed'
              : isDark
                ? '#38bdf8'
                : '#0284c7';

      const midY = h * 0.52;

      if (project.slug === 'ecg-cardiac-ml') {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= w; i += 2) {
          const phase = ((i / w) * 2.4 + t * 0.45) % 1;
          let y = 0;
          if (phase > 0.18 && phase < 0.25) y = -3.5 * Math.sin(((phase - 0.18) / 0.07) * Math.PI);
          else if (phase >= 0.34 && phase < 0.37) y = 4.5;
          else if (phase >= 0.37 && phase < 0.41) y = -h * 0.34 * Math.sin(((phase - 0.37) / 0.04) * Math.PI);
          else if (phase >= 0.41 && phase < 0.45) y = h * 0.14;
          else if (phase > 0.56 && phase < 0.68) y = -5.5 * Math.sin(((phase - 0.56) / 0.12) * Math.PI);
          const py = midY + y;
          if (i === 0) ctx.moveTo(i, py);
          else ctx.lineTo(i, py);
        }
        ctx.stroke();
      } else if (project.slug === 'mit-reactor-observer') {
        const channels = [0, 0.7, 1.4, 2.1];
        channels.forEach((offset, idx) => {
          ctx.strokeStyle = idx === 0 ? accent : isDark ? 'rgba(52,211,153,0.45)' : 'rgba(5,150,105,0.42)';
          ctx.lineWidth = idx === 0 ? 1.6 : 1.1;
          ctx.beginPath();
          for (let i = 0; i <= w; i += 3) {
            const xNorm = i / w;
            const env = Math.exp(-xNorm * 2.6);
            const py = midY + env * Math.sin(xNorm * 14 - t * 2.2 + offset) * (h * 0.32);
            if (i === 0) ctx.moveTo(i, py);
            else ctx.lineTo(i, py);
          }
          ctx.stroke();
        });
      } else if (project.slug === 'lastlink-lora-mesh') {
        // 433 MHz LoRa RF chirp / packet burst waveform across nodes
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= w; i += 2) {
          const u = i / w;
          const burst = Math.exp(-Math.pow((u - ((t * 0.35) % 1)) * 5, 2));
          const py = midY + Math.sin(u * 42 - t * 6) * (4 + burst * (h * 0.34));
          if (i === 0) ctx.moveTo(i, py);
          else ctx.lineTo(i, py);
        }
        ctx.stroke();
      } else if (project.slug === 'smart-waste-iot') {
        const bars = 3;
        const barW = Math.min(44, (w - 48) / bars);
        const startX = (w - bars * barW - (bars - 1) * 14) / 2;
        for (let b = 0; b < bars; b++) {
          const val = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.6 + b * 1.7));
          const bh = val * (h - 22);
          const bx = startX + b * (barW + 14);
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
          ctx.fillRect(bx, 10, barW, h - 20);
          ctx.fillStyle = accent;
          ctx.fillRect(bx, h - 10 - bh, barW, bh);
        }
      } else {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= w; i += 3) {
          const u = i / w;
          const py = midY + Math.sin(u * 10 + t * 1.8) * (h * 0.24);
          if (i === 0) ctx.moveTo(i, py);
          else ctx.lineTo(i, py);
        }
        ctx.stroke();
      }

      t += 0.018;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [project.slug, useCanvas]);

  const heightClass = compact ? 'h-16' : 'h-24';

  if (!useCanvas && staticImage && !imgFailed) {
    return (
      <div className={`relative rounded-lg border border-g200 ${heightClass} overflow-hidden stage-grid-bg flex items-center justify-center`}>
        {!imgLoaded && (
          <div className="absolute inset-0 flex items-center justify-center px-2 opacity-65">
            <CardSpark slug={project.slug} />
          </div>
        )}
        <img
          src={staticImage}
          alt={project.shortTitle}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          className={`w-full h-full transition-all duration-300 group-hover:scale-[1.04] ${
            compact ? 'object-cover object-[50%_45%]' : 'object-contain p-1.5'
          } ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative rounded-lg border border-g200 ${heightClass} overflow-hidden stage-grid-bg`}>
      <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />
      <noscript>
        <CardSpark slug={project.slug} />
      </noscript>
    </div>
  );
}
