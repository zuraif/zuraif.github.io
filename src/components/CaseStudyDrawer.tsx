import { useEffect, useState } from 'react';
import { ExternalLink, X, ZoomIn } from 'lucide-react';
import type { LoadedProject, ProjectImage } from '../utils/contentLoader';
import { CardSpark } from './CardSpark';
import { MarkdownBlock } from './MarkdownBlock';
import { WaterStrip } from './WaterStrip';

interface CaseStudyDrawerProps {
  project: LoadedProject | null;
  onClose: () => void;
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[760px] h-full overflow-y-auto bg-[rgb(var(--paper))] text-[rgb(var(--ink))] border-l border-ink p-5 sm:p-8 drawer-in"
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
          <h2 className="font-display text-[26px] sm:text-[36px] leading-[1.05] tracking-[-0.02em]">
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

        <WaterStrip height={14} className="mt-6" />

        <div className="mt-4">
          <CardSpark slug={project.slug} />
        </div>

        {/* 4-Stat KPI Strip */}
        {project.kpis.length > 0 && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-ink">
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

        {/* Auto-Discovered Project Images Gallery (renders only when images exist in project folder) */}
        {project.images.length > 0 && (
          <div className="mt-6">
            <div className="micro-label text-[rgb(var(--g500))] mb-2.5">
              ARTIFACTS &amp; HARDWARE GALLERY ({project.images.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {project.images.map((img) => (
                <button
                  key={img.filename}
                  type="button"
                  onClick={() => setZoomed(img)}
                  className="border border-g200 hover:border-ink bg-[rgb(var(--g50))] text-left group cursor-zoom-in overflow-hidden"
                >
                  <div className="relative h-44 bg-[rgb(var(--paper))] flex items-center justify-center overflow-hidden">
                    <img
                      src={img.src}
                      alt={img.caption}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                    />
                    <span className="absolute bottom-2 right-2 p-1.5 border border-ink bg-[rgb(var(--paper))] opacity-85 group-hover:opacity-100">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="px-3 py-2 border-t border-g200 text-[12px] font-medium truncate">
                    {img.caption}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Summary, Bullets & Curated Markdown Context */}
        <div className="mt-6 space-y-5">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.01em]">
              Engineering Implementation
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[rgb(var(--g700))]">
              {project.summary}
            </p>
            {project.bullets.length > 0 && (
              <ul className="mt-3 space-y-2 text-[14px] leading-[1.5] list-disc pl-5">
                {project.bullets.map((b) => (
                  <li key={b}>{b}</li>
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

          {project.methodologyNote && (
            <div className="p-4 border border-g200 bg-[rgb(var(--g50))]">
              <div className="micro-label text-[rgb(var(--g500))]">VALIDATION &amp; CONTEXT</div>
              <p className="mt-1.5 text-[13px] leading-[1.5] text-[rgb(var(--g700))]">
                {project.methodologyNote}
              </p>
              <div className="mt-2.5 text-[12px] text-[rgb(var(--g500))]">
                Organization:{' '}
                <strong className="text-[rgb(var(--ink))]">{project.organization}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Architecture Decisions */}
        {project.decisions.length > 0 && (
          <div className="mt-8">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] mb-3">
              Architecture Decisions &amp; Measured Outcomes
            </h3>
            <div className="border-t border-ink overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-g200 text-[rgb(var(--g500))]">
                    <th className="py-2 pr-4 micro-label font-medium">CHOSEN APPROACH</th>
                    <th className="py-2 pr-4 micro-label font-medium">ALTERNATIVE REJECTED</th>
                    <th className="py-2 micro-label font-medium">OUTCOME</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgb(var(--g200))]">
                  {project.decisions.map((d) => (
                    <tr key={d.decision}>
                      <td className="py-2.5 pr-4 font-semibold">{d.decision}</td>
                      <td className="py-2.5 pr-4 text-[rgb(var(--g700))]">{d.alternative}</td>
                      <td className="py-2.5">{d.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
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
