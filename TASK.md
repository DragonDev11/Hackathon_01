# Frontend Design & Theme Specification — MassarAI (Sharp Ledger + Dark Mode Support)

You are updating the ReactJS (`frontend/`) application for **Noqta** (Yes, rename the project to Noqta), a Moroccan student management and grading web application. Apply the exact visual system shown in the attached light reference (`image_light.jpg`) with **zero rounded corners**, **zero glowing effects**, and **a strict 4-color cohesive palette**.

## 1. Non-Negotiable Visual Rules
- **Sharp geometry (`border-radius: 0px`) everywhere:** No rounded cards, no pill buttons, no rounded inputs, no rounded checkboxes, no rounded avatars, no rounded badges.
- **No glow or elevation:** No `box-shadow` glows, no neon text-shadows, no blurred/translucent glass overlays, no pastel/tinted background fills on KPI cards or status cells. Structure comes strictly from `1px` hairline borders and surface contrast.
- **Strict 4-color palette (both modes must map cleanly to these 4 roles):**
  1. **Base Surface** (canvas & cards)
  2. **Secondary Surface** (sidebar, headers, subtle zebra/rail bands)
  3. **Primary Ink & Border** (text, hairlines, primary dark/light buttons)
  4. **Accent (Teal/Emerald)** (active navigation indicator, computed totals `ET` / `TOTAL`, key telemetry highlights, primary CTA in dark mode)
- **Scope guard:** Do **NOT** modify anything inside `Ressources/` or break backend/API contracts.

## 2. Design Tokens (CSS Variables)

### Light Mode (Default — Reference `image_c37d4a.jpg`)
- `--bg-canvas`: `#F4F6F7` (Base Surface)
- `--bg-surface`: `#FFFFFF` (Secondary/Card Surface)
- `--bg-rail`: `#F8F9FA` (Sidebar & subtle header strip)
- `--ink-primary`: `#111827` (Primary Ink & solid CTA fill)
- `--ink-muted`: `#4B5563` (Secondary labels, Massar IDs, metadata)
- `--border-hairline`: `#1F2937` / `#CBD5E1` (crisp `1px` structural gridlines; `#111827` for active left nav bar and focused frames)
- `--accent`: `#0D9488` (4th color — computed `ET`/`TOTAL` figures, active status dot, subtle emphasis)

## 3. Shell & Layout Architecture
- **Fixed Left Sidebar (`~220px`, `border-right: 1px solid`):**
  - Top brand lockup: sharp geometric square/crosshair emblem (`1px` stroke), **MassarAI** wordmark, `2026/2027 ACADEMIC YEAR` micro-label.
  - `WORKSPACE` section header (`10px–11px`, uppercase, tracked).
  - Flat navigation items (`Dashboard`, `Gradebook`, `Semesters Settings`, `Import / Export`, `AI Chat`) with outline icons; active item uses a crisp left accent bar (`3px` solid) and bold text—no pill fill.
  - Bottom account box (`border: 1px solid`): `MR` square monogram, `Mohamed Reda Hmichi`, `Physics & Chemistry`, and a square bordered sign-out icon button.
- **Top Header Bar (`border-bottom: 1px solid`):**
  - Left: `Interactive Gradebook` title + two sharp bordered dropdowns (`3APIC-1 (36)` with accent status dot, `S1 (71%)` with calendar/grid icon).
  - Right: sharp bordered action buttons (`Columns`, `Export .xlsx`, `+ Add Student`).

## 4. Gradebook Workspace Components
- **Inline Telemetry Strip (`border: 1px solid`, single horizontal row):**
  - Pipe/divider-separated metrics: `Class Avg: 7.92 / 20`, `Pass Rate: 5.56%`, `36 Active Students`, `Exams: 3 (50%)`, `Activities: 4 (50%)`, `At-Risk: 34`.
- **Filter & Search Row:**
  - Left: sharp `1px`-bordered search input (`Search student or Massar ID...`) + square `Show archived` checkbox.
  - Right: segmented sharp toggle group (`ALL (36)`, `AT-RISK (34)`, `≥ 14 (1)`) with `1px` borders and inverted active state.
- **Spreadsheet Ledger Table (`border-collapse: collapse`, `1px` gridlines on all sides):**
  - Grouped top headers (`EXAM 1 (79%)`, `EXAM 2 (16%)`, `EXAM 3 (5%)`, `INTEGRATED ACTIVITIES (50%)`) with bottom accent rule on active groups.
  - Sub-headers: `Official /20`, `WA3 /20`, `Integrated /20`, `ET`, `Participation /5`, `Behavior /5`, `Absence /5`, `Notebook /5`, `TOTAL /20`.
  - **Sticky `STUDENT` column:** RTL Arabic student name on line 1; LTR Massar ID + seat index (`E146062070 · #1`) in muted smaller text on line 2.
  - **Cells & Typography:** Enforce `font-variant-numeric: tabular-nums` on all scores and totals. Keep numeric inputs clean/unboxed at rest (with subtle stepper affordance only on hover/focus), render absences as plain `ABS` text (no double badge), and color `ET` / `TOTAL` values in `--accent`.

## 5. Implementation Deliverables
1. Create a centralized theme stylesheet/token file (`src/styles/tokens.css` or Tailwind v4 `@theme` + CSS vars) implementing light mode with `radius: 0` and zero glow utilities.
2. Refactor the shell, top bar, buttons, filter strip, and `Gradebook` table to match the layout and density above.
3. Add a theme toggle control (e.g., in the sidebar footer or header) persisted in `localStorage` and keep Arabic RTL + Latin LTR alignment intact.
4. Run `npm run build` and verify there are no visual regressions or TypeScript/lint errors.
