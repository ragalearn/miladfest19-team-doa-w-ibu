# FE01-05 — P05 Public Profession Detail Development Phase Report

- **Phase / Frame ID:** `FE01-05` / `P05 — Public Profession Detail` (`/profesi/:slug`)
- **Branch:** `feature/fe01-05-public` (branched locally from `frontend/integration` @ `7fe6a4b`; **LOCAL ONLY — NOT pushed, NO PR, NOT merged**)
- **Role / Owner:** `FE-01`
- **Date:** `2026-12-05`
- **Final Verdict:** **BLOCKED**

---

## 1. Frontend Implementation

Implemented **only P05 Public Profession Detail** (`/profesi/:slug`) inside the FE-01 foundation:

- **Files Changed:**
  - [ProfessionDetailPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/public/ProfessionDetailPage.tsx) — created P05 page reusing `PublicLayout`, `Breadcrumb`, `Button`, `Card`, `Badge`, `NoticeBanner`, `Skeleton`, `ErrorState`, `NotFoundState`, `useAuth`, `formatDateWib`, `formatValueOrUnavailable`, and shared `publicApi`.
  - [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) — connected `ROUTES.PROFESSION_DETAIL` (`/profesi/:slug`) to `ProfessionDetailPage`.
  - [profession-detail.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/profession-detail.test.tsx) — added 3 integration specs verifying guest read access, full section rendering, `Required` vs `Recommended` separation, conditional regulation gating, `"belum tersedia"` fallback behavior, `404 NotFoundState`, and network/server `ErrorState` + retry recovery.
  - [FE01-05_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-05_DEVELOPMENT_PHASE_REPORT.md) — created this report.
- **Sections & Domain Rules Implemented:**
  - **Breadcrumb & Back Navigation:** `Beranda > Daftar Profesi > {occupation.name}` plus `"← Kembali ke Daftar Profesi"` (`ROUTES.PROFESSIONS`).
  - **1. Ringkasan:** Taxonomy badges (`category`, `subcategory`, `group`, or `"Bidang belum tersedia"`), optional code, `<h1>` occupation title, `summary`, and `description`.
  - **2. Peran dan aktivitas:** Progressive list of `activities` and `responsibilities` (never guessed when empty → `"Belum tersedia"`).
  - **3. Lingkungan kerja:** `workplace_summary` paired with mandatory neutral `NoticeBanner` (`"Informasi ini menjelaskan jenis industri dan suasana lingkungan kerja profesi, bukan informasi lowongan atau rekrutmen."`).
  - **4. Pendidikan:** Strictly separates **Persyaratan Pendidikan Wajib** (`is_mandatory: true`) from **Jalur Pendidikan Relevan & Disarankan** (`is_mandatory: false`), displaying relationship type (`Formal` / `Relevant` / `Alternative`), level, and rationale.
  - **5. Skill:** Strictly separates **Skill Wajib** (`requirement_type: 'Required'`) from **Skill Disarankan** (`requirement_type: 'Recommended'`), displaying target level (`"Target level belum tersedia"` when `null` — never coerced to `0`), priority, and rationale.
  - **6. Pengalaman & 7. Pengembangan:** Renders `experience_notes` and `development_summary` with `"Belum tersedia"` fallback wording (without routine certification prompts or client-side scoring).
  - **8. Informasi regulasi:** Rendered **only** when `regulation_note.is_regulated === true` **and** at least one official source (`source_name` or validated `http(s)` `source_url`) is provided by the backend, complete with `verified_at` via `formatDateWib`.
  - **9. Profesi terkait:** Links each related occupation via `buildPath.professionDetail(rel.slug)` without hardcoded related entries.
  - **10. Sumber:** Lists `sources` (`source_name`, safe external link when valid URL exists, `source_type`, `formatDateWib(verified_at)`).
  - **11. CTA sesuai desain:** Guest users read full Published content without forced login and see `"Daftar untuk Analisis Personal"` (`ROUTES.REGISTER`) + `"Masuk"` (`ROUTES.LOGIN`) forwarding target origin; authenticated `user` sessions see `"Cek Kesiapan Profesi Ini"` (`buildPath.readiness(occupation.id)`) + `"Mulai Pencocokan"` (`ROUTES.APP_MATCHING`).

---

## 2. API Contract Status

Per [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §6.2, [DECISION_LOG.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/DECISION_LOG.md) (`API-OD-03`), [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts), and [public.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/public.api.ts):

| Contract Item | Endpoint | Contract Status | Notes |
|---|---|---|---|
| Public occupation detail by slug | `GET /api/public/occupations/{slug}` (`publicApi.getOccupationBySlug`) | **Frozen (`API-OD-03` + `DOC-04` §6.2)** | Returns Published `OccupationDetailDto` (`id`, taxonomy refs, summary/description, activities, responsibilities, workplace, education, skill requirements, experience, development, regulation note, related occupations, sources). Missing data expected as `null`/empty arrays. |

---

## 3. Remote Backend Readiness (`origin/feature/be01-career-domain` @ `eb164ae`)

Inspected via `git show origin/feature/be01-career-domain:backend/routes/api.php`, migrations, and controllers:

| P05 Item | Endpoint / Data Domain | Readiness Status | Evidence from Remote Backend |
|---|---|---|---|
| Occupation detail lookup by slug | `GET /api/public/occupations/{slug}` | **CONTRACT ONLY / NOT FOUND** | `occupations.slug` unique column exists in DB migration, but **no public detail route** exists in `backend/routes/api.php`. |
| Related / education / experience / development / regulation / sources payloads | Embedded detail payload / supporting public data | **CONTRACT ONLY / NOT FOUND** | Only `skills` and `occupation_skills` migrations exist in BE-01 DB baseline so far; education programs, workplaces, development guides, data sources, and regulation tables/endpoints are not yet present. |

---

## 4. Automated Verification (After Final Edit)

| Check | Command | Outcome | Scope / Result |
|---|---|---|---|
| Lint | `npm --prefix frontend run lint` (`oxlint`) | **PASS** | `0 warnings, 0 errors` across 82 files |
| Typecheck | `npm --prefix frontend run typecheck` (`tsc -b --noEmit`) | **PASS** | Exit code `0` |
| Unit & Integration Tests | `npm --prefix frontend run test` (`vitest run`) | **PASS** | `6` test files, `20` tests passed (includes all 3 new P05 tests in `profession-detail.test.tsx`) |
| Production Build | `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | `dist/` built cleanly (`vite v8.4.1`, exit code `0`) |

---

## 5. Browser Verification

- **Status:** **BLOCKED**
- **Reason:** Per reviewer decision (Option 2 following `RESOURCE_EXHAUSTED 429` quota exhaustion on `browser` subagent `flash` model), automated `browser` subagent verification was **not** executed for P05. Section structure, guest access, conditional regulation rendering, missing-value fallbacks, 404/error states, and links are covered via Vitest + React Testing Library specs.

---

## 6. Live API Verification

- **Status:** **BLOCKED**
- **Reason:** `GET /api/public/occupations/{slug}` (and underlying education, workplace, development, regulation, and verification source domains) do **not** exist yet on `origin/feature/be01-career-domain:backend/routes/api.php`.

---

## 7. Blockers

1. **Missing BE-01 Public Occupation Detail Endpoint & Related Domain Tables (`BE-01`):**
   - `GET /api/public/occupations/{slug}` (`API-OD-03` / `DOC-04` §6.2) and supporting detail fields (related occupations, education, experience, development, regulation, sources) are **CONTRACT ONLY / NOT FOUND** on `origin/feature/be01-career-domain`.
2. **Browser Subagent Quota Exhausted (`429`):**
   - `browser` subagent unavailable without switching models; live browser visual/responsive inspection remains pending.

---

## 8. Final Verdict

**BLOCKED** — P05 frontend implementation, `lint`, `typecheck`, `vite build`, and Vitest + Testing Library integration tests (`20/20`) **PASS** on `feature/fe01-05-public`, while **live API integration and browser verification remain BLOCKED** until BE-01 implements `GET /api/public/occupations/{slug}` + domain relations and browser verification is run.
