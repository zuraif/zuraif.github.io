import type { ReactNode } from 'react';
import type { ProjectImage } from '../utils/contentLoader';

/** Rejects unsafe URI schemes such as javascript: or data: in parsed Markdown links. */
function isSafeHref(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url) return false;
  if (url.startsWith('#') || url.startsWith('/') || url.startsWith('./') || url.startsWith('../')) {
    return true;
  }
  return /^(https?:|mailto:)/i.test(url);
}

/**
 * Renders inline Markdown tokens (**bold**, `code`, [label](url)) cleanly into React nodes.
 */
export function renderInline(text: string): ReactNode[] {
  const safeText = typeof text === 'string' ? text : String(text ?? '');
  const tokens = safeText.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[rgb(var(--ink))]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 border border-g200 bg-[rgb(var(--g50))] text-[12px] font-mono text-[rgb(var(--ink))]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      if (!isSafeHref(linkMatch[2])) {
        return linkMatch[1];
      }
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 text-[rgb(var(--ink))] hover:opacity-75"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

export function MarkdownBlock({
  markdown,
  images,
  onZoomImage,
  compact = false,
}: {
  markdown: string;
  images: ProjectImage[];
  onZoomImage?: (img: ProjectImage) => void;
  compact?: boolean;
}) {
  if (!markdown.trim()) return null;

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`${keyPrefix}-ul`} className="space-y-1.5 text-[14px] leading-[1.55] list-disc pl-5 text-[rgb(var(--ink))]">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();

    if (line.startsWith('```')) {
      flushList(`b-${idx}`);
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push(
          <pre
            key={`pre-${idx}`}
            className="p-3.5 border border-g200 bg-[rgb(var(--g50))] overflow-x-auto text-[12px] font-mono text-[rgb(var(--ink))]"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
      }
      return;
    }

    if (inCode) {
      codeLines.push(rawLine);
      return;
    }

    if (!line.trim()) {
      flushList(`b-${idx}`);
      return;
    }

    // Markdown image: ![alt](./file.png)
    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      flushList(`b-${idx}`);
      const alt = imgMatch[1];
      const rawRef = imgMatch[2].replace(/^\.\//, '');
      const matched = images.find((img) => img.filename === rawRef);
      const src = matched ? matched.src : imgMatch[2];
      const caption = alt || matched?.caption || rawRef;
      blocks.push(
        <figure key={`img-${idx}`} className="border border-g200 bg-[rgb(var(--g50))]">
          <button
            type="button"
            onClick={() => onZoomImage?.({ src, filename: rawRef, caption })}
            className="block w-full cursor-zoom-in overflow-hidden"
          >
            <img src={src} alt={caption} className="w-full max-h-[360px] object-contain bg-[rgb(var(--paper))]" />
          </button>
          {caption && (
            <figcaption className="px-3 py-2 border-t border-g200 text-[12px] text-[rgb(var(--g500))]">
              {caption}
            </figcaption>
          )}
        </figure>
      );
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`b-${idx}`);
      blocks.push(
        <h4 key={`h4-${idx}`} className="text-[14px] font-semibold text-[rgb(var(--ink))] pt-2">
          {renderInline(line.slice(4))}
        </h4>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(`b-${idx}`);
      blocks.push(
        <h3 key={`h3-${idx}`} className="text-[16px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))] pt-3">
          {renderInline(line.slice(3))}
        </h3>
      );
      return;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }

    flushList(`b-${idx}`);
    blocks.push(
      <p
        key={`p-${idx}`}
        className={
          compact
            ? 'text-[13px] leading-[1.55] text-[rgb(var(--g700))]'
            : 'text-[14px] leading-[1.55] text-[rgb(var(--g700))]'
        }
      >
        {renderInline(line)}
      </p>
    );
  });

  flushList('end');
  return <div className="space-y-3">{blocks}</div>;
}
