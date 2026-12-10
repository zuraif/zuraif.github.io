import { useEffect, useState } from 'react';
import { ChevronDown, ExternalLink, X, ZoomIn } from 'lucide-react';
import type { LoadedProject, ProjectImage } from '../utils/contentLoader';
import { ArchitectureGrid } from './ArchitectureGrid';
import { CardSpark } from './CardSpark';
import { LastLinkMediaStage } from './LastLinkMediaStage';
import { MarkdownBlock, renderInline } from './MarkdownBlock';

interface CaseStudyDrawerProps {
  project: LoadedProject | null;
  onClose: () => void;
}

function isEmbedUrl(url: string): boolean {
  return /youtube\.com\/embed|player\.vimeo\.com|sites\.google\.com/i.test(url);
}

export function CaseStudyDrawer({ project, onClose }: CaseStudyDrawerProps) {
  const [zoomed, setZoomed] = useState<ProjectImage | null>(null);

  useEffect(() => {
    setZoomed(null);
  }, [project?.slug]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, zoomed, onClose]);

  if (!project) return null;

  const isLastLink = project.slug === 'lastlink-lora-mesh';
  const hasCards = project.architectureCards.length > 0;

  const showcaseMedia =
    project.media.length > 0
      ? project.media
      : project.images.map((img) => ({
          type: img.filename.toLowerCase().endsWith('.gif') ? ('gif' as const) : ('image' as const),
          src: img.src,
          caption: img.caption,
        }));

  const hasAccordionContent =
    Boolean(project.methodologyNote) || project.decisions.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={onClose}
    >
      <div
        className="w-full sm:w-[min(1060px,88vw)] h-full overflow-y-auto bg-[rgb(var(--paper))] text-[rgb(var(--ink))] border-l border-ink p-5 sm:p-8 lg:p-10 drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-g200">
          <div className="micro-label text-[rgb(var(--g500))]">
            {project.category} · {project.dateLabel}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-g200 hover:border-ink text-[12px] font-medium cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Header */}
        <div className="mt-6">
          <h2 className="font-display text-[28px] sm:text-[38px] leading-[1.04] tracking-[-0.02em]">
            {project.title}
          </h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="micro-label px-2 py-0.5 border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]">
              {project.role}
            </span>
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="micro-label px-2 py-0.5 border border-g200 text-[rgb(var(--g700))]"
              >
                {tag}
              </span>
            ))}
          </div>

          {(project.repoUrl || project.liveUrl) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-ink fill-sweep text-[12px] font-medium"
                >
                  <span>Source Repository</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-g200 hover:border-ink fill-sweep text-[12px] font-medium"
                >
                  <span>Interactive Digital Twin</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Above-the-Fold 16:9 Tabbed Media Stage for LastLink */}
        {isLastLink && (
          <LastLinkMediaStage
            liveUrl={project.liveUrl}
            onZoomImage={(img) => setZoomed(img)}
          />
        )}

        {/* 4-Stat KPI Strip (directly below media stage) */}
        {project.kpis.length > 0 && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-ink">
            {project.kpis.map((kpi) => (
              <div key={kpi.label}>
                <div className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.03em] leading-none">
                  {kpi.value}
                </div>
                <div className="mt-1.5 micro-label text-[rgb(var(--g500))]">{kpi.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Non-LastLink Media Showcase / Spark */}
        {!isLastLink && (
          <div className="mt-6">
            {showcaseMedia.length > 0 ? (
              <div className="space-y-3">
                <div className="micro-label text-[rgb(var(--g500))]">
                  HARDWARE &amp; SIMULATION SHOWCASE ({showcaseMedia.length})
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {showcaseMedia.map((item, idx) => (
                    <figure
                      key={`${item.src}-${idx}`}
                      className="border border-g200 bg-[rgb(var(--g50))] overflow-hidden"
                    >
                      <div className="aspect-video w-full bg-[rgb(var(--paper))] relative flex items-center justify-center overflow-hidden">
                        {item.type === 'video' ? (
                          isEmbedUrl(item.src) ? (
                            <iframe
                              src={item.src}
                              title={item.caption || project.title}
                              className="w-full h-full border-0"
                              allowFullScreen
                            />
                          ) : (
                            <video
                              src={item.src}
                              controls
                              playsInline
                              className="w-full h-full object-contain"
                            />
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomed({
                                src: item.src,
                                filename: item.caption || `media-${idx}`,
                                caption: item.caption || project.title,
                              })
                            }
                            className="w-full h-full group cursor-zoom-in relative"
                          >
                            <img
                              src={item.src}
                              alt={item.caption || project.title}
                              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            />
                            <span className="absolute bottom-2.5 right-2.5 p-1.5 border border-ink bg-[rgb(var(--paper))] opacity-85 group-hover:opacity-100">
                              <ZoomIn className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        )}
                      </div>
                      {item.caption && (
                        <figcaption className="px-3 py-2 border-t border-g200 text-[12px] text-[rgb(var(--g700))]">
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            ) : (
              <CardSpark slug={project.slug} />
            )}
          </div>
        )}

        {/* 3-Column Visual Architecture Grid (replaces dense bullets when defined) */}
        {hasCards ? (
          <ArchitectureGrid cards={project.architectureCards} />
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <h3 className="text-[16px] font-semibold tracking-[-0.01em]">
                Engineering Implementation
              </h3>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-[rgb(var(--g700))]">
                {renderInline(project.summary)}
              </p>
              {project.bullets.length > 0 && (
                <ul className="mt-3 space-y-2 text-[14px] leading-[1.55] list-disc pl-5">
                  {project.bullets.map((b) => (
                    <li key={b}>{renderInline(b)}</li>
                  ))}
                </ul>
              )}
            </div>

            {project.bodyMarkdown && (
              <div className="pt-2 border-t border-g200">
                <MarkdownBlock
                  markdown={project.bodyMarkdown}
                  images={project.images}
                  onZoomImage={(img) => setZoomed(img)}
                />
              </div>
            )}
          </div>
        )}

        {/* Collapsible Deep Specs & Architecture Tradeoffs Accordion */}
        {hasAccordionContent && (
          <details className="mt-8 border border-g200 bg-[rgb(var(--g50))] group">
            <summary className="px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer list-none select-none hover:bg-[rgb(var(--g100))] transition-colors">
              <span className="font-mono text-[12px] font-semibold tracking-[0.02em] text-[rgb(var(--ink))]">
                + Architecture Tradeoffs &amp; Full Hardware Specifications
              </span>
              <ChevronDown className="w-4 h-4 text-[rgb(var(--g500))] transition-transform group-open:rotate-180 shrink-0" />
            </summary>

            <div className="px-4 pb-5 pt-4 border-t border-g200 bg-[rgb(var(--paper))] space-y-6">
              {project.methodologyNote && (
                <div className="p-4 border border-g200 bg-[rgb(var(--g50))]">
                  <div className="micro-label text-[rgb(var(--g500))]">
                    VALIDATION &amp; CONTEXT
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[1.55] text-[rgb(var(--g700))]">
                    {project.methodologyNote}
                  </p>
                  <div className="mt-2.5 text-[12px] text-[rgb(var(--g500))]">
                    Organization:{' '}
                    <strong className="text-[rgb(var(--ink))]">{project.organization}</strong>
                  </div>
                </div>
              )}

              {project.decisions.length > 0 && (
                <div>
                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] mb-3">
                    Architecture Decisions &amp; Measured Outcomes
                  </h3>
                  <div className="border-t border-ink overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="border-b border-g200 text-[rgb(var(--g500))]">
                          <th className="py-2 pr-4 micro-label font-medium">CHOSEN APPROACH</th>
                          <th className="py-2 pr-4 micro-label font-medium">
                            ALTERNATIVE REJECTED
                          </th>
                          <th className="py-2 micro-label font-medium">OUTCOME</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[rgb(var(--g200))]">
                        {project.decisions.map((d) => (
                          <tr key={d.decision}>
                            <td className="py-2.5 pr-4 font-semibold">
                              {renderInline(d.decision)}
                            </td>
                            <td className="py-2.5 pr-4 text-[rgb(var(--g700))]">
                              {renderInline(d.alternative)}
                            </td>
                            <td className="py-2.5">{renderInline(d.outcome)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </details>
        )}
      </div>

      {/* Lightbox Overlay */}
      {zoomed && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex flex-col items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomed(null);
          }}
        >
          <div
            className="max-w-[960px] w-full border border-white/20 bg-[rgb(var(--paper))] text-[rgb(var(--ink))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 border-b border-g200 flex items-center justify-between gap-4">
              <span className="text-[13px] font-medium truncate">{zoomed.caption}</span>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                className="inline-flex items-center gap-1 px-2 py-1 border border-g200 hover:border-ink text-[12px] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
            <div className="p-3 bg-[rgb(var(--g50))] flex items-center justify-center">
              <img
                src={zoomed.src}
                alt={zoomed.caption}
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
