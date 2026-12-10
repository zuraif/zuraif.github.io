import { useRef, useState } from 'react';
import { ExternalLink, Volume2, VolumeX, ZoomIn } from 'lucide-react';
import type { ProjectImage } from '../utils/contentLoader';

type StageTab = 'demo' | 'twin' | 'cad';

interface LastLinkMediaStageProps {
  liveUrl?: string;
  onZoomImage: (img: ProjectImage) => void;
}

export function LastLinkMediaStage({ liveUrl, onZoomImage }: LastLinkMediaStageProps) {
  const [tab, setTab] = useState<StageTab>('demo');
  const [muted, setMuted] = useState(true);
  const [videoHover, setVideoHover] = useState(false);
  const [videoMissing, setVideoMissing] = useState(false);
  const [pcbMissing, setPcbMissing] = useState(false);
  const [encMissing, setEncMissing] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const base = import.meta.env.BASE_URL;
  const videoSrc = `${base}assets/lastlink/map-story-web.mp4`;
  const pcbSrc = `${base}assets/lastlink/pcb-3d.png`;
  const encSrc = `${base}assets/lastlink/enclosure-cad.png`;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  return (
    <section aria-label="LastLink media showcase" className="mt-6 border border-ink bg-[rgb(var(--paper))]">
      {/* Monospace Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-g200 bg-[rgb(var(--g50))] px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'demo', label: '01 / STORY & DEMO' },
              { id: 'twin', label: '02 / LIVE DIGITAL TWIN' },
              { id: 'cad', label: '03 / PCB & ENCLOSURE CAD' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-1.5 font-mono text-[11px] tracking-[0.04em] transition-colors cursor-pointer ${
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
          16:9 STAGE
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
                autoPlay
                muted={muted}
                loop
                playsInline
                controls={videoHover}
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
              <p className="mt-1 text-[12px] text-[rgb(var(--g500))] max-w-[420px]">
                Drop <span className="font-mono">public/assets/lastlink/map-story-web.mp4</span> to render the 16:9 demo automatically, or test the simulator live in Tab 02.
              </p>
              {liveUrl && (
                <button
                  type="button"
                  onClick={() => setTab('twin')}
                  className="mt-3 px-3 py-1.5 border border-ink fill-sweep font-mono text-[11px] cursor-pointer"
                >
                  Open 02 / Live Digital Twin →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Interactive Live Digital Twin Iframe */}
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

      {/* Tab 3: Two-Panel PCB & Enclosure CAD Showcase */}
      {tab === 'cad' && (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[rgb(var(--g200))] bg-[rgb(var(--g50))]">
          {/* Panel A: KiCad 8 Shield v2 PCB */}
          <div className="flex flex-col">
            <div className="aspect-video w-full bg-[rgb(var(--paper))] relative flex items-center justify-center overflow-hidden">
              {!pcbMissing ? (
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage({
                      src: pcbSrc,
                      filename: 'pcb-3d.png',
                      caption: 'Shield v2 2-Layer KiCad 8 PCB (48.0 × 78.0 mm)',
                    })
                  }
                  className="w-full h-full group cursor-zoom-in relative"
                >
                  <img
                    src={pcbSrc}
                    alt="KiCad 8 Shield v2 3D PCB render"
                    onError={() => setPcbMissing(true)}
                    className="w-full h-full object-contain p-2 group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute bottom-2.5 right-2.5 p-1.5 border border-ink bg-[rgb(var(--paper))] opacity-85 group-hover:opacity-100">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </button>
              ) : (
                <div className="w-full h-full p-5 flex flex-col items-center justify-center text-center bg-[rgb(var(--g50))]">
                  <svg viewBox="0 0 110 70" className="w-24 h-14 mb-2.5 text-[rgb(var(--g400))]" fill="none">
                    <rect x="8" y="6" width="94" height="58" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" />
                    <circle cx="15" cy="13" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                    <circle cx="95" cy="13" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                    <circle cx="15" cy="57" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                    <circle cx="95" cy="57" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                    <rect x="36" y="18" width="38" height="34" stroke="var(--water-2)" strokeWidth="1.2" />
                    <path d="M 22 35 H 36 M 74 35 H 88" stroke="currentColor" strokeWidth="1" />
                  </svg>
                  <div className="font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                    Shield v2 2-Layer PCB — Render Pending
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[rgb(var(--g500))]">
                    assets/lastlink/pcb-3d.png
                  </div>
                </div>
              )}
            </div>
            <div className="px-3 py-2 border-t border-g200 flex items-center justify-between text-[11px] font-mono text-[rgb(var(--g700))]">
              <span>KICAD 8 · SHIELD V2 PCB</span>
              <span className="text-[rgb(var(--g500))]">48.0 × 78.0 mm</span>
            </div>
          </div>

          {/* Panel B: Onshape Enclosure + 3 mm Acrylic Lid */}
          <div className="flex flex-col">
            <div className="aspect-video w-full bg-[rgb(var(--paper))] relative flex items-center justify-center overflow-hidden">
              {!encMissing ? (
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage({
                      src: encSrc,
                      filename: 'enclosure-cad.png',
                      caption: 'Onshape 3D-Printed Enclosure + 3 mm Laser-Cut Acrylic Lid',
                    })
                  }
                  className="w-full h-full group cursor-zoom-in relative"
                >
                  <img
                    src={encSrc}
                    alt="Onshape 3D-printed housing and 3 mm laser-cut acrylic lid"
                    onError={() => setEncMissing(true)}
                    className="w-full h-full object-contain p-2 group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute bottom-2.5 right-2.5 p-1.5 border border-ink bg-[rgb(var(--paper))] opacity-85 group-hover:opacity-100">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </button>
              ) : (
                <div className="w-full h-full p-5 flex flex-col items-center justify-center text-center bg-[rgb(var(--g50))]">
                  <svg viewBox="0 0 110 70" className="w-24 h-14 mb-2.5 text-[rgb(var(--g400))]" fill="none">
                    <polygon points="24,18 86,18 96,28 96,56 14,56 14,28" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" />
                    <line x1="14" y1="28" x2="96" y2="28" stroke="var(--water-2)" strokeWidth="1.2" />
                    <rect x="34" y="34" width="42" height="16" stroke="currentColor" strokeWidth="1" />
                  </svg>
                  <div className="font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                    Onshape Enclosure + 3 mm Acrylic Lid — Render Pending
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[rgb(var(--g500))]">
                    assets/lastlink/enclosure-cad.png
                  </div>
                </div>
              )}
            </div>
            <div className="px-3 py-2 border-t border-g200 flex items-center justify-between text-[11px] font-mono text-[rgb(var(--g700))]">
              <span>ONSHAPE · 3D HOUSING + LID</span>
              <span className="text-[rgb(var(--g500))]">2.0 mm WALLS</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
