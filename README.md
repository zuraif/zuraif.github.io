# Zuraif Ahmed — Engineering Portfolio

Static portfolio web application showcasing control-systems research, embedded RF hardware, KiCad PCB design, and signal-processing ML builds ([zuraif.github.io](https://zuraif.github.io/)).

## Highlights & Capabilities

- **Ink-on-Paper Editorial UI:** Dual light/dark theme tokens in `src/index.css` with zero-flash boot initialization (`index.html`), tabular numerals, hairline borders, and OKLab accent tokens (`--stain-*`, `--water-*`).
- **Interactive Telemetry Hero (`src/components/TelemetryHero.tsx`):** Custom DPR-scaled HTML5 `<canvas>` simulation offering two live modes:
  - `01 OBSERVER` — 2nd-order damped harmonic setpoint disturbance & estimated-state tracker ($\zeta = 0.68$, hover/click impulse physics, `LOCKED` / `TRANSIENT` readout).
  - `02 433MHz MESH` — Multi-hop proximity mesh flood with 44-byte frame accounting and duplicate suppression.
- **LastLink Shield v5.0 3D & Media Stage (`src/components/LastLinkMediaStage.tsx`, `src/components/LastLinkPcb3D.tsx`):**
  - `01 / STORY & DEMO` — 16:9 field video (`public/assets/lastlink/map-story-web.mp4`) with sound toggle.
  - `02 / 3D PCB & ENCLOSURE` — Real-time Three.js inspector rendering KiCad `carrier.glb` (`34` STEP parts from `exports/lastlink_board.step` + `275` extracted `F.Cu`/`B.Cu` trace segments, `36` vias, `156` pads from `src/data/lastlinkPcbData.ts`) alongside toggleable daughterboards (`OLED`, `GPS Patch`, `ESP32-DevKitC`, `Ra-02`, `NEO-6M`, `TP4056`), Onshape enclosure + acrylic lid, explode slider, solder-mask switch, camera presets, and floating module callouts.
  - `03 / LIVE DIGITAL TWIN` — Embedded interactive browser RF digital twin.
- **Git-Driven Project CMS (`content/projects/*/project.md`):** Build-time glob loader (`src/utils/contentLoader.ts`) automatically ingests Markdown case studies, KPIs, architecture decision tables, `architectureCards`, media slots, and co-located project images.
- **Global Command Palette (`⌘K` / `Ctrl+K`):** Instant search and filtering across projects, internships, stack tools, and view actions (`src/components/CommandModal.tsx`).

## Repository Structure

```text
portfolio/
├── .github/workflows/deploy.yml     # GitHub Pages sync + build + deploy workflow
├── content/
│   ├── README.md                    # CMS & frontmatter authoring guide
│   ├── github-sources.json          # External GitHub repo image/markdown sync config
│   └── projects/<slug>/project.md   # Project case study definitions + images
├── public/
│   ├── zuraif.jpg                   # Profile portrait
│   ├── resume.pdf                   # Downloadable CV / Resume
│   └── assets/lastlink/
│       ├── carrier.glb              # Converted KiCad Shield v5.0 STEP board + THT parts
│       ├── map-story-web.mp4        # LastLink 16:9 demo video
│       └── README.txt               # Binary media placement notes
├── scripts/
│   ├── sync-github.mjs              # Pulls assets from repos listed in content/github-sources.json
│   └── convert-lastlink-step.mjs    # Converts lastlink_board.step -> carrier.glb via occt-import-js
└── src/
    ├── App.tsx                      # Hash router (#/, #/projects, #/projects/<slug>, #/stack)
    ├── index.css                    # Design tokens & animations
    ├── data/
    │   ├── portfolio.ts             # Profile, stack matrix tokens, experiences, loaded projects
    │   └── lastlinkPcbData.ts       # Shield v5.0 geometry (65x118 mm), traces, vias, pads
    ├── components/
    │   ├── DashboardHeader.tsx      # Sticky top utility bar + underline tabs
    │   ├── ProfilePanel.tsx         # Sticky left sidebar with avatar, CV CTA, email copy
    │   ├── TelemetryHero.tsx        # Interactive canvas observer / LoRa mesh widget
    │   ├── Views.tsx                # OverviewTab, ProjectsTab, StackTab
    │   ├── ProjectShowcase.tsx      # Full-width project detail page, KPIs, accordion, lightbox
    │   ├── ArchitectureGrid.tsx     # 3-column hardware/protocol subsystem breakdown
    │   ├── LastLinkMediaStage.tsx   # 3-tab showcase (Video / 3D PCB / Live Digital Twin)
    │   ├── LastLinkPcb3D.tsx        # Three.js Shield v5.0 STEP + daughterboard inspector
    │   ├── CardSpark.tsx            # Inline SVG engineering trace glyphs per project
    │   ├── MarkdownBlock.tsx        # Safe inline/block Markdown renderer
    │   └── CommandModal.tsx         # Cmd/Ctrl+K command palette
    └── utils/
        ├── contentLoader.ts         # Frontmatter parser + Vite glob asset loader
        └── theme.ts                 # Polarity toggle & clipboard utilities
```

## Development & Build Commands

Built with React (`^19.1.0`), TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite ^4.1.4`), Three.js (`^0.187.0`), and `lucide-react` (`^0.511.0`).

```bash
# Install dependencies
npm ci

# Start local Vite dev server
npm run dev

# Pull external repo assets configured in content/github-sources.json
npm run sync

# (Optional) Regenerate public/assets/lastlink/carrier.glb from upstream KiCad STEP
npm run sync:step

# Type-check and create production bundle in ./dist
npm run build

# Preview production ./dist locally
npm run preview
```

> **Windows PowerShell note:** If PowerShell script execution policies block `npm`, run `npm.cmd run build` / `npx.cmd tsc --noEmit`.

## Authoring & Updating Projects

1. Edit or add a folder under `content/projects/<slug>/project.md` (see [content/README.md](content/README.md) for every supported frontmatter field).
2. Drop any `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, or `.svg` assets alongside `project.md`.
3. Update `public/resume.pdf` or `public/zuraif.jpg` directly in `public/` when refreshing credentials or headshot media.
4. For `lastlink-lora-mesh`, place large video binaries (`map-story-web.mp4`) and regenerate `carrier.glb` (`npm run sync:step`) inside `public/assets/lastlink/`.

## Deployment

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically runs on:
- Every push to `main`
- Daily schedule (`02:00 UTC`)
- External `repository_dispatch` (`sync-portfolio`)
- Manual `workflow_dispatch`

Each run installs packages (`npm ci`), executes `npm run sync` with `GITHUB_TOKEN`, compiles with `npm run build`, and deploys `./dist` to GitHub Pages.
