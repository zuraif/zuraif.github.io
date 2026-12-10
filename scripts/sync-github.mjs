import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCES_PATH = path.join(ROOT, 'content', 'github-sources.json');
const PROJECTS_DIR = path.join(ROOT, 'content', 'projects');
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;

async function fetchJson(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'zuraif-portfolio-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

async function downloadFile(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed download ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(dest, buf);
}

async function syncSource(entry) {
  if (!entry.slug || !entry.repo) return;
  const branch = entry.branch || 'main';
  const folder = (entry.folder || '').replace(/^\/+|\/+$/g, '');
  const mdName = entry.markdownFile || 'project.md';
  const targetDir = path.join(PROJECTS_DIR, entry.slug);
  await fs.mkdir(targetDir, { recursive: true });

  const apiUrl = `https://api.github.com/repos/${entry.repo}/contents/${folder}?ref=${branch}`;
  const items = await fetchJson(apiUrl);
  if (!Array.isArray(items)) return;

  for (const item of items) {
    if (item.type !== 'file' || !item.download_url) continue;
    if (item.name === mdName) {
      await downloadFile(item.download_url, path.join(targetDir, 'project.md'));
      console.log(`[sync] Updated ${entry.slug}/project.md from ${entry.repo}`);
    } else if (IMAGE_EXT.test(item.name)) {
      await downloadFile(item.download_url, path.join(targetDir, item.name));
      console.log(`[sync] Downloaded ${entry.slug}/${item.name} from ${entry.repo}`);
    }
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
