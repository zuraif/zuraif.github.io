import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, X, ZoomIn } from 'lucide-react';
import { PROJECTS } from '../data/portfolio';
import type { LoadedProject, ProjectImage } from '../utils/contentLoader';
import { ArchitectureGrid } from './ArchitectureGrid';
import { CardSpark } from './CardSpark';
import { LastLinkMediaStage } from './LastLinkMediaStage';
import { MarkdownBlock, renderInline } from './MarkdownBlock';

interface ProjectShowcaseProps {
  project: LoadedProject;
  onBack: () => void;
  onSelectProject: (slug: string) => void;
  modalOpen?: boolean;
}

function isEmbedUrl(url: string): boolean {
  return /youtube\.com\/embed|player\.vimeo\.com|sites\.google\.com/i.test(url);
}

export function ProjectShowcase({
  project,
  onBack,
  onSelectProject,
  modalOpen = false,
}: ProjectShowcaseProps) {
  const [zoomed, setZoomed] = useState<ProjectImage | null>(null);

  useEffect(() => {
    setZoomed(null);
  }, [project.slug]);

  useEffect(() => {
    if (modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(null);
        else onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed, onBack, modalOpen]);

  const idx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const prevProject = idx > 0 ? PROJECTS[idx - 1] : null;
  const nextProject = idx >= 0 && idx < PROJECTS.length - 1 ? PROJECTS[idx + 1] : null;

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
    <article className="tally-reveal">
      {/* Top Full-Page Navigation Strip */}
      <div className="pb-4 border-b border-g200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-ink fill-sweep text-[12px] font-medium cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portfolio</span>
          </button>
          <span className="hidden sm:inline micro-label text-[rgb(var(--g500))]">
            {project.category} · {project.dateLabel}
          </span>
        </div>

        {/* Sequential Prev / Next Project Stepper */}
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <button
            type="button"
            disabled={!prevProject}
            onClick={() => prevProject && onSelectProject(prevProject.slug)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-g200 enabled:hover:border-ink disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ArrowLeft className="w-3 h-3" />
            <span className="hidden md:inline">{prevProject ? prevProject.shortTitle : 'Prev'}</span>
            <span className="md:hidden">Prev</span>
          </button>
          <span className="px-2 text-[rgb(var(--g500))]">
            {idx + 1} / {PROJECTS.length}
          </span>
          <button
            type="button"
            disabled={!nextProject}
            onClick={() => nextProject && onSelectProject(nextProject.slug)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-g200 enabled:hover:border-ink disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <span className="hidden md:inline">{nextProject ? nextProject.shortTitle : 'Next'}</span>
            <span className="md:hidden">Next</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Hero Title, Tags & Action Buttons */}
      <header className="mt-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[30px] sm:text-[42px] lg:text-[48px] leading-[1.03] tracking-[-0.02em]">
              {project.title}
            </h1>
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
          </div>

          {(project.repoUrl || project.liveUrl) && (
            <div className="flex flex-wrap gap-2 shrink-0">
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
      </header>

      {/* LastLink 3-Tab Stage: 01 Video -> 02 3D PCB & Enclosure -> 03 Digital Twin */}
      {isLastLink && <LastLinkMediaStage liveUrl={project.liveUrl} />}

      {/* 4-Metric KPI Bar */}
      {project.kpis.length > 0 && (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-ink">
          {project.kpis.map((kpi) => (
            <div key={kpi.label}>
              <div className="text-[22px] sm:text-[28px] font-semibold tracking-[-0.03em] leading-none">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

      {/* 3-Column Visual Architecture Grid or Implementation Prose */}
      {hasCards ? (
        <ArchitectureGrid cards={project.architectureCards} />
      ) : (
        <div className="mt-7 space-y-5">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em]">
              Engineering Implementation
            </h2>
            <p className="mt-1.5 text-[14px] leading-[1.6] text-[rgb(var(--g700))] max-w-[820px]">
              {renderInline(project.summary)}
            </p>
            {project.bullets.length > 0 && (
              <ul className="mt-3 space-y-2 text-[14px] leading-[1.6] list-disc pl-5 max-w-[820px]">
                {project.bullets.map((b) => (
                  <li key={b}>{renderInline(b)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Additional Curated Markdown Notes (shown regardless of architectureCards) */}
      {project.bodyMarkdown && (
        <div className="mt-7 pt-5 border-t border-g200 max-w-[820px]">
          <MarkdownBlock
            markdown={project.bodyMarkdown}
            images={project.images}
            onZoomImage={(img) => setZoomed(img)}
          />
        </div>
      )}

      {/* Synced Image Captures for LastLink when repo images exist */}
      {isLastLink && project.images.length > 0 && (
        <div className="mt-7 space-y-3">
          <div className="micro-label text-[rgb(var(--g500))]">
            HARDWARE &amp; FIELD CAPTURES ({project.images.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.images.map((img) => (
              <figure key={img.src} className="border border-g200 bg-[rgb(var(--g50))] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setZoomed(img)}
                  className="aspect-video w-full group cursor-zoom-in relative block bg-[rgb(var(--paper))]"
                >
                  <img
                    src={img.src}
                    alt={img.caption}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute bottom-2.5 right-2.5 p-1.5 border border-ink bg-[rgb(var(--paper))] opacity-85 group-hover:opacity-100">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </button>
                <figcaption className="px-3 py-2 border-t border-g200 text-[12px] text-[rgb(var(--g700))]">
                  {img.caption}
                </figcaption>
              </figure>
            ))}
          </div>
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
                  {renderInline(project.methodologyNote)}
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

      {/* Image Lightbox */}
      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomed.caption}
          className="fixed inset-0 z-[60] bg-black/85 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomed(null)}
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
    </article>
  );
}
