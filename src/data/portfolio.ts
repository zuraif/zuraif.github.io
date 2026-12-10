import { loadProjectsFromContent, type LoadedProject } from '../utils/contentLoader';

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

export const PROJECTS: LoadedProject[] = loadProjectsFromContent();
