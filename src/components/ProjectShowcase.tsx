import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ExternalLink, X, ZoomIn } from 'lucide-react';
import { PROJECTS } from '../data/portfolio';
import type { LoadedProject, ProjectImage } from '../utils/contentLoader';
import { ArchitectureGrid } from './ArchitectureGrid';
import { CardSpark } from './CardSpark';
import { LastLinkArchitectureSection } from './LastLinkArchitecture';
import { LastLinkMediaStage } from './LastLinkMediaStage';
import { MarkdownBlock, renderInline } from './MarkdownBlock';
import { StoryWalkthrough } from './StoryWalkthrough';

const MfccInferenceLab = lazy(() =>
  import('./MfccInferenceLab').then((m) => ({ default: m.MfccInferenceLab }))
);

interface ProjectShowcaseProps {
  project: LoadedProject;
  onBack: () => void;
  onAllProjects: () => void;
  onSelectProject: (slug: string) => void;
  modalOpen?: boolean;
}

/**
 * Full-page engineering case study showcase with header tag hierarchy,
 * dynamic constrained visual stage, subsystem breakdown, unified Markdown accordion,
 * and top/bottom project pagination.
 */
export function ProjectShowcase({
  project,
  onBack,
  onAllProjects,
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

  const hasCards = project.architectureCards.length > 0;
  const hasStory = project.storySteps.length > 0;

  const getBasename = (raw?: string) => {
    if (!raw) return '';
    return raw.split('/').pop()?.split('?')[0]?.toLowerCase() ?? '';
  };

  const usedSrcs = new Set<string>();
  const usedNames = new Set<string>();
  for (const s of project.stages) {
    if (s.src) {
      usedSrcs.add(s.src);
      usedNames.add(getBasename(s.src));
    }
  }
  for (const st of project.storySteps) {
    if (st.image) {
      usedSrcs.add(st.image);
      usedNames.add(getBasename(st.image));
    }
    for (const sl of st.slides ?? []) {
      usedSrcs.add(sl.src);
      usedNames.add(getBasename(sl.src));
    }
  }
  const extraImages = project.images.filter(
    (img) => !usedSrcs.has(img.src) && !usedNames.has(img.filename.toLowerCase())
  );

  const hasAccordionContent =
    Boolean(project.methodologyNote) || project.decisions.length > 0 || (hasStory && hasCards);

  return (
    <article className="tally-reveal">
      {/* Top Sub-Nav Strip */}
      <div className="pb-4 border-b border-g200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onAllProjects}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-g200 bg-[rgb(var(--surface))] hover:border-ink fill-sweep text-[12px] font-medium cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>All Projects</span>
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

      {/* Hero Title, Editorial Lead Pitch, Role/Tags & Action Buttons */}
      <header className="mt-6 space-y-4">
        <div>
          <h1 className="font-display text-[30px] sm:text-[40px] lg:text-[46px] leading-[1.03] tracking-[-0.02em]">
            {project.title}
          </h1>

          {project.summary && (
            <p
              key={`pitch-${project.slug}`}
              className="mt-3.5 pitch-focus-once text-[15.5px] sm:text-[17px] leading-[1.58] text-[rgb(var(--ink))]/90 max-w-[820px]"
            >
              {renderInline(project.summary)}
            </p>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="min-w-0 flex-1">
            {/* Dedicated Role Sub-Line */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="micro-label px-2.5 py-0.5 rounded-md border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]">
                {project.role}
              </span>
              {project.status && (
                <span className="micro-label text-[rgb(var(--g500))]">{project.status}</span>
              )}
            </div>

            {/* Clean Tech Tags Row */}
            {project.tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="micro-label px-2.5 py-0.5 rounded-full border border-g200 bg-[rgb(var(--surface))] text-[rgb(var(--g700))] whitespace-nowrap"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {(project.repoUrl || project.liveUrl) && (
            <div className="flex flex-wrap items-center gap-2 shrink-0 lg:self-end">
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-g200 bg-[rgb(var(--surface))] hover:border-ink fill-sweep text-[12px] font-medium whitespace-nowrap"
                >
                  <span>Source Repository</span>
                  <ExternalLink className="w-3.5 h-3.5 icon-lift" />
                </a>
              )}
              {project.liveUrl && (
                <a
                  key={`live-${project.slug}`}
                  href={
                    /^(https?:|\/|\.)/i.test(project.liveUrl)
                      ? project.liveUrl
                      : `${import.meta.env.BASE_URL}${project.liveUrl}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink bg-[rgb(var(--surface))] cta-highlight-once text-[12px] font-medium whitespace-nowrap transition-colors"
                >
                  <span>Interactive Digital Twin</span>
                  <ExternalLink className="w-3.5 h-3.5 icon-lift" />
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Dynamic Constrained Visual Stage, or Editorial Telemetry Notice when assets are queued */}
      {project.stages.length > 0 ? (
        <LastLinkMediaStage
          key={project.slug}
          stages={project.stages}
          projectTitle={project.title}
          liveUrl={project.liveUrl}
          onZoomImage={(img) => setZoomed(img)}
        />
      ) : (
        <section
          role="status"
          aria-label="Case study media archive status"
          className="mt-6 rounded-xl border border-g200 border-l-4 shadow-[var(--shadow-sm)] overflow-hidden"
          style={{
            borderLeftColor: 'var(--stain-ochre)',
            background: 'color-mix(in oklab, var(--stain-ochre) 6%, rgb(var(--surface)))',
          }}
        >
          {/* Telemetry Status Header */}
          <div className="px-4 py-2 border-b border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
            <div className="flex items-center gap-2 text-[rgb(var(--ink))] font-semibold tracking-[0.04em]">
              <span
                aria-hidden="true"
                className="inline-block w-2 h-2 shrink-0"
                style={{ backgroundColor: 'var(--stain-ochre)' }}
              />
              <span>ARCHIVE PIPELINE // POPULATING MEDIA &amp; EXTENDED ARTIFACTS</span>
            </div>
            <span className="text-[rgb(var(--g500))] uppercase tracking-[0.06em]">
              0 VISUAL ASSETS LINKED · VERIFIED TELEMETRY ACTIVE
            </span>
          </div>

          {/* Structured Status Content + Embedded Signal Spark */}
          <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
            <div className="min-w-0">
              <h2 className="text-[16px] sm:text-[17px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))]">
                Hardware Captures &amp; Interactive Walkthroughs Pending Upload
              </h2>
              <p className="mt-1.5 text-[13px] leading-[1.55] text-[rgb(var(--g700))] max-w-[680px]">
                Core validation metrics, system implementation notes, and engineering tradeoffs for{' '}
                <strong className="text-[rgb(var(--ink))] font-semibold">{project.shortTitle}</strong> are verified below.
                Bench photographs, circuit schematics, plots, and multi-stage media assets are currently being compiled and synced to this index.
              </p>

              {/* 3-Cell Pipeline Readiness Strip */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="p-2.5 border border-g200 bg-[rgb(var(--paper))]">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-[rgb(var(--g500))]">METRICS &amp; SPEC</span>
                    <span className="font-semibold" style={{ color: 'var(--water-2)' }}>
                      VERIFIED
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] font-medium text-[rgb(var(--ink))] truncate">
                    {project.kpis.length} KPIs · {project.decisions.length} Tradeoffs
                  </div>
                </div>

                <div className="p-2.5 border border-g200 bg-[rgb(var(--paper))]">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-[rgb(var(--g500))]">MEDIA &amp; PLOTS</span>
                    <span className="font-semibold" style={{ color: 'var(--stain-ochre)' }}>
                      QUEUED
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] font-medium text-[rgb(var(--ink))] truncate">
                    Bench Captures &amp; Schematics
                  </div>
                </div>

                <div className="p-2.5 border border-g200 bg-[rgb(var(--paper))]">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-[rgb(var(--g500))]">EXTENDED STAGE</span>
                    <span className="text-[rgb(var(--g500))] font-semibold">PENDING</span>
                  </div>
                  <div className="mt-1 text-[12px] font-medium text-[rgb(var(--ink))] truncate">
                    CAD / Video / Sim Embed
                  </div>
                </div>
              </div>
            </div>

            <div className="border border-g200 stage-grid-bg p-3 space-y-2 bg-[rgb(var(--paper))]">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[rgb(var(--g500))]">
                <span>TRACE // {project.filterDomain}</span>
                <span>{project.dateLabel}</span>
              </div>
              <CardSpark slug={project.slug} />
              <div className="pt-1.5 border-t border-g200 font-mono text-[10px] text-[rgb(var(--g700))] truncate">
                STATUS: {project.status || 'VERIFIED BUILD'}
              </div>
            </div>
          </div>
        </section>
      )}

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

      {/* Lazy-loaded Live 78-D Keras DNN Inference Lab for PCG Heart Sound ML */}
      {project.slug === 'ecg-cardiac-ml' && (
        <Suspense
          fallback={
            <section className="mt-10 pt-8 border-t border-g200">
              <div className="h-[340px] border border-g200 bg-[rgb(var(--g50))] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))]">
                Initializing 78-D Keras DNN Inference Lab...
              </div>
            </section>
          }
        >
          <MfccInferenceLab
            images={project.images}
            onZoomImage={(img) => setZoomed(img)}
          />
        </Suspense>
      )}

      {/* System Breakdown (Concept + Interactive Front/Back/Case Carousel + Custom Architecture & Benchmarks) */}
      {hasStory ? (
        <>
          <StoryWalkthrough
            steps={project.storySteps}
            onZoomImage={(img) => setZoomed(img)}
            onLaunchEnclosure3D={
              project.stages.some((s) => s.type === 'pcb3d')
                ? () => {
                    window.scrollTo({ top: 140, behavior: 'smooth' });
                    window.dispatchEvent(new CustomEvent('lastlink:open-3d-enclosure'));
                  }
                : undefined
            }
          />
          {project.slug === 'lastlink-lora-mesh' && <LastLinkArchitectureSection />}
        </>
      ) : hasCards ? (
        <ArchitectureGrid cards={project.architectureCards} />
      ) : project.bullets.length > 0 ? (
        <div className="mt-7 space-y-5">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em]">
              Key Highlights
            </h2>
            <ul className="mt-3 space-y-2 text-[14px] leading-[1.6] list-disc pl-5 max-w-[820px]">
              {project.bullets.map((b) => (
                <li key={b}>{renderInline(b)}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Curated Markdown Sections */}
      {project.bodyMarkdown && (
        <div className="mt-7 pt-5 border-t border-g200 max-w-[820px]">
          <MarkdownBlock
            markdown={project.bodyMarkdown}
            images={project.images}
            onZoomImage={(img) => setZoomed(img)}
          />
        </div>
      )}

      {/* Extra Synced Captures not already featured inside stage tabs */}
      {extraImages.length > 0 && (
        <div className="mt-7 space-y-3">
          <div className="micro-label text-[rgb(var(--g500))]">
            ADDITIONAL ARTIFACTS &amp; CAPTURES ({extraImages.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {extraImages.map((img) => (
              <figure key={img.src} className="border border-g200 stage-grid-bg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setZoomed(img)}
                  className="aspect-video w-full group cursor-zoom-in relative block"
                >
                  <img
                    src={img.src}
                    alt={img.caption}
                    className="w-full h-full object-contain group-hover:scale-[1.01] transition-transform duration-300"
                  />
                  <span className="absolute bottom-2.5 right-2.5 p-1.5 border border-ink bg-[rgb(var(--paper))]/85 backdrop-blur-md opacity-85 group-hover:opacity-100">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </button>
                <figcaption className="px-3 py-2 border-t border-g200 bg-[rgb(var(--paper))] text-[12px] text-[rgb(var(--g700))]">
                  {img.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Deep Specs & Architecture Tradeoffs Accordion */}
      {hasAccordionContent && (
        <details className="mt-8 rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] overflow-hidden group">
          <summary className="px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer list-none select-none hover:bg-[rgb(var(--g100))] transition-colors">
            <span className="font-mono text-[12px] font-semibold tracking-[0.02em] text-[rgb(var(--ink))]">
              + Architecture Tradeoffs &amp; Full Hardware Specifications
            </span>
            <ChevronDown className="w-4 h-4 text-[rgb(var(--g500))] transition-transform group-open:rotate-180 shrink-0" />
          </summary>

          <div className="px-4 pb-5 pt-4 border-t border-g200 bg-[rgb(var(--paper))] space-y-6">
            {hasStory && hasCards && (
              <div>
                <h3 className="text-[15px] font-semibold tracking-[-0.01em] mb-1">
                  Subsystem Breakdown
                </h3>
                <ArchitectureGrid cards={project.architectureCards} />
              </div>
            )}

            {project.methodologyNote && (
              <div className="p-4 border border-g200 bg-[rgb(var(--g50))]">
                <div className="micro-label text-[rgb(var(--g500))]">
                  VALIDATION &amp; CONTEXT
                </div>
                <div className="mt-1.5">
                  <MarkdownBlock
                    compact
                    markdown={project.methodologyNote}
                    images={project.images}
                    onZoomImage={(img) => setZoomed(img)}
                  />
                </div>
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

      {/* Bottom Case-Study Pagination Bar */}
      <nav
        aria-label="Project pagination"
        className="mt-10 rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[rgb(var(--g200))]"
      >
        <button
          type="button"
          disabled={!prevProject}
          onClick={() => prevProject && onSelectProject(prevProject.slug)}
          className="p-4 text-left transition-colors enabled:hover:bg-[rgb(var(--g50))] disabled:opacity-40 cursor-pointer disabled:cursor-default group"
        >
          <div className="micro-label text-[rgb(var(--g500))] flex items-center gap-1.5">
            <ArrowLeft className="w-3 h-3" />
            <span>PREVIOUS PROJECT</span>
          </div>
          <div className="mt-1 text-[14px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))] truncate group-enabled:group-hover:underline">
            {prevProject ? prevProject.shortTitle : 'First Case Study'}
          </div>
        </button>

        <div className="p-4 flex flex-col items-center justify-center text-center bg-[rgb(var(--g50))]">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[rgb(var(--g500))]">
            PROJECT {idx + 1} OF {PROJECTS.length}
          </div>
          <button
            type="button"
            onClick={onAllProjects}
            className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-[rgb(var(--ink))] underline underline-offset-4 hover:opacity-75 cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
            <span>All Projects</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!nextProject}
          onClick={() => nextProject && onSelectProject(nextProject.slug)}
          className="p-4 text-left sm:text-right transition-colors enabled:hover:bg-[rgb(var(--g50))] disabled:opacity-40 cursor-pointer disabled:cursor-default group"
        >
          <div className="micro-label text-[rgb(var(--g500))] inline-flex sm:flex items-center sm:justify-end gap-1.5">
            <span>NEXT PROJECT</span>
            <ArrowRight className="w-3 h-3" />
          </div>
          <div className="mt-1 text-[14px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))] truncate group-enabled:group-hover:underline">
            {nextProject ? nextProject.shortTitle : 'Latest Case Study'}
          </div>
        </button>
      </nav>

      {/* Viewport-Fixed Image Lightbox via Portal (never clipped by parent CSS transforms) */}
      {zoomed &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={zoomed.caption}
            className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={() => setZoomed(null)}
          >
            <div
              className="max-w-[1040px] w-full rounded-xl border border-white/20 bg-[rgb(var(--surface))] text-[rgb(var(--ink))] shadow-[var(--shadow-md)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-g200 flex items-center justify-between gap-4">
                <span className="text-[13px] font-medium truncate">{zoomed.caption}</span>
                <button
                  type="button"
                  onClick={() => setZoomed(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-g200 hover:border-ink text-[12px] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>
              <div className="p-3 sm:p-5 bg-[rgb(var(--g50))] flex items-center justify-center">
                <img
                  src={zoomed.src}
                  alt={zoomed.caption}
                  className="max-h-[80vh] w-full object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </article>
  );
}
