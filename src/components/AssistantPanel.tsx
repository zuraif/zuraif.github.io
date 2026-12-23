import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { STACK_ROWS, type StackToken } from '../data/portfolio';
import { getKnowledgeMeta } from '../utils/assistantEngine';
import { askPortfolioAssistant, isRemoteProviderConfigured } from '../utils/assistantProvider';
import type { AssistantAction, AssistantMessage } from '../utils/assistantTypes';
import { copyToClipboard } from '../utils/theme';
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

  // Focus input when opened
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  // Execute queued query passed from CommandModal ("Ask assistant: ...")
  useEffect(() => {
    if (!open || !initialQuery?.trim()) return;
    const q = initialQuery.trim();
    onConsumeInitialQuery?.();
    void sendQuestion(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery]);

  // Auto-scroll to newest message
  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy, open]);

  // Escape closes panel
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
        className="group fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 h-10 pl-2 pr-3 sm:pr-2 rounded-xl border border-g200 hover:border-ink bg-[rgb(var(--surface))]/92 backdrop-blur-md text-[rgb(var(--ink))] shadow-[var(--shadow-md)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
      >
        <span className="w-6 h-6 rounded-lg bg-[rgb(var(--ink))] text-[rgb(var(--paper))] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
          <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.9} />
        </span>
        <span className="text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap">
          Ask portfolio
        </span>
        <kbd className="hidden sm:inline-flex items-center justify-center h-5 px-1.5 rounded-md border border-g200 bg-[rgb(var(--g50))] font-mono text-[10px] font-medium text-[rgb(var(--g700))] shrink-0">
          ⌘/
        </kbd>
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio assistant"
      onClick={onClose}
    >
      <aside
        className="drawer-in w-full max-w-[460px] h-full flex flex-col bg-[rgb(var(--surface))] text-[rgb(var(--ink))] border-l border-ink shadow-[var(--shadow-md)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-ink bg-[rgb(var(--paper))] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[rgb(var(--ink))] text-[rgb(var(--paper))] flex items-center justify-center shrink-0">
              <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-semibold tracking-[-0.01em] truncate">
                  {meta.name}
                </h2>
                <span className="px-1.5 py-0.5 border border-g200 bg-[rgb(var(--surface))] font-mono text-[9px] uppercase tracking-[0.08em] text-[rgb(var(--g700))] shrink-0">
                  {remoteEnabled ? 'AI · GROUNDED' : 'LOCAL · 0 API'}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-[rgb(var(--g500))] truncate">
                {meta.projectCount} projects · {meta.curatedCount} curated FAQs · {meta.roleFitCount} role profiles
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="w-8 h-8 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--surface))] flex items-center justify-center text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className="w-8 h-8 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--surface))] flex items-center justify-center text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Scroll Area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[rgb(var(--paper))]"
        >
          {messages.length === 0 ? (
            <div className="space-y-5">
              <div className="p-3.5 rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)]">
                <p className="micro-label text-[rgb(var(--g500))] mb-1.5">
                  SYSTEM · GROUNDED Q&amp;A
                </p>
                <p className="text-[13px] leading-[1.55] text-[rgb(var(--g700))]">
                  {meta.greeting}
                </p>
              </div>

              <div>
                <p className="micro-label text-[rgb(var(--g500))] mb-2">
                  TRY ASKING
                </p>
                <div className="space-y-1.5">
                  {meta.starterQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendQuestion(q)}
                      className="w-full text-left px-3 py-2.5 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--surface))] flex items-center justify-between gap-3 text-[13px] text-[rgb(var(--ink))] cursor-pointer transition-colors group"
                    >
                      <span className="leading-snug">{q}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[rgb(var(--g400))] group-hover:text-[rgb(var(--ink))] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-g200 flex items-center justify-between gap-2 text-[11px] text-[rgb(var(--g500))]">
                <span>Instant client-side retrieval</span>
                <button
                  type="button"
                  onClick={() => {
                    onHandoffMessage(undefined, 'General Message');
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[rgb(var(--ink))] cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  <span>Direct message</span>
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] px-3.5 py-2.5 rounded-xl rounded-br-sm border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] text-[13px] leading-[1.45] whitespace-pre-wrap">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <article
                  key={msg.id}
                  className="rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] overflow-hidden"
                >
                  <div className="px-3.5 py-2 border-b border-g200 bg-[rgb(var(--g50))] flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[rgb(var(--g500))] truncate">
                      {msg.sourceLabel || 'PORTFOLIO'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg)}
                      aria-label="Copy answer"
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] cursor-pointer shrink-0"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>COPIED</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>COPY</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="px-3.5 py-3">
                    <MarkdownBlock markdown={msg.text} images={[]} compact />

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-g200 flex flex-wrap gap-1.5">
                        {msg.actions.map((action) => (
                          <button
                            key={`${msg.id}-${action.kind}-${action.target}`}
                            type="button"
                            onClick={() => handleAction(action, msg.handoffQuery)}
                            className={`inline-flex items-center gap-1 px-2 py-1 border font-mono text-[11px] cursor-pointer transition-colors ${
                              action.kind === 'message' && msg.confidence === 'fallback'
                                ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] hover:opacity-90'
                                : 'border-g200 bg-[rgb(var(--g50))] text-[rgb(var(--ink))] hover:border-ink'
                            }`}
                          >
                            <span>{action.label}</span>
                            {action.kind === 'url' ? (
                              <ExternalLink className="w-3 h-3" />
                            ) : (
                              <ArrowRight className="w-3 h-3" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.followUps && msg.followUps.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {msg.followUps.slice(0, 3).map((fu) => (
                          <button
                            key={`${msg.id}-${fu}`}
                            type="button"
                            onClick={() => void sendQuestion(fu)}
                            className="px-2 py-1 border border-g200 hover:border-ink text-[11px] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer transition-colors text-left"
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              )
            )
          )}

          {busy && (
            <div className="px-3.5 py-2.5 rounded-xl border border-g200 bg-[rgb(var(--surface))] font-mono text-[11px] text-[rgb(var(--g500))]">
              {remoteEnabled ? 'Thinking...' : 'Searching portfolio index...'}
            </div>
          )}
        </div>

        {/* Composer Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-ink bg-[rgb(var(--surface))] shrink-0"
        >
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about a project, skill, DRDO, or paste a job description..."
              aria-label="Ask the portfolio assistant"
              className="flex-1 resize-none p-2.5 rounded-lg border border-g200 focus:border-ink bg-[rgb(var(--g50))] text-[13px] leading-[1.45] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send question"
              className="w-10 h-10 rounded-lg border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-[rgb(var(--g500))]">
            <span>↵ Send · ⇧↵ Newline · Esc Close</span>
            <span>{meta.scopeNote.includes('knowledge.json') ? 'knowledge.json + live md' : 'local index'}</span>
          </div>
        </form>
      </aside>
    </div>
  );
}
