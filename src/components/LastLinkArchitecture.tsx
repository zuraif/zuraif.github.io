import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface PacketField {
  offset: number;
  name: string;
  bytes: number;
  desc: string;
}

const PACKET_FIELDS: PacketField[] = [
  { offset: 0, name: 'type', bytes: 1, desc: 'Frame kind (SOS alert, beacon, or text)' },
  { offset: 1, name: 'srcId', bytes: 2, desc: '16-bit hardware node ID' },
  { offset: 3, name: 'srcName[7]', bytes: 7, desc: 'Operator callsign (7 chars)' },
  { offset: 10, name: 'dstId', bytes: 2, desc: 'Target ID (0xFFFF = broadcast)' },
  { offset: 12, name: 'msgId', bytes: 2, desc: 'Sequence ID (32-slot dedup ring)' },
  { offset: 14, name: 'origTtl', bytes: 1, desc: 'Initial hop budget (1..5)' },
  { offset: 15, name: 'ttl', bytes: 1, desc: 'Remaining relay hops' },
  { offset: 16, name: 'code', bytes: 1, desc: 'Emergency triage code' },
  { offset: 17, name: 'hasGps', bytes: 1, desc: 'GPS fix validity flag' },
  { offset: 18, name: 'latE7', bytes: 4, desc: 'Latitude × 10⁷ (~1.1 cm)' },
  { offset: 22, name: 'lonE7', bytes: 4, desc: 'Longitude × 10⁷ (~1.1 cm)' },
  { offset: 26, name: 'text[17]', bytes: 17, desc: 'Operator note / SOS payload' },
  { offset: 42, name: 'authTag', bytes: 2, desc: '16-bit keyed FNV-1a MAC (0xA55A9C39)' },
];

const FLOW_STEPS = [
  { num: '01', title: 'Phone Connects', detail: 'Opens 192.168.4.1 on any handheld SoftAP' },
  { num: '02', title: '44B Frame Packed', detail: 'Fixed-point GPS + signed FNV-1a MAC' },
  { num: '03', title: '433 MHz Multi-Hop', detail: 'Controlled flood (TTL 1..5, 60–240 ms backoff)' },
  { num: '04', title: 'Peer Wake & Display', detail: 'DIO0 IRQ wakes OLED & live triage map' },
];

/**
 * Clean unboxed Section 03 (Mesh Flow + Interactive 44-Byte LoRaPacket Register Ruler).
 */
export function LastLinkArchitectureSection() {
  const [selected, setSelected] = useState<PacketField>(PACKET_FIELDS[12]);

  return (
    <section
      aria-label="Mesh architecture and binary protocol"
      className="mt-12 pt-8 border-t border-g200 space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span
            className="micro-label font-semibold tracking-[0.08em]"
            style={{ color: 'var(--water-2)' }}
          >
            03 // ARCHITECTURE &amp; PROTOCOL
          </span>
          <h3 className="mt-1.5 text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
            Symmetric Peer-to-Peer Mesh &amp; 44-Byte Frame
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[rgb(var(--g500))]">
          #pragma pack(push, 1) · FNV-1a MAC
        </span>
      </div>

      {/* Clean 4-Step Horizontal Signal Flow */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {FLOW_STEPS.map((st, idx) => (
          <div
            key={st.num}
            className="relative py-3 pr-3 border-b sm:border-b-0 sm:border-r last:border-r-0 border-g200"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[rgb(var(--g500))]">{st.num}</span>
              {idx < FLOW_STEPS.length - 1 && (
                <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-[rgb(var(--g400))]" />
              )}
            </div>
            <div className="mt-1 text-[14px] font-semibold text-[rgb(var(--ink))]">
              {st.title}
            </div>
            <div className="mt-0.5 text-[12.5px] text-[rgb(var(--g700))]">{st.detail}</div>
          </div>
        ))}
      </div>

      {/* Interactive 44-Byte Register Ruler */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="micro-label text-[rgb(var(--g500))]">
            LORAPACKET BYTE MAP (CLICK ANY FIELD)
          </span>
          <span className="font-mono text-[11px] text-[rgb(var(--g500))]">
            TOTAL: 44 BYTES
          </span>
        </div>

        <div className="border border-g200 rounded-lg overflow-hidden divide-y divide-[rgb(var(--g200))]">
          <div className="flex flex-wrap">
            {PACKET_FIELDS.map((field) => {
              const isActive = selected.name === field.name;
              return (
                <button
                  key={field.name}
                  type="button"
                  onClick={() => setSelected(field)}
                  style={{ flexGrow: Math.max(1, field.bytes) }}
                  className={`min-w-[64px] px-2.5 py-2 border-r border-b border-g200 text-left font-mono cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                      : 'hover:bg-[rgb(var(--g100))] text-[rgb(var(--ink))]'
                  }`}
                >
                  <div className="text-[11px] font-medium truncate">{field.name}</div>
                  <div
                    className={`text-[10px] ${
                      isActive ? 'opacity-75' : 'text-[rgb(var(--g500))]'
                    }`}
                  >
                    +{field.offset} · {field.bytes}B
                  </div>
                </button>
              );
            })}
          </div>

          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <div className="font-mono text-[12px]">
              <strong className="text-[rgb(var(--ink))]">{selected.name}</strong>{' '}
              <span className="text-[rgb(var(--g500))]">
                (Offset {selected.offset}, {selected.bytes} {selected.bytes === 1 ? 'byte' : 'bytes'})
              </span>
            </div>
            <div className="text-[rgb(var(--g700))]">{selected.desc}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
