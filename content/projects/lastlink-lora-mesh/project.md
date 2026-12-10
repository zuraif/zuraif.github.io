---
order: 2
title: "LastLink: Decentralized LoRa Mesh Communication"
shortTitle: "LastLink LoRa Mesh"
dateLabel: "2026"
category: "Embedded Systems & RF Mesh"
role: "Systems Architect & Firmware Engineer"
organization: "Independent Hardware Build"
status: "4-NODE HARDWARE + TWIN"
pinned: true
filterDomain: "EMBEDDED & RF"
headlineMetric: "4-Node Off-Grid 433 MHz Mesh + Digital Twin"
summary: "Architected and prototyped a 4-node off-grid handheld mesh communication system integrating ESP32-WROOM-DA, RFM96W 433 MHz LoRa transceivers, NEO-6M GPS, and SSD1306 OLEDs with multi-hop routing and an interactive digital twin simulator."
methodologyNote: "Handheld units sit inside custom 3D-printed enclosures with 3 mm acrylic lids; link budgets and deterministic telemetry are verified across physical multi-hop nodes and the digital twin."
tags: ["ESP32-WROOM-DA", "LORA 433 MHZ", "NEO-6M GPS", "DIGITAL TWIN"]
kpis:
  - value: "4 Nodes"
    label: "HANDHELD MESH TOPOLOGY"
  - value: "433 MHz"
    label: "RFM96W LORA TRANSCEIVER"
  - value: "3 mm"
    label: "ACRYLIC LID + 3D SHELL"
  - value: "Twin Sim"
    label: "LINK-BUDGET VALIDATION"
bullets:
  - "Integrated ESP32-WROOM-DA, RFM96W 433 MHz LoRa transceivers, NEO-6M GPS, and SSD1306 OLED displays inside custom 3D-printed enclosures with 3 mm acrylic lids."
  - "Engineered multi-hop packet routing and an interactive digital twin simulator to validate link budgets and deterministic telemetry delivery."
decisions:
  - decision: "Decentralized multi-hop packet routing across 4 nodes"
    alternative: "Single-hop star topology to a central gateway"
    outcome: "Preserved off-grid reach when line-of-sight to a base station is blocked."
  - decision: "Interactive digital twin simulator paired with hardware"
    alternative: "Field trial-and-error tuning of RF parameters"
    outcome: "Validated link budgets and deterministic telemetry before field deployment."
---

## Hardware & Digital Twin Notes
Designed around `ESP32-WROOM-DA`, `RFM96W` 433 MHz LoRa modules, `NEO-6M` GPS receivers, and `SSD1306` OLEDs inside custom 3D-printed enclosures with 3 mm acrylic lids. Add PCB renders, enclosure photos, or digital twin screenshots directly inside `content/projects/lastlink-lora-mesh/` to display them here automatically.
