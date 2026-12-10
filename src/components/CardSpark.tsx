/**
 * Minimal, airy hairline vector traces tailored to each project slug.
 * Zero boxy SVG chrome or cramped labels — pure Ink-on-Paper engineering signatures
 * with OKLab accent washes and subtle hover flow.
 */
export function CardSpark({ slug }: { slug: string }) {
  if (slug === 'mit-reactor-observer') {
    return (
      <div
        className="h-11 px-2.5 flex items-center border-l-[3px]"
        style={{
          borderColor: 'var(--stain-teal)',
          backgroundColor: 'color-mix(in oklab, var(--stain-teal) 7%, rgb(var(--paper)))',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 240 32" className="w-full h-8 overflow-visible">
          <line x1="0" y1="16" x2="240" y2="16" stroke="rgb(var(--g200))" strokeWidth="1" />
          <path
            d="M 2 27 C 40 3, 72 23, 128 16 T 236 16"
            fill="none"
            stroke="var(--stain-teal)"
            strokeWidth="1.6"
            className="trace-draw trace-flow"
          />
          <path
            d="M 2 6 C 44 28, 82 10, 134 16 T 236 16"
            fill="none"
            stroke="var(--water-2)"
            strokeWidth="1.2"
            opacity="0.75"
          />
          <circle cx="236" cy="16" r="2.6" fill="var(--stain-teal)" className="node-pulse" />
        </svg>
      </div>
    );
  }

  if (slug === 'lastlink-lora-mesh') {
    return (
      <div
        className="h-11 px-2.5 flex items-center border-l-[3px]"
        style={{
          borderColor: 'var(--stain-azure)',
          backgroundColor: 'color-mix(in oklab, var(--stain-azure) 7%, rgb(var(--paper)))',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 240 32" className="w-full h-8 overflow-visible">
          <path
            d="M 18 22 L 88 8 L 156 23 L 222 10"
            fill="none"
            stroke="var(--water-2)"
            strokeWidth="1.5"
            className="trace-draw trace-flow"
          />
          <line
            x1="18"
            y1="22"
            x2="156"
            y2="23"
            stroke="rgb(var(--g200))"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          {[
            { cx: 18, cy: 22, delay: '0s' },
            { cx: 88, cy: 8, delay: '0.5s' },
            { cx: 156, cy: 23, delay: '1.0s' },
            { cx: 222, cy: 10, delay: '1.5s' },
          ].map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={pt.cx}
                cy={pt.cy}
                r="4.5"
                fill="rgb(var(--paper))"
                stroke="var(--water-2)"
                strokeWidth="1.4"
              />
              <circle
                cx={pt.cx}
                cy={pt.cy}
                r="1.8"
                fill="var(--water-2)"
                className="node-pulse"
                style={{ animationDelay: pt.delay }}
              />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (slug === 'ecg-cardiac-ml') {
    return (
      <div
        className="h-11 px-2.5 flex items-center border-l-[3px]"
        style={{
          borderColor: 'var(--stain-vermilion)',
          backgroundColor: 'color-mix(in oklab, var(--stain-vermilion) 7%, rgb(var(--paper)))',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 240 32" className="w-full h-8 overflow-visible">
          <line x1="0" y1="20" x2="240" y2="20" stroke="rgb(var(--g200))" strokeWidth="1" />
          <path
            d="M 0 20 L 26 20 L 32 16 L 37 20 L 44 20 L 48 25 L 54 3 L 59 29 L 64 20 L 76 20 L 84 13 L 92 20 L 128 20 L 134 16 L 139 20 L 146 20 L 150 25 L 156 3 L 161 29 L 166 20 L 178 20 L 186 13 L 194 20 L 240 20"
            fill="none"
            stroke="var(--pol-down)"
            strokeWidth="1.5"
            className="trace-draw trace-flow"
          />
        </svg>
      </div>
    );
  }

  if (slug === 'smart-waste-iot') {
    return (
      <div
        className="h-11 px-2.5 flex items-center border-l-[3px]"
        style={{
          borderColor: 'var(--stain-ochre)',
          backgroundColor: 'color-mix(in oklab, var(--stain-ochre) 7%, rgb(var(--paper)))',
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 240 32" className="w-full h-8 overflow-visible">
          <path d="M 4 8 H 124 L 150 16 H 236" fill="none" stroke="var(--stain-ochre)" strokeWidth="1.3" className="trace-draw trace-flow" />
          <path d="M 4 16 H 236" fill="none" stroke="var(--water-2)" strokeWidth="1.3" className="trace-draw" />
          <path d="M 4 24 H 124 L 150 16" fill="none" stroke="var(--stain-teal)" strokeWidth="1.3" className="trace-draw" />
          <circle cx="150" cy="16" r="3" fill="rgb(var(--paper))" stroke="rgb(var(--ink))" strokeWidth="1.4" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="h-11 px-2.5 flex items-center border-l-[3px]"
      style={{
        borderColor: 'var(--stain-violet)',
        backgroundColor: 'color-mix(in oklab, var(--stain-violet) 7%, rgb(var(--paper)))',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 240 32" className="w-full h-8 overflow-visible">
        <path
          d="M 8 24 C 54 24, 70 8, 120 12 C 170 16, 186 24, 232 9"
          fill="none"
          stroke="var(--stain-violet)"
          strokeWidth="1.5"
          className="trace-draw trace-flow"
        />
        <circle cx="232" cy="9" r="2.6" fill="var(--stain-violet)" className="node-pulse" />
      </svg>
    </div>
  );
}
