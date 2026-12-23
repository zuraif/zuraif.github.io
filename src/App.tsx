import { useCallback, useEffect, useRef, useState } from 'react';
import { AssistantPanel } from './components/AssistantPanel';
import { CommandModal } from './components/CommandModal';
import { DashboardHeader, type TabId } from './components/DashboardHeader';
import { MessageView } from './components/MessageView';
import { ProjectShowcase } from './components/ProjectShowcase';
import { OverviewTab, ProjectsTab, StackTab } from './components/Views';
import { PROFILE, PROJECTS, type StackToken } from './data/portfolio';
import { getCurrentTheme } from './utils/theme';

function parseHashState(): { tab: TabId; slug: string | null; message: boolean } {
  const raw = window.location.hash.replace(/^#/, '');
  if (raw === '/message') return { tab: 'overview', slug: null, message: true };
  if (raw.startsWith('/projects/')) {
    const slug = raw.replace('/projects/', '').trim();
    if (PROJECTS.some((p) => p.slug === slug)) {
      return { tab: 'projects', slug, message: false };
    }
  }
  if (raw === '/projects') return { tab: 'projects', slug: null, message: false };
  if (raw === '/stack') return { tab: 'stack', slug: null, message: false };
  return { tab: 'overview', slug: null, message: false };
}

export function App() {
  const initial = parseHashState();
  const [activeTab, setActiveTab] = useState<TabId>(initial.tab);
  const [openProjectSlug, setOpenProjectSlug] = useState<string | null>(initial.slug);
  const [messageOpen, setMessageOpen] = useState<boolean>(initial.message);
  const [tokenFilter, setTokenFilter] = useState<StackToken | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantQuery, setAssistantQuery] = useState<string | null>(null);
  const [messagePrefill, setMessagePrefill] = useState<{ body?: string; topic?: string } | null>(null);
  const [isDark, setIsDark] = useState(() => getCurrentTheme() === 'dark');
  const isViewingProjectRef = useRef(Boolean(initial.slug));
  isViewingProjectRef.current = Boolean(openProjectSlug);

  const selectTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    setOpenProjectSlug(null);
    setMessageOpen(false);
    if (tab !== 'projects') setTokenFilter(null);
    window.location.hash = tab === 'overview' ? '#/' : `#/${tab}`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openProject = useCallback((slug: string) => {
    const switchingProjects = isViewingProjectRef.current;
    setOpenProjectSlug(slug);
    setMessageOpen(false);
    window.location.hash = `#/projects/${slug}`;
    window.scrollTo({
      top: 0,
      behavior: switchingProjects ? 'smooth' : ('instant' as ScrollBehavior),
    });
  }, []);

  const openMessage = useCallback((prefillBody?: string, topic?: string) => {
    setOpenProjectSlug(null);
    setMessagePrefill(prefillBody || topic ? { body: prefillBody, topic } : null);
    setMessageOpen(true);
    window.location.hash = '#/message';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openAssistantWithQuery = useCallback((query?: string) => {
    setAssistantQuery(query?.trim() ? query.trim() : null);
    setAssistantOpen(true);
  }, []);

  const handleFilterByToken = useCallback((token: StackToken) => {
    setTokenFilter(token);
    setOpenProjectSlug(null);
    setMessageOpen(false);
    setActiveTab('projects');
    window.location.hash = '#/projects';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHashState();
      setActiveTab(parsed.tab);
      setOpenProjectSlug(parsed.slug);
      setMessageOpen(parsed.message);
    };
    const onTheme = () => setIsDark(getCurrentTheme() === 'dark');
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAssistantOpen(false);
        setSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setSearchOpen(false);
        setAssistantOpen((prev) => !prev);
      }
    };

    window.addEventListener('hashchange', onHash);
    window.addEventListener('themechange', onTheme);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onHash);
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
        messageActive={messageOpen}
        onSelectTab={selectTab}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMessage={openMessage}
        isDark={isDark}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16">
        {messageOpen ? (
          <MessageView
            onBack={() => selectTab(activeTab)}
            modalOpen={searchOpen || assistantOpen}
            initialBody={messagePrefill?.body}
            initialTopic={messagePrefill?.topic}
          />
        ) : activeProject ? (
          <ProjectShowcase
            project={activeProject}
            onBack={() => selectTab(activeTab)}
            onAllProjects={() => selectTab('projects')}
            onSelectProject={openProject}
            modalOpen={searchOpen || assistantOpen}
          />
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewTab
                onOpenProject={openProject}
                onSelectTab={selectTab}
              />
            )}

            {activeTab === 'projects' && (
              <ProjectsTab
                onOpenProject={openProject}
                initialTokenFilter={tokenFilter}
                onClearTokenFilter={() => setTokenFilter(null)}
              />
            )}

            {activeTab === 'stack' && (
              <StackTab onFilterByToken={handleFilterByToken} />
            )}
          </>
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
          </div>
        </footer>
      </main>

      <CommandModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenProject={openProject}
        onSelectTab={selectTab}
        onOpenMessage={() => openMessage()}
        onAskAssistant={openAssistantWithQuery}
        onFilterByToken={handleFilterByToken}
        isDark={isDark}
      />

      <AssistantPanel
        open={assistantOpen}
        initialQuery={assistantQuery}
        onConsumeInitialQuery={() => setAssistantQuery(null)}
        onOpen={() => setAssistantOpen(true)}
        onClose={() => setAssistantOpen(false)}
        onOpenProject={openProject}
        onSelectTab={selectTab}
        onFilterByToken={handleFilterByToken}
        onHandoffMessage={openMessage}
      />
    </div>
  );
}

export default App;
