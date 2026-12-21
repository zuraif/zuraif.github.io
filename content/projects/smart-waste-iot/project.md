---
order: 4
title: "IoT Smart Waste Management System"
shortTitle: "IoT Smart Waste System"
dateLabel: "2025"
category: "Inter-College Finalist · Embedded IoT"
role: "Embedded & Sensor Loop Engineer"
organization: "Inter-College Competition Finalist"
status: "INTER-COLLEGE FINALIST"
pinned: true
filterDomain: "EMBEDDED & RF"
headlineMetric: "3-Sensor Real-Time Characterization + Threshold Filtering"
summary: "Smart bins fail when wet, metallic, and dry trash confuse single sensors. This embedded sorting loop fuses ultrasonic, capacitive, and proximity readings in real time to classify waste reliably."
methodologyNote: "Multi-sensor fusion runs deterministically on the embedded loop; threshold filtering isolates material signatures from ambient sensor noise before streaming telemetry."
tags: ["ULTRASONIC", "CAPACITIVE", "PROXIMITY", "THRESHOLD FILTER"]
kpis:
  - value: "3 Sensors"
    label: "ULTRASONIC · CAPACITIVE · PROX"
  - value: "Finalist"
    label: "INTER-COLLEGE RECOGNITION"
  - value: "Filtered"
    label: "CROSS-TALK MITIGATION"
  - value: "Live UI"
    label: "DETERMINISTIC TELEMETRY"
bullets:
  - "Built a real-time embedded hardware loop using ultrasonic, capacitive, and proximity sensors to execute multi-material characterization."
  - "Implemented threshold-filtering logic to mitigate sensor noise and cross-talk, streaming deterministic telemetry data to a custom monitoring application."
decisions:
  - decision: "Threshold-filtering logic at the embedded sensor loop"
    alternative: "Unfiltered averaging streamed directly to dashboard"
    outcome: "Mitigated sensor noise and cross-talk during real-time material classification."
---
