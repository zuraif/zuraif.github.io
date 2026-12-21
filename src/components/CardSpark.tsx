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
        {/* PCG S1/S2 heart sound acoustic burst envelope (not P-QRS-T ECG) */}
        <svg viewBox="0 0 240 32" className="w-full h-8 overflow-visible">
          <line x1="0" y1="16" x2="240" y2="16" stroke="rgb(var(--g200))" strokeWidth="1" />
          <path
            d="M 0 16 L 18 16 L 22 10 L 26 23 L 30 5 L 34 27 L 38 11 L 42 20 L 46 16 L 56 15 L 62 17 L 68 15 L 74 17 L 80 16 L 86 12 L 90 21 L 94 9 L 98 23 L 102 14 L 106 16 L 138 16 L 142 10 L 146 23 L 150 5 L 154 27 L 158 11 L 162 20 L 166 16 L 176 15 L 182 17 L 188 15 L 194 17 L 200 16 L 206 12 L 210 21 L 214 9 L 218 23 L 222 14 L 226 16 L 240 16"
            fill="none"
            stroke="var(--pol-down)"
            strokeWidth="1.4"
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
