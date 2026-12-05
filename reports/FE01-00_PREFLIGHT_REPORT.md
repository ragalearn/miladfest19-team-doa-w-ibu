# FE01-00 Pre-Flight Audit & Architecture Plan Report

- **Task ID:** `FE01-00` (G0 Preflight — Analysis Only)
- **Role / Owner:** `FE-01` (Anggota 1 — Frontend Lead, Shared Foundation, Public P01–P07, Admin A01–A10)
- **Date:** 2026-12-05
- **Workspace Root:** `d:\Projects\careerpath-frontend`
- **Active Git Branch:** `feature/fe01-foundation` (at commit `ac71e7f`, matching `origin/main` and `origin/integration`)
- **Status:** `PRE-FLIGHT COMPLETE — AWAITING GATE / OPEN DECISIONS (NO CODE WRITTEN)`

---

## Executive Summary

The current workspace on branch `feature/fe01-foundation` (and `main` / `integration`) contains **zero frontend application source code**. It holds the CareerPath documentation package (`docs/careerpath/`), Antigravity agent rules (`AGENTS.md`, `.agents/rules/fe01.md`), the pre-flight prompt (`PROMPT_01_AUDIT_FE01.md`), `ANTIGRAVITY_START_HERE.md`, and a locally modified `README.md`.

Meanwhile, remote branch `origin/feature/be01-career-domain` has already initialized a **Laravel 13** backend inside `backend/` with `laravel/sanctum` `^4.0`, `ApiResponse`, `ApiResponseMiddleware` (`X-Request-ID` / `req_<ULID>`), and `ApiHealthTest`, confirming a **monorepo layout (`frontend/` + `backend/`)** aligned with `DOC-03` §4.

Because the frontend repository is currently uninitialized, this report covers all **17 audit items** from `PROMPT_01_AUDIT_FE01.md` (explicitly documenting the absent/empty frontend state for Items 1–11) and provides a **strictly compliant Frontend Initialization & Architecture Plan** for `FE-01` without modifying any code, configuration, dependencies, or closing `OPEN` project decisions.

---

## Sources Audited (With Document Versions & Status)

| Source | Path | Version / Status |
|---|---|---|
| Workspace Rules | [AGENTS.md](file:///d:/Projects/careerpath-frontend/AGENTS.md), [fe01.md](file:///d:/Projects/careerpath-frontend/.agents/rules/fe01.md) | Active workspace instructions |
| Priority Guides | [BACA_DULU.txt](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/BACA_DULU.txt), [README_MULAI_DI_SINI.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/README_MULAI_DI_SINI.md), [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md), [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md), [WORKSPACE_SOURCE_INVENTORY.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/WORKSPACE_SOURCE_INVENTORY.md) | Package v1.1 (4 Dec 2026) — Source docs `DRAFT — PROJECT LEAD REVIEW` |
| DOC-00 | [DOC-00_Global_Master_Prompt.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.md) | v1.0 — `DRAFT — PROJECT LEAD REVIEW` |
| DOC-01 | [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) | v1.0 — `DRAFT — BELUM DISETUJUI SEBAGAI BASELINE FINAL` |
| DOC-02 | [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) | v1.0 — `DRAFT — PROJECT LEAD REVIEW` |
| DOC-03 | [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) | v1.0 — `DRAFT — BELUM DISETUJUI SEBAGAI BASELINE FINAL` |
| DOC-04 | [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) | v1.0 — `DRAFT — PROJECT LEAD REVIEW` |
| DOC-05 | [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx) | v1.0 — `DRAFT — PROJECT LEAD REVIEW` |
| DOC-06 & FE-01 Role | [DOC-06_Role_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-06_Role_Prompt.docx), [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md) | v1.0 — `DRAFT` / Template |
| Design References | [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md), [FIGMA_VISUAL_REFERENCE_GUIDE.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/FIGMA_VISUAL_REFERENCE_GUIDE.md), [CareerPath_UI_Figma_Export.pdf](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/CareerPath_UI_Figma_Export.pdf) (230 pages) | Visual & baseline UI references |
| Additional Reference | [Prompt_Fase_8B_REFERENSI_SAJA.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/04_REFERENSI_TAMBAHAN/Prompt_Fase_8B_REFERENSI_SAJA.docx) | Reference style only (non-authoritative) |
| Git & Remote State | `git status`, `git branch -a`, `git ls-tree origin/feature/be01-career-domain` | Verified at `HEAD = ac71e7f` |

---

## Audit Findings (Items 1–17)

### 1. Current Project Structure
The checked-out working tree on `feature/fe01-foundation` contains **only documentation, prompts, and agent rules**:
```text
d:\Projects\careerpath-frontend\
├── .agents/rules/fe01.md
├── AGENTS.md
├── ANTIGRAVITY_START_HERE.md
├── PROMPT_01_AUDIT_FE01.md
├── README.md                              (modified in working tree, unstaged)
└── docs/careerpath/
    ├── 00_MULAI_DI_SINI/                  (BACA_DULU.txt, README_MULAI_DI_SINI.md, PEMBAGIAN_TUGAS_FINAL.*, VALIDASI_DAN_OPEN_DECISIONS.md, WORKSPACE_SOURCE_INVENTORY.md)
    ├── 01_DOKUMEN_UTAMA/                  (DOC-00 through DOC-06)
    ├── 02_PROMPT_ANGGOTA/                 (BE-01, BE-02, FE-01, FE-02 role prompts)
    ├── 03_REFERENSI_DESAIN/               (CareerPath_UI_Figma_Export.pdf, FIGMA_VISUAL_REFERENCE_GUIDE.md, MASTER_PROMPT_UI_CareerPath.md)
    ├── 04_REFERENSI_TAMBAHAN/             (Prompt_Fase_8B_REFERENSI_SAJA.docx)
    └── MANIFEST_SHA256.json
```
- **Git branches observed:**
  - Local: `* feature/fe01-foundation` (`ac71e7f`), `main` (`ac71e7f`)
  - Remote (`origin`): `origin/main` (`ac71e7f`), `origin/integration` (`ac71e7f`), `origin/feature/be01-career-domain` (`287f476`)
- **Backend presence on remote branch:** `origin/feature/be01-career-domain` contains `backend/` (Laravel 13 API skeleton, `ApiResponse.php`, `ApiResponseMiddleware.php`, `routes/api.php`, `ApiHealthTest.php`). No `frontend/` directory exists on any branch.
- **Local toolchain verified:** `node v24.21.0`, `npm 11.19.0`, `python 3.15.0`. **`pnpm` is NOT installed** (`pnpm -v` exited with `CommandNotFoundException`).

### 2. Current Frontend Stack
- **None installed or configured.** There is no `package.json`, `tsconfig.json`, `vite.config.*`, `tailwind.config.*`, `index.html`, or `src/` directory in the frontend workspace.
- *(Note: `backend/package.json` on `origin/feature/be01-career-domain` is Laravel's default Vite asset scaffold (`tailwindcss ^4.0.0`, `vite ^7.0.7`, `axios ^1.11.0`), not the CareerPath React SPA.)*
- **Target documented stack:** React + TypeScript + Tailwind CSS + React Router (per `DOC-01`, `DOC-02`, `DOC-03`, `MASTER_PROMPT_UI_CareerPath.md`). Component library (`shadcn/ui` / `Radix`), build tool (Vite), and motion libraries (`Motion`, `GSAP`, `Lenis` mentioned in `AGENTS.md`) are **not yet locked or installed**.

### 3. Existing Routes
- **None.** No router (`react-router` or otherwise) or route table exists in the repository.

### 4. Existing Layouts
- **None.** `PublicLayout`, `UserLayout`, `AdminLayout`, and any dev-only layout for `P00` do not exist yet.

### 5. Existing Shared Components
- **None.** None of the required shared UI primitives (`Button`, `Input`, `Select`, `Checkbox`, `FormField`, `Table`, `Tabs`, `Breadcrumb`, `StatusLabel`, `Dialog`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState`, `SearchInput`, `Pagination`, `Stepper`, etc.) exist.

### 6. Existing API/Client Architecture
- **Frontend:** None. No `api/client.ts`, endpoint registry, DTO/types, error mapper, mock adapter, or HTTP adapter exists.
- **Backend counterpart observed (`origin/feature/be01-career-domain`):**
  - `ApiResponse::success($data, $message, $meta = [], $status = 200)` -> `{ data, message, meta, request_id }`
  - `ApiResponse::error($message, $errors = [], $status = 400)` -> `{ data: null, message, errors, request_id }`
  - `ApiResponseMiddleware` attaches `req_<ULID>` to `request_id` and `X-Request-ID` header, and converts `ValidationException` (422), `AuthenticationException` (401), `AuthorizationException` (403), `ModelNotFoundException` (404), `HttpExceptionInterface`, and `Throwable` (500) to the standard error envelope.
  - Endpoints implemented on backend so far: `GET /api/health` and default `GET /api/user` (`auth:sanctum`).

### 7. Existing Authentication Handling
- **Frontend:** None. No auth context/provider, `RequireAuth`, `RequireRole`, token/cookie persistence, or login/register integration exists.
- **Backend counterpart observed (`origin/feature/be01-career-domain`):** `laravel/sanctum` `^4.0` is installed with default `config/sanctum.php` (`expiration => null`, default `stateful` domains `localhost,localhost:3000,...`), and default `personal_access_tokens` migration. Auth endpoints (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/me`) are **not implemented yet**.

### 8. Existing Styling / Design System
- **Frontend:** None. No CSS variables, Tailwind config, Inter font setup, or `P00` Design System Board exists in code.
- **Authoritative visual reference observed in PDF page 124:** Full design board is defined (`#18324B` Navy, `#0F8B8D` Teal accent, `#0B7476` Teal Strong primary button & 2px focus ring, `#3D78A8` Blue, `#F7F9FA` Background, `#FFFFFF` Surface, `#22313F` Text, `#D8E1E7` Border, `#7B8A97` Border Strong for form controls, semantic status foreground/background pairs, Inter type scale, and 8 UI states).

### 9. Existing Public Pages
- **None.** `P00` and `P01`–`P07` do not exist.

### 10. Existing Admin Pages
- **None.** `A01`–`A10` (FE-01 owned) and `A11`–`A20` (FE-02 owned) do not exist.

### 11. Which FE-01 Requirements Are Already Implemented
- **None (0 / 18 FE-01 owned frames; 0% foundation).**
  - Only workspace governance/documentation (`AGENTS.md`, `.agents/rules/fe01.md`, `docs/careerpath/*`) exists on `feature/fe01-foundation`.
  - No frontend application artifact exists yet.

### 12. Which FE-01 Requirements Are Missing
All FE-01 deliverables across starter tasks `FE01-00` through `FE01-05` are missing:

1. **Foundation (`FE01-00`):**
   - Frontend project scaffold (`frontend/` React + TypeScript + Tailwind CSS + Vite + React Router).
   - Design tokens (`src/styles/` / CSS variables / Tailwind theme mapping) & `Inter` typography + `prefers-reduced-motion` support.
   - App shell: `Router`, `Providers` (Auth, Toast, Query/State), `RequireAuth`, `RequireRole`, and error boundary.
   - Three shared layouts (`PublicLayout`, `UserLayout`, `AdminLayout`) + dev-only layout for `P00`.
   - Shared UI primitives (`Button`, `Input`, `Select`, `Checkbox`/`Radio`, `FormField`, `Table` with mobile stacked view, `Tabs`, `Breadcrumb`, `StatusLabel` with icon+text, `Dialog` with focus trap & `Esc`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState` with `request_id`, `SearchInput`, `Pagination`, `Stepper`).
   - Shared API layer (`api/client.ts`, `endpoints.ts`, `types.ts` DTOs, error mapper, domain services, and optional dev-labeled mock/HTTP adapter boundary).
   - `config/` constants (e.g., route map, status labels, configurable skill-level placeholder config until `API-OD-04` closes).
   - **P00 — Design System Board (`/_design`, dev-only):** Interactive showcase of tokens, typography, primitives, all 4 status badge groups, all 8 UI states (loading, empty, error, success, confirmation, validation, forbidden, not found), and the 3 layout previews; hidden from public nav.
2. **Public Pages (`FE01-01`):**
   - `P01` (`/`) — Landing Page: 1 primary CTA ("Jelajahi Profesi"), 3 exploration entryways, 2 main features overview ("Kamu Mau Jadi Apa?" & "Kamu Bisa Jadi Apa?"), 4-step how-it-works, compact footer with non-job-portal disclaimer.
   - `P02` (`/jelajahi`) — Explore Career Fields: Published categories from API (`GET /api/public/categories`), category search, loading/empty/error states.
   - `P03` (`/jelajahi/:kategori`) — Career Field Explorer: Active category, subcategories sidebar/list, occupation groups panel, breadcrumb, parent-change child reset, back to all fields, link to directory.
   - `P04` (`/profesi`) — Profession Directory Results: Search, category filter, sort (see consistency note below), vertical list, pagination (`Menampilkan X–Y dari N profesi`), loading/empty/error states.
   - `P05` (`/profesi/:slug` or `/:id` — see `API-OD-03`) — Public Profession Detail: Identity/taxonomy, section anchor nav ("DI HALAMAN INI"), summary, role/activities, workplace environment, education (`Wajib` vs `Disarankan`), skills (target level, `Wajib`/`Disarankan`, rationale), experience, development, regulation info (only when official source exists), related occupations, source + verified date, `"belum tersedia"` fallback for empty fields, Guest-readable without login, bottom CTA to register/login.
3. **Auth UI (`FE01-02`):**
   - `P06` (`/masuk`) — Login: Email + password, field-level validation + error summary, generic auth failure message (never leak account existence), role-based redirect (`User -> /app`, `Admin -> /admin`).
   - `P07` (`/daftar`) — Register: Display name (`display_name`), email, password + confirmation, field validation (min 8 chars), redirect to `U01` (`/app/onboarding`) on success.
4. **Admin Pages (`FE01-03` & `FE01-04`):**
   - `A01` (`/admin`) — Admin Overview: Review/Draft/Published counts (no decorative charts), "Perlu tindakan" table, shortcuts to Master Data & Import.
   - `A02` (`/admin/taksonomi`) — Career Category Management: Category/Subcategory/Group table, code, level, parent, status, search/filters, create/edit/archive/restore (no hard delete), parent-child hierarchy integrity.
   - `A03` (`/admin/profesi`) — Occupation Management: Table (name, code, group, publication status, source), search/filter, actions (`Ubah`, `Persyaratan`, `Pulihkan` for archived), `Tambah Profesi`.
   - `A04` (`/admin/profesi/baru` & `/admin/profesi/:id`) — Occupation Form: Identity, cascading taxonomy, description/activities/workplace, source + verification date, status sidebar (`Simpan Draft` vs `Kirim Review`, link to `Persyaratan`).
   - `A05` (`/admin/profesi/:id/persyaratan`) — Occupation Requirement Management: Separate sections for Education (`Required`/`Recommended`), Target Skills (skill, target level, `Required`/`Recommended`, priority, source), Experience/Portfolio (`Required`/`Recommended`, source), no certification fields.
   - `A06` (`/admin/skill`) — Skill Management: Code, name, category, level framework, status, duplicate-detection warning banner before creating similar skills, add/edit/archive.
   - `A07` (`/admin/pendidikan`) — Education & Program Management: Level, program/field, optional institution, related occupation, source, status, search/filter, add/edit/archive (no campus ranking/accreditation/tuition claims).
   - `A08` (`/admin/industri-tempat-kerja`) — Industry & Workplace Type Management: Dual tables (Industri & Jenis Tempat Kerja), status, non-recruitment disclaimer, add/edit/archive.
   - `A09` (`/admin/pemetaan-tempat-kerja`) — Occupation–Workplace Mapping: Many-to-many mapping form (occupation, workplace type, source, relevance description) + existing mappings table with edit/remove.
   - `A10` (`/admin/roadmap`) — Roadmap Management List: List of reference roadmaps per occupation (name, occupation, version, status, stage count), search/status filter, create (links to FE-02's `A11` `/admin/roadmap/baru`), edit, archive. (Backend domain owned by BE-02).
5. **Cross-cutting & Integration (`FE01-05`):**
   - `FE01-00` shell usable by FE-02 (`U01`–`U18`, `A11`–`A20`) without duplicating layouts, router, API client, DTOs, or error handler.
   - Unauthorized (403), Unauthenticated (401), and Not Found (404) views.
   - Responsive verification (`1440px`, `768px`, `390px`), keyboard/WCAG AA verification, and forbidden-string scan.

---

### 13. Technical Inconsistencies

1. **Package Manager Mismatch:**
   - `AGENTS.md` / `MASTER_PROMPT_UI_CareerPath.md` mention `pnpm` as an option (`Vite + pnpm/npm`), and `AGENTS.md` terminal rules mention `pnpm` on Windows.
   - **Actual environment:** `pnpm` is **not installed** (`node v24.21.0`, `npm 11.19.0` are installed). Using `npm` vs installing `pnpm` must be aligned by FE-01 before creating the lockfile so FE-01 and FE-02 share one lockfile (`package-lock.json` vs `pnpm-lock.yaml`).
2. **Git Branch Naming Divergence:**
   - `DOC-05` §8.1 & `DOC-00` §14 specify: `feature/fe01-shared-public-admin`, `feature/fe02-user-admin`, `feature/be01-core-admin`, `feature/be02-career-domain`.
   - `DOC-03` §4.1 specifies: `frontend/fe-01`, `frontend/fe-02`, `backend/be-01`, `backend/be-02`.
   - **Actual Git repository:** Current branch is `feature/fe01-foundation`, and BE-01's remote branch is `origin/feature/be01-career-domain`. Branch naming policy needs confirmation to avoid PR/merge confusion.
3. **Workspace Root Layout Divergence (`README.md` / `ANTIGRAVITY_START_HERE.md` vs `DOC-03` & `backend/`):**
   - `ANTIGRAVITY_START_HERE.md` and the modified `README.md` reference a non-existent `app/README.md` and suggest mounting `src/`, `public/`, `package.json` at the repo root.
   - However, `origin/feature/be01-career-domain` already placed the Laravel backend inside `backend/`, matching `DOC-03` §4's monorepo structure (`frontend/` + `backend/` + `docs/`). Putting `package.json` and `src/` at the repo root would collide with the monorepo structure and `backend/package.json`.
   - **`frontend/` is the correct location** for the React SPA.
4. **Laravel 13 Backend Gaps Affecting Frontend Integration:**
   - On `origin/feature/be01-career-domain`:
     - `backend/.env.example` uses `DB_CONNECTION=sqlite` instead of MySQL (`DOC-03` mandates MySQL).
     - `backend/config/cors.php` has not been published/configured yet (required for SPA origin requests).
     - `backend/routes/api.php` has `GET /api/user` returning raw `$request->user()` without `ApiResponse::success(...)` envelope, while `DOC-04` specifies `GET /api/me` returning the standard `{ data, message, meta, request_id }` envelope.
     - `backend/config/sanctum.php` still has default `expiration => null` and default `stateful` domains (`localhost:3000`, not Vite's `5173`).
5. **API Response Envelope Shape Difference (`DOC-04` / `ApiResponse.php` vs `MASTER_PROMPT_UI`):**
   - `MASTER_PROMPT_UI_CareerPath.md` §8.2 describes a uniform 5-key object `{ data, message, errors, meta, request_id }`.
   - `DOC-04` §3.1–3.4 and actual `backend/app/Modules/Shared/Http/Responses/ApiResponse.php` return `{ data, message, meta, request_id }` on success (no `errors` key) and `{ data: null, message, errors, request_id }` on error (no `meta` key). Frontend TypeScript types and client parser must handle optional `meta` / `errors` accordingly.
6. **Public Profession Detail Route Parameter (`slug` vs `id`):**
   - `DOC-02` §8.1 / `MASTER_PROMPT_UI` §10.2 use `/profesi/:slug` (`P05`).
   - `DOC-04` §6.2 defines `GET /api/public/occupations/{occupationId}` (though Lampiran A1 includes `"slug": "data-analyst"` in list items). Unless BE-01 supports slug lookup (or route resolves slug/ID), frontend routing and API calls could mismatch.
7. **Admin `/api/me` vs `GET /api/me/profile` vs Dashboard Aggregates:**
   - `DOC-04` §13 lists `A10` calling BE-02 roadmap endpoints and `A01` calling `GET /api/admin/dashboard`, while `U02` notes dashboard aggregate is `optional/proposed` (`API-OD-11`).
8. **Design Token Completeness (`AGENTS.md` / `PDF p.124` vs `DOC-01` / `DOC-02`):**
   - `DOC-01`, `DOC-02`, and `DOC-00` list 7 base tokens (`#18324B`, `#0F8B8D`, `#3D78A8`, `#F7F9FA`, `#FFFFFF`, `#22313F`, `#D8E1E7`) and say "Warning/Danger seperlunya".
   - `CareerPath_UI_Figma_Export.pdf` page 124 and `AGENTS.md` define exact additional tokens required for WCAG AA and UI states: **Teal Strong `#0B7476`**, **Border Strong `#7B8A97`**, **Success `#1E7A4F` / `#E6F4EC`**, **Warning `#9A6200` / `#FFF4DC`**, **Danger `#B42318` / `#FDE8E6`**, **Neutral BG `#EEF2F5`**, and **Teal BG `#E3F3F3`**. Notice `#0F8B8D` with white text fails WCAG AA for small text (~4.1:1), which is why PDF p.124 explicitly requires `#0B7476` (~5.5:1) for primary buttons and focus rings.

---

### 14. Documentation / Code Conflicts (and Doc-vs-PDF Conflicts)

*(Since frontend application code is empty, conflicts exist between (a) docs vs Figma PDF, (b) docs vs docs, and (c) docs vs existing backend/repo state.)*

1. **Extra Unscoped Screen in Figma PDF — "Analitik Produk" (PDF pp. 170, 200, 230 & Admin Sidebar pp. 150–170):**
   - **Figma PDF:** Admin sidebar under `RINGKASAN` includes a second menu item `Analitik Produk`, and pages 170 (desktop), 200 (tablet), and 230 (mobile) depict an `Analitik produk` screen containing daily visitor line charts, user-journey funnel percentages, bar charts of most-opened professions, zero-result searches, and catalog coverage metrics.
   - **Authoritative Docs (`DOC-00`, `DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`):** Explicitly lock the scope to **46 frames (`P00`, `P01`–`P07`, `U01`–`U18`, `A01`–`A20`)**, forbid decorative charts/statistics (`DOC-02` §8.3 A01: *"Tidak menggunakan grafik atau statistik dekoratif"*), and **DOC-04 contains no analytics API endpoints** or tracking schema.
   - **Impact on FE-01:** `AdminLayout` sidebar (`RINGKASAN` group) and `A01` shortcut (`Lihat analitik produk ->`) are directly owned by FE-01. **Must NOT invent `/admin/analitik` or analytics endpoints; requires Project Lead decision** (omit `Analitik Produk` from `AdminLayout` & `A01` to adhere to 46-frame PRD/API contract, or formally add it as a Change Request).
2. **Wording Conflict on `U10` & `A08` ("bukan lowongan" vs Forbidden Word "Lowongan"):**
   - `MASTER_PROMPT_UI_CareerPath.md` §3.3 forbids `"Lowongan"` in UI copy, yet §3.4 & §10.3 (`U10`) and **Figma PDF pp. 141, 157, 187, 217** literally display `"bukan lowongan"` (`"Informasi lingkungan kerja, bukan lowongan."` / `"Ini informasi tentang industri dan lingkungan kerja, bukan lowongan."`).
   - `DOC-01` §5.1 and `DOC-02` §7.2 explicitly resolve this by mandating neutral phrasing without the forbidden word: `"Informasi ini menjelaskan lingkungan kerja profesi, bukan informasi rekrutmen."` (FE-01 owns `A08`, which in PDF p. 157 uses `"Informasi lingkungan kerja, bukan lowongan."` — FE-01 should follow `DOC-01`/`DOC-02` neutral wording or confirm with Project Lead).
3. **Sorting Dropdown on `P04` Directory (Figma PDF pp. 128, 174, 204 vs `DOC-04`):**
   - **Figma PDF:** `P04 Daftar Profesi` displays an `"Urutkan: A–Z"` select control and `"Menampilkan 1–10 dari 142 profesi"` (`per_page=10`).
   - **DOC-02 / DOC-04:** `DOC-02` uses `"Menampilkan 1–20 dari N profesi"` (`per_page=20`), and `DOC-04` §2.4 says `sort` & `sort_direction` must be whitelisted by backend without specifying allowed sort values on `GET /api/public/occupations`. Needs alignment with BE-01 on `per_page` default and valid `sort` enum values.
4. **Pagination on `P04` (Figma `Sebelumnya / Halaman 1 dari 15 / Berikutnya` vs `P00` `1 2 3 4`):**
   - `P00` (PDF p. 124) shows numbered pagination (`Sebelumnya`, `Berikutnya`, `1 2 3 4`), while `P04` (PDF p. 128) shows `Sebelumnya | Halaman 1 dari 15 | Berikutnya`. Both work cleanly with `DOC-04` meta (`current_page`, `last_page`, `per_page`, `total`), and the shared `Pagination` component can support both/compact mobile mode.
5. **User Role Display in `A14` / `A01` ("Kurator A" / "Kurator B" in Figma vs Open `API-OD-02`):**
   - Figma PDF (`A01`, `A04`, `A14`, `A16`) shows `Kurator A`, `Kurator B`, and `Admin CareerPath`, plus a disabled `Publish` button (`"Publish aktif hanya setelah Approve"`). Meanwhile `DOC-04` §11.3 only defines `POST /api/admin/reviews/{reviewId}/approve` (which says *"Approve/publish setelah review"*) without a separate `publish` endpoint, and `API-OD-02` (Admin vs Curator role) is still `OPEN`.
6. **`P01` Header Register Button vs Footer Links (Figma vs `DOC-02`):**
   - Figma `P01`–`P07` include `Daftar` button in header (and `Masuk` link), while `P00` layout preview (PDF p. 124) omits `Daftar` in its miniature wireframe. Full `P01`–`P07` desktop screens (pp. 125–131) consistently include `CareerPath | Jelajahi Karier | Daftar Profesi | Masuk | Daftar`.
7. **`Prompt_Fase_8B` Stack & Scope vs `DOC-00`–`DOC-06`:**
   - `Prompt_Fase_8B_REFERENSI_SAJA.docx` describes continuing an existing mock-only frontend with React 19, TypeScript 6, Vite, Tailwind CSS 4, Motion, GSAP, Lenis, and treating `A17`–`A20` as placeholders. `BACA_DULU.txt` and `VALIDASI_DAN_OPEN_DECISIONS.md` explicitly override this: **do not** reuse old code without written permission (`API-OD-12`), **do** integrate Laravel/MySQL, and **do** target all 46 functional frames.
8. **Local `README.md` & `ANTIGRAVITY_START_HERE.md` vs Actual Repo:**
   - Modified `README.md` instructs users to *"See `app/README.md`"* and add source code to root; `app/` does not exist, and `origin/feature/be01-career-domain` already placed Laravel under `backend/`.

---

### 15. OPEN Decisions Affecting FE-01

All `DOC-01` (`OD-*`), `DOC-02` (`DS-OD-*`), `DOC-03` (`TB-OD-*`), `DOC-04` (`API-OD-*`), and `DOC-05` (`DOC05-OD-*`) decisions remain `OPEN` (and `DOC-00`–`DOC-06` are `DRAFT`). The following directly impact `FE-01` implementation:

| Decision ID | Topic | Impact on FE-01 |
|---|---|---|
| **API-OD-01 / TB-OD-01 / DOC05-OD-02** | **Sanctum Auth Mode** (Bearer token vs stateful cookie/session), token lifetime, client storage (`sessionStorage` vs memory/cookie), logout/revocation, CSRF flow. | Blocks `api/client.ts` auth interceptor, `AuthProvider`, `P06` login payload (`device_name`), `P07` register response handling, and CORS credentials config. |
| **API-OD-02 / OD-04 / DS-OD-07 / DOC05-OD-02** | **Admin/Curator Roles & Permission Matrix** + Auth details ("Lupa password", email verification, admin login rules). | Blocks `RequireRole` guard, `AdminLayout` menu visibility, `P06` "Lupa password" link visibility, `P07` terms checkbox, and `A01`–`A10` action guards (`Simpan Draft` vs `Kirim Review`). |
| **API-OD-03 / TB-OD-07 / DOC05-OD-03** | **Identifier format (`id` vs `slug`), JSON casing (`snake_case`), nullable rules, and final response/pagination schema**. | Blocks `types/` DTO definitions, `/profesi/:slug` vs `/profesi/:id` route resolution (`P05`), and `P04` `sort`/`per_page` parameters. |
| **API-OD-04 / OD-01 / DS-OD-05** | **Skill-Level Framework** (numeric range, e.g. `0–4`, labels like `Belum memiliki / Dasar / Menengah / Mahir`, and `NULL` = Unknown). | Blocks `config/skillLevels.ts`, `P05` skill table display, `A05` requirement target level selector, and `A06` skill level framework selector. *(Must remain config-driven, not hardcoded.)* |
| **API-OD-10 / OD-08 / TB-OD-10 / DOC05-OD-05** | **API Base URL, Ports, CORS Origins, and Demo Hosting**. | Blocks `.env.example` (`VITE_API_BASE_URL`), Vite dev proxy or CORS whitelist between frontend (e.g. `5173`) and Laravel (`8000`). |
| **API-OD-11 / DS-OD-04** | **Dashboard aggregate (`U02`, `A01`), snapshot detail, delete/archive semantics, and `U02` primary CTA hierarchy**. | Blocks `GET /api/admin/dashboard` response contract for `A01` (counts + pending review items table) and archive/restore semantics on `A02`–`A03`, `A06`–`A08`, `A10`. |
| **API-OD-12 / OD-09 / DOC05-OD-06** | **Written Committee Permission for Legacy Code / Repo Reuse**. | Governs compliance: until written permission is confirmed, FE-01 **must** build cleanly from scratch after countdown. |
| **DS-OD-01** | **Design Variance Resolution (Figma PDF vs `DOC-02` / `DOC-04`)**. | Specifically: (1) whether `Analitik Produk` (PDF pp. 170/200/230) is excluded from `AdminLayout` & `A01`; (2) neutral workplace copy `"bukan informasi rekrutmen"` vs `"bukan lowongan"` on `A08`; (3) `P00` default radius (`8px` vs `10px` vs `12px`). |
| **DS-OD-03** | **UI Component Library & Package Manager Choice** (`shadcn/ui` + Radix vs custom primitives; `npm` vs `pnpm`; Motion/GSAP/Lenis inclusion). | Blocks `FE01-00` dependency installation (`package.json` / lockfile) and UI primitive architecture. |
| **DOC05-OD-01 / DS-OD-11** | **Formal sign-off of Admin `A01`–`A20` split & `DOC-00`–`DOC-06` baseline**. | Confirms FE-01 (`A01`–`A10`) vs FE-02 (`A11`–`A20`) boundary and `A10` integration with BE-02. |

---

### 16. Motion / Interaction Opportunities Based on the Figma Visual Reference

Per `AGENTS.md` and `CareerPath_UI_Figma_Export.pdf` (pp. 124–230), the UI follows a **minimal editorial SaaS** aesthetic—calm, light, purposeful, zero decorative gradients, zero theatrical admin animations, and full `prefers-reduced-motion` compliance. Restrained micro-interactions should enhance clarity and state feedback without causing layout shift (CLS = 0):

1. **Design System & Primitives (`P00`, `components/ui/*`):**
   - **Buttons:** Subtle opacity/background color transition (`150ms ease-out`) to `#0B7476` / hover tint, subtle press scale (`scale: 0.985` via Motion `whileTap` or CSS `active:scale-[0.99]`), and clear `2px` Teal Strong (`#0B7476`) keyboard focus ring transition.
   - **Form Controls (`Input`, `Select`, `Checkbox`, `Radio`):** Smooth border-color transition between `#7B8A97` (Border Strong), `#0B7476` (focus), and `#B42318` (validation error), plus gentle vertical expand/fade for inline field error messages.
   - **Dialog & Toast:** Crisp `150–200ms` backdrop fade + subtle dialog scale/y-offset entrance/exit (`AnimatePresence`) with focus trap and `Esc` close; slide-in/fade Toast notifications.
2. **Layouts (`PublicLayout`, `UserLayout`, `AdminLayout`):**
   - **Active Nav Indicator:** Smooth background/highlight transition (`#E3F3F3` Teal BG) on active sidebar items and header links.
   - **Responsive Drawer (`768px` & `390px`):** In the Figma tablet/mobile frames (pp. 179–230), the User/Admin sidebars and Mobile Public header collapse behind a `☰` toggle. Smooth drawer slide-in + backdrop fade (`Motion`) with focus restoration on close.
3. **Public Pages (`P01`–`P05`) & Auth (`P06`–`P07`):**
   - **P01 Landing:** Optional restrained section reveal (`fade + 8–12px translateY` once on mount/viewport, disabled under `prefers-reduced-motion`) and optional `Lenis` smooth scroll for anchor navigation if approved; subtle border/elevation hover feedback on the 3 exploration cards and 2 feature cards.
   - **P02–P04 Discovery & Directory:** Smooth list/filter transition when switching categories or search queries; skeleton-to-content crossfade to prevent abrupt flash; interactive row hover (`#F7F9FA` / `#EEF2F5`) on directory items.
   - **P03 Field Explorer:** Smooth active-state highlight when selecting a Subbidang in the left list (PDF p. 127) and updating the right-hand `GRUP PROFESI` card without layout jump.
   - **P05 Profession Detail:** Smooth scroll (native `scroll-behavior: smooth` / `Lenis` respecting `prefers-reduced-motion`) when clicking the sticky left-rail `"DI HALAMAN INI"` section anchors (PDF p. 129), with active-section highlight tracking.
4. **Admin Pages (`A01`–`A10`):**
   - **Keep Admin fast and non-theatrical (`AGENTS.md`):** Instantaneous table row hover highlights, crisp `Tabs` / filter feedback, immediate loading-spinner/disabled state on `Simpan Draft` / `Kirim Review` / `Simpan`, and clear confirmation `Dialog` transitions before destructive `Arsipkan` / `Hapus` actions.
   - **A06 Duplicate Check Banner:** Smooth reveal of the yellow warning callout (`#FFF4DC` / `#9A6200`) when a near-duplicate skill name is detected before saving.

---

### 17. Recommended FE-01 Implementation Order (G1 -> G5)

Do **not** write product code until **Gate G0 & G1** blockers are resolved. Once `READY`:

1. **Step 1 — Gate G1 Closure & Monorepo Alignment (No Code Until Approved):**
   - Confirm `frontend/` directory under workspace root alongside `backend/` (`DOC-03` §4).
   - Resolve `API-OD-01` (Sanctum mode), `API-OD-02` (Admin/Curator permissions), `API-OD-03` (slug vs id, envelope, pagination/sort), `API-OD-04` (skill levels), `API-OD-10` (ports/CORS/base URL), `DS-OD-01` (`Analitik Produk` exclusion & neutral workplace copy), `DS-OD-03` (package manager `npm` vs `pnpm`, Radix/UI primitives, Motion/Lenis), and `API-OD-12` (clean build confirmation).
   - Align branch naming (`feature/fe01-foundation` vs `feature/fe01-shared-public-admin`).
2. **Step 2 — Task `FE01-00`: Frontend Initialization & Core Foundation (Gate G2):**
   - Scaffold React + TypeScript + Vite + Tailwind CSS + React Router inside `frontend/`.
   - Configure design tokens (CSS variables + Tailwind mapping per PDF p. 124), `Inter` font, `prefers-reduced-motion` utility, and `.env.example` (`VITE_API_BASE_URL`).
   - Build `src/config/` (`routes.ts`, `statusLabels.ts`, `skillLevels.ts`), `src/types/` (DTOs matching `DOC-04` + `ApiResponse`), and `src/api/` (`client.ts`, `endpoints.ts`, `errorMapper.ts`, domain service modules, and explicitly labeled dev-mock/HTTP adapter boundary).
   - Build `src/app/` (`Providers`, `AuthContext`, `ToastContext`, `RequireAuth`, `RequireRole`, `Router` with route placeholders/lazy boundaries for FE-02's `U01`–`U18` and `A11`–`A20`).
   - Build `src/layouts/` (`PublicLayout`, `UserLayout`, `AdminLayout`, `DevDesignLayout`) with responsive `1440 / 768 / 390px` navigation drawers.
   - Build `src/components/ui/` primitives (`Button`, `Input`, `Select`, `Checkbox`, `Radio`, `FormField`, `Table` + mobile stacked layout, `Tabs`, `Breadcrumb`, `StatusLabel`, `Dialog`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState`, `SearchInput`, `Pagination`, `Stepper`).
   - Implement **`P00` (`/_design`)** Design System Board (dev-only) and verify all tokens, states, and primitives at `1440 / 768 / 390px`.
   - **Handoff to FE-02:** Merge/sync `FE01-00` to `integration` so FE-02 can start `FE02-00` without duplicating shared code.
3. **Step 3 — Task `FE01-02`: Authentication UI (`P06`–`P07`) + Auth Integration:**
   - Implement `P06` (`/masuk`) and `P07` (`/daftar`) + logout action in `UserLayout`/`AdminLayout` + `GET /api/me` session hydration.
   - Smoke-test against BE-01's Sanctum endpoints (`401`, `403`, `422`, role redirect to `/app` or `/admin`).
4. **Step 4 — Task `FE01-01`: Public Catalog (`P01`–`P05`):**
   - Implement `P01` (`/`), `P02` (`/jelajahi`), `P03` (`/jelajahi/:kategori`), `P04` (`/profesi`), `P05` (`/profesi/:slug` or `/:id`).
   - Connect to BE-01 Public APIs (`Published`-only filtering, parent-change child reset, empty/error/loading states, `"belum tersedia"` fallbacks, regulation conditional block).
5. **Step 5 — Task `FE01-03`: Admin Core (`A01`–`A05`):**
   - Implement `A01` (`/admin`), `A02` (`/admin/taksonomi`), `A03` (`/admin/profesi`), `A04` (`/admin/profesi/baru` & `/:id`), `A05` (`/admin/profesi/:id/persyaratan`).
   - Ensure Draft/Review/Published/Archived workflows, `Required` vs `Recommended` separation, and Archive confirmation dialogs.
6. **Step 6 — Task `FE01-04`: Admin Master & Roadmap List (`A06`–`A10`):**
   - Implement `A06` (`/admin/skill` with duplicate-check warning), `A07` (`/admin/pendidikan`), `A08` (`/admin/industri-tempat-kerja`), `A09` (`/admin/pemetaan-tempat-kerja`), `A10` (`/admin/roadmap` integrating BE-02 domain + linking to FE-02's `A11`).
7. **Step 7 — Task `FE01-05`: Integration, Regression & Route Sweep (Gate G4 -> G5):**
   - Integrate FE-02's `U01`–`U18` & `A11`–`A20` routes into the shared router without merge collisions.
   - Run typecheck, lint, production build, forbidden-word scan, responsive sweep (`1440 / 768 / 390px`), keyboard/contrast checks, and end-to-end role/ownership smoke tests (`TC-01`–`TC-18`) prior to `G6 Code Freeze` (6 Dec 2026, 10:00 WIB).

---

## Frontend Initialization & Architecture Plan (Proposed for G1 Approval)

### A. Recommended Monorepo Directory Layout
Aligning `DOC-03` §4 and existing `origin/feature/be01-career-domain` (`backend/`):
```text
d:\Projects\careerpath-frontend\
├── AGENTS.md
├── .agents/
├── docs/careerpath/
├── reports/
├── backend/                     # Owned by BE-01 / BE-02 (Laravel 13 API)
└── frontend/                    # Owned by FE-01 (foundation) + FE-02 (user/admin A11-A20)
    ├── .env.example             # VITE_API_BASE_URL, VITE_ENABLE_DESIGN_BOARD
    ├── index.html               # Lang="id", Inter font link/import, title "CareerPath"
    ├── package.json             # Coordinated exclusively by FE-01
    ├── tsconfig.json            # strict: true
    ├── vite.config.ts
    └── src/
        ├── main.tsx
        ├── index.css            # CSS custom properties + Tailwind v4/v3 theme + focus & motion rules
        ├── app/
        │   ├── App.tsx
        │   ├── Providers.tsx    # AuthProvider, ToastProvider, MotionConfig (reducedMotion="user")
        │   ├── router.tsx       # Route definitions for P00, P01-P07, U01-U18, A01-A20, 403/404
        │   └── guards.tsx       # RequireAuth, RequireRole, GuestOnly
        ├── config/
        │   ├── env.ts           # Typed env reader
        │   ├── routes.ts        # Single route constants map
        │   ├── navigation.ts    # Public, User, and Admin 5-group nav configs
        │   ├── status.ts        # StatusLabel mappings (icon + text + token classes)
        │   └── skillLevels.ts   # Config-driven skill level scale (placeholder until API-OD-04)
        ├── api/
        │   ├── client.ts        # Single HTTP client (base URL, auth header/cookie, timeout, X-Request-ID)
        │   ├── endpoints.ts     # Centralized API path builders matching DOC-04
        │   ├── errorMapper.ts   # Maps 401/403/404/409/422/429/500 & field errors cleanly
        │   └── services/
        │       ├── auth.api.ts
        │       ├── public.api.ts
        │       ├── adminMaster.api.ts     # A01-A09
        │       ├── adminRoadmap.api.ts    # A10-A12 (BE-02 domain)
        │       ├── adminGovernance.api.ts # A13-A16 (used by FE-02)
        │       ├── adminImport.api.ts     # A17-A20 (used by FE-02)
        │       └── userCareer.api.ts      # User U01-U18 services (consumed by FE-02)
        ├── types/
        │   ├── api.ts           # ApiSuccess<T>, ApiError, PaginationMeta
        │   ├── auth.ts
        │   ├── taxonomy.ts
        │   ├── occupation.ts
        │   ├── skill.ts
        │   ├── education.ts
        │   ├── workplace.ts
        │   ├── roadmap.ts
        │   └── user.ts          # Shared DTOs for User domain
        ├── layouts/
        │   ├── PublicLayout.tsx
        │   ├── UserLayout.tsx
        │   ├── AdminLayout.tsx
        │   └── DevDesignLayout.tsx
        ├── components/
        │   └── ui/              # Button, Input, Select, Checkbox, Radio, FormField, Table,
        │                        # Tabs, Breadcrumb, StatusLabel, Dialog, Toast, Skeleton,
        │                        # EmptyState, ErrorState, ForbiddenState, NotFoundState,
        │                        # SearchInput, Pagination, Stepper
        ├── features/
        │   ├── design-system/   # FE-01: P00
        │   ├── public/          # FE-01: P01-P05
        │   ├── auth/            # FE-01: P06-P07
        │   ├── admin-core/      # FE-01: A01-A09
        │   ├── admin-roadmap/   # FE-01: A10 (+ FE-02 A11-A12)
        │   ├── admin-governance/# FE-02: A13-A16
        │   ├── admin-import/    # FE-02: A17-A20
        │   └── user/            # FE-02: U01-U18
        └── lib/
            ├── cn.ts
            └── formatDate.ts    # ISO 8601 -> Indonesian WIB display
```

### B. Route Inventory & Ownership Matrix (46 Frames)

| Frame | Route | Layout | Guard / Role | Owner |
|---|---|---|---|---|
| `P00` | `/_design` | `DevDesignLayout` | Dev-only flag (`!PROD` or `VITE_ENABLE_DESIGN_BOARD`) | FE-01 |
| `P01`–`P05` | `/`, `/jelajahi`, `/jelajahi/:kategori`, `/profesi`, `/profesi/:slug` | `PublicLayout` | Public (Guest / Any) | FE-01 |
| `P06`–`P07` | `/masuk`, `/daftar` | `PublicLayout` | `GuestOnly` (redirect authenticated users) | FE-01 |
| `U01` | `/app/onboarding` | `PublicLayout` minimal / `UserLayout` (see PDF p.132: topbar minimal + `Lewati dulu`) | `RequireAuth` (`user`) | FE-02 |
| `U02`–`U18` | `/app`, `/app/eksplorasi/*`, `/app/readiness/:occupationId`, `/app/matching/*`, `/app/workplace/:occupationId`, `/app/skill-gap/:occupationId`, `/app/pendidikan/:occupationId`, `/app/pengembangan-skill/:occupationId`, `/app/roadmap/:id`, `/app/tersimpan`, `/app/riwayat`, `/app/profil`, `/app/asisten` | `UserLayout` | `RequireAuth` + `RequireRole('user')` | FE-02 |
| `A01`–`A10` | `/admin`, `/admin/taksonomi`, `/admin/profesi`, `/admin/profesi/baru`, `/admin/profesi/:id`, `/admin/profesi/:id/persyaratan`, `/admin/skill`, `/admin/pendidikan`, `/admin/industri-tempat-kerja`, `/admin/pemetaan-tempat-kerja`, `/admin/roadmap` | `AdminLayout` | `RequireAuth` + `RequireRole('admin' \| ...)` | FE-01 |
| `A11`–`A20` | `/admin/roadmap/baru`, `/admin/roadmap/:id`, `/admin/panduan-sumber-belajar`, `/admin/sumber`, `/admin/review`, `/admin/pengguna`, `/admin/audit`, `/admin/import`, `/admin/import/:batchId/preview`, `/admin/import/:batchId/hasil`, `/admin/import/riwayat` | `AdminLayout` | `RequireAuth` + `RequireRole('admin' \| ...)` | FE-02 |

*(Note: `U01` in Figma PDF p. 132 uses a minimal header `CareerPath` + `Lewati dulu` without the User sidebar. FE-01 should expose a `minimal` prop or clean wrapper alongside `UserLayout` for FE-02.)*

### C. Design Tokens Baseline (from PDF Page 124 + `AGENTS.md`)

| Token | Value | Usage |
|---|---|---|
| `--cp-navy` | `#18324B` | Brand logotype, headings, strong text |
| `--cp-teal` | `#0F8B8D` | Accents, icons, active text links (large text / non-small-white-text) |
| `--cp-teal-strong` | `#0B7476` | Primary solid buttons (`~5.5:1` AA white text), `2px` focus ring |
| `--cp-blue` | `#3D78A8` | Secondary accent where needed |
| `--cp-bg` | `#F7F9FA` | Page background |
| `--cp-surface` | `#FFFFFF` | Cards, forms, tables, sidebars |
| `--cp-text` | `#22313F` | Body text |
| `--cp-border` | `#D8E1E7` | Dividers, card borders, table rules |
| `--cp-border-strong` | `#7B8A97` | Form control borders (`>= 3:1` contrast) |
| `--cp-success` / `bg` | `#1E7A4F` / `#E6F4EC` | `Terpenuhi`, `Sesuai`, `Published`, `Selesai`, `Aktif`, `Berhasil` |
| `--cp-warning` / `bg` | `#9A6200` / `#FFF4DC` | `Perlu Ditingkatkan`, `Review`, `Warning` |
| `--cp-danger` / `bg` | `#B42318` / `#FDE8E6` | `Belum Terpenuhi`, `Belum Dimiliki`, `Kritis`, `Ditolak`, validation errors |
| `--cp-neutral-bg` | `#EEF2F5` | `Draft`, `Archived`, `Belum Ada Informasi`, `Nonaktif` |
| `--cp-teal-bg` | `#E3F3F3` | `Sedang Berjalan`, `Required`/`Recommended` info chips, active nav highlight |

---

## Gate G0 / G1 Questions Requiring Human Decision Before Implementation

Per `DOC-00` §13.3 (max 5 gating questions before proceeding to `FE01-00`):

1. **Sanctum Auth Mode & CORS (`API-OD-01`, `API-OD-10`):** Should FE-01 + BE-01 lock **Bearer Token (`Authorization: Bearer`, `sessionStorage` + `device_name`)** or **Stateful Cookie/Session**? *Recommended default:* Bearer Token with explicit TTL and `sessionStorage` + backend `config/cors.php` allowing `http://localhost:5173`, because it avoids CSRF cookie/port-mismatch issues in a 24h sprint while `personal_access_tokens` is already migrated on `origin/feature/be01-career-domain`.
2. **Admin Sidebar `Analitik Produk` Scope Conflict (`DS-OD-01`):** Figma PDF pp. 150–170 & 170/200/230 show an extra `Analitik Produk` page with charts, which contradicts the locked 46-frame PRD (`DOC-01`/`DOC-02`), the no-decorative-charts rule, and `DOC-04` (no analytics endpoints). *Recommended default:* Omit `Analitik Produk` from `AdminLayout` and `A01` so the app strictly matches the 46-frame contract and `DOC-04`.
3. **Frontend Scaffold Location, Package Manager & UI Libraries (`DS-OD-03`):** Confirm initializing Vite + React + TypeScript inside **`frontend/`** (matching `DOC-03` and BE-01's `backend/`), using **`npm`** (since `pnpm` is not installed locally), with **Tailwind CSS + Lucide React + Radix Primitives (or shadcn/ui) + Motion** (and `Lenis` optional for `P01`/`P05`). *Recommended default:* `frontend/` with `npm`, Vite + React 19 + TS + Tailwind CSS + React Router + `lucide-react` + `@radix-ui/react-dialog` (or shadcn/ui primitives) + `motion`.
4. **Public Profession Detail Param & Sort (`API-OD-03`, `DS-OD-02`):** Should `P05` (`/profesi/:slug`) resolve by `slug` (matching Figma/`DOC-02`) or numeric `id` (`DOC-04` `/api/public/occupations/{occupationId}`), and will BE-01 support `sort` + `per_page=10` or `20` on `P04`? *Recommended default:* Support `:slugOrId` in `P05` route and confirm `slug` lookup + `sort=name_asc|name_desc` + `per_page=10` with BE-01.
5. **Baseline Approval & Legacy Code Rule (`API-OD-12`):** Confirm that `DOC-00`–`DOC-06` (v1.0) are approved as the working baseline, `feature/fe01-foundation` is the authorized FE-01 branch (or rename/align with `DOC-05`), and clean-room implementation applies (no legacy code reuse without written committee permission).

---

*Pre-flight audit complete. No source files, `package.json`, lockfiles, configurations, or backend files were created or modified. Stopping here for Project Lead / FE-01 & BE-01 decisions.*
