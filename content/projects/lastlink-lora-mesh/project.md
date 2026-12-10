---
order: 2
title: "LastLink: Decentralized 433 MHz LoRa Mesh"
shortTitle: "LastLink LoRa Mesh"
dateLabel: "2026"
category: "Embedded Systems, PCB & RF Mesh"
role: "Systems Architect & Hardware/Firmware Engineer"
organization: "Independent Hardware + Firmware System"
status: "SHIELD V2 PCB + DIGITAL TWIN"
pinned: true
filterDomain: "EMBEDDED & RF"
repoUrl: "https://github.com/zuraif/LASTLINK"
liveUrl: "https://sites.google.com/view/lastlinkdt/full-page-embed"
headlineMetric: "Symmetric 433 MHz LoRa Mesh, Custom KiCad Shield v2 & 44-Byte Binary Protocol"
summary: "Infrastructure-independent, peer-to-peer emergency mesh handheld built on ESP32 and 433 MHz LoRa (RFM96W / Ra-02 SX1278) with NEO-6M GPS, 0.96\" I2C OLED, custom 2-layer KiCad Shield v2 PCB, and an interactive browser digital twin."
methodologyNote: "Every handheld unit runs identical symmetric C++ firmware (Arduino-ESP32 Core 3.x), functioning simultaneously as a field node, autonomous multi-hop relay (via DIO0 Light-Sleep interrupts), and offline 192.168.4.1 Wi-Fi triage portal."
tags: ["ESP32", "LORA 433 MHZ", "KICAD 8 PCB", "44B PROTOCOL", "DIGITAL TWIN"]
kpis:
  - value: "44 Bytes"
    label: "AUTHENTICATED BINARY FRAME"
  - value: "433 MHz"
    label: "SX1278 / RFM96W LORA MESH"
  - value: "60×100 mm"
    label: "2-LAYER KICAD SHIELD V2 PCB"
  - value: "~0.8 mA"
    label: "LIGHT SLEEP + DIO0 WAKE"
bullets:
  - "Engineered a 44-byte fixed-point binary protocol (`LoRaPacket`) packing `latE7`/`lonE7` GPS coordinates (`1.1 cm` resolution), hop tracking, and a keyed 16-bit FNV-1a MAC (`0xA55A9C39`) with zero floating-point overhead."
  - "Implemented controlled flooding with a 32-entry duplicate ring buffer, randomized `60–240 ms` anti-collision relay backoff, and dual-mode rescue radar (outdoor GPS Haversine bearing + indoor 28-sample RSSI sparkline)."
  - "Designed the Shield v2 double-sided KiCad 8 PCB (`60.0 × 100.0 mm`, `1.60 mm` FR-4) separating front OLED/tactile UI (`F.Cu`) from pluggable ESP32, Ra-02 LoRa, NEO-6M GPS, and TP4056 power modules (`B.Cu`), exported as `lastlink_board.step` for Onshape 3D-printed enclosure (`>= 2.0 mm` walls, `4 × M2.5` heat-set inserts) and `3 mm` laser-cut acrylic lids."
decisions:
  - decision: "100% symmetric peer-to-peer C++ firmware (`LASTLINK.cpp`)"
    alternative: "Asymmetric base-station vs client node firmware"
    outcome: "Any unit can originate SOS alerts, relay multi-hop traffic, or host the `192.168.4.1` triage portal."
  - decision: "44-byte packed binary `LoRaPacket` with keyed FNV-1a MAC"
    alternative: "Verbose JSON/ASCII LoRa payloads"
    outcome: "Minimized airtime and battery draw while preserving `1.1 cm` fixed-point GPS precision and packet authentication."
  - decision: "Double-sided Front UI / Back Module Shield v2 (`60 × 100 mm`)"
    alternative: "Loose breadboard wiring or single-side crowded layout"
    outcome: "Eliminated front/back through-hole collisions and enabled deterministic Onshape CAD enclosure sync via `lastlink_board.step`."
---

## Hardware & Mechanical Specification (`Shield v2`)
- **PCB Stack (`hardware/kicad/`)**: `60.00 × 100.00 mm`, `1.60 mm` FR-4 2-layer board with custom KiCad footprints (`ESP32_DevKitC_38P`, `Ra02_Breakout_2x8`) and `4 × M2.5` corner mounting pads tied to `GND`.
- **Enclosure & CAD Sync (`exports/lastlink_board.step`)**: `>= 2.00 mm` 3D-printed wall thickness with `0.40 mm` PCB clearance (`64.80 × 104.80 mm` outer footprint) and `0.15 mm` laser-cut acrylic lid kerf offset.
- **Interactive Digital Twin**: Live browser simulator modeling 433 MHz obstacle attenuation, `[SENT] → [RELAY] → [ACK]` routing, the 12-state OLED handset, and the `192.168.4.1` triage portal.
