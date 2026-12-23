import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { PROJECTS, STACK_ROWS, type StackToken } from '../data/portfolio';
import { getKnowledgeMeta } from '../utils/assistantEngine';
import { askPortfolioAssistant, isRemoteProviderConfigured } from '../utils/assistantProvider';
import type { AssistantAction, AssistantMessage } from '../utils/assistantTypes';
import { copyToClipboard } from '../utils/theme';
import { CardSpark } from './CardSpark';
import type { TabId } from './DashboardHeader';
import { MarkdownBlock } from './MarkdownBlock';

interface AssistantPanelProps {
  open: boolean;
  initialQuery?: string | null;
  onConsumeInitialQuery?: () => void;
  onOpen: () => void;
  onClose: () => void;
  onOpenProject: (slug: string) => void;
  onSelectTab: (tab: TabId) => void;
  onFilterByToken: (token: StackToken) => void;
  onHandoffMessage: (prefillText?: string, topic?: string) => void;
}

const ALL_STACK_TOKENS = STACK_ROWS.flatMap((r) => r.tokens);

/** Minimal oscilloscope / signal glyph matching the portfolio's instrumentation voice. */
function SignalGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M2.5 10.5 H5.8 L7.9 5.5 L11.4 14.5 L13.8 8.5 L15.2 10.5 H17.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crisp ZA monogram matching the main portfolio header. */
function MonogramMark() {
  return (
    <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none" aria-hidden="true">
      <path
        d="M4.5 8.5 H12.5 L4.5 19.5 H12.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M15.2 19.5 L19.4 8.5 L23.5 19.5 M16.9 15.6 H21.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function AssistantPanel({
  open,
  initialQuery,
  onConsumeInitialQuery,
  onOpen,
  onClose,
  onOpenProject,
  onSelectTab,
  onFilterByToken,
  onHandoffMessage,
}: AssistantPanelProps) {
  const meta = getKnowledgeMeta();
  const remoteEnabled = isRemoteProviderConfigured();

  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastProjectSlug, setLastProjectSlug] = useState<string | undefined>(undefined);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const sendQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || busy) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      timestamp: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
    setBusy(true);

    try {
      const response = await askPortfolioAssistant(q, nextHistory, lastProjectSlug);
      if (response.activeProjectSlug) {
        setLastProjectSlug(response.activeProjectSlug);
      }

      const botMsg: AssistantMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: response.answer,
        timestamp: Date.now(),
        sourceLabel: response.sourceLabel,
        confidence: response.confidence,
        engine: response.engine,
        actions: response.actions,
        followUps: response.followUps,
        handoffQuery: response.handoffQuery,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open || !initialQuery?.trim()) return;
    const q = initialQuery.trim();
    onConsumeInitialQuery?.();
    void sendQuestion(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleAction = (action: AssistantAction, handoffQuery?: string) => {
    switch (action.kind) {
      case 'project':
        onOpenProject(action.target);
        onClose();
        break;
      case 'tab':
        if (action.target === 'overview' || action.target === 'projects' || action.target === 'stack') {
          onSelectTab(action.target);
          onClose();
        }
        break;
      case 'stack': {
        const token = ALL_STACK_TOKENS.find((t) => t.id === action.target);
        if (token) {
          onFilterByToken(token);
          onClose();
        }
        break;
      }
      case 'message': {
        const isTopic =
          action.target === 'Embedded / Control Role' ||
          action.target === 'MS Research Collaboration' ||
          action.target === 'LastLink / Hardware Inquiry' ||
          action.target === 'General Message';
        const prefill = handoffQuery
          ? `Hi Zuraif,\n\nI asked your portfolio assistant:\n"${handoffQuery}"\n\nCould you share more details?`
          : isTopic
            ? ''
            : `Hi Zuraif,\n\nI wanted to ask:\n"${action.target}"`;
        onHandoffMessage(prefill || undefined, isTopic ? action.target : 'General Message');
        onClose();
        break;
      }
      case 'url':
        window.open(action.target, '_blank', 'noopener,noreferrer');
        break;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(input);
    }
  };

  const handleReset = () => {
    setMessages([]);
    setLastProjectSlug(undefined);
    setInput('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
    inputRef.current?.focus();
  };

  const handleCopy = async (msg: AssistantMessage) => {
    const ok = await copyToClipboard(msg.text);
    if (ok) {
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId(null), 1400);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open portfolio assistant (Ctrl+/ or Cmd+/)"
        className="group fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 h-10 pl-2 pr-3 sm:pr-2 rounded-xl border border-g200 hover:border-[var(--water-2)] bg-[rgb(var(--surface))]/92 backdrop-blur-md text-[rgb(var(--ink))] shadow-[var(--shadow-md)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
      >
        <span
          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-white transition-transform duration-200 group-hover:scale-105"
          style={{ backgroundColor: 'var(--water-2)' }}
        >
          <SignalGlyph className="w-3.5 h-3.5" />
        </span>
        <span className="text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap">
          Ask dossier
        </span>
        <kbd className="hidden sm:inline-flex items-center justify-center h-5 px-1.5 rounded-md border border-g200 bg-[rgb(var(--g50))] font-mono text-[10px] font-medium text-[rgb(var(--g700))] shrink-0">
          ⌘/
        </kbd>
      </button>
    );
  }

  // Track numbered turn index for assistant answers (01, 02, 03...)
  let answerTurn = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px] fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio assistant"
      onClick={onClose}
    >
      <aside
        className="drawer-in relative w-full max-w-[540px] h-full flex flex-col bg-[rgb(var(--paper))] text-[rgb(var(--ink))] border-l border-g200 shadow-[var(--shadow-md)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Signature hairline accent rule across top edge */}
        <div
          className="h-[2px] w-full shrink-0"
          style={{
            background: 'linear-gradient(90deg, var(--water-2) 0%, color-mix(in oklab, var(--water-2) 30%, transparent) 65%, transparent 100%)',
          }}
          aria-hidden="true"
        />

        {/* Dossier Header */}
        <header className="px-6 py-4 border-b border-g200 bg-[rgb(var(--surface))] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-lg border border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--ink))] flex items-center justify-center shrink-0">
              <MonogramMark />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-[20px] leading-none tracking-[-0.01em] text-[rgb(var(--ink))] truncate">
                  Ask Zuraif
                </h2>
                <span
                  className="px-2 py-0.5 rounded-full font-mono text-[9.5px] font-medium uppercase tracking-[0.07em] shrink-0"
                  style={{
                    color: 'var(--water-2)',
                    backgroundColor: 'color-mix(in oklab, var(--water-2) 12%, transparent)',
                  }}
                >
                  {remoteEnabled ? 'AI · GROUNDED' : 'LOCAL INDEX'}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10.5px] text-[rgb(var(--g500))] tabular-nums truncate">
                {String(meta.projectCount).padStart(2, '0')} builds · {String(meta.curatedCount).padStart(2, '0')} curated notes · {String(meta.roleFitCount).padStart(2, '0')} roles
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                title="New inquiry"
                aria-label="Reset conversation"
                className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--g100))] flex items-center justify-center text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--g100))] flex items-center justify-center text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Lab Transcript */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-6 space-y-8"
        >
          {messages.length === 0 ? (
            <div className="space-y-8">
              {/* Blueprint intro card */}
              <div
                className="stage-grid-bg p-5 border-l-[3px]"
                style={{ borderColor: 'var(--water-2)' }}
              >
                <p
                  className="font-mono text-[10px] uppercase tracking-[0.12em] mb-2"
                  style={{ color: 'var(--water-2)' }}
                >
                  Interactive Dossier // Ready
                </p>
                <p className="text-[14.5px] leading-[1.68] text-[rgb(var(--ink))]/90">
                  {meta.greeting}
                </p>
              </div>

              {/* Numbered Editorial Index */}
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[rgb(var(--g500))] mb-2.5">
                  Index · Suggested Queries
                </p>
                <div className="divide-y divide-[rgb(var(--g200))] border-y border-g200">
                  {meta.starterQuestions.map((q, idx) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendQuestion(q)}
                      className="w-full text-left py-3.5 flex items-baseline justify-between gap-4 text-[14px] leading-snug text-[rgb(var(--ink))]/88 hover:text-[rgb(var(--ink))] cursor-pointer transition-colors group"
                    >
                      <span className="flex items-baseline gap-3.5 min-w-0">
                        <span
                          className="font-mono text-[11px] tabular-nums shrink-0"
                          style={{ color: 'var(--water-2)' }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="group-hover:translate-x-0.5 transition-transform">
                          {q}
                        </span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[rgb(var(--g400))] group-hover:text-[rgb(var(--ink))] group-hover:translate-x-0.5 transition-all shrink-0 self-center" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Quiet quick-jump bar */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[rgb(var(--g500))]">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('projects');
                    onClose();
                  }}
                  className="hover:text-[rgb(var(--ink))] underline underline-offset-4 cursor-pointer"
                >
                  All projects
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('stack');
                    onClose();
                  }}
                  className="hover:text-[rgb(var(--ink))] underline underline-offset-4 cursor-pointer"
                >
                  Stack &amp; CV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHandoffMessage(undefined, 'General Message');
                    onClose();
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 hover:text-[rgb(var(--ink))] cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>Message directly</span>
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div
                    key={msg.id}
                    className="pl-4 border-l-2"
                    style={{ borderColor: 'var(--water-2)' }}
                  >
                    <p
                      className="font-mono text-[10px] uppercase tracking-[0.12em] mb-1"
                      style={{ color: 'var(--water-2)' }}
                    >
                      Query
                    </p>
                    <p className="text-[16px] font-medium leading-[1.42] tracking-[-0.01em] text-[rgb(var(--ink))] whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  </div>
                );
              }

              answerTurn += 1;
              const turnCode = String(answerTurn).padStart(2, '0');
              const projectLinks = (msg.actions ?? [])
                .filter((a) => a.kind === 'project')
                .map((a) => ({
                  action: a,
                  project: PROJECTS.find((p) => p.slug === a.target),
                }))
                .filter((item): item is { action: AssistantAction; project: (typeof PROJECTS)[number] } =>
                  Boolean(item.project)
                )
                .slice(0, 3);

              const utilityActions = (msg.actions ?? [])
                .filter((a) => a.kind !== 'project')
                .slice(0, 3);

              return (
                <article
                  key={msg.id}
                  className="space-y-4 pb-6 border-b border-g200/80 last:border-b-0 last:pb-0 tally-reveal"
                >
                  {/* Answer Header */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 font-mono text-[10px] uppercase tracking-[0.1em]">
                      <span className="tabular-nums text-[rgb(var(--ink))] font-semibold">
                        {turnCode}
                      </span>
                      <span className="text-[rgb(var(--g400))]">/</span>
                      <span className="text-[rgb(var(--g500))] truncate">
                        {msg.sourceLabel || 'PORTFOLIO'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg)}
                      aria-label="Copy answer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-[rgb(var(--g100))] text-[10.5px] font-mono text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer shrink-0"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Readable Prose Body */}
                  <div className="assistant-prose">
                    <MarkdownBlock markdown={msg.text} images={[]} />
                  </div>

                  {/* Referenced Project Dossier Cards with CardSpark Waveform */}
                  {projectLinks.length > 0 && (
                    <div className="pt-1 space-y-2">
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[rgb(var(--g500))]">
                        Referenced Builds
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {projectLinks.map(({ action, project }) => (
                          <button
                            key={`${msg.id}-${project.slug}`}
                            type="button"
                            onClick={() => handleAction(action, msg.handoffQuery)}
                            className="group w-full text-left flex items-center gap-3.5 p-2 pr-3.5 rounded-xl border border-g200 hover:border-ink bg-[rgb(var(--surface))] transition-colors cursor-pointer"
                          >
                            <div className="w-[88px] shrink-0 overflow-hidden rounded-md">
                              <CardSpark slug={project.slug} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[13.5px] font-semibold text-[rgb(var(--ink))] truncate group-hover:underline">
                                  {project.shortTitle}
                                </span>
                                <span className="font-mono text-[10px] text-[rgb(var(--g500))] tabular-nums shrink-0">
                                  {project.dateLabel}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[12px] text-[rgb(var(--g500))] truncate">
                                {project.headlineMetric}
                              </p>
                            </div>
                            <ArrowUpRight className="w-4 h-4 text-[rgb(var(--g400))] group-hover:text-[rgb(var(--ink))] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Non-project Utility Actions (Message, Stack Filter, Resume, GitHub) */}
                  {utilityActions.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      {utilityActions.map((action) => (
                        <button
                          key={`${msg.id}-${action.kind}-${action.target}`}
                          type="button"
                          onClick={() => handleAction(action, msg.handoffQuery)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                            action.kind === 'message' && msg.confidence === 'fallback'
                              ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] hover:opacity-90'
                              : 'border border-g200 bg-[rgb(var(--surface))] text-[rgb(var(--ink))] hover:border-ink'
                          }`}
                        >
                          <span>{action.label}</span>
                          {action.kind === 'url' ? (
                            <ExternalLink className="w-3 h-3 text-[rgb(var(--g500))]" />
                          ) : (
                            <ArrowRight className="w-3 h-3 opacity-70" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quiet Follow-ups */}
                  {msg.followUps && msg.followUps.length > 0 && (
                    <div className="pt-1.5">
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[rgb(var(--g500))] mb-1">
                        Follow-up
                      </p>
                      <div className="divide-y divide-[rgb(var(--g200))]/60">
                        {msg.followUps.slice(0, 3).map((fu) => (
                          <button
                            key={`${msg.id}-${fu}`}
                            type="button"
                            onClick={() => void sendQuestion(fu)}
                            className="w-full py-2 flex items-center justify-between gap-3 text-left text-[13px] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer transition-colors group"
                          >
                            <span className="leading-snug">{fu}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[rgb(var(--g400))] group-hover:text-[var(--water-2)] group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}

          {busy && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[rgb(var(--g500))]">
                <SignalGlyph className="w-3.5 h-3.5 text-[var(--water-2)]" />
                <span>{remoteEnabled ? 'Analyzing dossier' : 'Scanning index'}</span>
              </div>
              <div className="assistant-sweep-track" />
            </div>
          )}
        </div>

        {/* Clean Unified Composer */}
        <form
          onSubmit={handleSubmit}
          className="px-6 py-4 border-t border-g200 bg-[rgb(var(--surface))] shrink-0"
        >
          <div className="flex items-end gap-2 rounded-xl border border-g200 bg-[rgb(var(--paper))] pl-4 pr-2 py-2 transition-all focus-within:border-[var(--water-2)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--water-2)_16%,transparent)]">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                resizeTextarea(e.target);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask about a project, skill, or paste a role..."
              aria-label="Ask the portfolio assistant"
              className="assistant-composer-input flex-1 resize-none py-1.5 bg-transparent text-[14px] leading-[1.5] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none max-h-[128px]"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send question"
              className="w-8 h-8 rounded-lg text-white disabled:opacity-25 flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
              style={{ backgroundColor: 'var(--water-2)' }}
            >
              <ArrowUp className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>
          <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-[rgb(var(--g500))]">
            <span>↵ Send · ⇧↵ Newline · Esc Close</span>
            <span>{remoteEnabled ? 'Grounded AI · Auto fallback' : 'Local index'}</span>
          </div>
        </form>
      </aside>
    </div>
  );
}
