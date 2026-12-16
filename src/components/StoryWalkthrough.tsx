import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, ZoomIn } from 'lucide-react';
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
 * Spacious alternating hardware narrative with optional multi-angle carousel (`Front · Back · Case`).
 * Gives HD renders generous screen presence alongside structured, scannable technical points.
 */
export function StoryWalkthrough({
  steps,
  onZoomImage,
  onLaunchEnclosure3D,
}: StoryWalkthroughProps) {
  const [missingImgs, setMissingImgs] = useState<Record<string, boolean>>({});
  const [slideIdxByStep, setSlideIdxByStep] = useState<Record<string, number>>({});

  if (steps.length === 0) return null;

  return (
    <section aria-label="System breakdown" className="mt-10 space-y-8">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-g200">
        <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[rgb(var(--ink))]">
          System Breakdown
        </h2>
        <span className="micro-label text-[rgb(var(--g500))]">
          CONCEPT · HARDWARE · ARCHITECTURE · BENCHMARKS
        </span>
      </div>

      <div className="space-y-8">
        {steps.map((item, idx) => {
          const slides = item.slides;
          const activeSlideIdx = slides
            ? (slideIdxByStep[item.title] ?? 0) % slides.length
            : 0;
          const currentSlide = slides?.[activeSlideIdx];

          const imgSrc = currentSlide
            ? resolveStepImg(currentSlide.src)
            : resolveStepImg(item.image);
          const imgCaption = currentSlide?.caption || item.caption || item.title;
          const isMissing = !imgSrc || Boolean(missingImgs[imgSrc]);
          const reverse = idx % 2 === 1;

          const stepSlide = (delta: number) => {
            if (!slides) return;
            setSlideIdxByStep((prev) => ({
              ...prev,
              [item.title]: ((prev[item.title] ?? 0) + delta + slides.length) % slides.length,
            }));
          };

          return (
            <div
              key={item.step + item.title}
              className="card-elevated overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_1.22fr] items-stretch"
            >
              {/* Text Column */}
              <div
                className={`p-6 sm:p-8 lg:p-10 flex flex-col justify-center ${
                  reverse ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <span
                  className="micro-label font-semibold tracking-[0.08em]"
                  style={{ color: 'var(--water-2)' }}
                >
                  {item.step}
                </span>
                <h3 className="mt-2.5 text-[21px] sm:text-[25px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))] leading-tight">
                  {item.title}
                </h3>
                <p className="mt-3 text-[14.5px] leading-[1.68] text-[rgb(var(--g700))]">
                  {item.summary}
                </p>

                {item.points && item.points.length > 0 && (
                  <ul className="mt-4 pt-4 border-t border-g200 space-y-2 text-[13.5px] leading-[1.55] text-[rgb(var(--ink))]">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-[7px] w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: 'var(--water-2)' }}
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {onLaunchEnclosure3D && Boolean(slides) && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={onLaunchEnclosure3D}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-ink bg-[rgb(var(--surface))] fill-sweep font-mono text-[11px] font-medium cursor-pointer"
                    >
                      <span>Toggle Side-Closing Enclosure in 3D ↑</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Generous HD Visual / Toggleable Carousel Slot */}
              <div
                className={`relative min-h-[340px] sm:min-h-[420px] lg:min-h-[460px] border-t lg:border-t-0 ${
                  reverse ? 'lg:order-1 lg:border-r' : 'lg:order-2 lg:border-l'
                } border-g200 stage-grid-bg flex flex-col justify-between overflow-hidden`}
              >
                {/* Toggleable Carousel Header (`Front · Back · Case`) */}
                {slides && (
                  <div className="relative z-10 px-3 py-2.5 border-b border-g200 bg-[rgb(var(--surface))]/85 backdrop-blur-md flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Hardware view angle">
                      {slides.map((sl, sIdx) => {
                        const active = sIdx === activeSlideIdx;
                        return (
                          <button
                            key={sl.label}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() =>
                              setSlideIdxByStep((prev) => ({ ...prev, [item.title]: sIdx }))
                            }
                            className={`px-2.5 py-1 rounded-md font-mono text-[11px] cursor-pointer transition-colors ${
                              active
                                ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                                : 'text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] hover:bg-[rgb(var(--g100))]'
                            }`}
                          >
                            {sl.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepSlide(-1)}
                        aria-label="Previous hardware view"
                        className="p-1 rounded border border-g200 bg-[rgb(var(--surface))] hover:border-ink cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSlide(1)}
                        aria-label="Next hardware view"
                        className="p-1 rounded border border-g200 bg-[rgb(var(--surface))] hover:border-ink cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="relative flex-1 flex items-center justify-center">
                  {!isMissing ? (
                    <button
                      type="button"
                      onClick={() =>
                        onZoomImage?.({
                          src: imgSrc,
                          filename: item.step,
                          caption: imgCaption,
                        })
                      }
                      className="w-full h-full p-4 sm:p-6 flex items-center justify-center cursor-zoom-in group relative"
                    >
                      <img
                        src={imgSrc}
                        alt={imgCaption}
                        onError={() =>
                          setMissingImgs((prev) => ({ ...prev, [imgSrc]: true }))
                        }
                        className="w-full h-full max-h-[420px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-g200 bg-[rgb(var(--surface))]/90 backdrop-blur-md font-mono text-[10px] text-[rgb(var(--ink))] opacity-85 group-hover:opacity-100 group-hover:border-ink">
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>Expand</span>
                      </span>
                    </button>
                  ) : (
                    <div className="p-8 text-center max-w-[360px]">
                      <ImagePlus className="w-7 h-7 mx-auto text-[rgb(var(--g400))]" />
                      <div className="mt-2.5 font-mono text-[12px] font-semibold text-[rgb(var(--ink))]">
                        {imgCaption}
                      </div>
                      {item.image && (
                        <div className="mt-1.5 font-mono text-[11px] text-[rgb(var(--g500))] break-all">
                          Drop image at: public/{item.image.replace(/^\//, '')}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
