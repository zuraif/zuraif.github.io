import type { ArchitectureCard } from '../utils/contentLoader';

function SchematicIcon({ type }: { type: ArchitectureCard['icon'] }) {
  if (type === 'protocol') {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-[rgb(var(--ink))]" fill="none" aria-hidden="true">
        <circle cx="6" cy="16" r="3" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="16" cy="7" r="3" stroke="var(--water-2)" strokeWidth="1.5" />
        <circle cx="26" cy="16" r="3" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="16" cy="25" r="3" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M 8.5 14 L 13.5 9 M 18.5 9 L 23.5 14 M 23.5 18 L 18.5 23 M 13.5 23 L 8.5 18"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  if (type === 'pcb') {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-[rgb(var(--ink))]" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" stroke="currentColor" strokeWidth="1.5" />
        <rect x="11" y="11" width="10" height="10" stroke="var(--water-2)" strokeWidth="1.5" />
        <path
          d="M 13 4 V 11 M 19 4 V 11 M 13 21 V 28 M 19 21 V 28 M 4 13 H 11 M 4 19 H 11 M 21 13 H 28 M 21 19 H 28"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" className="w-7 h-7 text-[rgb(var(--ink))]" fill="none" aria-hidden="true">
      <path d="M 5 11 L 16 5 L 27 11 L 27 22 L 16 28 L 5 22 Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 5 11 L 16 17 L 27 11 M 16 17 V 28" stroke="var(--water-2)" strokeWidth="1.3" />
    </svg>
  );
}

export function ArchitectureGrid({ cards }: { cards: ArchitectureCard[] }) {
  if (cards.length === 0) return null;

  return (
    <section aria-label="System architecture breakdown" className="mt-7">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="border border-g200 bg-[rgb(var(--paper))] p-4 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <SchematicIcon type={card.icon} />
                <span className="micro-label text-[rgb(var(--g400))]">SUBSYSTEM</span>
              </div>

              <h3 className="mt-3.5 text-[15px] font-semibold tracking-[-0.01em] text-[rgb(var(--ink))]">
                {card.title}
              </h3>

              <p className="mt-2 text-[13px] leading-[1.5] text-[rgb(var(--g700))]">
                {card.summary}
              </p>
            </div>

            {card.specs.length > 0 && (
              <div className="mt-4 pt-3 border-t border-g200 space-y-1.5">
                {card.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-baseline justify-between gap-2 text-[12px]"
                  >
                    <span className="text-[rgb(var(--g500))] shrink-0">{spec.label}</span>
                    <span className="font-mono text-[11px] font-medium text-[rgb(var(--ink))] text-right truncate">
                      {spec.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
