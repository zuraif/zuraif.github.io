---
order: 1
title: "Chemical Reactor Observer & Fault Isolation"
shortTitle: "MIT Reactor Observer"
dateLabel: "JAN – AUG 2026"
category: "Control Systems · Lab Internship"
role: "Research Intern"
organization: "Manipal Institute of Technology (MIT), Manipal"
status: "VALIDATED ON LAB REACTOR"
pinned: true
filterDomain: "CONTROL & ML"
headlineMetric: "4-Channel Real-Time Framework (Tr, Tj, Ca, Cb)"
summary: "Chemical reactors fail when hidden temperature or concentration drifts go unnoticed. This real-time observer tracks four reactor states from live lab sensors to isolate faults before they escalate."
methodologyNote: "Sensor streams map through digital DAQ directly into analytical state estimators so recovery and fault-detection logic validate against live physical states."
tags: ["STATE-SPACE", "MATLAB / SIMULINK", "DIGITAL DAQ", "FAULT ISOLATION"]
kpis:
  - value: "4-Ch"
    label: "MONITORED STATES (Tr, Tj, Ca, Cb)"
  - value: "8 Mo"
    label: "ON-SITE LAB VALIDATION"
  - value: "Real-Time"
    label: "DAQ TO STATE ESTIMATOR"
  - value: "Decoupled"
    label: "OBSERVER RESIDUAL MODEL"
bullets:
  - "Enhanced process safety and fault isolation across a chemical reactor system by building a 4-channel real-time temperature and concentration framework (Tr, Tj, Ca, Cb), validating recovery/detection logic against physical states."
  - "Validated a disturbance-decoupled functional observer-residual model in real time on a lab-scale reactor, minimizing process noise and estimation drift by mapping sensor streams through digital DAQ into real-time analytical state estimators."
decisions:
  - decision: "Disturbance-decoupled functional observer residual"
    alternative: "Raw threshold alarms on unfiltered reactor sensors"
    outcome: "Isolated genuine faults while suppressing process noise and estimation drift."
  - decision: "Direct digital DAQ to analytical estimator loop"
    alternative: "Offline post-run batch analysis in MATLAB"
    outcome: "Enabled real-time physical state validation during live reactor operation."
---

## System Context
During an 8-month on-site research internship at **Manipal Institute of Technology (MIT)**, this framework monitored live physical states (`Tr`, `Tj`, `Ca`, `Cb`) across a lab-scale chemical reactor. Real-time sensor streams map through digital DAQ channels directly into the disturbance-decoupled observer to isolate process and actuator faults against live physical trajectories.
