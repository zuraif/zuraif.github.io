import { useState } from 'react';
import { Award, Check, Copy, ExternalLink, GraduationCap, Mail, MapPin, Phone } from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { copyToClipboard } from '../utils/theme';

export function ProfilePanel({ onViewStack }: { onViewStack: () => void }) {
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  const handleCopy = async (field: 'email' | 'phone', val: string) => {
    const ok = await copyToClipboard(val);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1600);
    }
  };

  return (
    <aside className="tally-reveal">
      {/* Unclipped Portrait + Identity (Horizontal on mobile, stacked column from tablet md+ upward) */}
      <div className="flex md:flex-col items-center md:items-start gap-4 md:gap-0">
        <div className="w-[84px] h-[84px] md:w-[208px] md:h-[208px] lg:w-[236px] lg:h-[236px] xl:w-[252px] xl:h-[252px] rounded-full overflow-hidden bg-white ring-1 ring-inset ring-[rgb(var(--g400))]/50 shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}zuraif.jpg`}
            alt={PROFILE.name}
            className="w-full h-full object-cover object-[50%_14%]"
          />
        </div>

        <div className="md:mt-5 min-w-0">
          <h1 className="font-display text-[28px] sm:text-[32px] lg:text-[36px] leading-[1.04] tracking-[-0.02em] text-[rgb(var(--ink))]">
            {PROFILE.name}
          </h1>
          <div className="mt-1 text-[13px] lg:text-[14px] text-[rgb(var(--g500))] font-medium">
            @{PROFILE.handle} · {PROFILE.focusTag}
          </div>
        </div>
      </div>

      {/* Bio */}
      <p className="mt-4 text-[13px] lg:text-[14px] leading-[1.5] text-[rgb(var(--g700))]">
        {PROFILE.summary}
      </p>

      {/* Primary Action Buttons — coherent 3-up on mobile, clean 2-row on tablet/desktop */}
      <div className="mt-4 grid grid-cols-3 md:grid-cols-2 gap-2">
        <a
          href={`mailto:${PROFILE.email}`}
          className="md:col-span-2 h-9 px-3 border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] hover:opacity-90 flex items-center justify-center gap-1.5 text-[12px] lg:text-[13px] font-medium transition-opacity"
        >
          <Mail className="w-3.5 h-3.5 shrink-0" />
          <span>Email</span>
        </a>

        <a
          href={PROFILE.github}
          target="_blank"
          rel="noreferrer"
          className="h-9 px-2.5 border border-g200 hover:border-ink fill-sweep flex items-center justify-center gap-1.5 text-[12px] font-medium"
        >
          <span>GitHub</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>

        <a
          href={PROFILE.linkedin}
          target="_blank"
          rel="noreferrer"
          className="h-9 px-2.5 border border-g200 hover:border-ink fill-sweep flex items-center justify-center gap-1.5 text-[12px] font-medium"
        >
          <span>LinkedIn</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>
      </div>

      {/* Contact & Location Metadata */}
      <div className="mt-5 pt-4 border-t border-g200 grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 gap-2.5 text-[13px] text-[rgb(var(--g700))]">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-[rgb(var(--g500))] shrink-0" />
          <span className="truncate">{PROFILE.location}</span>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('email', PROFILE.email)}
          className="flex items-center justify-between gap-2 text-left hover:text-[rgb(var(--ink))] cursor-pointer group min-w-0"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Mail className="w-4 h-4 text-[rgb(var(--g500))] shrink-0" />
            <span className="truncate group-hover:underline">{PROFILE.email}</span>
          </span>
          <span className="text-[11px] text-[rgb(var(--g500))] shrink-0 inline-flex items-center gap-1">
            {copiedField === 'email' ? (
              <Check className="w-3 h-3" />
            ) : (
              <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100" />
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleCopy('phone', PROFILE.phone)}
          className="flex items-center justify-between gap-2 text-left hover:text-[rgb(var(--ink))] cursor-pointer group min-w-0"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Phone className="w-4 h-4 text-[rgb(var(--g500))] shrink-0" />
            <span className="truncate group-hover:underline">{PROFILE.phone}</span>
          </span>
          <span className="text-[11px] text-[rgb(var(--g500))] shrink-0 inline-flex items-center gap-1">
            {copiedField === 'phone' ? (
              <Check className="w-3 h-3" />
            ) : (
              <Copy className="w-3 h-3 opacity-60 group-hover:opacity-100" />
            )}
          </span>
        </button>
      </div>

      {/* Academic & National Honors */}
      <div className="mt-5 pt-4 border-t border-g200 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5">
        <button
          type="button"
          onClick={onViewStack}
          className="w-full p-2.5 border border-g200 hover:border-ink bg-[rgb(var(--g50))] text-left flex items-start gap-2.5 cursor-pointer transition-colors"
        >
          <GraduationCap className="w-4 h-4 mt-0.5 text-[rgb(var(--ink))] shrink-0" />
          <div className="text-[12px] leading-snug">
            <div className="font-semibold text-[rgb(var(--ink))]">
              B.Tech ECE · {PROFILE.gpa} GPA
            </div>
            <div className="text-[rgb(var(--g500))]">VTU Belagavi · Distinction</div>
          </div>
        </button>

        <div className="p-2.5 border border-g200 bg-[rgb(var(--g50))] flex items-start gap-2.5">
          <Award className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--water-2)' }} />
          <div className="text-[12px] leading-snug">
            <div className="font-semibold text-[rgb(var(--ink))]">
              DRDO LRDE · Top 80 Nationwide
            </div>
            <div className="text-[rgb(var(--g500))]">National Paid Research Internship</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
