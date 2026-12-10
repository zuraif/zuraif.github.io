---
name: repo-portfolio-curator
description: >-
  Use this skill whenever the user asks to sync, curate, or update a portfolio
  project from an external GitHub repository or local project folder (e.g.,
  zuraif/LASTLINK). Reads the full repository structure (README, docs/, firmware,
  hardware/CAD specs, and images) rather than blindly copying raw README text,
  and synthesizes concise, recruiter-ready Ink-on-Paper project data into
  content/projects/<slug>/project.md.
---

# Repo-to-Portfolio Curator Agent

When syncing an engineering project from GitHub or a local folder into this portfolio:

1. **Inspect the Full Repository Tree First**
   - Fetch or list every file in the repository (`git/trees/<branch>?recursive=1` for GitHub, or workspace search for local folders).
   - Never rely solely on `README.md`—engineering repos frequently store critical hardware, CAD, mechanical, and protocol specs in `docs/`, `hardware/`, `firmware/`, or `exports/`.

2. **Pull Visual Artifacts**
   - Download or copy any `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, or `.svg` assets into `content/projects/<slug>/` (excluding generic shields.io badge SVGs).
   - Name files cleanly with numeric prefixes (`01-pcb.png`, `02-enclosure.jpg`) when ordering matters.

3. **Distill Curated Context (Zero Raw-README Clutter)**
   - Strip `PASTE_...` placeholders, install boilerplate (`npm install`, `pio run`), and badge walls.
   - Update `content/projects/<slug>/project.md`:
     - Keep/update factual `kpis` (max 4), `tags`, `repoUrl`, `liveUrl`, `bullets`, and `decisions` (`Chosen Approach`, `Alternative Rejected`, `Outcome`).
     - Summarize deep subsystem specs (e.g., PCB dimensions, RF link budgets, protocol frame size, tolerances) in the Markdown body below `---`.

4. **Verify & Rebuild**
   - Run `npm.cmd run build` (`tsc -b && vite build`) to confirm `import.meta.glob` bundles the updated `project.md` and images with `0` errors.
