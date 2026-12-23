import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  MessageSquare,
  RotateCcw,
  X,
} from 'lucide-react';
import { PROJECTS, STACK_ROWS, type StackToken } from '../data/portfolio';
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

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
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
        aria-label="Ask about Zuraif (Ctrl+/ or Cmd+/)"
        className="fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--surface))]/95 backdrop-blur-md text-[rgb(var(--ink))] shadow-[var(--shadow-md)] transition-colors cursor-pointer"
      >
        <MessageSquare className="w-3.5 h-3.5 text-[rgb(var(--g700))]" />
        <span className="text-[13px] font-medium">Ask Zuraif</span>
        <kbd className="hidden sm:inline-block rounded text-[10px] font-medium px-1.5 py-0.5 border border-g200 bg-[rgb(var(--g50))] text-[rgb(var(--g700))]">
          ⌘/
        </kbd>
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px] fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Zuraif"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] h-[min(78vh,680px)] flex flex-col rounded-xl border border-g200 bg-[rgb(var(--surface))] text-[rgb(var(--ink))] shadow-[var(--shadow-md)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="px-5 h-14 border-b border-g200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))] truncate">
              Ask Zuraif
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--g100))] flex items-center justify-center text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-lg hover:bg-[rgb(var(--g100))] flex items-center justify-center text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 sm:px-6 py-6"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center max-w-[560px] mx-auto space-y-6">
              <div className="space-y-1.5">
                <p className="text-[17px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))]">
                  What would you like to know?
                </p>
                <p className="text-[14px] leading-[1.6] text-[rgb(var(--g500))]">
                  Ask about projects, hardware, internships, stack, or how Zuraif fits a role.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {meta.starterQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="text-left px-3.5 py-3 rounded-lg border border-g200 hover:border-ink bg-[rgb(var(--paper))] text-[13px] leading-[1.45] text-[rgb(var(--ink))]/90 hover:text-[rgb(var(--ink))] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-[600px] mx-auto">
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-[rgb(var(--ink))] text-[rgb(var(--paper))] text-[14px] leading-[1.5] whitespace-pre-wrap">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const actions = (msg.actions ?? []).slice(0, 3);
                const followUps = (msg.followUps ?? []).slice(0, 3);

                return (
                  <div key={msg.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="assistant-prose min-w-0 flex-1">
                        <MarkdownBlock markdown={msg.text} images={[]} />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg)}
                        title="Copy answer"
                        aria-label="Copy answer"
                        className="mt-0.5 p-1.5 rounded-md hover:bg-[rgb(var(--g100))] text-[rgb(var(--g400))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer shrink-0"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {actions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {actions.map((action) => {
                          const proj =
                            action.kind === 'project'
                              ? PROJECTS.find((p) => p.slug === action.target)
                              : undefined;
                          const label = proj ? proj.shortTitle : action.label;
                          const isPrimaryFallback =
                            action.kind === 'message' && msg.confidence === 'fallback';
                          return (
                            <button
                              key={`${msg.id}-${action.kind}-${action.target}`}
                              type="button"
                              onClick={() => handleAction(action, msg.handoffQuery)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                                isPrimaryFallback
                                  ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] hover:opacity-90'
                                  : 'border border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--ink))] hover:border-ink'
                              }`}
                            >
                              <span>{label}</span>
                              <ArrowUpRight className="w-3 h-3 opacity-65" />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {followUps.map((fu) => (
                          <button
                            key={`${msg.id}-${fu}`}
                            type="button"
                            onClick={() => void sendQuestion(fu)}
                            className="px-2.5 py-1 rounded-full border border-g200 hover:border-ink text-[12px] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] transition-colors cursor-pointer text-left"
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {busy && (
                <p className="text-[13px] text-[rgb(var(--g500))]">
                  {remoteEnabled ? 'Thinking...' : 'Searching...'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Clean Composer */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-5 py-3.5 border-t border-g200 bg-[rgb(var(--surface))] shrink-0"
        >
          <div className="flex items-end gap-2 rounded-xl border border-g200 focus-within:border-ink bg-[rgb(var(--paper))] pl-4 pr-2 py-2 transition-colors">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                resizeTextarea(e.target);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question..."
              aria-label="Ask a question"
              className="assistant-composer-input flex-1 resize-none py-1 bg-transparent text-[14px] leading-[1.5] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none max-h-[120px]"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send"
              className="w-8 h-8 rounded-lg bg-[rgb(var(--ink))] text-[rgb(var(--paper))] disabled:opacity-25 flex items-center justify-center cursor-pointer shrink-0 transition-opacity"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-2 px-1 flex items-center justify-between text-[11px] text-[rgb(var(--g500))]">
            <span>Enter to send · Esc to close</span>
            <button
              type="button"
              onClick={() => {
                onHandoffMessage(undefined, 'General Message');
                onClose();
              }}
              className="hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              Message Zuraif directly
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
