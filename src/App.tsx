import { useCallback, useEffect, useState } from 'react';
import { CaseStudyDrawer } from './components/CaseStudyDrawer';
import { CommandModal } from './components/CommandModal';
import { DashboardHeader, type TabId } from './components/DashboardHeader';
import { OverviewTab, ProjectsTab, StackTab } from './components/Views';
import { PROFILE, PROJECTS, type StackToken } from './data/portfolio';
import { getCurrentTheme } from './utils/theme';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [openProjectSlug, setOpenProjectSlug] = useState<string | null>(null);
  const [tokenFilter, setTokenFilter] = useState<StackToken | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => getCurrentTheme() === 'dark');

  const selectTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    if (tab !== 'projects') setTokenFilter(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleFilterByToken = useCallback((token: StackToken) => {
    setTokenFilter(token);
    setActiveTab('projects');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onTheme = () => setIsDark(getCurrentTheme() === 'dark');
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener('themechange', onTheme);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('themechange', onTheme);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const activeProject = openProjectSlug
    ? PROJECTS.find((p) => p.slug === openProjectSlug) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[rgb(var(--paper))] text-[rgb(var(--ink))]">
      <DashboardHeader
        activeTab={activeTab}
        onSelectTab={selectTab}
        onOpenSearch={() => setSearchOpen(true)}
        isDark={isDark}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16">
        {activeTab === 'overview' && (
          <OverviewTab
            onOpenProject={(slug) => setOpenProjectSlug(slug)}
            onSelectTab={selectTab}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsTab
            onOpenProject={(slug) => setOpenProjectSlug(slug)}
            initialTokenFilter={tokenFilter}
            onClearTokenFilter={() => setTokenFilter(null)}
          />
        )}

        {activeTab === 'stack' && (
          <StackTab onFilterByToken={handleFilterByToken} />
        )}

        <footer className="mt-16 pt-6 border-t border-g200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12px] text-[rgb(var(--g500))]">
          <div>
            <span className="text-[rgb(var(--ink))] font-medium">{PROFILE.name}</span> ·{' '}
            {PROFILE.location}
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => selectTab('overview')}
              className="hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => selectTab('projects')}
              className="hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => selectTab('stack')}
              className="hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              Stack &amp; Education
            </button>
            <a href={PROFILE.github} target="_blank" rel="noreferrer" className="hover:text-[rgb(var(--ink))]">
              GitHub
            </a>
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="hover:text-[rgb(var(--ink))]">
              LinkedIn
            </a>
          </div>
        </footer>
      </main>

      <CaseStudyDrawer
        project={activeProject}
        onClose={() => setOpenProjectSlug(null)}
      />

      <CommandModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenProject={(slug) => setOpenProjectSlug(slug)}
        onSelectTab={selectTab}
        onFilterByToken={handleFilterByToken}
        isDark={isDark}
      />
    </div>
  );
}

export default App;
