import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import {
  EXPERIENCES,
  PROFILE,
  PROJECTS,
  STACK_ROWS,
  type ProjectDomain,
  type StackToken,
} from '../data/portfolio';
import { AnimatedMetric } from './AnimatedMetric';
import { CardSpark } from './CardSpark';
import type { TabId } from './DashboardHeader';
import { ProfilePanel } from './ProfilePanel';
import { WaterStrip } from './WaterStrip';

const DOMAIN_FILTERS: ProjectDomain[] = [
  'ALL',
  'CONTROL & ML',
  'EMBEDDED & RF',
  'ROBOTICS',
];

const STAIN_ACCENTS = [
  'var(--stain-azure)',
  'var(--stain-teal)',
  'var(--stain-violet)',
  'var(--stain-ochre)',
  'var(--stain-vermilion)',
];

export function OverviewTab({
  onOpenProject,
  onSelectTab,
}: {
  onOpenProject: (slug: string) => void;
  onSelectTab: (tab: TabId) => void;
}) {
  const pinnedProjects = PROJECTS.filter((p) => p.pinned);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[232px_1fr] lg:grid-cols-[264px_1fr] xl:grid-cols-[280px_1fr] gap-7 lg:gap-10 items-start">
      {/* Left GitHub-Style Profile Column */}
      <ProfilePanel onViewStack={() => onSelectTab('stack')} />

      {/* Right Dashboard Main Column */}
      <div className="min-w-0 space-y-8">
        {/* Interactive Oceanic Signal Strip */}
        <WaterStrip height={16} />

        {/* Animated 4-Stat Benchmark Bar (Visual anchor breaking up text) */}
        <section
          aria-label="Key benchmarks"
          className="grid grid-cols-2 sm:grid-cols-4 border border-ink divide-y sm:divide-y-0 sm:divide-x divide-[rgb(var(--g200))] bg-[rgb(var(--g50))] tally-reveal"
        >
          <div className="p-3.5 sm:p-4">
            <div className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.03em] leading-none">
              <AnimatedMetric target={9} decimals={2} suffix="" />
              <span className="text-[14px] text-[rgb(var(--g500))] font-normal"> / 10</span>
            </div>
            <div className="mt-1.5 micro-label text-[rgb(var(--g500))]">VTU ECE GPA</div>
          </div>

          <div className="p-3.5 sm:p-4">
            <div className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.03em] leading-none">
              <AnimatedMetric target={94.6} decimals={1} suffix="%" />
            </div>
            <div className="mt-1.5 micro-label text-[rgb(var(--g500))]">ECG ML ACCURACY</div>
          </div>

          <div className="p-3.5 sm:p-4">
            <div
              className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.03em] leading-none"
              style={{ color: 'var(--water-2)' }}
            >
              <AnimatedMetric target={80} prefix="Top " />
            </div>
            <div className="mt-1.5 micro-label text-[rgb(var(--g500))]">DRDO LRDE</div>
          </div>

          <div className="p-3.5 sm:p-4">
            <div className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.03em] leading-none">
              <AnimatedMetric target={433} suffix=" MHz" />
            </div>
            <div className="mt-1.5 micro-label text-[rgb(var(--g500))]">LORA MESH RF</div>
          </div>
        </section>

        {/* Pinned Engineering Systems (2x2 with animated CardSpark traces) */}
        <section className="tally-reveal" style={{ animationDelay: '80ms' }}>
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.01em]">
              Pinned Systems
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('projects')}
              className="text-[12px] font-medium text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              View all {PROJECTS.length} →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {pinnedProjects.map((project, idx) => (
              <button
                key={project.slug}
                type="button"
                onClick={() => onOpenProject(project.slug)}
                style={{ animationDelay: `${idx * 65}ms` }}
                className="border border-g200 hover:border-ink bg-[rgb(var(--paper))] p-4 text-left transition-colors cursor-pointer group flex flex-col justify-between tally-reveal"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="micro-label text-[rgb(var(--g500))] truncate">
                      {project.dateLabel}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[rgb(var(--g400))] group-hover:text-[rgb(var(--ink))] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                  </div>

                  <h3 className="mt-2 text-[15px] font-semibold text-[rgb(var(--ink))] group-hover:underline leading-snug">
                    {project.shortTitle}
                  </h3>

                  <div className="mt-3">
                    {project.images.length > 0 ? (
                      <div className="border border-g200 h-24 overflow-hidden bg-[rgb(var(--g50))]">
                        <img
                          src={project.images[0].src}
                          alt={project.images[0].caption}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                    ) : (
                      <CardSpark slug={project.slug} />
                    )}
                  </div>

                  <p className="mt-2.5 text-[13px] leading-[1.4] text-[rgb(var(--g700))]">
                    {project.headlineMetric}
                  </p>
                </div>

                <div className="mt-3.5 pt-2.5 border-t border-g200 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[rgb(var(--g500))] truncate">
                    {project.tags.slice(0, 2).join(' · ')}
                  </span>
                  <span
                    className="micro-label font-semibold shrink-0"
                    style={{ color: 'var(--water-2)' }}
                  >
                    {project.filterDomain}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Visual Engineering Domain Strip (OKLab stains, concise, scannable) */}
        <section className="tally-reveal" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.01em]">
              Core Disciplines
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('stack')}
              className="text-[12px] font-medium text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              27 tools &amp; coursework →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {STACK_ROWS.map((row, idx) => {
              const color = STAIN_ACCENTS[idx % STAIN_ACCENTS.length];
              return (
                <button
                  key={row.domain}
                  type="button"
                  onClick={() => onSelectTab('stack')}
                  style={{
                    borderTop: `3px solid ${color}`,
                    backgroundColor: `color-mix(in oklab, ${color} 8%, rgb(var(--paper)))`,
                  }}
                  className="p-3 border border-g200 hover:border-ink text-left cursor-pointer transition-colors group"
                >
                  <div className="text-[12px] font-semibold text-[rgb(var(--ink))] group-hover:underline leading-tight">
                    {row.domain}
                  </div>
                  <div className="mt-1.5 text-[11px] text-[rgb(var(--g500))] truncate">
                    {row.tokens
                      .slice(0, 2)
                      .map((t) => t.abbr)
                      .join(' · ')}{' '}
                    +{row.tokens.length - 2}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Experience & National Recognition (Concise highlights — zero wall of text) */}
        <section className="tally-reveal" style={{ animationDelay: '210ms' }}>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] mb-3">
            Experience &amp; National Recognition
          </h2>

          <div className="border-t border-ink divide-y divide-[rgb(var(--g200))]">
            {EXPERIENCES.map((exp) => (
              <div
                key={exp.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-[14px] font-semibold text-[rgb(var(--ink))]">
                      {exp.role}
                    </span>
                    <span className="text-[13px] text-[rgb(var(--g500))]">
                      · {exp.organization}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[rgb(var(--g700))]">
                    {exp.highlight}
                    {exp.linkedSlug && (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => onOpenProject(exp.linkedSlug!)}
                          className="font-medium text-[rgb(var(--ink))] hover:underline cursor-pointer"
                        >
                          Case study →
                        </button>
                      </>
                    )}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="micro-label text-[rgb(var(--g500))]">{exp.period}</div>
                  <div
                    className="mt-0.5 micro-label font-semibold"
                    style={{ color: 'var(--water-2)' }}
                  >
                    {exp.mode}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function ProjectsTab({
  onOpenProject,
  initialTokenFilter,
  onClearTokenFilter,
}: {
  onOpenProject: (slug: string) => void;
  initialTokenFilter: StackToken | null;
  onClearTokenFilter: () => void;
}) {
  const [domainFilter, setDomainFilter] = useState<ProjectDomain>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      const okDomain = domainFilter === 'ALL' || p.filterDomain === domainFilter;
      const okToken =
        !initialTokenFilter || initialTokenFilter.projectSlugs.includes(p.slug);
      const okQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return okDomain && okToken && okQuery;
    });
  }, [domainFilter, initialTokenFilter, query]);

  return (
    <div className="tally-reveal">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-ink">
        <div>
          <h1 className="font-display text-[28px] sm:text-[36px] leading-[1.05] tracking-[-0.02em]">
            Projects &amp; Systems
          </h1>
          <p className="mt-1 text-[14px] text-[rgb(var(--g700))]">
            All {PROJECTS.length} hardware, control, and ML builds. Filter by domain or search keywords.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[rgb(var(--g500))] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter systems..."
              className="h-8 pl-8 pr-3 border border-g200 focus:border-ink bg-[rgb(var(--paper))] text-[13px] outline-none w-full sm:w-[190px]"
            />
          </div>

          <div className="inline-flex flex-wrap border border-ink">
            {DOMAIN_FILTERS.map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setDomainFilter(dom)}
                className={`px-2.5 py-1.5 text-[11px] font-medium tracking-[0.05em] cursor-pointer flex-1 sm:flex-initial whitespace-nowrap ${
                  domainFilter === dom
                    ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                    : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:bg-[rgb(var(--g100))]'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>
      </div>

      {initialTokenFilter && (
        <div className="mt-4 px-3 py-2 border border-ink bg-[rgb(var(--g50))] flex items-center justify-between gap-3 text-[13px]">
          <span>
            Filtered by stack tool: <strong>{initialTokenFilter.label}</strong>
          </span>
          <button
            type="button"
            onClick={onClearTokenFilter}
            className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-8 p-8 border border-g200 text-center text-[14px] text-[rgb(var(--g700))]">
          No projects match the current filter.
        </div>
      ) : (
        <div className="mt-4 border-t border-g200 divide-y divide-[rgb(var(--g200))]">
          {filtered.map((p) => (
            <div
              key={p.slug}
              className="py-5 grid grid-cols-1 lg:grid-cols-[1fr_200px_auto] gap-4 items-start lg:items-center group"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(p.slug)}
                    className="text-[17px] font-semibold hover:underline text-left cursor-pointer"
                  >
                    {p.title}
                  </button>
                  <span className="micro-label px-1.5 py-0.5 border border-g200 text-[rgb(var(--g500))]">
                    {p.dateLabel}
                  </span>
                  {p.images.length > 0 && (
                    <span className="micro-label px-1.5 py-0.5 border border-g200 text-[rgb(var(--ink))]">
                      {p.images.length} IMG
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-[13px] leading-[1.5] text-[rgb(var(--g700))] max-w-[720px]">
                  {p.headlineMetric}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] uppercase tracking-[0.06em] px-1.5 py-0.5 border border-g200 text-[rgb(var(--g700))]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <CardSpark slug={p.slug} />

              <button
                type="button"
                onClick={() => onOpenProject(p.slug)}
                className="h-9 px-3.5 border border-ink fill-sweep text-[12px] font-medium whitespace-nowrap cursor-pointer justify-self-start lg:justify-self-end"
              >
                Inspect Case Study →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StackTab({
  onFilterByToken,
}: {
  onFilterByToken: (token: StackToken) => void;
}) {
  const [hovered, setHovered] = useState<StackToken | null>(null);

  return (
    <div className="space-y-8 tally-reveal">
      <div className="pb-4 border-b border-ink">
        <h1 className="font-display text-[28px] sm:text-[36px] leading-[1.05] tracking-[-0.02em]">
          Technical Stack &amp; Education
        </h1>
        <p className="mt-1 text-[14px] text-[rgb(var(--g700))]">
          Click any skill to filter the projects where it was engineered.
        </p>
      </div>

      {/* 5 Technical Domains */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STACK_ROWS.map((row, idx) => {
          const color = STAIN_ACCENTS[idx % STAIN_ACCENTS.length];
          return (
            <div
              key={row.domain}
              style={{ borderTop: `3px solid ${color}` }}
              className="border border-g200 p-4 bg-[rgb(var(--paper))]"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-g200">
                <h2 className="text-[15px] font-semibold">{row.domain}</h2>
                <span className="micro-label text-[rgb(var(--g500))]">
                  {row.tokens.length} TOOLS
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {row.tokens.map((token) => {
                  const isHovered = hovered?.id === token.id;
                  return (
                    <div key={token.id} className="relative">
                      <button
                        type="button"
                        onMouseEnter={() => setHovered(token)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered(token)}
                        onBlur={() => setHovered(null)}
                        onClick={() => onFilterByToken(token)}
                        className="px-2.5 py-1.5 border border-g200 hover:border-ink bg-[rgb(var(--g50))] hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))] text-[12px] font-medium cursor-pointer transition-colors"
                      >
                        {token.label}
                      </button>

                      {isHovered && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 px-2 py-1 text-[11px] font-medium whitespace-nowrap"
                          style={{
                            backgroundColor: 'var(--tip)',
                            color: 'var(--tip-ink)',
                            border: '1px solid var(--tip-border)',
                          }}
                        >
                          View {token.projectSlugs.length} build{token.projectSlugs.length === 1 ? '' : 's'} →
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Education & Coursework */}
      <section className="border border-ink p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="micro-label text-[rgb(var(--g500))]">{PROFILE.gradWindow}</div>
            <h2 className="mt-1 text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em]">
              {PROFILE.degree}
            </h2>
            <p className="mt-1 text-[14px] text-[rgb(var(--g700))]">
              {PROFILE.university} · {PROFILE.honors}
            </p>
          </div>
          <div className="text-left md:text-right">
            <div className="text-[32px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-none">
              {PROFILE.gpa}
            </div>
            <div className="mt-1 micro-label text-[rgb(var(--g500))]">CUMULATIVE GPA</div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-g200">
          <div className="micro-label text-[rgb(var(--g500))] mb-3">
            RELEVANT COURSEWORK (9 CORE ECE SUBJECTS)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PROFILE.coursework.map((course) => (
              <div
                key={course}
                className="px-3 py-2 border border-g200 bg-[rgb(var(--g50))] text-[13px] font-medium"
              >
                {course}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
