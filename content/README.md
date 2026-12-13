# How to Update Portfolio Projects & Images

Every project on the site is automatically loaded from `content/projects/<slug>/` at build time via `src/utils/contentLoader.ts`.

## Option A — Drop Files Directly in This Repo (or Upload on GitHub)
1. Open `content/projects/<project-slug>/` (for example `content/projects/lastlink-lora-mesh/`).
2. Drop any `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, or `.svg` images inside that folder.
   - Images appear automatically in the project's showcase gallery (and captions are generated from filenames unless overridden in `captions`).
   - Tip: prefix filenames like `01-enclosure.jpg`, `02-pcb-layout.png` to control ordering and auto-generated captions.
3. Edit `project.md` to update frontmatter metrics/tags or write curated Markdown context underneath `---`.
   - You can also embed a specific image inline inside the Markdown text with `![Enclosure closeup](./01-enclosure.jpg)`.
4. Commit & push to `main` (or upload directly on GitHub via **Add file → Upload files**). GitHub Actions rebuilds and publishes automatically.

### Supported Frontmatter Keys (`project.md`)
- **Scalars:** `order`, `title`, `shortTitle`, `dateLabel`, `category`, `role`, `organization`, `status`, `pinned` (`true`/`false`), `filterDomain` (`CONTROL & ML`, `EMBEDDED & RF`, or `ROBOTICS`), `repoUrl`, `liveUrl`, `headlineMetric`, `summary`, `methodologyNote`
- **Lists:** `tags`, `bullets`
- **Structured Arrays:**
  - `kpis`: list of `{ value, label }`
  - `stages`: list of `{ id, label, type, src, caption, hint }` driving interactive tab switchers (`video`, `pcb3d`, `iframe`, `image`, `gif`)
  - `decisions`: list of `{ decision, alternative, outcome }`
  - `media`: list of `{ type: 'image' | 'gif' | 'video', src, caption }` (optional explicit 16:9 slots)
  - `architectureCards`: list of `{ icon: 'protocol' | 'pcb' | 'enclosure', title, summary, spec1, spec2, spec3 }` (`specN` formatted `"Label | Value"`)
- **Map:** `captions` (`filename.png: "Custom caption"`)

## Add a Brand New Project
Create a new folder `content/projects/my-new-project/` containing `project.md` + any images, then push. It will automatically show up in **Projects**, **Search (`⌘K`)**, and (if `pinned: true`) on **Overview**.

## Option B — Pull From a Separate GitHub Project Repo
To sync images (and optionally `README.md` / `project.md`) from another GitHub repository on every build:
1. Add an entry to `content/github-sources.json`:
   ```json
   [
     {
       "slug": "lastlink-lora-mesh",
       "repo": "zuraif/LASTLINK",
       "branch": "main",
       "syncMarkdown": false,
       "imageFolders": ["", "portfolio", "docs", "images", "assets", "exports"]
     }
   ]
   ```
2. Run `npm run sync` locally (or let `.github/workflows/deploy.yml` run it automatically before `npm run build`).
3. To regenerate the LastLink KiCad Shield v5.0 3D PCB asset (`public/assets/lastlink/carrier.glb`) after updating `exports/lastlink_board.step` in `zuraif/LASTLINK`, run `npm run sync:step`.
4. To auto-rebuild `zuraif.github.io` whenever you push to an external repo, trigger a `repository_dispatch` event with `event_type: "sync-portfolio"`.
