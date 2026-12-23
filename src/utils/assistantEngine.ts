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
  'does', 'used', 'using', 'use', 'build', 'built', 'make', 'made', 'work', 'worked',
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
  projectSlug?: string;
  curatedEntry?: KnowledgeEntry;
  actions: AssistantAction[];
  followUps: string[];
}

// Build bidirectional synonym map once (token-level + phrase-level)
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

function tokenize(text: string, expandSynonyms = false): string[] {
  const rawTokens = normalize(text)
    .split(/\s+/)
    .filter((t) => t.length > 0 && (t === 'c' || t.length > 1 || /\d/.test(t)));

  const filtered = rawTokens.filter((t) => !STOPWORDS.has(t));
  const base = filtered.length > 0 ? filtered : rawTokens;
  const out = new Set<string>();

  for (const tok of base) {
    out.add(tok);
    out.add(stem(tok));
    if (expandSynonyms) {
      const syns = SYNONYM_MAP.get(tok) ?? SYNONYM_MAP.get(stem(tok));
      if (syns) {
        for (const s of syns) {
          out.add(s);
          out.add(stem(s));
        }
      }
    }
  }
  return Array.from(out);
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

  // 1. Curated entries from content/assistant/knowledge.json (highest editorial quality)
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
      tokens: new Set(tokenize(`${entry.title} ${entry.answer} ${keywordBlob}`)),
      titleTokens: new Set(tokenize(`${entry.title} ${(entry.questionVariants ?? []).join(' ')}`)),
      keywordTokens: new Set(tokenize(keywordBlob)),
      priority: entry.priority ?? 8,
      projectSlug: entry.projectSlugs?.[0],
      curatedEntry: entry,
      actions: actions.slice(0, 4),
      followUps: entry.followUps ?? [],
    });
  }

  // 2. Auto-indexed project chunks (always synced with content/projects/*/project.md)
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
      tokens: new Set(tokenize(`${project.title} ${kw} ${bodyText}`)),
      titleTokens: new Set(tokenize(`${project.title} ${project.shortTitle} ${project.slug}`)),
      keywordTokens: new Set(tokenize(kw)),
      priority: project.pinned ? 7 : 6,
      projectSlug: project.slug,
      actions: projectActions(project),
      followUps: [
        `What trade-offs were made in ${project.shortTitle}?`,
        `What stack or hardware does ${project.shortTitle} use?`,
      ],
    });
  }

  // 3. Auto-indexed experience records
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
      tokens: new Set(tokenize(text)),
      titleTokens: new Set(tokenize(`${exp.role} ${exp.organization}`)),
      keywordTokens: new Set(tokenize(`${exp.role} ${exp.organization} ${exp.mode}`)),
      priority: 7,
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

/** Exposes top relevant context snippets if a remote LLM proxy is enabled later. */
export function retrieveContextChunks(query: string, limit = 4): { source: string; text: string }[] {
  const qTokens = tokenize(query, true);
  if (qTokens.length === 0) return [];
  const scored = CORPUS.map((chunk) => ({ chunk, score: scoreChunk(chunk, qTokens, normalize(query)) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  return scored.map(({ chunk }) => ({
    source: `${chunk.sourceLabel}: ${chunk.title}`,
    text: chunk.text,
  }));
}

function scoreChunk(chunk: IndexedChunk, queryTokens: string[], rawQuery: string): number {
  let score = 0;

  // Exact question variant phrase boost for curated entries
  if (chunk.curatedEntry?.questionVariants) {
    for (const v of chunk.curatedEntry.questionVariants) {
      const nv = normalize(v);
      if (!nv) continue;
      if (rawQuery === nv) score += 28;
      else if (rawQuery.includes(nv) || nv.includes(rawQuery)) score += 14;
    }
  }

  for (const tok of queryTokens) {
    if (chunk.titleTokens.has(tok)) score += 4.2;
    if (chunk.keywordTokens.has(tok)) score += 3.0;
    if (chunk.tokens.has(tok)) score += 1.4;
  }

  // Slight tie-breaker for curated high-priority records
  if (score > 0) {
    score += chunk.priority * 0.25;
  }
  return score;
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
    /(have you|does zuraif|do you).*(use|know|experience|build|worked)/i.test(q) ||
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
          'Which projects use ESP32, MATLAB, or KiCad?',
          'Are you a good fit for embedded firmware roles?',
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
    /(good fit|fit for|role|hire|hiring|job|jd|position|recruit|intern|match|suitable|qualif)/i.test(q) ||
    rawQuery.trim().split(/\s+/).length >= 18;

  if (!isFitIntent) return null;

  const qTokens = new Set(tokenize(q, true));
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
      'What is the DRDO LRDE selection?',
      'Download resume / contact details',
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
  if (/(all projects|list projects|what projects|show projects|flagship|pinned|what have you built)/i.test(clean)) {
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
 * Answers a visitor query synchronously using curated `knowledge.json` entries,
 * live `portfolio.ts` + `project.md` data, intent routers, and multi-turn state.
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

  // Ordered specialist intent handlers (curated exact/near-exact hits beat generic lists)
  const directHit =
    handleGreeting(trimmed) ??
    handleComparison(trimmed) ??
    handleProjectFollowUp(trimmed, lastProjectSlug) ??
    findExactCuratedHit(trimmed) ??
    handleRoleFit(trimmed) ??
    handleSkillQuery(trimmed) ??
    handleProjectList(trimmed);

  if (directHit) return directHit;

  // Weighted hybrid retrieval across curated FAQ + projects + experience
  const rawQuery = normalize(trimmed);
  const queryTokens = tokenize(trimmed, true);

  const ranked = CORPUS.map((chunk) => ({
    chunk,
    score: scoreChunk(chunk, queryTokens, rawQuery),
  }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = ranked[0];
  if (!top || top.score < 3.6) {
    const suggestions = ranked
      .slice(0, 3)
      .map((r) => r.chunk.title)
      .map((t) => `Tell me about ${t}`);

    return {
      answer: KNOWLEDGE.meta.fallbackMessage,
      sourceLabel: 'UNANSWERED · HANDOFF',
      confidence: 'fallback',
      engine: 'local',
      actions: [
        { label: 'Send Question to Zuraif', kind: 'message', target: trimmed },
        { label: 'Browse All Projects', kind: 'tab', target: 'projects' },
      ],
      followUps:
        suggestions.length > 0
          ? suggestions
          : KNOWLEDGE.meta.starterQuestions.slice(0, 3),
      handoffQuery: trimmed,
    };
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
    answer: top.chunk.text,
    sourceLabel: top.chunk.sourceLabel,
    confidence: top.score >= 7.5 ? 'high' : 'medium',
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
