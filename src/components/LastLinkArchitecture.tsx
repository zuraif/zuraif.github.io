import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../utils/theme';

interface PacketField {
  offset: number;
  name: string;
  bytes: number;
  desc: string;
}

const PACKET_FIELDS: PacketField[] = [
  { offset: 0, name: 'type', bytes: 1, desc: 'Frame kind (SOS alert, beacon, or text)' },
  { offset: 1, name: 'srcId', bytes: 2, desc: '16-bit hardware node identifier' },
  { offset: 3, name: 'srcName[7]', bytes: 7, desc: 'Fixed 7-char operator callsign' },
  { offset: 10, name: 'dstId', bytes: 2, desc: 'Target node ID (0xFFFF = mesh broadcast)' },
  { offset: 12, name: 'msgId', bytes: 2, desc: 'Sequence ID checked in 32-entry ring buffer' },
  { offset: 14, name: 'origTtl', bytes: 1, desc: 'Origin hop budget (1..5)' },
  { offset: 15, name: 'ttl', bytes: 1, desc: 'Remaining relay hops' },
  { offset: 16, name: 'code', bytes: 1, desc: 'Emergency triage status code' },
  { offset: 17, name: 'hasGps', bytes: 1, desc: 'NEO-6M GPS fix validity flag' },
  { offset: 18, name: 'latE7', bytes: 4, desc: 'Latitude × 10⁷ (int32, ~1.1 cm resolution)' },
  { offset: 22, name: 'lonE7', bytes: 4, desc: 'Longitude × 10⁷ (int32, ~1.1 cm resolution)' },
  { offset: 26, name: 'text[17]', bytes: 17, desc: 'Fixed-length operator payload / note' },
  { offset: 42, name: 'authTag', bytes: 2, desc: '16-bit keyed FNV-1a MAC (MESH_SECRET = 0xA55A9C39)' },
];

const MESH_DIAGRAM = `+-------------------------------------------------------------------+
|                 LASTLINK SYMMETRIC PEER-TO-PEER MESH              |
|                                                                   |
|  [NODE 01: Handheld + GPS] <== 433 MHz LoRa ==> [NODE 02: Node]   |
|             ^                                          ^          |
|             |  (Multi-Hop Controlled Flooding, TTL 1..5)|          |
|             v                                          v          |
|  [NODE 03: Handheld Relay] <== 433 MHz LoRa ==> [NODE 04: + AP]   |
|                                                        |          |
|                                              (SoftAP 192.168.4.1) |
|                                                        v          |
|                                           [Smartphone / Browser]  |
+-------------------------------------------------------------------+`;

/**
 * Datasheet-grade Section 03 (Mesh Symmetry + 44-Byte LoRaPacket Byte Map)
 * and Section 04 (Measured System Benchmarks) for LastLink.
 */
export function LastLinkArchitectureSection() {
  const [selected, setSelected] = useState<PacketField>(PACKET_FIELDS[12]);
  const [copiedMesh, setCopiedMesh] = useState(false);

  const handleCopyDiagram = async () => {
    const ok = await copyToClipboard(MESH_DIAGRAM);
    if (ok) {
      setCopiedMesh(true);
      setTimeout(() => setCopiedMesh(false), 1500);
    }
  };

  return (
    <div className="space-y-8 mt-8">
      {/* 03 // ARCHITECTURE & OVER-THE-AIR PROTOCOL */}
      <section className="card-elevated p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-g200">
          <div>
            <span className="micro-label font-semibold tracking-[0.08em]" style={{ color: 'var(--water-2)' }}>
              03 // ARCHITECTURE &amp; PROTOCOL
            </span>
            <h3 className="mt-1.5 text-[21px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
              Symmetric Mesh &amp; 44-Byte Binary Frame (<code className="font-mono text-[19px]">LoRaPacket</code>)
            </h3>
          </div>
          <code className="px-2.5 py-1 rounded border border-g200 bg-[rgb(var(--g50))] font-mono text-[11px] text-[rgb(var(--ink))]">
            #pragma pack(push, 1) · 44 Bytes
          </code>
        </div>

        {/* Clean Monospace Topology Diagram */}
        <div className="relative rounded-lg border border-g200 bg-[rgb(var(--g50))] overflow-hidden">
          <div className="px-3.5 py-2 border-b border-g200 flex items-center justify-between gap-2 font-mono text-[11px] text-[rgb(var(--g500))]">
            <span>1. SYSTEM ARCHITECTURE &amp; NODE SYMMETRY</span>
            <button
              type="button"
              onClick={handleCopyDiagram}
              className="inline-flex items-center gap-1 hover:text-[rgb(var(--ink))] cursor-pointer"
            >
              {copiedMesh ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMesh ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 overflow-x-auto font-mono text-[11.5px] sm:text-[12px] leading-[1.45] text-[rgb(var(--ink))]">
            {MESH_DIAGRAM}
          </pre>
        </div>

        {/* Datasheet Byte Register Ruler (Monochrome Hairline Grid) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="micro-label text-[rgb(var(--g500))]">
              2. OVER-THE-AIR BYTE LAYOUT (SELECT A REGISTER FIELD)
            </span>
            <span className="font-mono text-[11px] text-[rgb(var(--g500))]">
              FNV-1a MAC · MESH_SECRET = 0xA55A9C39
            </span>
          </div>

          <div className="border border-g200 rounded-lg overflow-hidden divide-y divide-[rgb(var(--g200))]">
            <div className="flex flex-wrap bg-[rgb(var(--g50))]">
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

            <div className="px-4 py-3 bg-[rgb(var(--surface))] flex flex-wrap items-center justify-between gap-3 text-[13px]">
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

      {/* 04 // MEASURED PERFORMANCE & CAD DELIVERABLES */}
      <section className="card-elevated p-6 sm:p-8">
        <div className="pb-4 border-b border-g200">
          <span className="micro-label font-semibold tracking-[0.08em]" style={{ color: 'var(--water-2)' }}>
            04 // MEASURED METRICS &amp; DELIVERABLES
          </span>
          <h3 className="mt-1.5 text-[21px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
            Verified Hardware, RF &amp; Mechanical Specifications
          </h3>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-ink text-[rgb(var(--g500))]">
                <th className="py-2.5 pr-4 micro-label font-medium">PARAMETER</th>
                <th className="py-2.5 pr-4 micro-label font-medium">MEASURED / SPEC</th>
                <th className="py-2.5 micro-label font-medium">ENGINEERING BASIS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgb(var(--g200))]">
              <tr>
                <td className="py-3 pr-4 font-medium text-[rgb(var(--ink))]">Packet Airtime Size</td>
                <td className="py-3 pr-4 font-mono font-semibold text-[rgb(var(--ink))]">44 Bytes</td>
                <td className="py-3 text-[rgb(var(--g700))]">
                  Fixed binary struct vs ~220B JSON; keyed FNV-1a auth + 32-slot dedup ring buffer.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[rgb(var(--ink))]">Light-Sleep Standby</td>
                <td className="py-3 pr-4 font-mono font-semibold text-[rgb(var(--ink))]">~0.8 mA</td>
                <td className="py-3 text-[rgb(var(--g700))]">
                  ESP32 Light-Sleep woken via SX1278 <code className="font-mono">DIO0</code> interrupt; 60–240 ms relay backoff.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[rgb(var(--ink))]">2-Layer Carrier PCB</td>
                <td className="py-3 pr-4 font-mono font-semibold text-[rgb(var(--ink))]">65 × 118 mm</td>
                <td className="py-3 text-[rgb(var(--g700))]">
                  KiCad 8 FR-4, 100% THT sockets, front OLED/GPS patch, rear ESP32 + Ra-02 + TP4056 + 103450 LiPo.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[rgb(var(--ink))]">Code-as-CAD Output</td>
                <td className="py-3 pr-4 font-mono font-semibold text-[rgb(var(--ink))]">3-Sheet A3 + STEP/DXF</td>
                <td className="py-3 text-[rgb(var(--g700))]">
                  CadQuery B-Rep STEP/STL, kerf-compensated laser acrylic DXFs, and ISO 128 TechPack PDF.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
