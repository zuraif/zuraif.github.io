import { useState } from 'react';
import { ImagePlus, ZoomIn } from 'lucide-react';
import type { ProjectImage, StoryStep } from '../utils/contentLoader';

interface StoryWalkthroughProps {
  steps: StoryStep[];
  onZoomImage?: (img: ProjectImage) => void;
  onLaunchEnclosure3D?: () => void;
}

function resolveStepImg(raw?: string): string {
  if (!raw) return '';
  if (/^(https?:|data:|blob:|\/|\.)/i.test(raw)) return raw;
  return `${import.meta.env.BASE_URL}${raw}`;
}

/**
 * Step-by-step alternating visual narrative for hardware case studies.
 * Keeps copy scannable (2-3 essential sentences per step) paired with HD imagery,
 * and shows a clean drop-path card if a custom visual hasn't been added yet.
 */
export function StoryWalkthrough({
  steps,
  onZoomImage,
  onLaunchEnclosure3D,
}: StoryWalkthroughProps) {
  const [missingImgs, setMissingImgs] = useState<Record<string, boolean>>({});

  if (steps.length === 0) return null;

  return (
    <section aria-label="Step-by-step system walkthrough" className="mt-8 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))]">
          How It Works — Step by Step
        </h2>
        <span className="micro-label text-[rgb(var(--g500))]">
          {steps.length} CHAPTERS
        </span>
      </div>

      <div className="space-y-5">
        {steps.map((item, idx) => {
          const imgSrc = resolveStepImg(item.image);
          const isMissing = !imgSrc || Boolean(missingImgs[imgSrc]);
          const reverse = idx % 2 === 1;

          return (
            <div
              key={item.step + item.title}
              className="card-elevated overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch"
            >
              {/* Text Column */}
              <div
                className={`p-5 sm:p-7 flex flex-col justify-center ${
                  reverse ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <span
                  className="micro-label font-semibold tracking-[0.08em]"
                  style={{ color: 'var(--water-2)' }}
                >
                  {item.step}
                </span>
                <h3 className="mt-2 text-[19px] sm:text-[21px] font-semibold tracking-[-0.015em] text-[rgb(var(--ink))] leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[rgb(var(--g700))]">
                  {item.summary}
                </p>
                {onLaunchEnclosure3D && item.step === 'STEP 02' && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={onLaunchEnclosure3D}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-ink bg-[rgb(var(--surface))] fill-sweep font-mono text-[11px] font-medium cursor-pointer"
                    >
                      <span>Toggle Side-Closing Enclosure in 3D ↑</span>
                    </button>
                  </div>
                )}
              </div>

              {/* HD Visual Slot */}
              <div
                className={`relative min-h-[220px] sm:min-h-[260px] border-t lg:border-t-0 ${
                  reverse ? 'lg:order-1 lg:border-r' : 'lg:order-2 lg:border-l'
                } border-g200 stage-grid-bg flex items-center justify-center overflow-hidden`}
              >
                {!isMissing ? (
                  <button
                    type="button"
                    onClick={() =>
                      onZoomImage?.({
                        src: imgSrc,
                        filename: item.step,
                        caption: item.caption || item.title,
                      })
                    }
                    className="w-full h-full p-4 flex items-center justify-center cursor-zoom-in group relative"
                  >
                    <img
                      src={imgSrc}
                      alt={item.caption || item.title}
                      onError={() =>
                        setMissingImgs((prev) => ({ ...prev, [imgSrc]: true }))
                      }
                      className="w-full max-h-[280px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute bottom-3 right-3 p-1.5 rounded-md border border-g200 bg-[rgb(var(--surface))]/90 backdrop-blur-md opacity-85 group-hover:opacity-100 group-hover:border-ink">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ) : (
                  <div className="p-6 text-center max-w-[340px]">
                    <ImagePlus className="w-6 h-6 mx-auto text-[rgb(var(--g400))]" />
                    <div className="mt-2 font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                      {item.caption || item.title}
                    </div>
                    {item.image && (
                      <div className="mt-1 font-mono text-[10px] text-[rgb(var(--g500))] break-all">
                        Drop image at: public/{item.image.replace(/^\//, '')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
