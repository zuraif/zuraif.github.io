import { useEffect, useState } from 'react';
import { ArrowUp, Check, Copy, Mail, Send } from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { copyToClipboard } from '../utils/theme';

const TOPICS = [
  'Embedded / Control Role',
  'MS Research Collaboration',
  'LastLink / Hardware Inquiry',
  'General Message',
] as const;

interface MessageViewProps {
  onBack: () => void;
  modalOpen?: boolean;
}

/**
 * Zero-backend quick inquiry composer (`#/message`) designed for static GitHub Pages hosting.
 * Builds a structured `mailto:` link and provides one-click clipboard copy fallback.
 */
export function MessageView({ onBack, modalOpen = false }: MessageViewProps) {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [body, setBody] = useState('');
  const [copied, setCopied] = useState(false);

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
    ? `${body.trim()}\n\n— ${name.trim() || 'Visitor'}`
    : `Hi Zuraif,\n\nI came across your engineering portfolio regarding ${topic.toLowerCase()}.\n\n— ${name.trim() || 'Visitor'}`;

  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageText)}`;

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
        <span className="micro-label text-[rgb(var(--g500))]">DIRECT DISPATCH · STATIC COMPOSE</span>
      </div>

      <header className="mt-7">
        <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.03] tracking-[-0.02em]">
          Message Zuraif
        </h1>
        <p className="mt-2 text-[14px] leading-[1.55] text-[rgb(var(--g700))]">
          Compose a quick note below. It opens pre-filled in your mail client or copies cleanly to your clipboard — no accounts or trackers.
        </p>
      </header>

      <div className="mt-6 border border-ink bg-[rgb(var(--paper))]">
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

          {/* Sender Name */}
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

          {/* Actions */}
          <div className="pt-2 border-t border-g200 flex flex-wrap items-center gap-2.5">
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-2 h-10 px-4 border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] hover:opacity-90 text-[13px] font-medium transition-opacity"
            >
              <Send className="w-3.5 h-3.5 icon-send" />
              <span>Open in Mail App</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 h-10 px-4 border border-ink fill-sweep text-[13px] font-medium cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Formatted Message</span>
                </>
              )}
            </button>

            <span className="sm:ml-auto inline-flex items-center gap-1.5 font-mono text-[11px] text-[rgb(var(--g500))]">
              <Mail className="w-3.5 h-3.5" />
              <span>Replies from Bangalore, IST</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
