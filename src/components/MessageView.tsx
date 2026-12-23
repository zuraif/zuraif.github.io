import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUp, Check, Copy, ExternalLink, Mail, Send } from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { copyToClipboard } from '../utils/theme';

const TOPICS = [
  'Embedded / Control Role',
  'MS Research Collaboration',
  'LastLink / Hardware Inquiry',
  'General Message',
] as const;

const FORMSUBMIT_URL = `https://formsubmit.co/ajax/${PROFILE.email}`;

interface MessageViewProps {
  onBack: () => void;
  modalOpen?: boolean;
  initialBody?: string;
  initialTopic?: string;
}

/**
 * Direct inquiry composer (`#/message`) for static GitHub Pages hosting.
 * Submits via FormSubmit.co AJAX into `zuraifruk@gmail.com`, with `Open in Gmail`
 * web compose and clipboard copy fallbacks.
 */
export function MessageView({
  onBack,
  modalOpen = false,
  initialBody,
  initialTopic,
}: MessageViewProps) {
  const [name, setName] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [topic, setTopic] = useState<string>(
    initialTopic && TOPICS.includes(initialTopic as (typeof TOPICS)[number])
      ? initialTopic
      : TOPICS[0]
  );
  const [body, setBody] = useState(initialBody ?? '');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialBody !== undefined) setBody(initialBody);
    if (initialTopic && TOPICS.includes(initialTopic as (typeof TOPICS)[number])) {
      setTopic(initialTopic);
    }
  }, [initialBody, initialTopic]);

  useEffect(() => {
    if (modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, modalOpen]);

  const subject = name.trim()
    ? `[Portfolio] ${topic} — ${name.trim()}`
    : `[Portfolio] ${topic}`;

  const messageText = body.trim()
    ? `${body.trim()}\n\n— ${name.trim() || 'Visitor'}${replyTo.trim() ? ` (${replyTo.trim()})` : ''}`
    : `Hi Zuraif,\n\nI came across your engineering portfolio regarding ${topic.toLowerCase()}.\n\n— ${name.trim() || 'Visitor'}`;

  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(PROFILE.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageText)}`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) {
      setStatus('error');
      setErrorMsg('Please write a short message before sending.');
      return;
    }

    setSending(true);
    setStatus('idle');
    setErrorMsg('');

    try {
      const payload: Record<string, string> = {
        name: name.trim() || 'Portfolio Visitor',
        topic,
        message: body.trim(),
        _subject: subject,
        _template: 'table',
      };
      if (replyTo.trim()) {
        payload.email = replyTo.trim();
        payload._replyto = replyTo.trim();
      }

      const res = await fetch(FORMSUBMIT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setStatus('sent');
      setBody('');
    } catch {
      setStatus('error');
      setErrorMsg('Direct send could not reach FormSubmit. Use Open in Gmail or Copy Message below.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async () => {
    const formatted = `To: ${PROFILE.email}\nSubject: ${subject}\n\n${messageText}`;
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section aria-label="Quick message composer" className="tally-reveal max-w-[780px] mx-auto">
      <div className="pb-4 border-b border-g200 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-ink fill-sweep text-[12px] font-medium cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>Back to Overview</span>
        </button>
        <span className="micro-label text-[rgb(var(--g500))]">DIRECT DISPATCH · IN-BROWSER SEND</span>
      </div>

      <header className="mt-7">
        <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.03] tracking-[-0.02em]">
          Message Zuraif
        </h1>
        <p className="mt-2 text-[14px] leading-[1.55] text-[rgb(var(--g700))]">
          Send a note directly to <span className="font-mono text-[rgb(var(--ink))]">{PROFILE.email}</span> from your browser, or open a pre-filled compose tab in Gmail.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="mt-6 rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-md)] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <span className="text-[rgb(var(--ink))] font-semibold">TO: {PROFILE.email}</span>
          <span className="text-[rgb(var(--g500))] truncate max-w-full">SUBJ: {subject}</span>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Topic Selector */}
          <div>
            <label className="block micro-label text-[rgb(var(--g500))] mb-2">TOPIC</label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Message topic">
              {TOPICS.map((item) => {
                const active = topic === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className={`px-2.5 py-1.5 border font-mono text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                        : 'border-g200 bg-[rgb(var(--g50))] text-[rgb(var(--g700))] hover:border-ink hover:text-[rgb(var(--ink))]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name & Optional Reply-To */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="msg-name" className="block micro-label text-[rgb(var(--g500))] mb-1.5">
                YOUR NAME (OPTIONAL)
              </label>
              <input
                id="msg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Dr. Rao / Recruiting Team"
                className="w-full h-10 px-3 border border-g200 focus:border-ink bg-[rgb(var(--g50))] text-[14px] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none"
              />
            </div>

            <div>
              <label htmlFor="msg-email" className="block micro-label text-[rgb(var(--g500))] mb-1.5">
                YOUR EMAIL (REPLY-TO, OPTIONAL)
              </label>
              <input
                id="msg-email"
                type="email"
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
                placeholder="you@domain.com"
                className="w-full h-10 px-3 border border-g200 focus:border-ink bg-[rgb(var(--g50))] text-[14px] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none"
              />
            </div>
          </div>

          {/* Message Body */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="msg-body" className="micro-label text-[rgb(var(--g500))]">
                MESSAGE
              </label>
              <span className="font-mono text-[10px] text-[rgb(var(--g500))]">
                {body.length} chars
              </span>
            </div>
            <textarea
              id="msg-body"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share role details, research topic, hardware questions, or a time to connect..."
              className="w-full p-3 border border-g200 focus:border-ink bg-[rgb(var(--g50))] text-[14px] leading-[1.55] text-[rgb(var(--ink))] placeholder:text-[rgb(var(--g400))] outline-none resize-y"
            />
          </div>

          {/* Feedback Banners */}
          {status === 'sent' && (
            <div
              role="status"
              className="p-3 border border-ink bg-[rgb(var(--g50))] text-[13px] text-[rgb(var(--ink))]"
            >
              <strong>Message sent!</strong> Delivered to {PROFILE.email}. (If this is your first test submission, check Gmail once to confirm the FormSubmit activation link.)
            </div>
          )}

          {status === 'error' && (
            <div
              role="alert"
              className="p-3 border border-[var(--pol-down)] bg-[rgb(var(--g50))] text-[13px] text-[rgb(var(--ink))]"
            >
              {errorMsg}
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 border-t border-g200 flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] hover:opacity-90 disabled:opacity-50 text-[13px] font-medium cursor-pointer transition-opacity"
            >
              <Send className="w-3.5 h-3.5 icon-send" />
              <span>{sending ? 'Sending...' : 'Send Message'}</span>
            </button>

            <a
              href={gmailHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-g200 bg-[rgb(var(--paper))] hover:border-ink fill-sweep text-[13px] font-medium"
            >
              <span>Open in Gmail</span>
              <ExternalLink className="w-3.5 h-3.5 icon-lift" />
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-g200 bg-[rgb(var(--paper))] hover:border-ink fill-sweep text-[13px] font-medium cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Message</span>
                </>
              )}
            </button>

            <span className="sm:ml-auto inline-flex items-center gap-1.5 font-mono text-[11px] text-[rgb(var(--g500))]">
              <Mail className="w-3.5 h-3.5" />
              <span>Replies from Bangalore, IST</span>
            </span>
          </div>
        </div>
      </form>
    </section>
  );
}
