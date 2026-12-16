import { useState } from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import { PROJECTS } from '../data/portfolio';
import { CardSpark } from './CardSpark';
import type { TabId } from './DashboardHeader';

interface FlagshipHeroProps {
  onOpenProject: (slug: string) => void;
  onSelectTab: (tab: TabId) => void;
}

/**
 * Top-of-page flagship hardware spotlight featuring LastLink's HD isometric assembly render
 * with progressive fallback to its vector waveform if the asset fails to load.
 */
export function FlagshipHero({ onOpenProject, onSelectTab }: FlagshipHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const heroImgSrc = `${import.meta.env.BASE_URL}assets/lastlink/iso_shaded_assembly.png`;

  return (
    <section
      aria-label="Featured flagship project"
      className="card-elevated overflow-hidden tally-reveal"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] items-stretch">
        {/* Left: Clear Value Hook & Direct Actions */}
        <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="micro-label px-2.5 py-0.5 rounded-full border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]">
                FLAGSHIP BUILD · 2026
              </span>
              <span className="micro-label text-[rgb(var(--g500))]">
                433 MHz LORA · SHIELD v5.0
              </span>
            </div>

            <h2 className="mt-3 font-display text-[28px] sm:text-[34px] leading-[1.06] tracking-[-0.02em] text-[rgb(var(--ink))]">
              LastLink Mesh Handheld
            </h2>

            <p className="mt-2.5 text-[14px] leading-[1.6] text-[rgb(var(--g700))] max-w-[520px]">
              A pocket-sized off-grid emergency communicator that lets any smartphone send GPS SOS alerts across a multi-hop 433 MHz LoRa mesh when cellular networks go dark.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenProject('lastlink-lora-mesh')}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] shadow-[var(--shadow-sm)] hover:opacity-90 text-[13px] font-medium cursor-pointer transition-opacity group"
              >
                <span>Explore LastLink</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('projects')}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-g200 bg-[rgb(var(--paper))] hover:border-ink fill-sweep text-[13px] font-medium cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All {PROJECTS.length} Builds</span>
              </button>
            </div>

            <div className="pt-3 border-t border-g200 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[rgb(var(--g500))]">
              <span>CONTROL SYSTEMS · EMBEDDED RF · SIGNAL ML</span>
              <span className="text-[rgb(var(--ink))] font-medium">
                MIT Manipal · DRDO Top 80 · 9.00 GPA
              </span>
            </div>
          </div>
        </div>

        {/* Right: HD Isometric Render Stage with Progressive Fallback */}
        <button
          type="button"
          onClick={() => onOpenProject('lastlink-lora-mesh')}
          aria-label="Open LastLink case study"
          className="relative min-h-[220px] sm:min-h-[260px] border-t lg:border-t-0 lg:border-l border-g200 stage-grid-bg p-4 flex items-center justify-center overflow-hidden cursor-pointer group"
        >
          {!imgFailed ? (
            <>
              {!imgLoaded && (
                <div className="absolute inset-0 flex items-center justify-center p-6 opacity-60">
                  <CardSpark slug="lastlink-lora-mesh" />
                </div>
              )}
              <img
                src={heroImgSrc}
                alt="LastLink Shield v5.0 isometric hardware assembly render"
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgFailed(true)}
                className={`relative z-10 w-full max-h-[260px] object-contain transition-all duration-300 group-hover:scale-[1.03] ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <div className="w-full max-w-[320px]">
              <CardSpark slug="lastlink-lora-mesh" />
            </div>
          )}

          <span className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-md border border-g200 bg-[rgb(var(--surface))]/90 backdrop-blur-md font-mono text-[10px] text-[rgb(var(--ink))] group-hover:border-ink transition-colors">
            3D STEP + VIDEO →
          </span>
        </button>
      </div>
    </section>
  );
}
