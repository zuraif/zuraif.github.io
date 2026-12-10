# How to Update Portfolio Projects & Images

Every project on the site is automatically loaded from `content/projects/<slug>/`.

## Option A — Drop Files Directly in This Repo (or Upload on GitHub)
1. Open `content/projects/<project-slug>/` (for example `content/projects/lastlink-lora-mesh/`).
2. Drop any `.png`, `.jpg`, `.jpeg`, `.webp`, or `.gif` images inside that folder.
   - Images appear automatically in the project's **Artifacts & Hardware Gallery** (and the first image previews on the card).
   - Tip: prefix filenames like `01-enclosure.jpg`, `02-pcb-layout.png` to control ordering and auto-generated captions.
3. Edit `project.md` to update frontmatter metrics/tags or write curated Markdown context underneath `---`.
   - You can also embed a specific image inline inside the Markdown text with `![Enclosure closeup](./01-enclosure.jpg)`.
4. Commit & push to `main` (or upload directly on `github.com/zuraif/zuraif.github.io` via **Add file → Upload files**). GitHub Actions rebuilds and publishes automatically.

## Add a Brand New Project
Create a new folder `content/projects/my-new-project/` containing `project.md` + any images, then push. It will automatically show up in **Projects**, **Search (`⌘K`)**, and (if `pinned: true`) on **Overview**.

## Option B — Pull From a Separate GitHub Project Repo
If you want a separate repo (like `zuraif/LastLink`) to sync its `portfolio/` folder into this site automatically on every build:
1. Add an entry to `content/github-sources.json`:
   ```json
   [
     {
       "slug": "lastlink-lora-mesh",
       "repo": "zuraif/LastLink",
       "branch": "main",
       "folder": "portfolio",
       "markdownFile": "project.md"
     }
   ]
   ```
2. Run `npm run sync` locally (or let GitHub Actions run it automatically before building).
3. To auto-rebuild `zuraif.github.io` whenever you push to that external repo, enable GitHub's `workflow_dispatch` or trigger `deploy.yml` from your project repo.
