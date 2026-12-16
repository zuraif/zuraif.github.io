import { useState } from 'react';
import { Radio, ShieldCheck, Smartphone, Wifi } from 'lucide-react';

interface PacketField {
  offset: number;
  name: string;
  bytes: number;
  group: 'header' | 'routing' | 'payload' | 'auth';
  desc: string;
}

const PACKET_FIELDS: PacketField[] = [
  { offset: 0, name: 'type', bytes: 1, group: 'header', desc: 'Frame kind (SOS alert, telemetry beacon, or text)' },
  { offset: 1, name: 'srcId', bytes: 2, group: 'header', desc: '16-bit unique hardware sender ID' },
  { offset: 3, name: 'srcName[7]', bytes: 7, group: 'header', desc: 'Compact 7-char operator callsign / alias' },
  { offset: 10, name: 'dstId', bytes: 2, group: 'routing', desc: 'Target node ID (0xFFFF for mesh broadcast)' },
  { offset: 12, name: 'msgId', bytes: 2, group: 'routing', desc: 'Sequence ID checked against 32-entry duplicate ring buffer' },
  { offset: 14, name: 'origTtl', bytes: 1, group: 'routing', desc: 'Initial hop budget assigned at origin (1..5)' },
  { offset: 15, name: 'ttl', bytes: 1, group: 'routing', desc: 'Remaining hops; decremented on each relay' },
  { offset: 16, name: 'code', bytes: 1, group: 'payload', desc: 'Compact emergency triage status code' },
  { offset: 17, name: 'hasGps', bytes: 1, group: 'payload', desc: 'Validity flag for fixed-point NEO-6M GPS fix' },
  { offset: 18, name: 'latE7', bytes: 4, group: 'payload', desc: 'Latitude × 10⁷ (int32, ~1.1 cm precision)' },
  { offset: 22, name: 'lonE7', bytes: 4, group: 'payload', desc: 'Longitude × 10⁷ (int32, ~1.1 cm precision)' },
  { offset: 26, name: 'text[17]', bytes: 17, group: 'payload', desc: 'Short fixed-buffer field note / SOS message' },
  { offset: 42, name: 'authTag', bytes: 2, group: 'auth', desc: '16-bit keyed FNV-1a MAC (MESH_SECRET = 0xA55A9C39)' },
];

const GROUP_STYLES: Record<PacketField['group'], string> = {
  header: 'border-[var(--water-2)] bg-[var(--water-2)]/10 text-[rgb(var(--ink))]',
  routing: 'border-[var(--stain-violet)] bg-[var(--stain-violet)]/10 text-[rgb(var(--ink))]',
  payload: 'border-[var(--stain-teal)] bg-[var(--stain-teal)]/10 text-[rgb(var(--ink))]',
  auth: 'border-[var(--stain-ochre)] bg-[var(--stain-ochre)]/15 text-[rgb(var(--ink))]',
};

/**
 * Interactive Section 03 (Mesh Symmetry + 44-Byte LoRaPacket Inspector)
 * and Section 04 (Measured Performance & Footprint Benchmarks) for LastLink.
 */
export function LastLinkArchitectureSection() {
  const [activeField, setActiveField] = useState<PacketField>(PACKET_FIELDS[12]);

  return (
    <div className="space-y-8 mt-8">
      {/* 03 // ARCHITECTURE & 44-BYTE PROTOCOL */}
      <section className="card-elevated p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="micro-label font-semibold tracking-[0.08em]" style={{ color: 'var(--water-2)' }}>
              03 // ARCHITECTURE &amp; PROTOCOL
            </span>
            <h3 className="mt-1.5 text-[21px] sm:text-[25px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
              Symmetric Peer-to-Peer Mesh &amp; 44-Byte Binary Frame
            </h3>
          </div>
          <code className="px-2.5 py-1 rounded-md border border-g200 bg-[rgb(var(--g50))] font-mono text-[11px] text-[rgb(var(--ink))]">
            #pragma pack(push, 1) · 44 Bytes
          </code>
        </div>

        {/* Symmetric Mesh Visual Flow */}
        <div className="p-4 sm:p-5 rounded-xl border border-g200 stage-grid-bg">
          <div className="micro-label text-[rgb(var(--g500))] mb-3">
            SYMMETRIC PEER-TO-PEER TOPOLOGY (NO CENTRAL SERVER · TTL 1..5)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
            <div className="p-3.5 rounded-lg border border-g200 bg-[rgb(var(--surface))]">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                <Smartphone className="w-4 h-4" style={{ color: 'var(--water-2)' }} />
                <span>PHONE / PC</span>
              </div>
              <p className="mt-1 text-[12px] text-[rgb(var(--g700))]">
                Opens <code className="font-mono">192.168.4.1</code> over local SoftAP Wi-Fi.
              </p>
            </div>

            <div className="p-3.5 rounded-lg border border-g200 bg-[rgb(var(--surface))]">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                <Wifi className="w-4 h-4" style={{ color: 'var(--stain-teal)' }} />
                <span>ORIGIN NODE</span>
              </div>
              <p className="mt-1 text-[12px] text-[rgb(var(--g700))]">
                Packs GPS + SOS into 44B &amp; signs FNV-1a <code className="font-mono">authTag</code>.
              </p>
            </div>

            <div className="p-3.5 rounded-lg border border-g200 bg-[rgb(var(--surface))]">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                <Radio className="w-4 h-4" style={{ color: 'var(--stain-violet)' }} />
                <span>433 MHz RELAYS</span>
              </div>
              <p className="mt-1 text-[12px] text-[rgb(var(--g700))]">
                Controlled flooding with 60–240 ms backoff &amp; 32-slot dedup ring.
              </p>
            </div>

            <div className="p-3.5 rounded-lg border border-g200 bg-[rgb(var(--surface))]">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
                <ShieldCheck className="w-4 h-4" style={{ color: 'var(--stain-ochre)' }} />
                <span>PEER RECEIVE</span>
              </div>
              <p className="mt-1 text-[12px] text-[rgb(var(--g700))]">
                Verifies MAC, wakes via DIO0 interrupt, updates OLED &amp; triage map.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive 44-Byte Packet Map */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="micro-label text-[rgb(var(--g500))]">
              INTERACTIVE LORAPACKET FRAME (CLICK ANY FIELD TO INSPECT OFFSET &amp; ROLE)
            </span>
            <span className="font-mono text-[11px] text-[rgb(var(--g500))]">
              HEADER · ROUTING · PAYLOAD · KEYED AUTH
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PACKET_FIELDS.map((field) => {
              const selected = activeField.name === field.name;
              return (
                <button
                  key={field.name}
                  type="button"
                  onClick={() => setActiveField(field)}
                  style={{ flexGrow: Math.max(1, field.bytes) }}
                  className={`min-w-[68px] px-2.5 py-2 rounded-lg border text-left cursor-pointer transition-all ${
                    GROUP_STYLES[field.group]
                  } ${
                    selected
                      ? 'ring-2 ring-[rgb(var(--ink))] font-semibold'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="font-mono text-[11px] truncate">{field.name}</div>
                  <div className="font-mono text-[10px] text-[rgb(var(--g500))]">
                    @{field.offset} · {field.bytes}B
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Byte Field Inspector Bar */}
          <div className="mt-3 p-3.5 rounded-lg border border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded font-mono text-[11px] font-semibold bg-[rgb(var(--ink))] text-[rgb(var(--paper))]">
                {activeField.name}
              </span>
              <span className="font-mono text-[11px] text-[rgb(var(--g500))]">
                OFFSET {activeField.offset} · {activeField.bytes} BYTE{activeField.bytes > 1 ? 'S' : ''}
              </span>
            </div>
            <span className="text-[13px] text-[rgb(var(--ink))]">{activeField.desc}</span>
          </div>
        </div>
      </section>

      {/* 04 // MEASURED PERFORMANCE & DELIVERABLES (Visual Telemetry Grid — No Image Required) */}
      <section className="card-elevated p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="micro-label font-semibold tracking-[0.08em]" style={{ color: 'var(--water-2)' }}>
              04 // MEASURED BENCHMARKS
            </span>
            <h3 className="mt-1.5 text-[21px] sm:text-[25px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
              Airtime Efficiency, Standby Power &amp; CAD Deliverables
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl border border-g200 bg-[rgb(var(--g50))]">
            <div className="micro-label text-[rgb(var(--g500))]">AIRTIME EFFICIENCY</div>
            <div className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-[rgb(var(--ink))]">
              44 Bytes
            </div>
            <div className="mt-2.5 h-1.5 rounded-full bg-[rgb(var(--g200))] overflow-hidden">
              <div className="h-full rounded-full w-[20%]" style={{ backgroundColor: 'var(--water-2)' }} />
            </div>
            <p className="mt-2 text-[12px] text-[rgb(var(--g700))]">
              ~80% smaller than a typical 220B JSON LoRa payload, cutting TX time-on-air.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-g200 bg-[rgb(var(--g50))]">
            <div className="micro-label text-[rgb(var(--g500))]">SLEEP CURRENT</div>
            <div className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-[rgb(var(--ink))]">
              ~0.8 mA
            </div>
            <div className="mt-2.5 h-1.5 rounded-full bg-[rgb(var(--g200))] overflow-hidden">
              <div className="h-full rounded-full w-[14%]" style={{ backgroundColor: 'var(--stain-teal)' }} />
            </div>
            <p className="mt-2 text-[12px] text-[rgb(var(--g700))]">
              ESP32 Light-Sleep woken instantaneously via SX1278 <code className="font-mono">DIO0</code> IRQ.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-g200 bg-[rgb(var(--g50))]">
            <div className="micro-label text-[rgb(var(--g500))]">CARRIER FOOTPRINT</div>
            <div className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-[rgb(var(--ink))]">
              65 × 118 mm
            </div>
            <div className="mt-2.5 h-1.5 rounded-full bg-[rgb(var(--g200))] overflow-hidden">
              <div className="h-full rounded-full w-[76%]" style={{ backgroundColor: 'var(--stain-violet)' }} />
            </div>
            <p className="mt-2 text-[12px] text-[rgb(var(--g700))]">
              2-layer KiCad 8 FR-4 with 100% THT sockets &amp; zero pin collisions.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-g200 bg-[rgb(var(--g50))]">
            <div className="micro-label text-[rgb(var(--g500))]">CODE-AS-CAD PACKAGE</div>
            <div className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-[rgb(var(--ink))]">
              3-Sheet A3
            </div>
            <div className="mt-2.5 h-1.5 rounded-full bg-[rgb(var(--g200))] overflow-hidden">
              <div className="h-full rounded-full w-[100%]" style={{ backgroundColor: 'var(--stain-ochre)' }} />
            </div>
            <p className="mt-2 text-[12px] text-[rgb(var(--g700))]">
              CadQuery B-Rep STEP/STL, kerf-compensated DXFs &amp; ISO 128 TechPack PDF.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
