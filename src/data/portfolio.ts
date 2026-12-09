export interface StackToken {
  id: string;
  label: string;
  abbr: string;
  category: string;
  projectSlugs: string[];
}

export interface StackRow {
  domain: string;
  tokens: StackToken[];
}

export type ProjectDomain = 'ALL' | 'CONTROL & ML' | 'EMBEDDED & RF' | 'ROBOTICS';

export interface CaseStudyDecision {
  decision: string;
  alternative: string;
  outcome: string;
}

export interface ProjectEntry {
  slug: string;
  title: string;
  shortTitle: string;
  dateLabel: string;
  category: string;
  role: string;
  organization: string;
  status: string;
  pinned?: boolean;
  headlineMetric: string;
  summary: string;
  methodologyNote: string;
  tags: string[];
  filterDomain: Exclude<ProjectDomain, 'ALL'>;
  kpis: { value: string; label: string }[];
  bullets: string[];
  decisions: CaseStudyDecision[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  period: string;
  mode: string;
  highlight: string;
  bullets: string[];
  linkedSlug?: string;
}

export const PROFILE = {
  name: 'Zuraif Ahmed',
  handle: 'zuraif',
  roleLine: 'Electronics & Communication Engineer',
  focusTag: 'Control Systems · Embedded · Signal ML',
  location: 'Bangalore, Karnataka, India',
  email: 'zuraifruk@gmail.com',
  phone: '+91 960 6699 690',
  linkedin: 'https://www.linkedin.com/in/ahmed-zuraif',
  github: 'https://github.com/zuraif',
  degree: 'B.Tech. in Electronics & Communication Engineering',
  university: 'Visvesvaraya Technological University — Belagavi, Karnataka, India',
  gpa: '9.00 / 10',
  honors: 'First Class with Distinction',
  gradWindow: 'OCT 2022 – JUNE 2026',
  summary:
    'ECE graduate focused on model-based system analysis, real-time process monitoring, ML-enhanced embedded systems, and multi-layer signal processing — integrating MATLAB and Python for multi-strata control and autonomous machines.',
  coursework: [
    'Control Systems',
    'Signals and Systems',
    'Digital Signal Processing',
    'Embedded Systems',
    'Microprocessors & Microcontrollers',
    'IoT',
    'Network Analysis',
    'Communication Engineering',
    'Advanced Applied Mathematics',
  ],
};

export const STACK_ROWS: StackRow[] = [
  {
    domain: 'Programming',
    tokens: [
      { id: 'c', label: 'Embedded C', abbr: 'C', category: 'Programming', projectSlugs: ['lastlink-lora-mesh', 'smart-waste-iot', 'contactless-faucet'] },
      { id: 'cpp', label: 'C++', abbr: 'C++', category: 'Programming', projectSlugs: ['lastlink-lora-mesh', 'eyantra-robotics'] },
      { id: 'py', label: 'Python / Python3', abbr: 'Py', category: 'Programming', projectSlugs: ['ecg-cardiac-ml', 'eyantra-robotics', 'mit-reactor-observer'] },
      { id: 'mat', label: 'MATLAB', abbr: 'M', category: 'Programming', projectSlugs: ['mit-reactor-observer', 'ecg-cardiac-ml'] },
      { id: 'asm', label: 'Assembly', abbr: 'ASM', category: 'Programming', projectSlugs: ['contactless-faucet'] },
      { id: 'vlog', label: 'Verilog HDL', abbr: 'V', category: 'Programming', projectSlugs: ['mit-reactor-observer'] },
    ],
  },
  {
    domain: 'Control & Computation',
    tokens: [
      { id: 'sim', label: 'Simulink', abbr: 'SL', category: 'Control & Computation', projectSlugs: ['mit-reactor-observer'] },
      { id: 'ss', label: 'State-Space Analysis', abbr: 'ẋ', category: 'Control & Computation', projectSlugs: ['mit-reactor-observer', 'eyantra-robotics'] },
      { id: 'fb', label: 'Feedback Control Systems', abbr: 'PID', category: 'Control & Computation', projectSlugs: ['mit-reactor-observer', 'eyantra-robotics'] },
      { id: 'dsp', label: 'Digital Signal Processing', abbr: 'DSP', category: 'Control & Computation', projectSlugs: ['ecg-cardiac-ml', 'smart-waste-iot'] },
      { id: 'ml', label: 'ML / MFCC Pipelines', abbr: 'ML', category: 'Control & Computation', projectSlugs: ['ecg-cardiac-ml'] },
      { id: 'num', label: 'Numerical Modeling', abbr: 'NM', category: 'Control & Computation', projectSlugs: ['mit-reactor-observer'] },
    ],
  },
  {
    domain: 'Embedded Hardware',
    tokens: [
      { id: 'stm32', label: 'STM32', abbr: 'ST', category: 'Embedded Hardware', projectSlugs: ['smart-waste-iot'] },
      { id: 'esp32', label: 'Espressif (ESP32)', abbr: 'E32', category: 'Embedded Hardware', projectSlugs: ['lastlink-lora-mesh'] },
      { id: 'nodemcu', label: 'NodeMCU', abbr: 'NMC', category: 'Embedded Hardware', projectSlugs: ['smart-waste-iot'] },
      { id: 'rpi', label: 'Raspberry Pi', abbr: 'RPi', category: 'Embedded Hardware', projectSlugs: ['eyantra-robotics'] },
      { id: 'drv', label: 'Driver Circuitry (Relays, Actuators)', abbr: 'DRV', category: 'Embedded Hardware', projectSlugs: ['contactless-faucet', 'smart-waste-iot'] },
    ],
  },
  {
    domain: 'Design & Simulation',
    tokens: [
      { id: 'kicad', label: 'KiCad (PCB Design)', abbr: 'KC', category: 'Design & Simulation', projectSlugs: ['lastlink-lora-mesh', 'smart-waste-iot'] },
      { id: 'labview', label: 'LabVIEW & DAQ', abbr: 'LV', category: 'Design & Simulation', projectSlugs: ['mit-reactor-observer'] },
      { id: 'proteus', label: 'Proteus Design Suite', abbr: 'PR', category: 'Design & Simulation', projectSlugs: ['contactless-faucet', 'smart-waste-iot'] },
      { id: 'gazebo', label: 'Gazebo / RTOS', abbr: 'GZ', category: 'Design & Simulation', projectSlugs: ['eyantra-robotics', 'lastlink-lora-mesh'] },
    ],
  },
  {
    domain: 'Embedded Communication',
    tokens: [
      { id: 'uart', label: 'UART', abbr: 'URT', category: 'Embedded Communication', projectSlugs: ['lastlink-lora-mesh'] },
      { id: 'spi', label: 'SPI', abbr: 'SPI', category: 'Embedded Communication', projectSlugs: ['lastlink-lora-mesh'] },
      { id: 'i2c', label: 'I2C', abbr: 'I2C', category: 'Embedded Communication', projectSlugs: ['lastlink-lora-mesh', 'smart-waste-iot'] },
      { id: 'lora', label: 'LoRa (433 MHz RF)', abbr: 'RF', category: 'Embedded Communication', projectSlugs: ['lastlink-lora-mesh'] },
      { id: 'ble', label: 'BLE', abbr: 'BLE', category: 'Embedded Communication', projectSlugs: ['smart-waste-iot'] },
      { id: 'can', label: 'CAN Interfacing', abbr: 'CAN', category: 'Embedded Communication', projectSlugs: ['mit-reactor-observer'] },
    ],
  },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'mit-intern',
    role: 'Research Intern',
    organization: 'Manipal Institute of Technology (MIT), Manipal',
    period: 'JAN 2026 – AUG 2026',
    mode: 'On-site',
    highlight: '4-Channel Real-Time Reactor Observer & Fault Isolation',
    bullets: [
      'Enhanced process safety and fault isolation across a chemical reactor system via a 4-channel real-time temperature and concentration framework (Tr, Tj, Ca, Cb), validating recovery/detection logic against physical states.',
      'Validated a disturbance-decoupled functional observer-residual model in real time on a lab-scale reactor, minimizing process noise and estimation drift via digital DAQ into analytical state estimators.',
    ],
    linkedSlug: 'mit-reactor-observer',
  },
  {
    id: 'drdo-lrde',
    role: 'National Paid Research Internship Selection',
    organization: 'DRDO — Electronics & Radar Development Establishment (LRDE)',
    period: 'NATIONAL SELECTION',
    mode: 'Top 80 Nationwide',
    highlight: 'Ranked in the top 80 candidates nationwide across multi-stage technical screening',
    bullets: [
      'Secured a highly competitive national paid research internship at DRDO’s Electronics and Radar Development Establishment (LRDE) during a rigorous multi-stage technical screening process.',
    ],
  },
  {
    id: 'ece-forum',
    role: 'Department Forum Head',
    organization: 'ECE Department — VTU Belagavi',
    period: '2025 – 2026',
    mode: '300+ Student Teams',
    highlight: 'Led departmental hackathons, technical workshops, and academic symposia',
    bullets: [
      'Managed cross-functional student teams (300+) and coordinated technical resource logistics for department-wide hackathons, hardware workshops, and academic symposia.',
    ],
  },
];

export const PROJECTS: ProjectEntry[] = [
  {
    slug: 'mit-reactor-observer',
    title: 'Chemical Reactor Observer & Fault Isolation',
    shortTitle: 'MIT Reactor Observer',
    dateLabel: 'JAN – AUG 2026',
    category: 'Control Systems · Lab Internship',
    role: 'Research Intern',
    organization: 'Manipal Institute of Technology (MIT), Manipal',
    status: 'VALIDATED ON LAB REACTOR',
    pinned: true,
    headlineMetric: '4-Channel Real-Time Framework (Tr, Tj, Ca, Cb)',
    summary:
      'Built a 4-channel temperature and concentration monitoring framework and validated a disturbance-decoupled functional observer-residual model in real time on a lab-scale chemical reactor.',
    methodologyNote:
      'Sensor streams map through digital DAQ directly into analytical state estimators so recovery and fault-detection logic validate against live physical states.',
    tags: ['STATE-SPACE', 'MATLAB / SIMULINK', 'DIGITAL DAQ', 'FAULT ISOLATION'],
    filterDomain: 'CONTROL & ML',
    kpis: [
      { value: '4-Ch', label: 'MONITORED STATES (Tr, Tj, Ca, Cb)' },
      { value: '8 Mo', label: 'ON-SITE LAB VALIDATION' },
      { value: 'Real-Time', label: 'DAQ TO STATE ESTIMATOR' },
      { value: 'Decoupled', label: 'OBSERVER RESIDUAL MODEL' },
    ],
    bullets: [
      'Enhanced process safety and fault isolation across a chemical reactor system by building a 4-channel real-time temperature and concentration framework (Tr, Tj, Ca, Cb), validating recovery/detection logic against physical states.',
      'Validated a disturbance-decoupled functional observer-residual model in real time on a lab-scale reactor, minimizing process noise and estimation drift by mapping sensor streams through digital DAQ into real-time analytical state estimators.',
    ],
    decisions: [
      {
        decision: 'Disturbance-decoupled functional observer residual',
        alternative: 'Raw threshold alarms on unfiltered reactor sensors',
        outcome: 'Isolated genuine faults while suppressing process noise and estimation drift.',
      },
      {
        decision: 'Direct digital DAQ to analytical estimator loop',
        alternative: 'Offline post-run batch analysis in MATLAB',
        outcome: 'Enabled real-time physical state validation during live reactor operation.',
      },
    ],
  },
  {
    slug: 'lastlink-lora-mesh',
    title: 'LastLink: Decentralized LoRa Mesh Communication',
    shortTitle: 'LastLink LoRa Mesh',
    dateLabel: '2026',
    category: 'Embedded Systems & RF Mesh',
    role: 'Systems Architect & Firmware Engineer',
    organization: 'Independent Hardware Build',
    status: '4-NODE HARDWARE + TWIN',
    pinned: true,
    headlineMetric: '4-Node Off-Grid 433 MHz Mesh + Digital Twin',
    summary:
      'Architected and prototyped a 4-node off-grid handheld mesh communication system integrating ESP32-WROOM-DA, RFM96W 433 MHz LoRa transceivers, NEO-6M GPS, and SSD1306 OLEDs with multi-hop routing and an interactive digital twin simulator.',
    methodologyNote:
      'Handheld units sit inside custom 3D-printed enclosures with 3 mm acrylic lids; link budgets and deterministic telemetry are verified across physical multi-hop nodes and the digital twin.',
    tags: ['ESP32-WROOM-DA', 'LORA 433 MHZ', 'NEO-6M GPS', 'DIGITAL TWIN'],
    filterDomain: 'EMBEDDED & RF',
    kpis: [
      { value: '4 Nodes', label: 'HANDHELD MESH TOPOLOGY' },
      { value: '433 MHz', label: 'RFM96W LORA TRANSCEIVER' },
      { value: '3 mm', label: 'ACRYLIC LID + 3D SHELL' },
      { value: 'Twin Sim', label: 'LINK-BUDGET VALIDATION' },
    ],
    bullets: [
      'Integrated ESP32-WROOM-DA, RFM96W 433 MHz LoRa transceivers, NEO-6M GPS, and SSD1306 OLED displays inside custom 3D-printed enclosures with 3 mm acrylic lids.',
      'Engineered multi-hop packet routing and an interactive digital twin simulator to validate link budgets and deterministic telemetry delivery.',
    ],
    decisions: [
      {
        decision: 'Decentralized multi-hop packet routing across 4 nodes',
        alternative: 'Single-hop star topology to a central gateway',
        outcome: 'Preserved off-grid reach when line-of-sight to a base station is blocked.',
      },
      {
        decision: 'Interactive digital twin simulator paired with hardware',
        alternative: 'Field trial-and-error tuning of RF parameters',
        outcome: 'Validated link budgets and deterministic telemetry before field deployment.',
      },
    ],
  },
  {
    slug: 'ecg-cardiac-ml',
    title: 'ECG-Based ML-Assisted Cardiac Anomaly Detection',
    shortTitle: 'ECG Cardiac Anomaly ML',
    dateLabel: 'FEB 2025 – JAN 2026',
    category: 'Shortlisted Project · ML + Signal Processing',
    role: 'Signal Processing & ML Engineer',
    organization: 'Shortlisted Engineering Project',
    status: 'SHORTLISTED · 94.6%',
    pinned: true,
    headlineMetric: '94.6% Accuracy across 5 Anomaly Classes (1,000 Samples)',
    summary:
      'Engineered an end-to-end MATLAB and Python3 signal processing and supervised ML pipeline utilizing Mel-Frequency Cepstral Coefficients (MFCC) feature extraction to classify acute cardiac anomalies.',
    methodologyNote:
      'Evaluated across 1,000 ECG samples using an optimized 80:20 train-test split across 5 acute cardiac anomaly classes, extracting spectral MFCC descriptors prior to supervised classification.',
    tags: ['MATLAB', 'PYTHON3', 'MFCC FEATURES', '94.6% ACCURACY'],
    filterDomain: 'CONTROL & ML',
    kpis: [
      { value: '94.6%', label: 'CLASSIFICATION ACCURACY' },
      { value: '5 Classes', label: 'ACUTE CARDIAC ANOMALIES' },
      { value: '1,000', label: 'LABELED ECG SAMPLES' },
      { value: '80:20', label: 'OPTIMIZED TRAIN-TEST SPLIT' },
    ],
    bullets: [
      'Engineered an end-to-end signal processing and ML pipeline in MATLAB and Python3 that characterized acute cardiac anomalies, utilizing Mel-Frequency Cepstral Coefficients (MFCC) feature extraction to maximize classifier input quality.',
      'Achieved a 94.6% classification accuracy across 5 acute cardiac anomaly categories by training supervised learning models on 1,000 ECG samples with an optimized 80:20 train-test split configuration.',
    ],
    decisions: [
      {
        decision: 'MFCC spectral feature extraction prior to classification',
        alternative: 'Feeding raw time-domain ECG amplitude samples directly',
        outcome: 'Improved feature separability and reached 94.6% accuracy across 5 anomaly classes.',
      },
      {
        decision: 'Dual MATLAB + Python3 pipeline',
        alternative: 'Pure Python or pure MATLAB isolation',
        outcome: 'Combined MATLAB DSP prototyping rigor with Python3 supervised ML training.',
      },
    ],
  },
  {
    slug: 'smart-waste-iot',
    title: 'IoT Smart Waste Management System',
    shortTitle: 'IoT Smart Waste System',
    dateLabel: '2025',
    category: 'Inter-College Finalist · Embedded IoT',
    role: 'Embedded & Sensor Loop Engineer',
    organization: 'Inter-College Competition Finalist',
    status: 'INTER-COLLEGE FINALIST',
    pinned: true,
    headlineMetric: '3-Sensor Real-Time Characterization + Threshold Filtering',
    summary:
      'Built a real-time embedded hardware loop combining ultrasonic, capacitive, and proximity sensors for multi-material characterization with threshold filtering to eliminate cross-talk.',
    methodologyNote:
      'Multi-sensor fusion runs deterministically on the embedded loop; threshold filtering isolates material signatures from ambient sensor noise before streaming telemetry.',
    tags: ['ULTRASONIC', 'CAPACITIVE', 'PROXIMITY', 'THRESHOLD FILTER'],
    filterDomain: 'EMBEDDED & RF',
    kpis: [
      { value: '3 Sensors', label: 'ULTRASONIC · CAPACITIVE · PROX' },
      { value: 'Finalist', label: 'INTER-COLLEGE RECOGNITION' },
      { value: 'Filtered', label: 'CROSS-TALK MITIGATION' },
      { value: 'Live UI', label: 'DETERMINISTIC TELEMETRY' },
    ],
    bullets: [
      'Built a real-time embedded hardware loop using ultrasonic, capacitive, and proximity sensors to execute multi-material characterization.',
      'Implemented threshold-filtering logic to mitigate sensor noise and cross-talk, streaming deterministic telemetry data to a custom monitoring application.',
    ],
    decisions: [
      {
        decision: 'Threshold-filtering logic at the embedded sensor loop',
        alternative: 'Unfiltered averaging streamed directly to dashboard',
        outcome: 'Mitigated sensor noise and cross-talk during real-time material classification.',
      },
    ],
  },
  {
    slug: 'eyantra-robotics',
    title: 'National Robotics Competition: e-Yantra (IIT Bombay)',
    shortTitle: 'IIT Bombay e-Yantra',
    dateLabel: '2023 – 2024',
    category: 'National Robotics · Autonomous Navigation',
    role: 'Control & Simulation Developer',
    organization: 'IIT Bombay — e-Yantra',
    status: 'GAZEBO PHYSICS VERIFIED',
    headlineMetric: 'Autonomous Pick-and-Place + Rigid-Body Gazebo Verification',
    summary:
      'Developed an autonomous pick-and-place navigation solution with modular control algorithms in Ubuntu, verifying path planning, trajectory execution, and rigid-body dynamics in Gazebo.',
    methodologyNote:
      'Control nodes were kept modular inside Ubuntu so trajectory planning and rigid-body dynamics could be stress-tested under Gazebo physics prior to hardware execution.',
    tags: ['UBUNTU', 'GAZEBO SIM', 'PATH PLANNING', 'RIGID-BODY DYNAMICS'],
    filterDomain: 'ROBOTICS',
    kpis: [
      { value: 'IIT-B', label: 'NATIONAL e-YANTRA TRACK' },
      { value: 'Ubuntu', label: 'MODULAR CONTROL STACK' },
      { value: 'Gazebo', label: 'RIGID-BODY PHYSICS SIM' },
      { value: 'Auto', label: 'PICK-AND-PLACE NAVIGATION' },
    ],
    bullets: [
      'Developed an autonomous pick-and-place navigation solution, writing modular control algorithms in an Ubuntu environment.',
      'Verified path planning, trajectory execution, and rigid-body dynamics through high-fidelity physics to ensure robust physical deployment in Gazebo simulation.',
    ],
    decisions: [
      {
        decision: 'Modular Ubuntu control architecture validated in Gazebo',
        alternative: 'Monolithic scripts tested only on physical hardware',
        outcome: 'Caught trajectory and rigid-body edge cases in simulation before physical deployment.',
      },
    ],
  },
  {
    slug: 'contactless-faucet',
    title: 'Automated Contactless Faucet',
    shortTitle: 'Contactless Faucet',
    dateLabel: '2023',
    category: 'Skill Assessment · Embedded Actuation',
    role: 'Embedded Hardware Builder',
    organization: 'Engineering Skill Assessment',
    status: 'ZERO-TOUCH ACTUATION',
    headlineMetric: 'IR Proximity + Time-Action Relay Pump Sync',
    summary:
      'Engineered a contactless water management system eliminating physical touchpoints via time-action control logic syncing infrared proximity sensors with relay-driven submersible pump actuators.',
    methodologyNote:
      'Focused on reliable debounce and deterministic hold-window timing between IR proximity triggers and inductive relay driver stages.',
    tags: ['IR PROXIMITY', 'RELAY DRIVER', 'TIME-ACTION LOGIC', 'ACTUATION'],
    filterDomain: 'EMBEDDED & RF',
    kpis: [
      { value: '0-Touch', label: 'PHYSICAL TOUCHPOINTS' },
      { value: 'IR Sync', label: 'PROXIMITY TRIGGER' },
      { value: 'Relay', label: 'SUBMERSIBLE PUMP DRIVER' },
      { value: '2023', label: 'SKILL ASSESSMENT BUILD' },
    ],
    bullets: [
      'Engineered a contactless water management system that eliminated physical touchpoints by programming time-action control logic to sync infrared proximity sensors with relay-driven submersible pump actuators.',
    ],
    decisions: [
      {
        decision: 'Time-action control window synced to IR proximity',
        alternative: 'Instantaneous raw binary relay switching',
        outcome: 'Prevented rapid relay chatter and stabilized submersible pump actuation.',
      },
    ],
  },
];
