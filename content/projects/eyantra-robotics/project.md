---
order: 5
title: "National Robotics Competition: e-Yantra (IIT Bombay)"
shortTitle: "IIT Bombay e-Yantra"
dateLabel: "2023 – 2024"
category: "National Robotics · Autonomous Navigation"
role: "Control & Simulation Developer"
organization: "IIT Bombay — e-Yantra"
status: "GAZEBO PHYSICS VERIFIED"
pinned: false
filterDomain: "ROBOTICS"
headlineMetric: "Autonomous Pick-and-Place + Rigid-Body Gazebo Verification"
summary: "Testing warehouse robot navigation directly on hardware risks collisions. This modular Ubuntu control stack verifies autonomous pick-and-place paths inside a full 3D Gazebo physics simulation first."
methodologyNote: "Control nodes were kept modular inside Ubuntu so trajectory planning and rigid-body dynamics could be stress-tested under Gazebo physics prior to hardware execution."
tags: ["UBUNTU", "GAZEBO SIM", "PATH PLANNING", "RIGID-BODY DYNAMICS"]
kpis:
  - value: "IIT-B"
    label: "NATIONAL e-YANTRA TRACK"
  - value: "Ubuntu"
    label: "MODULAR CONTROL STACK"
  - value: "Gazebo"
    label: "RIGID-BODY PHYSICS SIM"
  - value: "Auto"
    label: "PICK-AND-PLACE NAVIGATION"
bullets:
  - "Developed an autonomous pick-and-place navigation solution, writing modular control algorithms in an Ubuntu environment."
  - "Verified path planning, trajectory execution, and rigid-body dynamics through high-fidelity physics to ensure robust physical deployment in Gazebo simulation."
decisions:
  - decision: "Modular Ubuntu control architecture validated in Gazebo"
    alternative: "Monolithic scripts tested only on physical hardware"
    outcome: "Caught trajectory and rigid-body edge cases in simulation before physical deployment."
---
