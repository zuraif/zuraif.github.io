import type { CaseStudyDecision, ProjectDomain, ProjectEntry } from '../data/portfolio';

export interface ProjectImage {
  src: string;
  filename: string;
  caption: string;
}

export interface ProjectMedia {
  type: 'image' | 'gif' | 'video';
  src: string;
  caption?: string;
}

export interface ArchitectureCard {
  icon: 'protocol' | 'pcb' | 'enclosure';
  title: string;
  summary: string;
  specs: { label: string; value: string }[];
}

export type StageType = 'video' | 'pcb3d' | 'iframe' | 'image' | 'gif';

export interface ProjectStage {
  id: string;
  label: string;
  type: StageType;
  src?: string;
  caption?: string;
  hint?: string;
}

export interface StoryMediaSlide {
  label: string;
  src: string;
  caption?: string;
  title?: string;
  summary?: string;
  points?: string[];
}

export interface StoryStep {
  step: string;
  title: string;
  summary: string;
  points?: string[];
  image?: string;
  caption?: string;
  slides?: StoryMediaSlide[];
}

export interface LoadedProject extends ProjectEntry {
  order: number;
  repoUrl?: string;
  liveUrl?: string;
  media: ProjectMedia[];
  stages: ProjectStage[];
  storySteps: StoryStep[];
  architectureCards: ArchitectureCard[];
  bodyMarkdown: string;
  images: ProjectImage[];
}

const markdownFiles = import.meta.glob('/content/projects/*/project.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const imageFiles = import.meta.glob(
  '/content/projects/*/*.{png,jpg,jpeg,webp,gif,svg,PNG,JPG,JPEG,WEBP,GIF,SVG}',
  {
    import: 'default',
    eager: true,
  }
) as Record<string, string>;

function formatCaption(filename: string, customCaptions?: Record<string, string>): string {
  if (customCaptions && customCaptions[filename]) {
    return customCaptions[filename];
  }
  const stem = filename
    .replace(/\.[^.]+$/, '')
    .replace(/^\d+[-_\s]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!stem) return filename;
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

function stripQuotes(val: string): string {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

const OBJECT_ARRAY_KEYS = new Set(['kpis', 'decisions', 'media', 'stages', 'storySteps', 'architectureCards']);

/**
 * Lightweight, browser-safe frontmatter parser tailored for project.md files.
 * Supports scalars, string lists, kpis ({value, label}), decisions ({decision, alternative, outcome}),
 * media ({type, src, caption}), stages ({id, label, type, src, caption, hint}), architectureCards, and captions maps.
 */
function parseProjectMarkdown(raw: string): {
  meta: Record<string, unknown>;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized.trim() };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized.trim() };
  }

  const yamlBlock = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trim();
  const lines = yamlBlock.split('\n');

  const meta: Record<string, unknown> = {};
  let currentKey: string | null = null;
  let currentArray: unknown[] | null = null;
  let currentMap: Record<string, string> | null = null;
  let currentObj: Record<string, string> | null = null;

  const flushPending = () => {
    if (currentObj && currentArray) {
      currentArray.push(currentObj);
      currentObj = null;
    }
    if (currentKey && currentArray) {
      meta[currentKey] = currentArray;
      currentArray = null;
    }
    if (currentKey && currentMap) {
      meta[currentKey] = currentMap;
      currentMap = null;
    }
  };

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    // Top-level key
    const topMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (topMatch) {
      flushPending();
      const key = topMatch[1];
      const rest = topMatch[2].trim();
      currentKey = key;

      if (rest === '') {
        // Expect nested list or map on following lines
        continue;
      } else if (rest.startsWith('[') && rest.endsWith(']')) {
        const inner = rest.slice(1, -1).trim();
        meta[key] = inner
          ? inner.split(',').map((item) => stripQuotes(item))
          : [];
        currentKey = null;
      } else if (rest === 'true' || rest === 'false') {
        meta[key] = rest === 'true';
        currentKey = null;
      } else if (/^\d+$/.test(rest)) {
        meta[key] = Number(rest);
        currentKey = null;
      } else {
        meta[key] = stripQuotes(rest);
        currentKey = null;
      }
      continue;
    }

    // List item under currentKey
    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentKey) {
      if (!currentArray) currentArray = [];
      if (currentObj) {
        currentArray.push(currentObj);
        currentObj = null;
      }
      const itemContent = listMatch[1].trim();
      const objFirstProp = OBJECT_ARRAY_KEYS.has(currentKey)
        ? itemContent.match(/^([A-Za-z0-9_]+):\s*(.*)$/)
        : null;
      if (objFirstProp) {
        currentObj = { [objFirstProp[1]]: stripQuotes(objFirstProp[2]) };
      } else {
        currentArray.push(stripQuotes(itemContent));
      }
      continue;
    }

    // Indented property for current object in list OR map entry
    const propMatch = line.match(/^\s+([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (propMatch && currentKey) {
      const k = propMatch[1];
      const v = stripQuotes(propMatch[2]);
      if (currentObj) {
        currentObj[k] = v;
      } else {
        if (!currentMap) currentMap = {};
        currentMap[k] = v;
      }
    }
  }

  flushPending();
  return { meta, body };
}

/**
 * Loads all project markdown definitions and colocated image assets via Vite build-time glob imports,
 * sorting projects by ascending `order` frontmatter priority.
 */
export function loadProjectsFromContent(): LoadedProject[] {
  // Group bundled images by project slug
  const imagesBySlug: Record<string, { filename: string; src: string }[]> = {};
  for (const [path, src] of Object.entries(imageFiles)) {
    const parts = path.split('/');
    // /content/projects/<slug>/<filename>
    const slug = parts[3];
    const filename = parts[4];
    if (!slug || !filename) continue;
    if (!imagesBySlug[slug]) imagesBySlug[slug] = [];
    imagesBySlug[slug].push({ filename, src });
  }

  const loaded: LoadedProject[] = [];

  for (const [path, raw] of Object.entries(markdownFiles)) {
    const parts = path.split('/');
    const slug = parts[3];
    if (!slug) continue;

    const { meta, body } = parseProjectMarkdown(raw);
    const captions = (meta.captions as Record<string, string> | undefined) ?? undefined;
    const rawImgs = (imagesBySlug[slug] ?? []).sort((a, b) =>
      a.filename.localeCompare(b.filename, undefined, { numeric: true })
    );

    const images: ProjectImage[] = rawImgs.map((img) => ({
      src: img.src,
      filename: img.filename,
      caption: formatCaption(img.filename, captions),
    }));

    const filterDomain = (meta.filterDomain as ProjectDomain) || 'EMBEDDED & RF';

    const rawMedia = Array.isArray(meta.media)
      ? (meta.media as Record<string, string>[])
      : [];
    const media: ProjectMedia[] = rawMedia
      .filter((m) => m && m.src)
      .map((m) => {
        const cleanRef = m.src.replace(/^\.\//, '');
        const localImg = rawImgs.find((img) => img.filename === cleanRef);
        const typeVal = (m.type || '').toLowerCase();
        const type: ProjectMedia['type'] =
          typeVal === 'video' ? 'video' : typeVal === 'gif' ? 'gif' : 'image';
        return {
          type,
          src: localImg ? localImg.src : m.src,
          caption: m.caption || undefined,
        };
      });

    const rawCards = Array.isArray(meta.architectureCards)
      ? (meta.architectureCards as Record<string, string>[])
      : [];
    const architectureCards: ArchitectureCard[] = rawCards
      .filter((c) => c && c.title)
      .map((c) => {
        const iconVal = (c.icon || '').toLowerCase();
        const icon: ArchitectureCard['icon'] =
          iconVal === 'pcb' ? 'pcb' : iconVal === 'enclosure' ? 'enclosure' : 'protocol';
        const specs = [c.spec1, c.spec2, c.spec3]
          .filter(Boolean)
          .map((row) => {
            const [label, ...rest] = row.split('|');
            return {
              label: (label || '').trim(),
              value: rest.join('|').trim(),
            };
          });
        const label = c.title;
        return {
          icon,
          title: label,
          summary: c.summary || '',
          specs,
        };
      });

    const resolveAssetSrc = (rawSrc: string): string => {
      const cleanRef = rawSrc.replace(/^\.\//, '');
      const localImg = rawImgs.find((img) => img.filename === cleanRef);
      return localImg ? localImg.src : rawSrc;
    };

    const normalizeStageType = (rawType?: string): StageType => {
      const t = (rawType || '').toLowerCase();
      if (t === 'video') return 'video';
      if (t === 'pcb3d' || t === '3d' || t === 'pcb') return 'pcb3d';
      if (t === 'iframe' || t === 'embed' || t === 'twin') return 'iframe';
      if (t === 'gif') return 'gif';
      return 'image';
    };

    const rawStages = Array.isArray(meta.stages)
      ? (meta.stages as Record<string, string>[])
      : [];

    let stages: ProjectStage[];
    if (rawStages.length > 0) {
      stages = rawStages
        .filter((s) => s && (s.label || s.src || s.type))
        .map((s, i) => {
          const num = String(i + 1).padStart(2, '0');
          const stageType = normalizeStageType(s.type);
          const fallbackLabel = `${num} / ${(s.caption || stageType).toUpperCase()}`;
          return {
            id: s.id || `stage-${i + 1}`,
            label: s.label || fallbackLabel,
            type: stageType,
            src: s.src ? resolveAssetSrc(s.src) : undefined,
            caption: s.caption || undefined,
            hint: s.hint || undefined,
          };
        });
    } else if (media.length > 0) {
      stages = media.map((m, i) => {
        const num = String(i + 1).padStart(2, '0');
        return {
          id: `media-${i + 1}`,
          label: `${num} / ${(m.caption || m.type).toUpperCase()}`,
          type: m.type,
          src: m.src,
          caption: m.caption,
        };
      });
    } else if (images.length > 0) {
      stages = images.map((img, i) => {
        const num = String(i + 1).padStart(2, '0');
        return {
          id: `img-${i + 1}`,
          label: `${num} / ${img.caption.toUpperCase()}`,
          type: img.filename.toLowerCase().endsWith('.gif') ? 'gif' : 'image',
          src: img.src,
          caption: img.caption,
        };
      });
    } else {
      stages = [];
    }

    const rawStory = Array.isArray(meta.storySteps)
      ? (meta.storySteps as Record<string, string>[])
      : [];
    const storySteps: StoryStep[] = rawStory
      .filter((s) => s && s.title && s.summary)
      .map((s, i) => {
        const slides: StoryMediaSlide[] = [];
        for (let k = 1; k <= 4; k++) {
          const rawSlide = s[`slide${k}`];
          if (!rawSlide) continue;
          const [label, src, caption, sTitle, sSummary, ...sPoints] = rawSlide
            .split('|')
            .map((part) => part.trim());
          if (label && src) {
            slides.push({
              label,
              src: resolveAssetSrc(src),
              caption: caption || label,
              title: sTitle || undefined,
              summary: sSummary || undefined,
              points: sPoints.filter(Boolean),
            });
          }
        }
        return {
          step: s.step || `${String(i + 1).padStart(2, '0')}`,
          title: s.title,
          summary: s.summary,
          points: [s.point1, s.point2, s.point3].filter((p): p is string => Boolean(p && p.trim())),
          image: s.image ? resolveAssetSrc(s.image) : undefined,
          caption: s.caption || undefined,
          slides: slides.length > 0 ? slides : undefined,
        };
      });

    loaded.push({
      slug,
      order: typeof meta.order === 'number' ? meta.order : 99,
      repoUrl: meta.repoUrl ? String(meta.repoUrl) : undefined,
      liveUrl: meta.liveUrl ? String(meta.liveUrl) : undefined,
      title: String(meta.title ?? slug),
      shortTitle: String(meta.shortTitle ?? meta.title ?? slug),
      dateLabel: String(meta.dateLabel ?? ''),
      category: String(meta.category ?? ''),
      role: String(meta.role ?? ''),
      organization: String(meta.organization ?? ''),
      status: String(meta.status ?? ''),
      pinned: Boolean(meta.pinned),
      headlineMetric: String(meta.headlineMetric ?? ''),
      summary: String(meta.summary ?? ''),
      methodologyNote: String(meta.methodologyNote ?? ''),
      tags: Array.isArray(meta.tags)
        ? meta.tags.filter((t): t is string => typeof t === 'string')
        : [],
      filterDomain: filterDomain === 'ALL' ? 'EMBEDDED & RF' : filterDomain,
      kpis: Array.isArray(meta.kpis)
        ? (meta.kpis as { value: string; label: string }[])
        : [],
      bullets: Array.isArray(meta.bullets)
        ? meta.bullets.filter((b): b is string => typeof b === 'string')
        : [],
      decisions: Array.isArray(meta.decisions)
        ? (meta.decisions as CaseStudyDecision[])
        : [],
      media,
      stages,
      storySteps,
      architectureCards,
      bodyMarkdown: body,
      images,
    });
  }

  return loaded.sort((a, b) => a.order - b.order);
}
