import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { ProjectEntry } from '../data/portfolio';
import { WaterStrip } from './WaterStrip';

interface CaseStudyDrawerProps {
  project: ProjectEntry | null;
  onClose: () => void;
}

export function CaseStudyDrawer({ project, onClose }: CaseStudyDrawerProps) {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[740px] h-full overflow-y-auto bg-[rgb(var(--paper))] text-[rgb(var(--ink))] border-l border-ink p-5 sm:p-8 tally-reveal"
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
        </div>

        <WaterStrip height={12} className="mt-6" />

        {/* 4-Stat KPI Strip */}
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

        {/* Summary & Validation */}
        <div className="mt-6 space-y-5">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.01em]">
              Engineering Implementation
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[rgb(var(--g700))]">
              {project.summary}
            </p>
            <ul className="mt-3 space-y-2 text-[14px] leading-[1.5] list-disc pl-5">
              {project.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 border border-g200 bg-[rgb(var(--g50))]">
            <div className="micro-label text-[rgb(var(--g500))]">VALIDATION &amp; CONTEXT</div>
            <p className="mt-1.5 text-[13px] leading-[1.5] text-[rgb(var(--g700))]">
              {project.methodologyNote}
            </p>
            <div className="mt-2.5 text-[12px] text-[rgb(var(--g500))]">
              Organization: <strong className="text-[rgb(var(--ink))]">{project.organization}</strong>
            </div>
          </div>
        </div>

        {/* Architecture Decisions */}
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
      </div>
    </div>
  );
}
