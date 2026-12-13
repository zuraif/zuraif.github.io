/**
 * @fileoverview Syncs external GitHub repository images and optional Markdown into `content/projects/<slug>/`.
 * Configured via `content/github-sources.json`. Respects optional `GITHUB_TOKEN` to avoid API rate limits.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCES_PATH = path.join(ROOT, 'content', 'github-sources.json');
const PROJECTS_DIR = path.join(ROOT, 'content', 'projects');
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;
const FETCH_TIMEOUT_MS = 20000;

async function fetchJson(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'zuraif-portfolio-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) {
    const err = new Error(`GitHub API ${res.status} for ${url}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function fetchText(url) {
  const headers = { 'User-Agent': 'zuraif-portfolio-sync' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Failed text download ${url}: ${res.status}`);
  return res.text();
}

async function downloadFile(url, dest) {
  const headers = { 'User-Agent': 'zuraif-portfolio-sync' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Failed download ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(dest, buf);
}

function extractFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) return null;
  return normalized.slice(0, endIdx + 5);
}

async function listRepoFolder(repo, branch, folder) {
  const clean = folder.replace(/^\/+|\/+$/g, '');
  const apiUrl = clean
    ? `https://api.github.com/repos/${repo}/contents/${clean}?ref=${branch}`
    : `https://api.github.com/repos/${repo}/contents?ref=${branch}`;
  try {
    const items = await fetchJson(apiUrl);
    return Array.isArray(items) ? items : [];
  } catch (err) {
    if (err.status !== 404) {
      console.warn(`[sync] Skipping ${repo}/${clean || '(root)'}: ${err.message}`);
    }
    return [];
  }
}

async function syncSource(entry) {
  if (!entry.slug || !entry.repo) return;
  const branch = entry.branch || 'main';
  const targetDir = path.join(PROJECTS_DIR, entry.slug);
  const projectMdPath = path.join(targetDir, 'project.md');
  await fs.mkdir(targetDir, { recursive: true });

  const foldersToScan = Array.isArray(entry.imageFolders)
    ? entry.imageFolders
    : [entry.folder ?? '', 'portfolio', 'images', 'assets', 'docs'];

  const seenNames = new Set();
  let markdownDownloadUrl = null;
  const mdTargetName = entry.markdownFile || 'README.md';

  for (const folder of foldersToScan) {
    const items = await listRepoFolder(entry.repo, branch, folder);
    for (const item of items) {
      if (item.type !== 'file' || !item.download_url) continue;

      if (!markdownDownloadUrl && item.name.toLowerCase() === mdTargetName.toLowerCase()) {
        markdownDownloadUrl = item.download_url;
      }

      if (IMAGE_EXT.test(item.name) && !seenNames.has(item.name)) {
        seenNames.add(item.name);
        await downloadFile(item.download_url, path.join(targetDir, item.name));
        console.log(`[sync] Downloaded ${entry.slug}/${item.name} from ${entry.repo}`);
      }
    }
  }

  if (entry.syncMarkdown !== false && markdownDownloadUrl) {
    const remoteMd = (await fetchText(markdownDownloadUrl)).replace(/\r\n/g, '\n').trim();
    const hasFrontmatter = remoteMd.startsWith('---\n');

    if (hasFrontmatter) {
      await fs.writeFile(projectMdPath, `${remoteMd}\n`, 'utf8');
    } else {
      // Preserve existing portfolio frontmatter and replace body with external README.md
      let existingFrontmatter = '';
      try {
        const localRaw = await fs.readFile(projectMdPath, 'utf8');
        existingFrontmatter = extractFrontmatter(localRaw) || '';
      } catch {
        existingFrontmatter = '';
      }
      const nextContent = existingFrontmatter
        ? `${existingFrontmatter}\n${remoteMd}\n`
        : `${remoteMd}\n`;
      await fs.writeFile(projectMdPath, nextContent, 'utf8');
    }
    console.log(`[sync] Updated ${entry.slug}/project.md from ${entry.repo}`);
  }
}

async function main() {
  let raw;
  try {
    raw = await fs.readFile(SOURCES_PATH, 'utf8');
  } catch {
    console.log('[sync] No content/github-sources.json found; skipping external sync.');
    return;
  }

  const entries = JSON.parse(raw).filter((e) => e && e.slug && e.repo);
  if (entries.length === 0) {
    console.log('[sync] No external GitHub sources configured; using local content/projects/.');
    return;
  }

  for (const entry of entries) {
    try {
      await syncSource(entry);
    } catch (err) {
      console.warn(`[sync] Warning for ${entry.slug}: ${err.message}`);
    }
  }
}

main();
