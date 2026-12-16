import { BookOpen, Cpu, Layers, Moon, Search, Send, Sun } from 'lucide-react';
import { PROFILE, PROJECTS, STACK_ROWS } from '../data/portfolio';
import { toggleThemeWithTransition } from '../utils/theme';

export type TabId = 'overview' | 'projects' | 'stack';

interface DashboardHeaderProps {
  activeTab: TabId;
  messageActive?: boolean;
  onSelectTab: (tab: TabId) => void;
  onOpenSearch: () => void;
  onOpenMessage: () => void;
  isDark: boolean;
}

export function DashboardHeader({
  activeTab,
  messageActive = false,
  onSelectTab,
  onOpenSearch,
  onOpenMessage,
  isDark,
}: DashboardHeaderProps) {
  const totalTools = STACK_ROWS.reduce((acc, r) => acc + r.tokens.length, 0);

  const tabs: { id: TabId; label: string; count?: number; icon: typeof BookOpen }[] = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'projects', label: 'Projects', count: PROJECTS.length, icon: Layers },
    { id: 'stack', label: 'Stack & Education', count: totalTools, icon: Cpu },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[rgb(var(--paper))]/88 backdrop-blur-md border-b border-g200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Utility Row (52px) */}
        <div className="h-[52px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            aria-label={`${PROFILE.name} portfolio home`}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 group"
          >
            <span className="w-7 h-7 rounded-md border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 28 28"
                className="w-6 h-6 text-[rgb(var(--ink))]"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4.5 8.5 H12.5 L4.5 19.5 H12.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  className="za-stroke"
                />
                <path
                  d="M15.2 19.5 L19.4 8.5 L23.5 19.5 M16.9 15.6 H21.8"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  className="za-stroke-delay"
                />
              </svg>
            </span>
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))] group-hover:underline">
              {PROFILE.handle}
            </span>
            <span className="hidden sm:inline text-[13px] text-[rgb(var(--g400))]">/</span>
            <span className="hidden sm:inline text-[13px] text-[rgb(var(--g700))]">
              portfolio
            </span>
          </button>

          <div className="flex items-center gap-2 flex-1 justify-end max-w-[480px]">
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex-1 h-8 px-2.5 sm:px-3 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--surface))] flex items-center justify-between gap-2 text-[12px] sm:text-[13px] text-[rgb(var(--g500))] transition-colors cursor-pointer min-w-0"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Search projects, MATLAB, LoRa, DRDO...</span>
              </span>
              <kbd className="hidden md:inline-block rounded text-[10px] font-medium px-1.5 py-0.5 border border-g200 bg-[rgb(var(--g50))] text-[rgb(var(--g700))] shrink-0">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => toggleThemeWithTransition()}
              aria-label={isDark ? 'Switch to light paper mode' : 'Switch to dark terminal mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-8 h-8 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--surface))] flex items-center justify-center text-[rgb(var(--ink))] cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenMessage}
              aria-current={messageActive ? 'page' : undefined}
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border micro-label shrink-0 cursor-pointer transition-colors ${
                messageActive
                  ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : 'border-ink bg-[rgb(var(--surface))] fill-sweep'
              }`}
            >
              <Send className="w-3.5 h-3.5 icon-send" />
              <span>MESSAGE</span>
            </button>
          </div>
        </div>

        {/* GitHub-Style Sticky Tab Bar */}
        <nav
          aria-label="Portfolio sections"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-[1px]"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-3.5 py-2.5 text-[13px] sm:text-[14px] whitespace-nowrap inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'border-ink font-semibold text-[rgb(var(--ink))]'
                    : 'border-transparent font-medium text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] hover:border-g200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 text-[11px] leading-none font-semibold ${
                      active
                        ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                        : 'bg-[rgb(var(--g100))] text-[rgb(var(--g700))]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
