# FE01-01 — P01 Landing Implementation Report

- **Task ID:** `FE01-01` (`P01 — Landing`)
- **Branch:** `feature/fe01-01-public`
- **Role / Owner:** `FE-01`
- **Date:** `2026-12-05`

---

## 1. Scope

Implemented **only P01 Landing** (`/`):

- Built dedicated [LandingPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/public/LandingPage.tsx) connected to `ROUTES.HOME` (`/`) inside [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx).
- Reused shared FE01-00 `PublicLayout`, design tokens, typography (`Inter`), `Card` (`CardHeader`, `CardTitle`, `CardContent`), `Button`, `MotionConfig`, and `ROUTES` without creating duplicate layouts or components.
- Updated [PublicLayout.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/layouts/PublicLayout.tsx) footer navigation so `CareerPath`, `Jelajahi Karier`, `Daftar Profesi`, `Masuk`, and the required non-recruitment statement match the Figma P01 reference cleanly.
- Removed the placeholder `LandingFoundationPage` from [FoundationPages.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/shared/FoundationPages.tsx) and removed selective Lenis usage from P01.
- Did **not** implement `P02`–`P07`, User pages, Admin pages, matching/scoring logic, or touch `backend/`.

---

## 2. Files Changed

| File | Change |
|---|---|
| [LandingPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/public/LandingPage.tsx) | New P01 Landing page component implementing Hero, Section 1 (`Tiga cara menjelajah`), Section 2 (`Dua fitur utama`), and Section 3 (`Cara kerja`). |
| [PublicLayout.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/layouts/PublicLayout.tsx) | Updated footer navigation to include `CareerPath` link, semantic `<nav aria-label="Navigasi footer">`, and `Masuk` (`/masuk`) / account link alongside `Jelajahi Karier` and `Daftar Profesi`. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Replaced `LandingFoundationPage` with `LandingPage` on `ROUTES.HOME` (`/`). |
| [FoundationPages.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/shared/FoundationPages.tsx) | Removed temporary `LandingFoundationPage` shell and unused `Landing` imports. |
| [landing-page.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/landing-page.test.tsx) | Added unit/component tests verifying P01 copy, CTA/navigation targets, 4 steps, footer, and absence of forbidden recruitment words in main content. |
| [FE01-01-P01_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-01-P01_REPORT.md) | This task report. |

---

## 3. Design Mapping (Figma P01 Reference)

- **Header (`PublicLayout`):** Horizontal editorial bar with `CareerPath` brand, `Jelajahi Karier` (`/jelajahi`), `Daftar Profesi` (`/profesi`), `Masuk` (`/masuk`), and `Daftar` (`/daftar`), collapsing to mobile drawer below `768px`.
- **Hero:**
  - Eyebrow: `PLATFORM EKSPLORASI DAN PENGEMBANGAN KARIER` (`text-xs font-semibold uppercase tracking-wider text-teal-strong`).
  - Heading (`<h1>`): `Kenali profesi yang cocok untukmu, lalu tahu langkah berikutnya.` (`36px` bold desktop/tablet, `30px` mobile, Navy `#18324B`).
  - Supporting text: `CareerPath membantu kamu menjelajahi profesi lintas bidang, memahami skill dan pendidikan yang dibutuhkan, dan menyusun langkah belajar yang jelas.`
  - Single primary solid CTA (`#0B7476`): `Jelajahi Profesi` -> `/profesi`, accompanied by `Tanpa perlu masuk untuk mulai menjelajah.`
- **Section 1 — `Tiga cara menjelajah`:** Three interactive `Card` blocks (`Telusuri per bidang` -> `Telusuri bidang →`, `Cari nama profesi` -> `Buka daftar profesi →`, `Mulai dari preferensi` -> `Masuk untuk memulai →`) without extra badges, illustrations, or gradients.
- **Section 2 — `Dua fitur utama`:** Two editorial `Card` blocks (`Kamu Mau Jadi Apa?` and `Kamu Bisa Jadi Apa?`) with matching descriptions and footer note `Analisis personal membutuhkan akun.`, with zero client-side matching/scoring calculations.
- **Section 3 — `Cara kerja`:** Semantic `<ol>` showing 4 numbered sequential steps (`1`–`4`).
- **Footer (`PublicLayout`):** `CareerPath`, `Jelajahi Karier`, `Daftar Profesi`, `Masuk` (plus dev-only `/_design`), and statement `CareerPath bukan portal lowongan kerja. Informasi di sini adalah panduan eksplorasi dan pengembangan karier.`

---

## 4. Verification

### Automated Checks (Executed After Final Code Edit)

| Check | Command | Outcome |
|---|---|---|
| Lint | `npm --prefix frontend run lint` | **PASS** — `oxlint`: 0 warnings, 0 errors across 78 files |
| Typecheck | `npm --prefix frontend run typecheck` | **PASS** — `tsc -b --noEmit` exit code 0 |
| Tests | `npm --prefix frontend run test` | **PASS** — 4 test files, 14 tests passed (`api-client`, `guards-layouts`, `landing-page`, `ui-primitives`) |
| Production Build | `npm --prefix frontend run build` | **PASS** — `tsc -b && vite build` generated `dist/` |

### Browser Verification (`http://localhost:5174/`)

- Page `/` loaded cleanly (HTTP 200) across all three viewports with **0 console errors** and **0 failed network requests**.
- Verified interactive navigation:
  - Header `Jelajahi Karier` -> `/jelajahi`, `Daftar Profesi` -> `/profesi`, `Masuk` -> `/masuk`, `Daftar` -> `/daftar`
  - Hero CTA `Jelajahi Profesi` -> `/profesi`
  - `Telusuri bidang →` -> `/jelajahi`
  - `Buka daftar profesi →` -> `/profesi`
  - `Masuk untuk memulai →` -> `/masuk` (for guest)
- Host-verified screenshot artifact (`390x844` mobile showing `Dua fitur utama`, `Cara kerja` 4 steps, sticky header, and footer):
  - [final_step_19.png](file:///C:/Users/nbnrc/.gemini/antigravity/brain/bcf7fd71-9454-48bb-b7ac-5c5d2a47e6c1/browser_evidence/d0e45b93-8d4d-434c-8853-8d761acbdf43/final_step_19.png)

---

## 5. Responsive Verification

| Viewport | Layout & Reflow Verified | Horizontal Overflow |
|---|---|---|
| **`390x844` (Mobile)** | Header collapses into `Buka menu` drawer (`aria-expanded` toggles cleanly). Hero H1 wraps without clipping. Three exploration cards, two feature cards, and four workflow steps stack into single-column readable cards. Footer stacks cleanly. | **None** (`body` width `375.2px <= 390px`) |
| **`768x900` (Tablet)** | Horizontal header navigation fits on single row. Three exploration cards render 3 columns, two feature cards render 2 columns, four workflow steps render 2×2 grid. | **None** (`body` width `752.8px <= 768px`) |
| **`1440x900` (Desktop)** | Full horizontal header, `max-w-[1200px]` container, 3-column `Tiga cara menjelajah`, 2-column `Dua fitur utama`, 4-column `Cara kerja`, horizontal footer. | **None** (`body` width `1424.8px <= 1440px`) |

---

## 6. Accessibility / Motion

- **Semantic Hierarchy & Landmarks:** Single `<h1>` in Hero, sequential `<h2>` per section, `<h3>` inside cards, `<ol>` for 4 workflow steps, header/main/footer landmarks, and skip link `Lewati ke konten utama`.
- **Keyboard Focus:** `Tab` navigation visibly highlights header links (`CareerPath`, `Jelajahi Karier`, `Daftar Profesi`, `Masuk`, `Daftar`) and hero CTA (`Jelajahi Profesi`) with the `2px` `#0B7476` outline.
- **Motion & Reduced Motion:** Restrained entrance on Hero (`motion.section` opacity/y `8px`, `0.22s`) plus button/card hover transitions; no GSAP, no global Lenis scrolling. `@media (prefers-reduced-motion: reduce)` CSS rule verified present in the served stylesheet alongside root `<MotionConfig reducedMotion="user">`.

---

## 7. Issues

- **Tooling / Environment Notes (non-blocking):**
  - Browser verification used `http://localhost:5174/` because local port `5173` was already bound on the host machine.
  - Webview browser sandbox does not expose `page.emulateMedia()` for dynamic runtime reduced-motion toggling or `page.on('console')` for enumerating warnings separately from console errors (0 console errors observed).
- **Unresolved P01 Product/UI Issues:** None.
