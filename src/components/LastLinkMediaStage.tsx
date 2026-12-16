import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ExternalLink, Volume2, VolumeX, ZoomIn } from 'lucide-react';
import type { ProjectImage, ProjectStage } from '../utils/contentLoader';

const LastLinkPcb3D = lazy(() =>
  import('./LastLinkPcb3D').then((m) => ({ default: m.LastLinkPcb3D }))
);

interface ProjectMediaStageProps {
  stages: ProjectStage[];
  projectTitle: string;
  liveUrl?: string;
  onZoomImage?: (img: ProjectImage) => void;
}

function resolveStageSrc(raw?: string): string {
  if (!raw) return '';
  if (/^(https?:|data:|blob:|\/|\.)/i.test(raw)) {
    return raw;
  }
  return `${import.meta.env.BASE_URL}${raw}`;
}

/**
 * Dynamic, viewport-constrained visual showcase driven by project `stages` / `media` frontmatter.
 * Renders only configured tabs (zero empty placeholders) using `clamp(300px, 46vh, 450px)` height.
 */
export function LastLinkMediaStage({
  stages,
  projectTitle,
  liveUrl,
  onZoomImage,
}: ProjectMediaStageProps) {
  const [activeId, setActiveId] = useState<string>(() => stages[0]?.id ?? '');
  const [muted, setMuted] = useState(true);
  const [videoHover, setVideoHover] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!stages.some((s) => s.id === activeId)) {
      setActiveId(stages[0]?.id ?? '');
    }
  }, [stages, activeId]);

  useEffect(() => {
    const onOpen3d = () => {
      const pcbTab = stages.find((s) => s.type === 'pcb3d');
      if (pcbTab) {
        setActiveId(pcbTab.id);
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('lastlink:toggle-enclosure'));
        }, 120);
      }
    };
    window.addEventListener('lastlink:open-3d-enclosure', onOpen3d);
    return () => window.removeEventListener('lastlink:open-3d-enclosure', onOpen3d);
  }, [stages]);

  if (stages.length === 0) return null;

  const activeStage = stages.find((s) => s.id === activeId) ?? stages[0];
  const resolvedSrc = resolveStageSrc(activeStage.src);
  const fallbackTargets = stages.filter((s) => s.id !== activeStage.id);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const hintLabel =
    activeStage.hint ||
    (activeStage.type === 'pcb3d'
      ? 'INTERACTIVE KICAD STEP + MODULE STACK'
      : activeStage.type === 'iframe'
        ? 'EMBEDDED SIMULATOR'
        : 'CONTAINED STAGE');

  return (
    <section
      aria-label={`${projectTitle} interactive media showcase`}
      className="mt-6 rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-md)] overflow-hidden"
    >
      {/* Dynamic Monospace Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-g200 bg-[rgb(var(--g50))] px-2.5 py-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label={`${projectTitle} showcase tabs`}
        >
          {stages.map((item) => {
            const active = item.id === activeStage.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(item.id)}
                className={`px-3 py-1.5 rounded-md font-mono text-[11px] tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                    : 'text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] hover:bg-[rgb(var(--g100))]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.08em] text-[rgb(var(--g500))] pr-1.5">
          {hintLabel}
        </span>
      </div>

      {/* Stage Type: Video */}
      {activeStage.type === 'video' && (
        <div
          className="relative w-full h-[clamp(300px,46vh,450px)] stage-grid-bg overflow-hidden"
          onMouseEnter={() => setVideoHover(true)}
          onMouseLeave={() => setVideoHover(false)}
        >
          {resolvedSrc && !failedSrcs[resolvedSrc] ? (
            <>
              <video
                ref={videoRef}
                src={resolvedSrc}
                preload="metadata"
                autoPlay
                muted={muted}
                loop
                playsInline
                controls={videoHover || !muted}
                onTouchStart={() => setVideoHover(true)}
                onError={() =>
                  setFailedSrcs((prev) => ({ ...prev, [resolvedSrc]: true }))
                }
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute demo video' : 'Mute demo video'}
                className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-ink bg-[rgb(var(--paper))]/85 backdrop-blur-md text-[rgb(var(--ink))] hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))] font-mono text-[11px] cursor-pointer transition-colors"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{muted ? 'Unmute' : 'Sound'}</span>
              </button>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center stage-grid-bg">
              <div className="font-mono text-[12px] font-semibold text-[rgb(var(--ink))]">
                {activeStage.caption || 'Story & Field Demo Video'} — Asset Unavailable
              </div>
              {resolvedSrc && (
                <p className="mt-1 text-[12px] text-[rgb(var(--g500))] max-w-[440px]">
                  Expected media path: <span className="font-mono">{resolvedSrc}</span>
                </p>
              )}
              {fallbackTargets.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  {fallbackTargets.map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => setActiveId(target.id)}
                      className="px-3 py-1.5 border border-ink fill-sweep font-mono text-[11px] cursor-pointer"
                    >
                      Open {target.label} →
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Stage Type: Image or Animated GIF (strictly object-contain, zero clipping) */}
      {(activeStage.type === 'image' || activeStage.type === 'gif') && (
        <div className="relative w-full h-[clamp(300px,46vh,450px)] stage-grid-bg overflow-hidden flex items-center justify-center">
          <img
            src={resolvedSrc}
            alt={activeStage.caption || activeStage.label}
            className="w-full h-full object-contain"
          />
          {activeStage.caption && (
            <div className="pointer-events-none absolute bottom-3 left-3 max-w-[75%] px-2.5 py-1 border border-g200 bg-[rgb(var(--paper))]/85 backdrop-blur-md font-mono text-[11px] text-[rgb(var(--ink))] truncate">
              {activeStage.caption}
            </div>
          )}
          {onZoomImage && resolvedSrc && (
            <button
              type="button"
              onClick={() =>
                onZoomImage({
                  src: resolvedSrc,
                  filename: activeStage.id,
                  caption: activeStage.caption || projectTitle,
                })
              }
              aria-label="Inspect full-resolution image"
              className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-ink bg-[rgb(var(--paper))]/85 backdrop-blur-md text-[rgb(var(--ink))] hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))] font-mono text-[11px] cursor-pointer transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Zoom</span>
            </button>
          )}
        </div>
      )}

      {/* Stage Type: Interactive 3D KiCad STEP PCB + Daughterboards + Enclosure */}
      {activeStage.type === 'pcb3d' && (
        <Suspense
          fallback={
            <div className="h-[clamp(300px,46vh,450px)] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))] stage-grid-bg">
              Initializing 3D KiCad PCB viewport...
            </div>
          }
        >
          <LastLinkPcb3D />
        </Suspense>
      )}

      {/* Stage Type: Interactive Digital Twin / Live Embed */}
      {activeStage.type === 'iframe' && (
        <div className="relative w-full h-[clamp(300px,46vh,450px)] stage-grid-bg overflow-hidden">
          {resolvedSrc || liveUrl ? (
            <>
              <iframe
                src={resolvedSrc || liveUrl}
                title={activeStage.caption || `${projectTitle} interactive embed`}
                className="w-full h-full border-0 bg-white"
                allowFullScreen
              />
              <a
                href={resolvedSrc || liveUrl}
                target="_blank"
                rel="noreferrer"
                className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-ink bg-[rgb(var(--paper))]/85 backdrop-blur-md text-[rgb(var(--ink))] hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))] font-mono text-[11px] transition-colors"
              >
                <span>Open Fullscreen</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[13px] text-[rgb(var(--g500))]">
              Interactive embed URL not configured.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
