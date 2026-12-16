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
 * Unboxed, spacious hardware narrative: text consistently on the left, uncropped renders on the right.
 * Supports animated toggleable carousels (`Front F.Cu · Back B.Cu · Case (Clear)`) with per-slide copy.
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
    <section aria-label="System breakdown" className="mt-12 space-y-14">
      {steps.map((item) => {
        const slides = item.slides;
        const activeSlideIdx = slides
          ? (slideIdxByStep[item.title] ?? 0) % slides.length
          : 0;
        const currentSlide = slides?.[activeSlideIdx];

        const activeTitle = currentSlide?.title || item.title;
        const activeSummary = currentSlide?.summary || item.summary;
        const activePoints =
          currentSlide?.points && currentSlide.points.length > 0
            ? currentSlide.points
            : item.points;

        const imgSrc = currentSlide
          ? resolveStepImg(currentSlide.src)
          : resolveStepImg(item.image);
        const imgCaption = currentSlide?.caption || item.caption || activeTitle;
        const isMissing = !imgSrc || Boolean(missingImgs[imgSrc]);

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
            className="pt-8 border-t border-g200 grid grid-cols-1 lg:grid-cols-[1fr_1.22fr] gap-8 lg:gap-12 items-center"
          >
            {/* Left Column: Text Always on Left (animates per slide when carousel is active) */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className="micro-label font-semibold tracking-[0.08em]"
                  style={{ color: 'var(--water-2)' }}
                >
                  {item.step}
                </span>

                {/* Animated Toggleable Carousel Controls */}
                {slides && (
                  <div className="flex items-center gap-1.5">
                    <div
                      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border border-g200 bg-[rgb(var(--g50))]"
                      role="tablist"
                      aria-label="Hardware view selector"
                    >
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
                            className={`px-2.5 py-1 rounded-md font-mono text-[11px] cursor-pointer transition-all duration-200 ${
                              active
                                ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium shadow-[var(--shadow-sm)]'
                                : 'text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                            }`}
                          >
                            {sl.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => stepSlide(-1)}
                      aria-label="Previous hardware view"
                      className="p-1.5 rounded-md border border-g200 hover:border-ink cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSlide(1)}
                      aria-label="Next hardware view"
                      className="p-1.5 rounded-md border border-g200 hover:border-ink cursor-pointer transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Keyed copy container so switching slides triggers crisp entrance fade */}
              <div key={`${item.step}-${activeSlideIdx}`} className="tally-reveal">
                <h3 className="mt-3 text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))] leading-tight">
                  {activeTitle}
                </h3>
                <p className="mt-3 text-[14.5px] leading-[1.68] text-[rgb(var(--g700))]">
                  {activeSummary}
                </p>

                {activePoints && activePoints.length > 0 && (
                  <ul className="mt-5 pt-4 border-t border-g200 space-y-2.5 text-[13.5px] leading-[1.55] text-[rgb(var(--ink))]">
                    {activePoints.map((pt) => (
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
              </div>

              {onLaunchEnclosure3D && Boolean(slides) && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={onLaunchEnclosure3D}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-ink fill-sweep font-mono text-[11px] font-medium cursor-pointer"
                  >
                    <span>Toggle Side-Closing Enclosure in 3D ↑</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Unboxed, Unconstrained Render */}
            <div className="relative min-h-[340px] sm:min-h-[420px] lg:min-h-[460px] flex items-center justify-center">
              {!isMissing ? (
                <button
                  key={imgSrc}
                  type="button"
                  onClick={() =>
                    onZoomImage?.({
                      src: imgSrc,
                      filename: item.step,
                      caption: imgCaption,
                    })
                  }
                  className="w-full h-full flex items-center justify-center cursor-zoom-in group relative tally-reveal"
                >
                  <img
                    src={imgSrc}
                    alt={imgCaption}
                    onError={() =>
                      setMissingImgs((prev) => ({ ...prev, [imgSrc]: true }))
                    }
                    className="w-full max-h-[460px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-g200 bg-[rgb(var(--surface))]/85 backdrop-blur-md font-mono text-[10px] text-[rgb(var(--ink))] opacity-80 group-hover:opacity-100 group-hover:border-ink transition-opacity">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Expand</span>
                  </span>
                </button>
              ) : (
                <div className="p-8 text-center max-w-[360px] border border-dashed border-g200 rounded-xl">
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
        );
      })}
    </section>
  );
}
