import rawKnowledge from '../../content/assistant/knowledge.json';
import { EXPERIENCES, PROFILE, PROJECTS, STACK_ROWS, type StackToken } from '../data/portfolio';
import type { LoadedProject } from './contentLoader';
import type {
  AssistantAction,
  AssistantResponse,
  KnowledgeEntry,
  KnowledgePack,
} from './assistantTypes';

const KNOWLEDGE = rawKnowledge as KnowledgePack;

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'i', 'me', 'my', 'you', 'your', 'he', 'his', 'him', 'they', 'their',
  'we', 'our', 'it', 'its', 'this', 'that', 'these', 'those',
  'do', 'does', 'did', 'have', 'has', 'had', 'can', 'could', 'would', 'should', 'will',
  'what', 'which', 'who', 'where', 'when', 'why', 'how',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'about', 'from', 'by', 'as', 'into',
  'and', 'or', 'but', 'if', 'not', 'no', 'so', 'any', 'all', 'some', 'more', 'tell',
  'give', 'show', 'explain', 'please', 'hi', 'hello', 'hey', 'zuraif', 'ahmed', 'portfolio',
  'used', 'using', 'use', 'build', 'built', 'make', 'made', 'work', 'worked', 'get', 'got',
  'whats', 'what\'s', 'much', 'many',
]);

interface IndexedChunk {
  id: string;
  sourceLabel: string;
  title: string;
  text: string;
  keywords: string;
  tokens: Set<string>;
  titleTokens: Set<string>;
  keywordTokens: Set<string>;
  priority: number;
  isGenericProject: boolean;
  projectSlug?: string;
  curatedEntry?: KnowledgeEntry;
  actions: AssistantAction[];
  followUps: string[];
}

// Build bidirectional synonym map once (token-level)
const SYNONYM_MAP = new Map<string, string[]>();
for (const [canon, alts] of Object.entries(KNOWLEDGE.synonyms ?? {})) {
  const c = canon.toLowerCase();
  const group = Array.from(
    new Set(
      [c, ...alts.map((a) => a.toLowerCase())].flatMap((phrase) =>
        phrase.split(/[\s/_-]+/).filter((t) => t.length >= 2)
      )
    )
  );
  for (const term of group) {
    const existing = SYNONYM_MAP.get(term) ?? [];
    SYNONYM_MAP.set(term, Array.from(new Set([...existing, ...group])));
  }
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9+.#/\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stem(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) return token.slice(0, -1);
  return token;
}

function extractTokens(text: string): { core: string[]; expanded: string[] } {
  const rawTokens = normalize(text)
    .split(/\s+/)
    .filter((t) => t.length > 0 && (t === 'c' || t.length > 1 || /\d/.test(t)));

  const filtered = rawTokens.filter((t) => !STOPWORDS.has(t));
  const base = filtered.length > 0 ? filtered : rawTokens;
  const core = new Set<string>();
  const expanded = new Set<string>();

  for (const tok of base) {
    core.add(tok);
    core.add(stem(tok));
    const syns = SYNONYM_MAP.get(tok) ?? SYNONYM_MAP.get(stem(tok));
    if (syns) {
      for (const s of syns) {
        if (!core.has(s) && !core.has(stem(s))) {
          expanded.add(s);
          expanded.add(stem(s));
        }
      }
    }
  }

  return { core: Array.from(core), expanded: Array.from(expanded) };
}

function tokenizeFlat(text: string): Set<string> {
  return new Set(extractTokens(text).core);
}

function projectActions(project: LoadedProject): AssistantAction[] {
  const actions: AssistantAction[] = [
    { label: `Open ${project.shortTitle}`, kind: 'project', target: project.slug },
  ];
  if (project.repoUrl) {
    actions.push({ label: 'GitHub Repo', kind: 'url', target: project.repoUrl });
  }
  if (project.liveUrl) {
    actions.push({ label: 'Live Digital Twin', kind: 'url', target: project.liveUrl });
  }
  return actions;
}

function projectSummaryText(project: LoadedProject): string {
  const kpiLine = project.kpis.map((k) => `**${k.value}** (${k.label})`).join(' · ');
  const bullets = project.bullets.slice(0, 3).map((b) => `- ${b}`).join('\n');
  return [
    `**${project.title}** (${project.dateLabel} · ${project.status})`,
    '',
    project.summary,
    kpiLine ? `\n${kpiLine}` : '',
    bullets ? `\n${bullets}` : '',
    project.methodologyNote ? `\n*Note:* ${project.methodologyNote}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildCorpus(): IndexedChunk[] {
  const chunks: IndexedChunk[] = [];

  for (const entry of KNOWLEDGE.entries ?? []) {
    const keywordBlob = [
      ...(entry.keywords ?? []),
      ...(entry.questionVariants ?? []),
      entry.category,
    ].join(' ');
    const actions: AssistantAction[] = [...(entry.actions ?? [])];
    for (const slug of entry.projectSlugs ?? []) {
      const proj = PROJECTS.find((p) => p.slug === slug);
      if (proj && !actions.some((a) => a.kind === 'project' && a.target === slug)) {
        actions.unshift({ label: `Open ${proj.shortTitle}`, kind: 'project', target: slug });
      }
    }
    chunks.push({
      id: `curated:${entry.id}`,
      sourceLabel: `CURATED · ${entry.category}`,
      title: entry.title,
      text: entry.answer,
      keywords: keywordBlob,
      tokens: tokenizeFlat(`${entry.title} ${entry.answer} ${keywordBlob}`),
      titleTokens: tokenizeFlat(`${entry.title} ${(entry.questionVariants ?? []).join(' ')}`),
      keywordTokens: tokenizeFlat(keywordBlob),
      priority: entry.priority ?? 8,
      isGenericProject: false,
      projectSlug: entry.projectSlugs?.[0],
      curatedEntry: entry,
      actions: actions.slice(0, 4),
      followUps: entry.followUps ?? [],
    });
  }

  for (const project of PROJECTS) {
    const kw = [
      project.slug,
      project.shortTitle,
      project.title,
      project.filterDomain,
      project.category,
      project.organization,
      ...project.tags,
      ...project.kpis.map((k) => `${k.value} ${k.label}`),
    ].join(' ');

    const bodyText = [
      project.summary,
      project.headlineMetric,
      project.methodologyNote,
      ...project.bullets,
      ...project.decisions.map((d) => `${d.decision} vs ${d.alternative}: ${d.outcome}`),
      ...project.architectureCards.map(
        (c) => `${c.title}: ${c.summary} ${c.specs.map((s) => `${s.label} ${s.value}`).join(' ')}`
      ),
      project.bodyMarkdown.slice(0, 1200),
    ].join(' ');

    chunks.push({
      id: `project:${project.slug}`,
      sourceLabel: `PROJECT · ${project.shortTitle.toUpperCase()}`,
      title: project.title,
      text: projectSummaryText(project),
      keywords: kw,
      tokens: tokenizeFlat(`${project.title} ${kw} ${bodyText}`),
      titleTokens: tokenizeFlat(`${project.title} ${project.shortTitle} ${project.slug}`),
      keywordTokens: tokenizeFlat(kw),
      priority: project.pinned ? 7 : 6,
      isGenericProject: true,
      projectSlug: project.slug,
      actions: projectActions(project),
      followUps: [
        `What trade-offs were made in ${project.shortTitle}?`,
        `What stack or hardware does ${project.shortTitle} use?`,
      ],
    });
  }

  for (const exp of EXPERIENCES) {
    const linked = exp.linkedSlug ? PROJECTS.find((p) => p.slug === exp.linkedSlug) : undefined;
    const text = [
      `**${exp.role}** — ${exp.organization} (${exp.period} · ${exp.mode})`,
      '',
      exp.highlight,
      '',
      ...exp.bullets.map((b) => `- ${b}`),
    ].join('\n');

    chunks.push({
      id: `exp:${exp.id}`,
      sourceLabel: `EXPERIENCE · ${exp.mode.toUpperCase()}`,
      title: `${exp.role} — ${exp.organization}`,
      text,
      keywords: `${exp.role} ${exp.organization} ${exp.period} ${exp.highlight}`,
      tokens: tokenizeFlat(text),
      titleTokens: tokenizeFlat(`${exp.role} ${exp.organization}`),
      keywordTokens: tokenizeFlat(`${exp.role} ${exp.organization} ${exp.mode}`),
      priority: 7,
      isGenericProject: false,
      projectSlug: exp.linkedSlug,
      actions: linked
        ? [{ label: `Open ${linked.shortTitle}`, kind: 'project', target: linked.slug }]
        : [{ label: 'Open Stack & Education', kind: 'tab', target: 'stack' }],
      followUps: linked
        ? [`What trade-offs were made in ${linked.shortTitle}?`, 'How can I contact Zuraif?']
        : ['What did Zuraif build at MIT Manipal?', 'How can I contact Zuraif?'],
    });
  }

  return chunks;
}

const CORPUS = buildCorpus();
const ALL_TOKENS: StackToken[] = STACK_ROWS.flatMap((r) => r.tokens);

export function getKnowledgeMeta() {
  return {
    ...KNOWLEDGE.meta,
    curatedCount: KNOWLEDGE.entries?.length ?? 0,
    projectCount: PROJECTS.length,
    comparisonCount: KNOWLEDGE.comparisons?.length ?? 0,
    roleFitCount: KNOWLEDGE.roleFits?.length ?? 0,
  };
}

function scoreChunk(chunk: IndexedChunk, coreTokens: string[], expandedTokens: string[], rawQuery: string): number {
  let score = 0;

  // Strong boost for matching questionVariant phrases on curated entries
  if (chunk.curatedEntry?.questionVariants) {
    for (const v of chunk.curatedEntry.questionVariants) {
      const nv = normalize(v);
      if (!nv) continue;
      if (rawQuery === nv) score += 32;
      else if (nv.length >= 12 && (rawQuery.includes(nv) || nv.includes(rawQuery))) score += 16;
    }
  }

  // Exact query terms count 3× more than synonym-expanded terms
  for (const tok of coreTokens) {
    if (chunk.titleTokens.has(tok)) score += 5.0;
    if (chunk.keywordTokens.has(tok)) score += 3.5;
    if (chunk.tokens.has(tok)) score += 2.0;
  }

  for (const tok of expandedTokens) {
    if (chunk.titleTokens.has(tok)) score += 1.4;
    else if (chunk.keywordTokens.has(tok)) score += 0.9;
    else if (chunk.tokens.has(tok)) score += 0.4;
  }

  // Favor focused curated entries over generic project overview dumps
  if (score > 0) {
    score += chunk.priority * 0.2;
    if (!chunk.isGenericProject) score += 2.6;
  }

  return score;
}

/** Extracts the single most relevant bullet or line to lead with when returning a longer card. */
function prependDirectLead(answer: string, coreTokens: string[]): string {
  if (coreTokens.length === 0) return answer;
  const lines = answer.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 2) return answer;

  const firstLine = lines[0].toLowerCase();
  const isSpecificQuery = coreTokens.some((t) => t.length >= 3 && !firstLine.includes(t));
  if (!isSpecificQuery) return answer;

  let bestLine = '';
  let bestHits = 0;
  for (const raw of lines.slice(1)) {
    const clean = raw.replace(/^[-*]\s+/, '').trim();
    if (clean.length < 18 || clean.startsWith('|') || clean.startsWith('#')) continue;
    const lc = clean.toLowerCase();
    const hits = coreTokens.filter((t) => t.length >= 2 && lc.includes(t)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestLine = clean;
    }
  }

  if (bestHits >= 1 && bestLine && !firstLine.includes(bestLine.toLowerCase().slice(0, 20))) {
    return `**Direct answer:** ${bestLine}\n\n${answer}`;
  }
  return answer;
}

/** Exposes top relevant context snippets if a remote LLM proxy is enabled later. */
export function retrieveContextChunks(query: string, limit = 4): { source: string; text: string }[] {
  const { core, expanded } = extractTokens(query);
  if (core.length === 0) return [];
  const q = normalize(query);
  return CORPUS.map((chunk) => ({ chunk, score: scoreChunk(chunk, core, expanded, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ chunk }) => ({
      source: `${chunk.sourceLabel}: ${chunk.title}`,
      text: chunk.text,
    }));
}

function findMentionedProjects(rawQuery: string): LoadedProject[] {
  const q = normalize(rawQuery);
  const aliases: Record<string, string[]> = {
    'lastlink-lora-mesh': ['lastlink', 'lora', 'shield v5', '433 mhz', '433mhz'],
    'mit-reactor-observer': ['mit', 'manipal', 'reactor', 'observer', 'fault isolation'],
    'ecg-cardiac-ml': ['ecg', 'pcg', 'heart', 'cardiac', 'mfcc', 'stethoscope'],
    'smart-waste-iot': ['smart waste', 'waste', 'smart bin', 'trash'],
    'eyantra-robotics': ['eyantra', 'e-yantra', 'yantra', 'gazebo', 'robotics', 'iit bombay'],
    'contactless-faucet': ['faucet', 'contactless', 'touchless', 'tap'],
  };

  return PROJECTS.filter((p) => {
    if (q.includes(p.slug) || q.includes(normalize(p.shortTitle))) return true;
    const list = aliases[p.slug] ?? [];
    return list.some((a) => q.includes(a));
  });
}

function fallbackResponse(query: string, answerText?: string, suggestions?: string[]): AssistantResponse {
  return {
    answer: answerText || KNOWLEDGE.meta.fallbackMessage,
    sourceLabel: 'NOT IN PORTFOLIO · HANDOFF',
    confidence: 'fallback',
    engine: 'local',
    actions: [
      { label: 'Send Question to Zuraif', kind: 'message', target: query },
      { label: 'Browse All Projects', kind: 'tab', target: 'projects' },
    ],
    followUps: suggestions ?? KNOWLEDGE.meta.starterQuestions.slice(0, 3),
    handoffQuery: query,
  };
}

/**
 * High-precision guard for specific facts NOT documented in the portfolio
 * so the assistant never dumps a generic project overview instead of being honest.
 */
function handleUnlistedFacts(rawQuery: string): AssistantResponse | null {
  const q = rawQuery.toLowerCase();

  if (/\b(phone|mobile|whatsapp|cell|number|call|home address|street address)\b/.test(q)) {
    return fallbackResponse(
      rawQuery,
      `No phone number or street address is listed publicly. You can reach Zuraif directly at **\`${PROFILE.email}\`** or via the **Message Zuraif** form.`,
      ['How can I contact Zuraif?', 'Where is Zuraif located?']
    );
  }
  if (/\b(salary|ctc|compensation|stipend|hourly|rate|expected pay|package)\b/.test(q)) {
    return fallbackResponse(
      rawQuery,
      'Salary and compensation expectations are not listed in the portfolio. Send a quick message under **Embedded / Control Role** to discuss directly.',
      ['Is Zuraif open to roles or research collaboration?', 'How can I contact Zuraif?']
    );
  }
  if (/\b(cost|price|pricing|bom cost|how much (does|did|is|was)|budget|rupees|inr|usd|\$)\b/.test(q)) {
    return fallbackResponse(
      rawQuery,
      'Exact BOM / build cost is not documented in the portfolio. You can send Zuraif a direct message with this question if you need cost details.',
      ['Tell me about LastLink Shield v5.0 PCB', 'Where can I see Zuraif\'s code or live demos?']
    );
  }
  if (/\b(range|distance|how far|kilomet|km|meters|miles|coverage)\b/.test(q) && /lastlink|lora|radio|mesh|node/.test(q)) {
    return fallbackResponse(
      rawQuery,
      'No verified field-test **RF range (km/m)** figure is published in the portfolio — it only documents the **433 MHz SX1278 / Ra-02** link, 44-byte frame, and multi-hop relay protocol. Message Zuraif directly if you need test-range details.',
      ['How does LastLink\'s 44-byte binary packet work?', 'How does LastLink handle Light Sleep and DIO0 wake?']
    );
  }
  if (/\b(age|birthday|dob|born|old is|married|cgpa cutoff)\b/.test(q)) {
    return fallbackResponse(
      rawQuery,
      'Personal details like age or date of birth are not listed in this portfolio. Ask about Zuraif\'s education, projects, internships, or stack instead.',
      ['Who is Zuraif Ahmed?', 'What is Zuraif\'s education and GPA?']
    );
  }
  if (/\b(publication|paper|ieee|journal|conference|patent|published)\b/.test(q)) {
    return fallbackResponse(
      rawQuery,
      'No peer-reviewed journal/conference papers or patents are listed in the portfolio. His research work is documented via the **MIT Manipal Reactor Observer** case study and **PCG Heart Sound ML** B.E. final-year project.',
      ['What did Zuraif build at MIT Manipal?', 'Tell me about PCG Heart Sound ML']
    );
  }
  return null;
}

/**
 * Direct-answer layer for common factual questions — gives the exact answer
 * in the very first bold sentence instead of forcing visitors to scan a full card.
 */
function handleDirectFacts(rawQuery: string): AssistantResponse | null {
  const q = normalize(rawQuery);

  // Location / where from
  if (/(where (is|are|does)|from\b|based in|location|city|country|which city)/.test(q) && !/(code|demo|download|resume|repo|github|pcb|file)/.test(q)) {
    return {
      answer: `Zuraif is based in **${PROFILE.location}** and studies at **VTU — Belagavi, Karnataka, India**.`,
      sourceLabel: 'DIRECT · PROFILE',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Message Zuraif', kind: 'message', target: 'General Message' },
        { label: 'Open Resume PDF', kind: 'url', target: 'resume.pdf' },
      ],
      followUps: ['What is Zuraif\'s education and GPA?', 'How can I contact Zuraif?'],
    };
  }

  // GPA / CGPA / grades
  if (/\b(gpa|cgpa|grade|grades|percentage|score|marks|standing)\b/.test(q) && !/(heart|pcg|ecg|model|f1|acc|test|stratified)/.test(q)) {
    return {
      answer: `**${PROFILE.gpa}** (**${PROFILE.honors}**) in **${PROFILE.degree}** at **${PROFILE.university}**.`,
      sourceLabel: 'DIRECT · EDUCATION',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open Stack & Education', kind: 'tab', target: 'stack' },
        { label: 'Open Resume PDF', kind: 'url', target: 'resume.pdf' },
      ],
      followUps: ['When does Zuraif graduate?', 'What coursework has Zuraif completed?'],
    };
  }

  // Graduation / college / university
  if (/(when (does|will|is).*(grad|finish|complete)|graduation|what college|which college|what university|which university|where (did|does).*study)/.test(q)) {
    return {
      answer: `Zuraif graduates in **June 2026** (**${PROFILE.gradWindow}**) with a **${PROFILE.degree}** from **${PROFILE.university}** (GPA **${PROFILE.gpa}**).`,
      sourceLabel: 'DIRECT · EDUCATION',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open Stack & Education', kind: 'tab', target: 'stack' },
        { label: 'Open Resume PDF', kind: 'url', target: 'resume.pdf' },
      ],
      followUps: ['What did Zuraif build at MIT Manipal?', 'What coursework has Zuraif completed?'],
    };
  }

  // Email address directly
  if (/\b(email|e-mail|mail id|gmail|reach him|contact info|email address)\b/.test(q)) {
    return {
      answer: `**Email:** \`${PROFILE.email}\`\n\nAlso available via **GitHub** (` + '`github.com/zuraif`' + `), **LinkedIn** (` + '`linkedin.com/in/ahmed-zuraif`' + `), or the built-in **Message Zuraif** form.`,
      sourceLabel: 'DIRECT · CONTACT',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open Message Form', kind: 'message', target: 'General Message' },
        { label: 'Open Resume PDF', kind: 'url', target: 'resume.pdf' },
      ],
      followUps: ['Where is Zuraif located?', 'Is Zuraif open to roles or research collaboration?'],
    };
  }

  // Resume / CV
  if (/\b(resume|cv)\b/.test(q)) {
    return {
      answer: 'You can open or download Zuraif\'s latest resume PDF directly at **`resume.pdf`** using the button below.',
      sourceLabel: 'DIRECT · RESUME',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Download Resume (PDF)', kind: 'url', target: 'resume.pdf' },
        { label: 'Message Zuraif', kind: 'message', target: 'Embedded / Control Role' },
      ],
      followUps: ['What are Zuraif\'s flagship engineering projects?', 'What is Zuraif\'s GPA and university?'],
    };
  }

  // MIT Manipal internship duration / dates
  if (/(how long|duration|when was|dates|months).*(mit|manipal|intern)/.test(q) || /(mit|manipal).*(how long|duration|months|when)/.test(q)) {
    return {
      answer: '**8 months** on-site (**Jan 2026 – Aug 2026**) at **Manipal Institute of Technology (MIT), Manipal** — validating a 4-channel real-time chemical reactor observer (`Tr`, `Tj`, `Ca`, `Cb`).',
      sourceLabel: 'DIRECT · MIT MANIPAL',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open MIT Reactor Case Study', kind: 'project', target: 'mit-reactor-observer' }],
      followUps: ['What states does the MIT reactor observer monitor?', 'Why use a disturbance-decoupled residual instead of threshold alarms?'],
      activeProjectSlug: 'mit-reactor-observer',
    };
  }

  // Awards / wins / achievements
  if (/(win|won|award|achievement|recognition|honor|competition|rank|selected|accomplish)/.test(q)) {
    return {
      answer: [
        'Key competitive recognitions & honors:',
        '- **DRDO LRDE:** Ranked **Top 80 nationwide** for a national paid research internship selection',
        '- **Smart Waste IoT (2025):** **Inter-College Competition Finalist**',
        '- **IIT Bombay e-Yantra (2023–2024):** National robotics track participant (Gazebo-verified autonomous navigation)',
        '- **Academics:** **9.00 / 10** GPA (**First Class with Distinction**) & **ECE Department Forum Head** (300+ student teams)',
      ].join('\n'),
      sourceLabel: 'DIRECT · RECOGNITION',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open Smart Waste IoT', kind: 'project', target: 'smart-waste-iot' },
        { label: 'Open e-Yantra', kind: 'project', target: 'eyantra-robotics' },
      ],
      followUps: ['Tell me about the DRDO LRDE selection', 'What did Zuraif build at MIT Manipal?'],
    };
  }

  // DRDO LRDE directly
  if (/\b(drdo|lrde)\b/.test(q)) {
    return {
      answer: 'Zuraif earned a **national paid research internship selection** at **DRDO — Electronics & Radar Development Establishment (LRDE)**, ranking in the **Top 80 candidates nationwide** across multi-stage technical screening.\n\n*Note:* Specific internal DRDO deliverables are not listed in the portfolio.',
      sourceLabel: 'DIRECT · DRDO LRDE',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open Resume PDF', kind: 'url', target: 'resume.pdf' }],
      followUps: ['What did Zuraif build at MIT Manipal?', 'What are Zuraif\'s flagship engineering projects?'],
    };
  }

  // LastLink battery / charger / power / sleep current
  if (/(battery|lipo|charger|charging|tp4056|103450|sleep current|light sleep|power draw|idle current)/.test(q)) {
    return {
      answer: 'LastLink uses a rear **103450 LiPo battery** with a **TP4056 USB-C LiPo charger**, and enters **~0.8 mA Light Sleep** waking autonomously on **`DIO0` interrupts** from the `SX1278` / `Ra-02` radio.',
      sourceLabel: 'DIRECT · LASTLINK POWER',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open LastLink Case Study', kind: 'project', target: 'lastlink-lora-mesh' }],
      followUps: ['What microcontroller is in LastLink?', 'How does LastLink\'s 44-byte binary packet work?'],
      activeProjectSlug: 'lastlink-lora-mesh',
    };
  }

  // LastLink microcontroller / MCU / hardware components
  if (/(microcontroller|mcu|chip|processor|brain|board|transceiver|radio|gnss|gps|oled)/.test(q) && /(lastlink|lora|shield|mesh|it|this)/.test(q)) {
    return {
      answer: 'LastLink runs on an **ESP32-DevKitC-38P** (`Arduino-ESP32 Core 3.x`) paired with:\n- **Radio:** `Ra-02` (**SX1278**) 433 MHz LoRa transceiver\n- **GNSS:** `u-blox NEO-6M` + `25 × 25 mm` ceramic GPS patch\n- **Display & UI:** `0.96"` I2C OLED (`128×64`) + 3 tactile buttons (SOS, Select, Next)\n- **Power:** `103450` LiPo + `TP4056` USB-C charger (all socketed THT)',
      sourceLabel: 'DIRECT · LASTLINK HARDWARE',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open LastLink Case Study', kind: 'project', target: 'lastlink-lora-mesh' },
        { label: 'Filter ESP32 Stack', kind: 'stack', target: 'esp32' },
      ],
      followUps: ['What size is the LastLink PCB?', 'What battery does LastLink use?'],
      activeProjectSlug: 'lastlink-lora-mesh',
    };
  }

  // LastLink packet / frame size
  if (/(packet size|frame size|how many bytes|payload size|binary packet|binary frame|lorapacket|fnv)/.test(q)) {
    return {
      answer: '**44 bytes** fixed packed binary **`LoRaPacket`** — includes fixed-point GPS (**1.1 cm precision**) and a **keyed FNV-1a MAC**.\n\nUses controlled flooding with a **`32-entry` ring buffer** duplicate guard and **`60–240 ms` randomized relay backoff**.',
      sourceLabel: 'DIRECT · LASTLINK PROTOCOL',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open LastLink Case Study', kind: 'project', target: 'lastlink-lora-mesh' },
        { label: 'Launch Digital Twin', kind: 'url', target: 'assets/lastlink/lastlink-twin.html' },
      ],
      followUps: ['How does LastLink save power?', 'What size is the LastLink PCB?'],
      activeProjectSlug: 'lastlink-lora-mesh',
    };
  }

  // PCB size / dimensions / layers
  if (/(pcb|board|shield).*(size|dimension|mm|width|height|layer|big|thick)|(size|dimension).*(pcb|board|shield)/.test(q)) {
    return {
      answer: '**`65.0 × 118.0 mm (R5)`**, **2-layer FR-4** board designed in **KiCad 8** (Shield v5.0) with 100% through-hole sockets and a milled **`NOTCH_GPS`** coax routing notch.\n\nThe parametric CadQuery enclosure adds **`2.0 mm` walls**, **`0.40 mm` PCB clearance**, **`4 × M2.5`** inserts, and a **`3 mm`** laser-cut acrylic lid.',
      sourceLabel: 'DIRECT · LASTLINK PCB',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open LastLink Case Study', kind: 'project', target: 'lastlink-lora-mesh' },
        { label: 'Filter KiCad Stack', kind: 'stack', target: 'kicad' },
      ],
      followUps: ['What microcontroller is in LastLink?', 'Which other projects use KiCad or CAD?'],
      activeProjectSlug: 'lastlink-lora-mesh',
    };
  }

  // PCG ML clinical approval / caveat
  if (/(clinical|approved|fda|hospital|diagnos|medical device|real patient)/.test(q) && /(heart|pcg|ecg|cardiac|model|classifier|ml)/.test(q)) {
    return {
      answer: '**No — academic prototype only, not clinically validated.**\n\nIt was evaluated on a single **1,000-clip** benchmark dataset without external hospital validation and is **not** intended for clinical diagnosis.',
      sourceLabel: 'DIRECT · PCG ML CAVEAT',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open PCG ML Case Study', kind: 'project', target: 'ecg-cardiac-ml' }],
      followUps: ['What accuracy did the heart model get?', 'What is the next roadmap step for PCG ML?'],
      activeProjectSlug: 'ecg-cardiac-ml',
    };
  }

  // PCG ML parameters / model size
  if (/(how many param|parameters|model size|how big is the model|how large|kb|weights)/.test(q)) {
    return {
      answer: '**18,693 trainable parameters** (~**252 KB** exported Keras model) — a 3-layer DNN trained on **78-D MFCC + Δ + ΔΔ** features that runs inference live in the browser.',
      sourceLabel: 'DIRECT · PCG ML MODEL',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open PCG ML Case Study', kind: 'project', target: 'ecg-cardiac-ml' },
        { label: 'View GitHub Repo', kind: 'url', target: 'https://github.com/zuraif/ECG_MFCC_Classification' },
      ],
      followUps: ['What accuracy did the heart model get?', 'Why 92.50% instead of 95.5%?'],
      activeProjectSlug: 'ecg-cardiac-ml',
    };
  }

  // PCG ML accuracy / score
  if (/(accuracy|f1|loss|score|92\.5|95\.5|94\.75)/.test(q) && /(heart|pcg|ecg|cardiac|model|classif|ml|mfcc)/.test(q)) {
    return {
      answer: '**92.50% verified stratified test accuracy** (`185 / 200`, `40` clips/class, test loss **`0.2311`**, macro avg F1 **`92.5%`**).\n\n*Why not 94.75%–95.5%?* Those were earlier **non-stratified** report runs; re-testing on a balanced 80/20 stratified holdout removed class-balance skew.\n\nPer-class F1: **N** `98.7%` · **MR** `93.7%` · **MS** `92.7%` · **MVP** `90.0%` · **AS** `87.5%`.',
      sourceLabel: 'DIRECT · PCG ML METRICS',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open PCG ML Case Study', kind: 'project', target: 'ecg-cardiac-ml' }],
      followUps: ['How many parameters does the model have?', 'Is the heart model clinically validated?'],
      activeProjectSlug: 'ecg-cardiac-ml',
    };
  }

  // PCG ML supervisor / team / college
  if (/(supervisor|advisor|guide|professor|prof|teammate|team member|who worked on|final year project)/.test(q)) {
    return {
      answer: 'Zuraif\'s B.E. Final-Year Project (*PCG Heart Sound Classification*) at **AITM, Bhatkal** was supervised by **Prof. Shrishail Bhat**, built with teammates **Ahmed Nujaih, Hussain, and Syed Mohammed Afzan** (Feb 2025 – Jan 2026).',
      sourceLabel: 'DIRECT · PCG ML TEAM',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open PCG ML Case Study', kind: 'project', target: 'ecg-cardiac-ml' }],
      followUps: ['What accuracy did the heart model get?', 'How does the 78-D MFCC pipeline work?'],
      activeProjectSlug: 'ecg-cardiac-ml',
    };
  }

  // MIT reactor monitored states
  if (/(what states|which states|how many channels|channels|variables|signals).*(reactor|observer|mit|monitor)/.test(q) || /\b(tr|tj|ca|cb)\b/.test(q)) {
    return {
      answer: '**4 real-time channels:** **`Tr`**, **`Tj`** (temperatures) and **`Ca`**, **`Cb`** (concentrations) — mapped from live lab sensors via **digital DAQ** into a disturbance-decoupled functional observer.',
      sourceLabel: 'DIRECT · MIT REACTOR',
      confidence: 'high',
      engine: 'local',
      actions: [{ label: 'Open MIT Reactor Case Study', kind: 'project', target: 'mit-reactor-observer' }],
      followUps: ['How long was the MIT Manipal internship?', 'Why use a disturbance-decoupled residual instead of threshold alarms?'],
      activeProjectSlug: 'mit-reactor-observer',
    };
  }

  // View 3D PCB / hardware showcase directly
  if (/(see|view|show|open|inspect|3d).*(pcb|board|enclosure|cad|model)/.test(q) && !/(heart|pcg|ecg|ml|dnn|keras)/.test(q)) {
    return {
      answer: 'Open **LastLink LoRa Mesh** and switch to **`02 / 3D PCB & ENCLOSURE`** for the interactive Three.js Shield v5.0 inspector (`65.0 × 118.0 mm`, 2-layer KiCad 8 board, toggleable modules & CadQuery enclosure).',
      sourceLabel: 'DIRECT · 3D PCB VIEWER',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open LastLink Case Study', kind: 'project', target: 'lastlink-lora-mesh' },
        { label: 'Launch Digital Twin', kind: 'url', target: 'assets/lastlink/lastlink-twin.html' },
      ],
      followUps: ['What size is the LastLink PCB?', 'What microcontroller is in LastLink?'],
      activeProjectSlug: 'lastlink-lora-mesh',
    };
  }

  // Does he know <skill/language>?
  const knowsMatch = q.match(/^(?:does (?:he|zuraif)|do you|have you|has (?:he|zuraif)|can (?:he|zuraif))\b.*?\b(?:know|use|work with|experience in|experience with)\s+(.+)$/);
  if (knowsMatch) {
    const subject = knowsMatch[1].trim();
    const matched = ALL_TOKENS.filter((t) => {
      const lbl = normalize(t.label);
      const abbr = normalize(t.abbr);
      return (
        subject.includes(lbl) ||
        lbl.split(/[\s/(),-]+/).some((p) => p.length >= 2 && new RegExp(`\\b${p.replace(/[.+]/g, '\\$&')}\\b`).test(subject)) ||
        (abbr.length >= 2 && new RegExp(`\\b${abbr.replace(/[.+]/g, '\\$&')}\\b`).test(subject))
      );
    });
    if (matched.length > 0) {
      const slugSet = new Set<string>();
      matched.forEach((t) => t.projectSlugs.forEach((s) => slugSet.add(s)));
      const projs = PROJECTS.filter((p) => slugSet.has(p.slug));
      return {
        answer: `**Yes** — listed under Zuraif's stack (${matched.map((t) => `**${t.label}**`).join(', ')}) and used in:\n\n${projs.map((p) => `- **${p.shortTitle}** (${p.dateLabel}) — ${p.headlineMetric}`).join('\n')}`,
        sourceLabel: 'DIRECT · STACK CHECK',
        confidence: 'high',
        engine: 'local',
        actions: [
          ...matched.slice(0, 2).map((t) => ({ label: `Filter: ${t.label}`, kind: 'stack' as const, target: t.id })),
          ...projs.slice(0, 2).map((p) => ({ label: `Open ${p.shortTitle}`, kind: 'project' as const, target: p.slug })),
        ],
        followUps: projs.slice(0, 2).map((p) => `Tell me about ${p.shortTitle}`),
        activeProjectSlug: projs[0]?.slug,
      };
    }
    return fallbackResponse(
      rawQuery,
      `**Not listed** — **\`${subject}\`** is not explicitly shown in Zuraif's portfolio stack or project docs. Check the Stack tab for all ${ALL_TOKENS.length} documented tools, or ask Zuraif directly.`,
      ['What is Zuraif\'s technical stack?', 'Which projects use MATLAB, Python, or C++?']
    );
  }

  return null;
}

function handleComparison(rawQuery: string): AssistantResponse | null {
  if (!/(compare|vs\.?|versus|difference between|diff\b)/i.test(rawQuery)) {
    return null;
  }
  const mentioned = findMentionedProjects(rawQuery);
  if (mentioned.length < 2) return null;

  const [a, b] = mentioned;
  const curated = (KNOWLEDGE.comparisons ?? []).find(
    (c) =>
      (c.slugA === a.slug && c.slugB === b.slug) ||
      (c.slugA === b.slug && c.slugB === a.slug)
  );

  const table = [
    `| Dimension | ${a.shortTitle} | ${b.shortTitle} |`,
    '| --- | --- | --- |',
    `| Domain | ${a.filterDomain} | ${b.filterDomain} |`,
    `| Timeline | ${a.dateLabel} | ${b.dateLabel} |`,
    `| Headline | ${a.headlineMetric} | ${b.headlineMetric} |`,
    `| Primary Tech | ${a.tags.slice(0, 3).join(', ')} | ${b.tags.slice(0, 3).join(', ')} |`,
    `| Status | ${a.status} | ${b.status} |`,
  ].join('\n');

  const answer = [
    curated?.title ? `**${curated.title}**` : `**${a.shortTitle} vs. ${b.shortTitle}**`,
    curated?.summary ? `\n${curated.summary}\n` : '',
    table,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    answer,
    sourceLabel: curated ? 'CURATED · COMPARISON' : 'LIVE · COMPARISON',
    confidence: 'high',
    engine: 'local',
    actions: [
      { label: `Open ${a.shortTitle}`, kind: 'project', target: a.slug },
      { label: `Open ${b.shortTitle}`, kind: 'project', target: b.slug },
    ],
    followUps: [
      `What trade-offs were made in ${a.shortTitle}?`,
      `What trade-offs were made in ${b.shortTitle}?`,
    ],
    activeProjectSlug: a.slug,
  };
}

function handleProjectFollowUp(rawQuery: string, lastSlug?: string): AssistantResponse | null {
  if (!lastSlug) return null;
  const project = PROJECTS.find((p) => p.slug === lastSlug);
  if (!project) return null;

  const q = normalize(rawQuery);
  const mentionsOther = findMentionedProjects(q).some((p) => p.slug !== lastSlug);
  if (mentionsOther) return null;

  if (/(trade-?off|decision|alternative|why did|architecture choice|chosen)/i.test(q)) {
    if (project.decisions.length === 0) return null;
    const rows = project.decisions.map(
      (d) => `- **${d.decision}** *(instead of: ${d.alternative})* — ${d.outcome}`
    );
    return {
      answer: `**Key design decisions — ${project.shortTitle}**\n\n${rows.join('\n')}`,
      sourceLabel: `PROJECT · ${project.shortTitle.toUpperCase()}`,
      confidence: 'high',
      engine: 'local',
      actions: projectActions(project),
      followUps: [
        `What stack or hardware does ${project.shortTitle} use?`,
        'Compare with another project',
      ],
      activeProjectSlug: project.slug,
    };
  }

  if (/(what stack|which stack|hardware|tech|tools|components|sensor|board|mcu)/i.test(q) && /(it|that|this|project|used|use)/i.test(q)) {
    const cards = project.architectureCards
      .map((c) => `- **${c.title}:** ${c.specs.map((s) => `${s.label} \`${s.value}\``).join(' · ')}`)
      .join('\n');
    const answer = [
      `**Stack & subsystems — ${project.shortTitle}**`,
      '',
      `Tags: ${project.tags.map((t) => `\`${t}\``).join(' ')}`,
      cards ? `\n${cards}` : '',
      project.methodologyNote ? `\n${project.methodologyNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      answer,
      sourceLabel: `PROJECT · ${project.shortTitle.toUpperCase()}`,
      confidence: 'high',
      engine: 'local',
      actions: projectActions(project),
      followUps: [`What trade-offs were made in ${project.shortTitle}?`, 'How can I contact Zuraif?'],
      activeProjectSlug: project.slug,
    };
  }

  return null;
}

function handleSkillQuery(rawQuery: string): AssistantResponse | null {
  const q = normalize(rawQuery);
  const asksProjectsForSkill =
    /(which|what|any|show|list).*(project|build|system|work).*(use|with|in|for|using)/i.test(q) ||
    /(stack|skills|tools|tech stack)/i.test(q);

  if (!asksProjectsForSkill) return null;

  const matchedTokens = ALL_TOKENS.filter((t) => {
    const lbl = normalize(t.label);
    const abbr = normalize(t.abbr);
    const parts = lbl.split(/[\s/(),-]+/).filter((p) => p.length >= 2);
    return (
      q.includes(lbl) ||
      (abbr.length >= 2 && new RegExp(`\\b${abbr.replace(/[.+]/g, '\\$&')}\\b`).test(q)) ||
      parts.some((p) => p.length >= 3 && new RegExp(`\\b${p.replace(/[.+]/g, '\\$&')}\\b`).test(q))
    );
  });

  if (matchedTokens.length === 0) {
    if (/(stack|skills|tools|tech stack)/i.test(q)) {
      const summary = STACK_ROWS.map(
        (r) => `- **${r.domain}:** ${r.tokens.map((t) => t.label).join(', ')}`
      ).join('\n');
      return {
        answer: `**Technical stack across ${STACK_ROWS.length} domains**\n\n${summary}`,
        sourceLabel: 'LIVE · STACK MATRIX',
        confidence: 'high',
        engine: 'local',
        actions: [{ label: 'Open Stack & Education', kind: 'tab', target: 'stack' }],
        followUps: [
          'Which projects demonstrate PCB design, CAD, and embedded C/C++?',
          'How does Zuraif fit an Embedded Firmware or Control Systems role?',
        ],
      };
    }
    return null;
  }

  const slugSet = new Set<string>();
  matchedTokens.forEach((t) => t.projectSlugs.forEach((s) => slugSet.add(s)));
  const matchedProjects = PROJECTS.filter((p) => slugSet.has(p.slug));
  const tokenLabels = matchedTokens.map((t) => `**${t.label}**`).join(', ');

  const lines = matchedProjects.map(
    (p) => `- **${p.shortTitle}** (${p.dateLabel}) — ${p.headlineMetric}`
  );

  return {
    answer: `Matched stack tokens: ${tokenLabels}\n\nProjects using these tools:\n${lines.join('\n')}`,
    sourceLabel: 'LIVE · STACK MATRIX',
    confidence: 'high',
    engine: 'local',
    actions: [
      ...matchedTokens.slice(0, 2).map((t) => ({
        label: `Filter: ${t.label}`,
        kind: 'stack' as const,
        target: t.id,
      })),
      ...matchedProjects.slice(0, 2).map((p) => ({
        label: `Open ${p.shortTitle}`,
        kind: 'project' as const,
        target: p.slug,
      })),
    ],
    followUps: matchedProjects.slice(0, 2).map((p) => `Tell me about ${p.shortTitle}`),
    activeProjectSlug: matchedProjects[0]?.slug,
  };
}

function handleRoleFit(rawQuery: string): AssistantResponse | null {
  const q = normalize(rawQuery);
  const isFitIntent =
    /\b(good fit|fit for|fit an?|strongest fit|hiring|job description|\bjd\b|suitable for|qualified for|recruit)\b/i.test(q) ||
    rawQuery.trim().split(/\s+/).length >= 20;

  if (!isFitIntent) return null;

  const { core, expanded } = extractTokens(q);
  const qTokens = new Set([...core, ...expanded]);
  const ranked = (KNOWLEDGE.roleFits ?? [])
    .map((rf) => {
      const hits = rf.keywords.filter((kw) => q.includes(kw.toLowerCase()) || qTokens.has(stem(kw.toLowerCase())));
      return { rf, hits };
    })
    .filter((x) => x.hits.length > 0)
    .sort((a, b) => b.hits.length - a.hits.length);

  if (ranked.length === 0) return null;
  const best = ranked[0];
  const second = ranked[1];
  const matchedProjects = best.rf.projectSlugs
    .map((slug) => PROJECTS.find((p) => p.slug === slug))
    .filter((p): p is LoadedProject => Boolean(p));

  const projectBullets = matchedProjects
    .map((p) => `- **${p.shortTitle}** — ${p.headlineMetric}`)
    .join('\n');

  const alsoBlock =
    second && second.hits.length >= Math.max(2, best.hits.length - 1)
      ? `\n\n**Also matches:** **${second.rf.role}** (\`${second.rf.matchLevel}\`) — ${second.rf.summary}`
      : '';

  const answer = [
    `**${best.rf.role}** · \`${best.rf.matchLevel}\``,
    '',
    best.rf.summary,
    '',
    `Matched keywords: ${best.hits.slice(0, 8).map((k) => `\`${k}\``).join(' ')}`,
    projectBullets ? `\n**Supporting builds:**\n${projectBullets}` : '',
    best.rf.honestGap ? `\n*Scope note:* ${best.rf.honestGap}` : '',
    alsoBlock,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    answer,
    sourceLabel: 'CURATED · ROLE MATCH',
    confidence: 'high',
    engine: 'local',
    actions: [
      ...matchedProjects.slice(0, 2).map((p) => ({
        label: `Open ${p.shortTitle}`,
        kind: 'project' as const,
        target: p.slug,
      })),
      { label: 'Message Zuraif', kind: 'message', target: 'Embedded / Control Role' },
    ],
    followUps: [
      'Tell me about the DRDO LRDE selection',
      'How can I contact Zuraif?',
    ],
    activeProjectSlug: matchedProjects[0]?.slug,
  };
}

function handleGreeting(rawQuery: string): AssistantResponse | null {
  const clean = normalize(rawQuery);
  if (/^(hi|hello|hey|yo|good (morning|afternoon|evening)|help|start)$/.test(clean)) {
    return {
      answer: KNOWLEDGE.meta.greeting,
      sourceLabel: 'LOCAL ENGINE · READY',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Browse All Projects', kind: 'tab', target: 'projects' },
        { label: 'Message Zuraif', kind: 'message', target: 'General Message' },
      ],
      followUps: KNOWLEDGE.meta.starterQuestions.slice(0, 3),
    };
  }
  return null;
}

function handleProjectList(rawQuery: string): AssistantResponse | null {
  const clean = normalize(rawQuery);
  if (/(all projects|list projects|what projects|show projects|what have you built|every project)/i.test(clean)) {
    const items = PROJECTS.map(
      (p) => `- **${p.shortTitle}** (${p.dateLabel}) — ${p.headlineMetric}`
    ).join('\n');
    return {
      answer: `**All ${PROJECTS.length} documented builds in this portfolio:**\n\n${items}`,
      sourceLabel: 'LIVE · PROJECT LEDGER',
      confidence: 'high',
      engine: 'local',
      actions: [
        { label: 'Open Projects Tab', kind: 'tab', target: 'projects' },
        { label: 'Open LastLink', kind: 'project', target: 'lastlink-lora-mesh' },
      ],
      followUps: [
        'Compare LastLink vs Smart Waste IoT',
        'What did Zuraif build at MIT Manipal?',
      ],
    };
  }
  return null;
}

function findExactCuratedHit(rawQuery: string): AssistantResponse | null {
  const q = normalize(rawQuery);
  if (!q) return null;

  let bestChunk: IndexedChunk | null = null;
  let bestScore = 0;

  for (const chunk of CORPUS) {
    if (!chunk.curatedEntry?.questionVariants) continue;
    for (const variant of chunk.curatedEntry.questionVariants) {
      const nv = normalize(variant);
      if (!nv) continue;
      const isExact = q === nv;
      const isStrongOverlap = nv.length >= 16 && (q.includes(nv) || nv.includes(q));
      if (isExact || isStrongOverlap) {
        const s = (isExact ? 100 : 50) + (chunk.priority ?? 8);
        if (s > bestScore) {
          bestScore = s;
          bestChunk = chunk;
        }
      }
    }
  }

  if (!bestChunk) return null;
  return {
    answer: bestChunk.text,
    sourceLabel: bestChunk.sourceLabel,
    confidence: 'high',
    engine: 'local',
    actions: bestChunk.actions,
    followUps: bestChunk.followUps.slice(0, 3),
    activeProjectSlug: bestChunk.projectSlug,
  };
}

/**
 * Answers a visitor query synchronously using direct-fact extractors, honest
 * unlisted-fact guards, curated `knowledge.json`, live `portfolio.ts` + `project.md`,
 * intent routers, and multi-turn state.
 */
export function answerLocally(query: string, lastProjectSlug?: string): AssistantResponse {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      answer: KNOWLEDGE.meta.greeting,
      sourceLabel: 'LOCAL ENGINE',
      confidence: 'high',
      engine: 'local',
      actions: [],
      followUps: KNOWLEDGE.meta.starterQuestions.slice(0, 3),
    };
  }

  // Ordered specialist pipeline: honest guards & direct facts first!
  const directHit =
    handleGreeting(trimmed) ??
    handleUnlistedFacts(trimmed) ??
    handleComparison(trimmed) ??
    handleProjectFollowUp(trimmed, lastProjectSlug) ??
    handleDirectFacts(trimmed) ??
    findExactCuratedHit(trimmed) ??
    handleRoleFit(trimmed) ??
    handleSkillQuery(trimmed) ??
    handleProjectList(trimmed);

  if (directHit) return directHit;

  // Weighted hybrid retrieval across curated FAQ + projects + experience
  const rawQuery = normalize(trimmed);
  const { core, expanded } = extractTokens(trimmed);

  const ranked = CORPUS.map((chunk) => ({
    chunk,
    score: scoreChunk(chunk, core, expanded, rawQuery),
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = ranked[0];
  if (!top || top.score < 4.5) {
    const suggestions = ranked
      .slice(0, 3)
      .map((r) => `Tell me about ${r.chunk.title.split('—')[0].trim()}`);

    return fallbackResponse(
      trimmed,
      undefined,
      suggestions.length > 0 ? suggestions : KNOWLEDGE.meta.starterQuestions.slice(0, 3)
    );
  }

  // Direct project decision / stack refinement if top match is a project
  if (top.chunk.projectSlug && /(trade-?off|decision|alternative)/i.test(rawQuery)) {
    const refined = handleProjectFollowUp(trimmed, top.chunk.projectSlug);
    if (refined) return refined;
  }

  const extraFollowUps = ranked
    .slice(1, 3)
    .map((r) => `Tell me about ${r.chunk.title.split('—')[0].trim()}`);

  const followUps = Array.from(
    new Set([...(top.chunk.followUps ?? []), ...extraFollowUps])
  ).slice(0, 3);

  return {
    answer: top.chunk.isGenericProject ? prependDirectLead(top.chunk.text, core) : top.chunk.text,
    sourceLabel: top.chunk.sourceLabel,
    confidence: top.score >= 8.5 ? 'high' : 'medium',
    engine: 'local',
    actions: top.chunk.actions,
    followUps,
    activeProjectSlug: top.chunk.projectSlug ?? lastProjectSlug,
  };
}

export function getProfileQuickLinks(): AssistantAction[] {
  return [
    { label: 'Download Resume (PDF)', kind: 'url', target: 'resume.pdf' },
    { label: 'GitHub', kind: 'url', target: PROFILE.github },
    { label: 'LinkedIn', kind: 'url', target: PROFILE.linkedin },
  ];
}
