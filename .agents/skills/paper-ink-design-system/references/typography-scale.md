# Typography Scale & Font Pairing

## 1. Font Families

1. **Display Headline (`--font-display`)** — Used **exclusively** for top-level `<h1>` page titles (hero title, case study title, section index title).
   - Reference aesthetic: **Bitmap / Dot-Matrix Display** (e.g., `Array`, or open-source Google/web equivalents like `Doto`, `Silkscreen`, `Pixelify Sans`, or `Geist Pixel` in weight `400`).
   - Always render with `font-weight: 400` so dot/grid geometry stays razor sharp without synthetic bolding.
2. **Primary UI, Body, Headings & Data (`--font-sans`)** — Used across body copy, `<h2>`/`<h3>` headings, navigation, tables, SVG axis labels, and numbers.
   - Reference aesthetic: **Clean Geometric Neo-Grotesque** (`Saans`, `Geist`, `Inter`, `Plus Jakarta Sans`, `ui-sans-serif`, `system-ui`, `sans-serif`).
   - Do **not** switch to a slabby monospace for numerals; apply `font-variant-numeric: tabular-nums` on the primary geometric sans so dense numbers stay aligned and editorial.

## 2. Exact Typographic Scale

| Role | Size | Weight | Line-Height | Letter-Spacing | Color Token |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Page `<h1>` (Display)** | `34px` (base) → `44px` (`sm`) → `52px` (`lg`) | `400` | `1.02` | `-0.02em` | `rgb(var(--ink))` |
| **Section `<h2>`** | `26px` | `600` | `1.25` | `-0.025em` | `rgb(var(--ink))` |
| **Large KPI Metric** | `28px`–`36px` | `600` | `1.05` | `-0.03em` | `rgb(var(--ink))` |
| **Q&A Navigation Row** | `16px` | `400` / `500` | `1.4` | `-0.01em` | `rgb(var(--ink))` |
| **Sidebar Nav Item** | `14px` | `500` | `20px` | `0` | `rgb(var(--ink))` (or `--paper` when active) |
| **Editorial Lead Copy** | `14px` | `400` | `1.375` (`19.25px`) | `0` | `rgb(var(--g700))` |
| **Micro-Label / Eyebrow / Date** | `12px` | `500` | `1.2` | `0.08em` (uppercase) | `rgb(var(--g700))` or `rgb(var(--g500))` |
| **Dense Grid Tile Title** | `11px` | `600` | `1.2` | `-0.02em` | Inherited or `--pol-*-on` |
| **Dense Grid Tile Metric** | `10px` | `400`–`500` | `1.1` | `0` (`tabular-nums`) | Inherited or `--pol-*-on` |

## 3. Rules of Restraint

- **Max 2 font families** per page (`--font-display` for `<h1>` only, `--font-sans` for everything else).
- Never italicize dot-matrix `<h1>` headlines.
- Uppercase styling is reserved strictly for `11px`–`12px` micro-labels (`WINDOW`, `STACK`, `9 DEC 2026`, `SHARE`, `STATUS`), always paired with `letter-spacing: 0.08em`.
