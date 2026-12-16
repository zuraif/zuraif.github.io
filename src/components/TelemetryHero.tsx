import { useEffect, useRef, useState } from 'react';

type HeroMode = 'observer' | 'mesh';

interface MeshNode {
  id: number;
  nx: number; // normalized 0..1
  ny: number; // normalized 0..1
  x: number;
  y: number;
  flash: number; // 0..1
}

interface PacketWave {
  id: number;
  originX: number;
  originY: number;
  radius: number;
  maxRadius: number;
  visited: Set<number>;
  hops: number;
}

const NODE_LAYOUT: [number, number][] = [
  [0.08, 0.34],
  [0.14, 0.72],
  [0.22, 0.48],
  [0.3, 0.25],
  [0.34, 0.76],
  [0.44, 0.45],
  [0.5, 0.22],
  [0.54, 0.74],
  [0.64, 0.42],
  [0.7, 0.72],
  [0.76, 0.26],
  [0.83, 0.56],
  [0.9, 0.3],
  [0.93, 0.72],
  [0.6, 0.56],
];

const ZETA = 0.68;
const OMEGA_N = 10.5;
const HISTORY_LEN = 220;
const LINK_DIST = 110;

export function TelemetryHero() {
  const [mode, setMode] = useState<HeroMode>('observer');
  const [interacted, setInteracted] = useState(false);

  // Live HUD readout states (throttled cleanly to ~15Hz so React never thrashes)
  const [errorReadout, setErrorReadout] = useState('+0.000');
  const [isTransient, setIsTransient] = useState(false);
  const [hopCount, setHopCount] = useState(0);
  const [meshBusy, setMeshBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<HeroMode>(mode);
  modeRef.current = mode;
  const reduceMotionRef = useRef(false);
  const renderStaticRef = useRef<(() => void) | null>(null);

  // Shared mutable simulation refs
  const pointerRef = useRef<{ active: boolean; nx: number; ny: number; hoveredNode: number | null }>({
    active: false,
    nx: 0.5,
    ny: 0.5,
    hoveredNode: null,
  });

  // Observer physics state: output y, velocity vy, estimated state xHat, history ring
  const obsRef = useRef({
    y: 0,
    vy: 0,
    xHat: 0,
    vxHat: 0,
    impulse: 0,
    yHistory: new Array<number>(HISTORY_LEN).fill(0),
    xHatHistory: new Array<number>(HISTORY_LEN).fill(0),
  });

  // Mesh simulation state
  const meshRef = useRef<{
    nodes: MeshNode[];
    waves: PacketWave[];
    nextPacketId: number;
    totalHops: number;
  }>({
    nodes: NODE_LAYOUT.map(([nx, ny], idx) => ({
      id: idx,
      nx,
      ny,
      x: 0,
      y: 0,
      flash: 0,
    })),
    waves: [],
    nextPacketId: 1,
    totalHops: 0,
  });

  const triggerPacket = (x: number, y: number) => {
    const m = meshRef.current;
    // Find nearest node to origin
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < m.nodes.length; i++) {
      const dx = m.nodes[i].x - x;
      const dy = m.nodes[i].y - y;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const origin = m.nodes[bestIdx];
    origin.flash = 1;
    m.totalHops += 1;
    const pid = m.nextPacketId++;
    m.waves.push({
      id: pid,
      originX: origin.x,
      originY: origin.y,
      radius: 4,
      maxRadius: 210,
      visited: new Set<number>([origin.id]),
      hops: 1,
    });
    // Keep active wave queue bounded
    if (m.waves.length > 6) m.waves.shift();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reduceMotionRef.current = reduceMotion;
    let rafId = 0;
    let lastTime = performance.now();
    let lastHudUpdate = 0;
    let logicalW = 600;
    let logicalH = 136;

    const readColors = () => {
      const isDark = document.documentElement.classList.contains('dark');
      return isDark
        ? {
            bg: '#080808',
            grid: 'rgba(255, 255, 255, 0.035)',
            setpoint: 'rgba(255, 255, 255, 0.16)',
            yTrace: '#38bdf8',
            xHatTrace: 'rgba(52, 211, 153, 0.78)',
            nodeIdle: 'rgba(255, 255, 255, 0.32)',
            nodeLink: 'rgba(255, 255, 255, 0.09)',
            nodeFlash: '#38bdf8',
            wave: 'rgba(56, 189, 248, 0.45)',
          }
        : {
            bg: '#f8f8f8',
            grid: 'rgba(0, 0, 0, 0.045)',
            setpoint: 'rgba(0, 0, 0, 0.18)',
            yTrace: '#0284c7',
            xHatTrace: 'rgba(5, 150, 105, 0.82)',
            nodeIdle: 'rgba(0, 0, 0, 0.35)',
            nodeLink: 'rgba(0, 0, 0, 0.10)',
            nodeFlash: '#0284c7',
            wave: 'rgba(2, 132, 199, 0.45)',
          };
    };

    let colors = readColors();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.max(240, rect.width);
      logicalH = Math.max(120, rect.height);
      canvas.width = Math.floor(logicalW * dpr);
      canvas.height = Math.floor(logicalH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Reposition mesh nodes smoothly inside padded canvas
      const padX = 24;
      const padTop = 34;
      const padBottom = 18;
      const usableW = Math.max(100, logicalW - padX * 2);
      const usableH = Math.max(40, logicalH - padTop - padBottom);
      for (const node of meshRef.current.nodes) {
        node.x = padX + node.nx * usableW;
        node.y = padTop + node.ny * usableH;
      }
    };

    const drawGrid = () => {
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, logicalW, logicalH);

      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= logicalW; x += 24) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, logicalH);
      }
      for (let y = 0; y <= logicalH; y += 24) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(logicalW, y + 0.5);
      }
      ctx.stroke();
    };

    const stepObserver = (dt: number) => {
      const s = obsRef.current;
      const ptr = pointerRef.current;

      // Target disturbance from cursor position (normalized -1..+1 around vertical center)
      let distTarget = 0;
      if (ptr.active) {
        const centered = (ptr.ny - 0.5) * 2; // -1..+1
        distTarget = Math.max(-0.85, Math.min(0.85, centered * 0.95));
      }

      // 2nd-order damped harmonic oscillator: y'' + 2*zeta*wn*y' + wn^2*(y - target) = 0
      const ay =
        -2 * ZETA * OMEGA_N * s.vy -
        OMEGA_N * OMEGA_N * (s.y - distTarget) +
        s.impulse;
      s.impulse *= Math.exp(-dt * 18);
      s.vy += ay * dt;
      s.y += s.vy * dt;

      // Secondary observer xHat tracking y with slight phase dynamics
      const axHat =
        -2 * 0.82 * (OMEGA_N * 0.85) * s.vxHat -
        Math.pow(OMEGA_N * 0.85, 2) * (s.xHat - s.y);
      s.vxHat += axHat * dt;
      s.xHat += s.vxHat * dt;

      s.yHistory.shift();
      s.yHistory.push(s.y);
      s.xHatHistory.shift();
      s.xHatHistory.push(s.xHat);
    };

    const drawObserver = () => {
      const s = obsRef.current;
      const centerY = logicalH * 0.56;
      const scaleY = logicalH * 0.34;

      // Dashed reference setpoint line r(t) = 0
      ctx.save();
      ctx.strokeStyle = colors.setpoint;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(logicalW, centerY);
      ctx.stroke();
      ctx.restore();

      // Secondary estimated state xHat(t)
      ctx.strokeStyle = colors.xHatTrace;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < HISTORY_LEN; i++) {
        const x = (i / (HISTORY_LEN - 1)) * logicalW;
        const y = centerY + s.xHatHistory[i] * scaleY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Primary output y(t)
      ctx.strokeStyle = colors.yTrace;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < HISTORY_LEN; i++) {
        const x = (i / (HISTORY_LEN - 1)) * logicalW;
        const y = centerY + s.yHistory[i] * scaleY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Current sample marker on right edge
      const lastY = centerY + s.yHistory[HISTORY_LEN - 1] * scaleY;
      ctx.fillStyle = colors.yTrace;
      ctx.beginPath();
      ctx.arc(logicalW - 2, lastY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    };

    const stepMesh = (dt: number) => {
      const m = meshRef.current;

      for (const node of m.nodes) {
        if (node.flash > 0) {
          node.flash = Math.max(0, node.flash - dt * 2.1);
        }
      }

      const nextWaves: PacketWave[] = [];
      for (const w of m.waves) {
        w.radius += dt * 190;

        // Check newly reached nodes with duplicate suppression per packet id
        for (const node of m.nodes) {
          if (w.visited.has(node.id)) continue;
          const distFromOrigin = Math.hypot(node.x - w.originX, node.y - w.originY);
          if (distFromOrigin <= w.radius && distFromOrigin <= LINK_DIST * 1.45) {
            w.visited.add(node.id);
            node.flash = 1;
            m.totalHops += 1;
            // Spawn staggered secondary hop if still under hop cap
            if (w.hops < 3) {
              nextWaves.push({
                id: w.id,
                originX: node.x,
                originY: node.y,
                radius: 4,
                maxRadius: LINK_DIST * 1.25,
                visited: w.visited,
                hops: w.hops + 1,
              });
            }
          }
        }

        if (w.radius < w.maxRadius) {
          nextWaves.push(w);
        }
      }
      m.waves = nextWaves.slice(0, 14);
    };

    const drawMesh = () => {
      const m = meshRef.current;

      // Draw proximity links (< 110px)
      ctx.strokeStyle = colors.nodeLink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < m.nodes.length; i++) {
        for (let j = i + 1; j < m.nodes.length; j++) {
          const a = m.nodes[i];
          const b = m.nodes[j];
          if (Math.hypot(a.x - b.x, a.y - b.y) < LINK_DIST) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
        }
      }
      ctx.stroke();

      // Draw expanding RF wavefronts
      for (const w of m.waves) {
        const alpha = Math.max(0, 1 - w.radius / w.maxRadius) * 0.55;
        ctx.strokeStyle = colors.wave.replace(/[\d.]+\)$/, `${alpha.toFixed(2)})`);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(w.originX, w.originY, w.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw hardware nodes
      for (const node of m.nodes) {
        if (node.flash > 0.05) {
          ctx.fillStyle = colors.nodeFlash;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 3 + node.flash * 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = colors.nodeIdle;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const renderStatic = () => {
      drawGrid();
      if (modeRef.current === 'observer') {
        // Static damped curve for reduced motion
        const s = obsRef.current;
        for (let i = 0; i < HISTORY_LEN; i++) {
          const t = i / HISTORY_LEN;
          s.yHistory[i] = Math.exp(-t * 4.5) * Math.sin(t * 22) * 0.55;
          s.xHatHistory[i] = Math.exp(-t * 4.5) * Math.sin(t * 22 - 0.35) * 0.48;
        }
        drawObserver();
      } else {
        drawMesh();
      }
    };

    renderStaticRef.current = renderStatic;
    resize();

    const onThemeChange = () => {
      colors = readColors();
      if (reduceMotion) renderStatic();
    };

    const handleResize = () => {
      resize();
      if (reduceMotion) renderStatic();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      ro = new ResizeObserver(handleResize);
      ro.observe(canvas.parentElement);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('themechange', onThemeChange);

    if (reduceMotion) {
      renderStatic();
    } else {
      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        drawGrid();
        if (modeRef.current === 'observer') {
          stepObserver(dt);
          drawObserver();
        } else {
          stepMesh(dt);
          drawMesh();
        }

        // Throttled HUD updates (~15Hz)
        if (now - lastHudUpdate >= 66) {
          lastHudUpdate = now;
          if (modeRef.current === 'observer') {
            const err = obsRef.current.y;
            const formatted = `${err >= 0 ? '+' : ''}${err.toFixed(3)}`;
            setErrorReadout(formatted);
            setIsTransient(Math.abs(err) > 0.04);
          } else {
            setHopCount(meshRef.current.totalHops);
            setMeshBusy(meshRef.current.waves.length > 0);
          }
        }

        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      renderStaticRef.current = null;
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('themechange', onThemeChange);
    };
  }, []);

  useEffect(() => {
    if (reduceMotionRef.current) {
      renderStaticRef.current?.();
    }
  }, [mode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, y / Math.max(1, rect.height)));

    pointerRef.current.active = true;
    pointerRef.current.nx = nx;
    pointerRef.current.ny = ny;
    if (!interacted) setInteracted(true);

    if (mode === 'mesh') {
      const m = meshRef.current;
      let hit: number | null = null;
      for (const node of m.nodes) {
        if (Math.hypot(node.x - x, node.y - y) <= 14) {
          hit = node.id;
          break;
        }
      }
      if (hit !== null && pointerRef.current.hoveredNode !== hit) {
        pointerRef.current.hoveredNode = hit;
        triggerPacket(x, y);
      } else if (hit === null) {
        pointerRef.current.hoveredNode = null;
      }
    }
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    pointerRef.current.hoveredNode = null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!interacted) setInteracted(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'observer') {
      const dir = y / Math.max(1, rect.height) < 0.56 ? -1 : 1;
      obsRef.current.impulse += dir * 68;
      obsRef.current.vy += dir * 3.4;
    } else {
      triggerPacket(x, y);
    }
  };

  return (
    <section
      aria-label="Interactive engineering telemetry"
      className="rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] overflow-hidden tally-reveal"
    >
      {/* 136px Interactive Canvas Stage */}
      <div className="relative h-[136px] w-full select-none">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleCanvasClick}
          className="block w-full h-full cursor-crosshair"
        />

        {/* Top Overlay Chrome: Live Readout (Left) + Mode Switch (Right) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] leading-none">
          {mode === 'observer' ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[rgb(var(--g700))]">
              <span>
                e(t): <strong className="text-[rgb(var(--ink))] font-medium">{errorReadout}</strong>
              </span>
              <span className="opacity-40">|</span>
              <span>ζ: {ZETA.toFixed(2)}</span>
              <span className="opacity-40">|</span>
              <span>
                STATE:{' '}
                <strong
                  style={{
                    color: isTransient ? 'var(--hud-warn)' : 'var(--hud-ok)',
                  }}
                >
                  {isTransient ? 'TRANSIENT' : 'LOCKED'}
                </strong>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[rgb(var(--g700))]">
              <span>BAND: 433.0 MHz</span>
              <span className="opacity-40">|</span>
              <span>FRAME: 44B</span>
              <span className="opacity-40">|</span>
              <span>
                HOPS: <strong className="text-[rgb(var(--ink))] font-medium">{hopCount}</strong>
              </span>
              <span className="opacity-40">|</span>
              <span>
                ACK:{' '}
                <strong style={{ color: meshBusy ? 'var(--hud-tx)' : 'var(--hud-ok)' }}>
                  {meshBusy ? 'TX' : 'OK'}
                </strong>
              </span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="pointer-events-auto flex items-center gap-1.5" role="tablist" aria-label="Telemetry simulation mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'observer'}
              onClick={(e) => {
                e.stopPropagation();
                setMode('observer');
              }}
              className={`px-1.5 py-1 font-mono text-[10px] tracking-[0.04em] border transition-colors cursor-pointer ${
                mode === 'observer'
                  ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : 'border-g200 bg-[rgb(var(--paper))]/80 text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] hover:border-ink'
              }`}
            >
              [ 01 OBSERVER ]
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'mesh'}
              onClick={(e) => {
                e.stopPropagation();
                setMode('mesh');
              }}
              className={`px-1.5 py-1 font-mono text-[10px] tracking-[0.04em] border transition-colors cursor-pointer ${
                mode === 'mesh'
                  ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : 'border-g200 bg-[rgb(var(--paper))]/80 text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] hover:border-ink'
              }`}
            >
              [ 02 433MHz MESH ]
            </button>
          </div>
        </div>

        {/* Bottom-Right Subtle Prompt (fades after first interaction) */}
        <div
          className={`pointer-events-none absolute bottom-2 right-3 font-mono text-[10px] text-[rgb(var(--g500))] transition-opacity duration-500 ${
            interacted ? 'opacity-0' : 'opacity-85'
          }`}
        >
          {mode === 'observer'
            ? '[ move / click to disturb setpoint ]'
            : '[ click / hover nodes to transmit 44B packet ]'}
        </div>
      </div>

      {/* Integrated Bottom Credential Strip (36px on sm+, clean wrap on <640px mobile) */}
      <div className="min-h-[36px] sm:h-[36px] px-3 py-2 sm:py-0 border-t border-g200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 font-mono text-[11px]">
        <span className="uppercase tracking-[0.08em] text-[rgb(var(--g500))] truncate">
          CONTROL SYSTEMS · EMBEDDED RF · SIGNAL ML
        </span>
        <span className="text-[rgb(var(--ink))] font-medium shrink-0">
          MIT Manipal Intern · DRDO LRDE Top 80 · 9.00 GPA
        </span>
      </div>
    </section>
  );
}
