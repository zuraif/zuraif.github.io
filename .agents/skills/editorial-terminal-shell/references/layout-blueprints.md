# Layout Blueprints & Responsive Rules

## 1. Breakpoints & Grid Rhythm

| Viewport | Sidebar (`<aside>`) | Overview Grid | Masonry Split | Ledger Grid | Horizontal Padding |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `< 768px` (Mobile) | Slide-over `0px` drawer via header toggle | `grid-cols-1 gap-y-12` | `grid-cols-1`, `columns-1` / `columns-2` | `grid-cols-1` | `24px` (`px-6`) |
| `768px–1359px` (Tablet / Narrow Laptop) | `232px` sticky (collapsible) | `grid-cols-1 gap-y-16` (prevents cramped columns) | `grid-cols-1` or `2fr:1fr` at `lg` (`columns-2`/`columns-3`) | `grid-cols-1` or `2` | `40px` (`md:px-10`) |
| `>= 1360px` (Desktop Terminal) | `232px` sticky (collapsible) | `grid-cols-3 gap-x-14` (`56px`) | `grid-cols-[2fr_1fr] gap-8` (`columns-4` / `columns-2`) | `grid-cols-3 gap-x-14` | `40px` (`md:px-10`) |

## 2. Wireframe Blueprint (Desktop `1440×900`)

```text
+------------------+---------------------------------------------------------------+
| [MARK]  Brand    | [ Search...                              ⌘K ]  (◐)  STATUS  |
|                  +---------------------------------------------------------------+
| ■ Home (active)  |                                                               |
|   Fit Scout      |  [DOT-MATRIX H1: Systems, interfaces, shipped.]               |
|   Projects Map   |  [=============== 14px WATER CANVAS STRIP =================]  |
| ▸ Work           |                                                               |
| ▸ Writing        |  [COL 1: Stack Matrix]   [COL 2: Ship Cadence] [COL 3: Domains] |
| ▸ Lab            |  Row 1  (o)(o)(o)(o)     Headline KPI + Month    | Vermilion Bar  |
|                  |  Row 2  (o)(o)(o)        [25-bar SVG + hatched]  | Azure Bar      |
|                  |  ---                     Q&A link row ->         | Teal Bar       |
|                  |  Q&A link row ->         Q&A link row ->         | "and N more ->"|
|                  |                                                               |
|                  |  == THE ENGINEERING STACK / PROJECT MAP ===================== |
|                  |  WINDOW [1Y|3Y|ALL]   [-20 ===|=== +20]              SHARE   |
| +--------------+ |  [ 2fr: 4-col CSS Masonry ]        [ 1fr: 2-col CSS Masonry ] |
| |==== water ===| |  [Card][Card][Card][Card]          [Card][Card]               |
| | AVAILABILITY | |                                                               |
| | Q1 2027 Open | |  == LATEST SHIPPED WORK ============================ All |  |
| +--------------+ |  [Rule] Item 1     [Rule] Item 2     [Rule] Item 3            |
| Resume · GitHub  |  [Rule] Item 4     [Rule] Item 5     [Rule] Item 6            |
+------------------+---------------------------------------------------------------+
```

## 3. Case Study Header Blueprint (`/projects/[slug]`)

```text
  ( 64px Circle )   [DOT-MATRIX H1: Project Name]
   White-backed     [0px TAG: ROLE] [0px TAG: YEAR] [0px TAG: STACK] [LIVE ->]

  ------------------------------------------------------------------------------
  KPI 1 (32px)          KPI 2 (32px)          KPI 3 (32px)          KPI 4 (32px)
  MICRO-LABEL           MICRO-LABEL           MICRO-LABEL           MICRO-LABEL
  ------------------------------------------------------------------------------
```

## 4. Strict Spacing Constants

- Top header height: `52px`
- Sidebar width: `232px`
- Hero top padding: `40px` mobile, `56px` desktop (`pt-10 md:pt-14`)
- Hero H1 to water strip gap: `28px` (`mt-7`)
- Water strip to 3-column grid gap: `36px` (`mt-9`)
- Major section vertical rhythm: `80px` (`mt-20`)
- 3-column horizontal gap: `56px` (`gap-x-14`)
- Masonry card gap: `10px` (`column-gap: 10px; margin-bottom: 10px`)
- Q&A row vertical padding: `9px 0` with `1px solid rgb(var(--g200))` dividers
