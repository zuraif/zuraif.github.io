import { useState } from 'react';
import { Check, Copy, ExternalLink, FileDown, Mail, MapPin } from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { copyToClipboard } from '../utils/theme';

export function ProfilePanel() {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(PROFILE.email);
    if (ok) {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1600);
    }
  };

  return (
    <aside className="tally-reveal md:sticky md:top-[116px] self-start">
      {/* Centered Portrait + Left-Aligned Identity */}
      <div className="flex md:flex-col items-center md:items-start gap-4 md:gap-0">
        <div
          className="w-[84px] h-[84px] md:w-[188px] md:h-[188px] md:mx-auto rounded-full overflow-hidden bg-white shrink-0 shadow-[var(--shadow-md)]"
          style={{ border: '1px solid var(--cta-border)' }}
        >
          <img
            src={`${import.meta.env.BASE_URL}zuraif.jpg`}
            alt={PROFILE.name}
            className="w-full h-full object-cover object-[50%_14%] brightness-[0.92] contrast-[1.04]"
          />
        </div>

        <div className="md:mt-5 min-w-0 w-full">
          <h1 className="font-display text-[28px] sm:text-[32px] lg:text-[36px] leading-[1.04] tracking-[-0.02em] text-[rgb(var(--ink))]">
            {PROFILE.name}
          </h1>
          <div className="mt-1 text-[13px] lg:text-[14px] text-[rgb(var(--g500))] font-medium">
            @{PROFILE.handle} · {PROFILE.focusTag}
          </div>

          {/* Restrained Editorial Availability Line (no neon dot) */}
          <div
            className="mt-3 pl-2.5 border-l-2 text-[12px] font-medium text-[rgb(var(--g700))] leading-snug"
            style={{ borderColor: 'var(--water-2)' }}
          >
            Open to Embedded / Control Roles &amp; MS Research
          </div>
        </div>
      </div>

      {/* Bio */}
      <p className="mt-4 text-[13px] lg:text-[14px] leading-[1.5] text-[rgb(var(--g700))]">
        {PROFILE.summary}
      </p>

      {/* Primary Action Buttons: Resume CTA + GitHub & LinkedIn */}
      <div className="mt-4 grid grid-cols-3 md:grid-cols-2 gap-2">
        <a
          href={`${import.meta.env.BASE_URL}resume.pdf`}
          target="_blank"
          rel="noreferrer"
          className="md:col-span-2 h-9 px-3 rounded-lg border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] shadow-[var(--shadow-sm)] hover:opacity-90 flex items-center justify-center gap-1.5 text-[12px] lg:text-[13px] font-medium transition-opacity"
        >
          <FileDown className="w-3.5 h-3.5 shrink-0 icon-drop" />
          <span>Download CV / Resume</span>
        </a>

        <a
          href={PROFILE.github}
          target="_blank"
          rel="noreferrer"
          className="h-9 px-2.5 rounded-lg border border-g200 bg-[rgb(var(--surface))] hover:border-ink fill-sweep flex items-center justify-center gap-1.5 text-[12px] font-medium"
        >
          <span>GitHub</span>
          <ExternalLink className="w-3 h-3 shrink-0 icon-lift" />
        </a>

        <a
          href={PROFILE.linkedin}
          target="_blank"
          rel="noreferrer"
          className="h-9 px-2.5 rounded-lg border border-g200 bg-[rgb(var(--surface))] hover:border-ink fill-sweep flex items-center justify-center gap-1.5 text-[12px] font-medium"
        >
          <span>LinkedIn</span>
          <ExternalLink className="w-3 h-3 shrink-0 icon-lift" />
        </a>
      </div>

      {/* Location & Copy-to-Clipboard Email (phone removed for privacy) */}
      <div className="mt-5 pt-4 border-t border-g200 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5 text-[13px] text-[rgb(var(--g700))]">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-[rgb(var(--g500))] shrink-0" />
          <span className="truncate">{PROFILE.location}</span>
        </div>

        <button
          type="button"
          onClick={handleCopyEmail}
          className="flex items-center justify-between gap-2 text-left hover:text-[rgb(var(--ink))] cursor-pointer group min-w-0"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Mail className="w-4 h-4 text-[rgb(var(--g500))] group-hover:text-[rgb(var(--ink))] shrink-0 icon-send" />
            <span className="truncate group-hover:underline">{PROFILE.email}</span>
          </span>
          <span className="text-[11px] text-[rgb(var(--g500))] shrink-0 inline-flex items-center gap-1">
            {copiedEmail ? (
              <Check className="w-3 h-3" />
            ) : (
              <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100" />
            )}
          </span>
        </button>
      </div>
    </aside>
  );
}
