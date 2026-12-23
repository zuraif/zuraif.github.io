import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, MessageSquare, Moon, Search, Sun, X } from 'lucide-react';
import { EXPERIENCES, PROFILE, PROJECTS, STACK_ROWS, type StackToken } from '../data/portfolio';
import { copyToClipboard, toggleThemeWithTransition } from '../utils/theme';
import type { TabId } from './DashboardHeader';

interface CommandItem {
  id: string;
  group: 'Project' | 'Skill' | 'Experience' | 'Action';
  title: string;
  subtitle: string;
  keywords: string;
  run: () => void;
}

interface CommandModalProps {
  open: boolean;
  onClose: () => void;
  onOpenProject: (slug: string) => void;
  onSelectTab: (tab: TabId) => void;
  onOpenMessage: () => void;
  onAskAssistant?: (query?: string) => void;
  onFilterByToken: (token: StackToken) => void;
  isDark: boolean;
}

export function CommandModal({
  open,
  onClose,
  onOpenProject,
  onSelectTab,
  onOpenMessage,
  onAskAssistant,
  onFilterByToken,
  isDark,
}: CommandModalProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const projectItems: CommandItem[] = PROJECTS.map((p) => ({
      id: `proj-${p.slug}`,
      group: 'Project',
      title: p.title,
      subtitle: `${p.dateLabel} · ${p.headlineMetric}`,
      keywords: `${p.title} ${p.tags.join(' ')} ${p.filterDomain} ${p.summary} ${p.bodyMarkdown}`,
      run: () => {
        onOpenProject(p.slug);
        onClose();
      },
    }));

    const expItems: CommandItem[] = EXPERIENCES.map((e) => ({
      id: `exp-${e.id}`,
      group: 'Experience',
      title: `${e.role} — ${e.organization}`,
      subtitle: `${e.period} · ${e.mode}`,
      keywords: `${e.role} ${e.organization} ${e.highlight}`,
      run: () => {
        if (e.linkedSlug) onOpenProject(e.linkedSlug);
        else onSelectTab('overview');
        onClose();
      },
    }));

    const skillItems: CommandItem[] = STACK_ROWS.flatMap((row) =>
      row.tokens.map((t) => ({
        id: `skill-${t.id}`,
        group: 'Skill' as const,
        title: t.label,
        subtitle: `${row.domain} · Filter matching projects`,
        keywords: `${t.label} ${t.abbr} ${row.domain}`,
        run: () => {
          onFilterByToken(t);
          onClose();
        },
      }))
    );

    const actions: CommandItem[] = [
      {
        id: 'act-projects',
        group: 'Action',
        title: 'Switch to Projects Tab',
        subtitle: `Browse and filter all ${PROJECTS.length} engineering builds`,
        keywords: 'projects tab systems',
        run: () => {
          onSelectTab('projects');
          onClose();
        },
      },
      {
        id: 'act-stack',
        group: 'Action',
        title: 'Switch to Stack & Education Tab',
        subtitle: `${PROFILE.degree} (${PROFILE.gpa}) & ${STACK_ROWS.length} skill domains`,
        keywords: 'vtu education stack coursework gpa',
        run: () => {
          onSelectTab('stack');
          onClose();
        },
      },
      {
        id: 'act-theme',
        group: 'Action',
        title: isDark ? 'Switch to Light Paper Mode' : 'Switch to Dark Terminal Mode',
        subtitle: 'Toggle Ink on Paper theme polarity',
        keywords: 'theme dark light mode',
        run: () => {
          toggleThemeWithTransition();
          onClose();
        },
      },
      {
        id: 'act-assistant',
        group: 'Action',
        title: 'Ask Portfolio Assistant (Local)',
        subtitle: 'Open Q&A drawer grounded in projects, stack, DRDO & role fit (⌘/)',
        keywords: 'ask assistant chat chatbot qa ai help question',
        run: () => {
          onClose();
          onAskAssistant?.();
        },
      },
      {
        id: 'act-message',
        group: 'Action',
        title: 'Message Zuraif',
        subtitle: 'Open quick message composer (#/message)',
        keywords: 'message contact email reach out inquiry',
        run: () => {
          onOpenMessage();
          onClose();
        },
      },
      {
        id: 'act-copy-email',
        group: 'Action',
        title: `Copy Email (${PROFILE.email})`,
        subtitle: 'Copy direct contact email to clipboard',
        keywords: 'email contact copy',
        run: async () => {
          const ok = await copyToClipboard(PROFILE.email);
          if (ok) {
            setCopiedId('act-copy-email');
            setTimeout(() => setCopiedId(null), 1400);
          }
        },
      },
    ];

    return [...projectItems, ...expItems, ...actions, ...skillItems];
  }, [isDark, onClose, onFilterByToken, onOpenMessage, onOpenProject, onSelectTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    const matches = items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 13);

    if (onAskAssistant) {
      const askItem: CommandItem = {
        id: 'act-ask-query',
        group: 'Action',
        title: `Ask Assistant: "${query.trim()}"`,
        subtitle: 'Answer this question locally from portfolio docs & curated FAQs',
        keywords: q,
        run: () => {
          const asked = query.trim();
          onClose();
          onAskAssistant(asked);
        },
      };
      return matches.length > 0 ? [...matches, askItem] : [askItem];
    }

    return matches;
  }, [items, onAskAssistant, onClose, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="Search portfolio"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[620px] rounded-xl border border-g200 bg-[rgb(var(--surface))] text-[rgb(var(--ink))] shadow-[var(--shadow-md)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 h-12 border-b border-ink">
          <Search className="w-4 h-4 text-[rgb(var(--g500))]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search portfolio projects, tools, and actions"
            placeholder="Search projects, MATLAB, ESP32, LoRa, DRDO, coursework..."
            className="flex-1 bg-transparent text-[14px] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[54vh] overflow-y-auto divide-y divide-[rgb(var(--g200))]">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-[rgb(var(--g500))]">
              No matching records for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIdx;
              const isCopied = copiedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={item.run}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-4 cursor-pointer ${
                    selected
                      ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                      : 'hover:bg-[rgb(var(--g50))]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] uppercase tracking-[0.08em] px-1.5 py-0.5 border ${
                          selected
                            ? 'border-[rgb(var(--paper))]/40 text-[rgb(var(--paper))]'
                            : 'border-g200 text-[rgb(var(--g500))]'
                        }`}
                      >
                        {item.group}
                      </span>
                      <span className="text-[14px] font-medium truncate">{item.title}</span>
                    </div>
                    <div
                      className={`mt-0.5 text-[12px] truncate ${
                        selected ? 'text-[rgb(var(--paper))]/75' : 'text-[rgb(var(--g500))]'
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                  <span className="shrink-0">
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : item.id === 'act-assistant' || item.id === 'act-ask-query' ? (
                      <MessageSquare className="w-3.5 h-3.5" />
                    ) : item.id === 'act-copy-email' ? (
                      <Copy className="w-3.5 h-3.5" />
                    ) : item.id === 'act-theme' ? (
                      isDark ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : (
                        <Moon className="w-3.5 h-3.5" />
                      )
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-g200 bg-[rgb(var(--g50))] flex items-center justify-between text-[11px] text-[rgb(var(--g500))]">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span>{PROFILE.name}</span>
        </div>
      </div>
    </div>
  );
}
