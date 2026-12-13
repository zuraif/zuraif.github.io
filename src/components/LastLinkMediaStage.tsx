import { lazy, Suspense, useRef, useState } from 'react';
import { ExternalLink, Volume2, VolumeX } from 'lucide-react';

const LastLinkPcb3D = lazy(() =>
  import('./LastLinkPcb3D').then((m) => ({ default: m.LastLinkPcb3D }))
);

type StageTab = 'demo' | 'pcb3d' | 'twin';

interface LastLinkMediaStageProps {
  liveUrl?: string;
}

export function LastLinkMediaStage({ liveUrl }: LastLinkMediaStageProps) {
  const [tab, setTab] = useState<StageTab>('demo');
  const [muted, setMuted] = useState(true);
  const [videoHover, setVideoHover] = useState(false);
  const [videoMissing, setVideoMissing] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const base = import.meta.env.BASE_URL;
  const videoSrc = `${base}assets/lastlink/map-story-web.mp4`;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  return (
    <section
      aria-label="LastLink media and 3D hardware showcase"
      className="mt-6 border border-ink bg-[rgb(var(--paper))]"
    >
      {/* Monospace Switcher Tabs: 01 Video -> 02 3D PCB & Enclosure -> 03 Live Digital Twin */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-g200 bg-[rgb(var(--g50))] px-2.5 py-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="LastLink showcase stages"
        >
          {(
            [
              { id: 'demo', label: '01 / STORY & DEMO' },
              { id: 'pcb3d', label: '02 / 3D PCB & ENCLOSURE' },
              { id: 'twin', label: '03 / LIVE DIGITAL TWIN' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 font-mono text-[11px] tracking-[0.04em] transition-colors cursor-pointer ${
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
          {tab === 'pcb3d' ? 'INTERACTIVE KICAD STEP + MODULE STACK' : '16:9 STAGE'}
        </span>
      </div>

      {/* Tab 1: Story & Demo Video */}
      {tab === 'demo' && (
        <div
          className="relative aspect-video w-full bg-[rgb(var(--g50))] overflow-hidden"
          onMouseEnter={() => setVideoHover(true)}
          onMouseLeave={() => setVideoHover(false)}
        >
          {!videoMissing ? (
            <>
              <video
                ref={videoRef}
                src={videoSrc}
                preload="metadata"
                autoPlay
                muted={muted}
                loop
                playsInline
                controls={videoHover || !muted}
                onTouchStart={() => setVideoHover(true)}
                onError={() => setVideoMissing(true)}
                className="w-full h-full object-cover bg-black"
              />
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute demo video' : 'Mute demo video'}
                className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-ink bg-[rgb(var(--paper))]/90 hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))] font-mono text-[11px] cursor-pointer transition-colors"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{muted ? 'Unmute' : 'Sound'}</span>
              </button>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[rgb(var(--g50))]">
              <svg viewBox="0 0 120 64" className="w-24 h-12 mb-3 text-[rgb(var(--g400))]" fill="none">
                <rect x="2" y="2" width="116" height="60" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
                <polygon points="52,20 74,32 52,44" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              <div className="font-mono text-[12px] font-semibold text-[rgb(var(--ink))]">
                Story &amp; Field Demo Video — Asset Pending
              </div>
              <p className="mt-1 text-[12px] text-[rgb(var(--g500))] max-w-[440px]">
                Drop <span className="font-mono">public/assets/lastlink/map-story-web.mp4</span> to play the 16:9 demo here, or inspect the interactive 3D PCB and Digital Twin directly:
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('pcb3d')}
                  className="px-3 py-1.5 border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-mono text-[11px] cursor-pointer"
                >
                  Open 02 / 3D PCB &amp; Enclosure →
                </button>
                {liveUrl && (
                  <button
                    type="button"
                    onClick={() => setTab('twin')}
                    className="px-3 py-1.5 border border-ink fill-sweep font-mono text-[11px] cursor-pointer"
                  >
                    Open 03 / Live Digital Twin →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Interactive 3D KiCad STEP PCB + Daughterboards + Enclosure */}
      {tab === 'pcb3d' && (
        <Suspense
          fallback={
            <div className="h-[500px] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))]">
              Initializing 3D KiCad PCB viewport...
            </div>
          }
        >
          <LastLinkPcb3D />
        </Suspense>
      )}

      {/* Tab 3: Interactive Live Digital Twin Iframe */}
      {tab === 'twin' && (
        <div className="relative aspect-video w-full bg-[rgb(var(--g50))] overflow-hidden">
          {liveUrl ? (
            <>
              <iframe
                src={liveUrl}
                title="LastLink 433 MHz Interactive Digital Twin"
                className="w-full h-full border-0 bg-white"
                allowFullScreen
              />
              <a
                href={liveUrl}
                target="_blank"
                rel="noreferrer"
                className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-ink bg-[rgb(var(--paper))]/95 hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))] font-mono text-[11px] transition-colors"
              >
                <span>Open Fullscreen</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[13px] text-[rgb(var(--g500))]">
              Digital Twin URL not configured.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
