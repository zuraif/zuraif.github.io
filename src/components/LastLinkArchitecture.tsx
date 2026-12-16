import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface PacketField {
  offset: number;
  name: string;
  cType: string;
  bytes: number;
  title: string;
  desc: string;
}

const PACKET_FIELDS: PacketField[] = [
  {
    offset: 0,
    name: 'type',
    cType: 'uint8_t',
    bytes: 1,
    title: 'Packet Type Flag',
    desc: 'Identifies the over-the-air frame kind (SOS emergency alert, periodic location beacon, text message, or ACK) so every receiver routes it straight into the right firmware handler.',
  },
  {
    offset: 1,
    name: 'srcId',
    cType: 'uint16_t',
    bytes: 2,
    title: 'Origin Node Hardware ID',
    desc: 'Unique 16-bit identifier derived from the ESP32 MAC/chip ID, allowing up to 65,535 distinct handhelds without needing central registration.',
  },
  {
    offset: 3,
    name: 'srcName[7]',
    cType: 'char[7]',
    bytes: 7,
    title: 'Sender Callsign / Alias',
    desc: 'Fixed 7-byte ASCII callsign shown directly on the 0.96" OLED and SoftAP triage map so responders can identify who sent an alert offline.',
  },
  {
    offset: 10,
    name: 'dstId',
    cType: 'uint16_t',
    bytes: 2,
    title: 'Destination Node ID',
    desc: 'Targets a specific peer node ID for direct dispatches, or 0xFFFF to broadcast an emergency alert across the entire active mesh.',
  },
  {
    offset: 12,
    name: 'msgId',
    cType: 'uint16_t',
    bytes: 2,
    title: 'Duplicate-Suppression Sequence ID',
    desc: 'Monotonic packet counter paired with srcId inside each node’s 32-entry ring buffer so relays drop already-seen floods and never loop packets endlessly.',
  },
  {
    offset: 14,
    name: 'origTtl',
    cType: 'uint8_t',
    bytes: 1,
    title: 'Original Time-to-Live (Hop Budget)',
    desc: 'Stores the starting hop limit (1..5) assigned at the originating node; comparing origTtl − ttl reveals how many mesh hops the packet traveled.',
  },
  {
    offset: 15,
    name: 'ttl',
    cType: 'uint8_t',
    bytes: 1,
    title: 'Remaining Hop Counter',
    desc: 'Decremented by 1 on each relay. Once ttl reaches 0, nodes accept the packet locally without rebroadcasting it to keep airtime congestion bounded.',
  },
  {
    offset: 16,
    name: 'code',
    cType: 'uint8_t',
    bytes: 1,
    title: 'Triage / Emergency Status Code',
    desc: 'Compact 1-byte enum encoding severity or preset quick-alerts (Medical, Trapped, Supply, All Clear) without wasting airtime on long strings.',
  },
  {
    offset: 17,
    name: 'hasGps',
    cType: 'uint8_t',
    bytes: 1,
    title: 'GNSS Fix Validity Flag',
    desc: 'Indicates whether the u-blox NEO-6M held a valid satellite fix at transmit time so the triage map distinguishes live coordinates from stale/no-fix beacons.',
  },
  {
    offset: 18,
    name: 'latE7',
    cType: 'int32_t',
    bytes: 4,
    title: 'Fixed-Point Latitude (× 10⁷)',
    desc: 'Packs decimal degrees scaled by 10,000,000 into a 32-bit signed integer — preserving ~1.1 cm spatial precision while avoiding floating-point serialization bloat.',
  },
  {
    offset: 22,
    name: 'lonE7',
    cType: 'int32_t',
    bytes: 4,
    title: 'Fixed-Point Longitude (× 10⁷)',
    desc: 'Fixed-point scaled longitude matching latE7; decoded directly on the receiving node’s offline SoftAP web map into exact pin coordinates.',
  },
  {
    offset: 26,
    name: 'text[17]',
    cType: 'char[17]',
    bytes: 17,
    title: 'Compact Operator Note',
    desc: 'Fixed 17-byte field note buffer keeping total frame size locked at 44 bytes for deterministic SX1278 LoRa symbol airtime.',
  },
  {
    offset: 42,
    name: 'authTag',
    cType: 'uint16_t',
    bytes: 2,
    title: 'Keyed FNV-1a Message Authentication Code',
    desc: '16-bit keyed FNV-1a tag computed over bytes 0..41 using MESH_SECRET (0xA55A9C39). Receivers verify this tag before relaying or displaying to reject RF noise and spoofed frames.',
  },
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

          <div className="px-4 py-3.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[12px]">
                <strong className="text-[rgb(var(--ink))]">{selected.name}</strong>
                <span className="px-1.5 py-0.5 rounded border border-g200 bg-[rgb(var(--g50))] text-[10.5px] text-[rgb(var(--g700))]">
                  {selected.cType}
                </span>
                <span className="text-[rgb(var(--g500))]">
                  Offset {selected.offset}..{selected.offset + selected.bytes - 1} ({selected.bytes} {selected.bytes === 1 ? 'byte' : 'bytes'})
                </span>
              </div>
              <span className="text-[12px] font-semibold text-[rgb(var(--ink))]">
                {selected.title}
              </span>
            </div>
            <p className="text-[13px] leading-[1.6] text-[rgb(var(--g700))]">{selected.desc}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
