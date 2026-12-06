# FE01-A04 — A04 Occupation Form Development Phase Report

## 1. Phase

`FE01-A04` — `A04 — Occupation Form` (`/admin/profesi/baru` & `/admin/profesi/:id`)

## 2. Scope

Implemented **only A04 Occupation Form** (`/admin/profesi/baru` and `/admin/profesi/:id`) within the existing FE-01 Admin foundation:

- Reused `AdminLayout`, `RequireAuth`, `RequireRole(['admin'])`, `adminApi`, `apiClient`, `normalizeUnknownError`, `Breadcrumb`, `Card`, `FormField`, `ValidationSummary`, `Input`, `Textarea`, `Select`, `Button`, `StatusLabel`, `ConfirmDialog`, `NoticeBanner`, `Skeleton`, `ErrorState`, `ForbiddenState`, `NotFoundState`, and CareerPath design tokens.
- Implemented Create (`/admin/profesi/baru`) and Edit (`/admin/profesi/:id`) form modes covering **Identitas Profesi**, **Taksonomi Induk (cascading Kategori → Subkategori → Grup)**, **Deskripsi, Aktivitas, Tanggung Jawab & Lingkungan Kerja**, and **Sumber Referensi & Verifikasi**, plus differentiated **Simpan sebagai Draft** (`Draft`) and **Kirim untuk Review** (`Review`) actions, Archive confirmation (`ConfirmDialog`), and navigation links to `A03`, `A05`, and `A14`.
- Did **not** implement `A01`–`A03`, `A05`–`A20`, `FE-02` screens, or modify `backend/`.

## 3. Source Documents

- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`A04 — Occupation Form`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & `A04 — Occupation Form`
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`GET/POST /api/admin/occupations`, `GET/PUT /api/admin/occupations/{id}`, `POST /api/admin/occupations/{id}/archive`)
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx) (`A04`)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [DECISION_LOG.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/DECISION_LOG.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 (`A04`) & Fase 9
- Remote backend inspection (`origin/feature/be01-career-domain`): `backend/routes/api.php`, `backend/app/Http/Controllers/Admin/AdminOccupationController.php`, `backend/app/Http/Requests/Admin/AdminOccupationRequest.php`.

## 4. Branch

`feature/fe01-a04-admin` (local only — NOT pushed, NO PR, NOT merged)

## 5. Base Commit

`7fe6a4b` (`frontend/integration` — `Merge pull request #6 from ragalearn/feature/fe01-02-public`)

## 6. Implementation Commit

`ca50205` (`feat(fe01-a04): implement A04`)

## 7. Files Changed

| File | Status | Purpose |
|---|---|---|
| [occupation.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/occupation.ts) | Modified | Added `AdminOccupationSourceInput` and `AdminOccupationFormPayload` DTOs per `DOC-04` §11.2. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Added `getSubcategories`, `getOccupationGroups`, `createOccupation`, and `updateOccupation` against `API_ENDPOINTS.ADMIN`. |
| [AdminOccupationFormPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminOccupationFormPage.tsx) | Created | Implemented A04 Occupation Form for Create (`/admin/profesi/baru`) and Edit (`/admin/profesi/:id`) with full UI states, cascading taxonomy, validation, Draft vs Review submission, and Archive dialog. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Wired `ROUTES.ADMIN_OCCUPATION_NEW` and `ROUTES.ADMIN_OCCUPATION_EDIT` to `AdminOccupationFormPage` under `RequireAuth`, `RequireRole(['admin'])`, and `AdminLayout`. |
| [admin-occupation-form.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-occupation-form.test.tsx) | Created | Added 6 Vitest + Testing Library specs covering `403` guard, slug auto-generation, taxonomy cascading & invalid-submit blocking, Draft vs Review, Edit prefill + `422` mapping + Archive, `404` state, and taxonomy retry. |
| [FE01-A04_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-A04_DEVELOPMENT_PHASE_REPORT.md) | Created | This phase report. |

## 8. Routes

- **Create Route:** `/admin/profesi/baru` (`ROUTES.ADMIN_OCCUPATION_NEW`)
- **Edit Route:** `/admin/profesi/:id` (`ROUTES.ADMIN_OCCUPATION_EDIT`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Connected Navigation Links:**
  - `A03` Daftar Profesi: `/admin/profesi` (`ROUTES.ADMIN_OCCUPATIONS`)
  - `A05` Kelola Persyaratan (Edit mode): `/admin/profesi/:id/persyaratan` (`buildPath.adminOccupationRequirements(id)`)
  - `A14` Antrean Review (when status is `Review`): `/admin/review` (`ROUTES.ADMIN_REVIEW`)

## 9. API Endpoints

- `GET /api/admin/categories` (`adminApi.getCategories`)
- `GET /api/admin/subcategories` (`adminApi.getSubcategories`)
- `GET /api/admin/occupation-groups` (`adminApi.getOccupationGroups`)
- `GET /api/admin/data-sources` (`adminApi.getDataSources`, optional catalog helper; non-blocking when unavailable)
- `POST /api/admin/occupations` (`adminApi.createOccupation`)
- `GET /api/admin/occupations/{id}` (`adminApi.getOccupationDetail`)
- `PUT /api/admin/occupations/{id}` (`adminApi.updateOccupation`)
- `POST /api/admin/occupations/{id}/archive` (`adminApi.archiveOccupation`)

All endpoints align strictly with `DOC-04` and existing `API_ENDPOINTS.ADMIN` in [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts).

## 10. DTO / Types

- Existing DTOs reused: `OccupationDetailDto`, `OccupationSourceVerificationDto`, `CategoryDto`, `SubcategoryDto`, `OccupationGroupDto`, `DataSourceDto`, `PublicationStatus`.
- Added in [occupation.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/occupation.ts):
  - `AdminOccupationSourceInput`: `{ source_name, source_type?, source_url?, verified_at? }`
  - `AdminOccupationFormPayload`: `{ code, slug, name, summary, description, category_id, subcategory_id, group_id, activities, responsibilities, workplace_summary, sources, publication_status: 'Draft' | 'Review' }`

## 11. Form Sections & Controls

1. **Header & Status Bar:** Breadcrumb (`Dashboard Admin` → `Manajemen Profesi` → `Tambah Profesi Baru` / `Edit Profesi`), `StatusLabel` (`Draft` | `Review` | `Published` | `Archived`), code pill (Edit mode), links to `A03`, `A05` (Edit mode), and `A14` (when `Review`).
2. **Bagian 1 — Identitas Profesi:** `Nama Profesi`, `Kode Profesi`, `Slug URL` (auto-suggested from `name` in Create mode until manually edited), `Ringkasan Singkat`.
3. **Bagian 2 — Taksonomi Induk:** Cascading selects `Kategori Bidang` → `Subkategori` → `Grup Profesi`.
4. **Bagian 3 — Deskripsi, Aktivitas, Tanggung Jawab & Lingkungan Kerja:** `Deskripsi Profesi`, dynamic add/remove rows for `Aktivitas Utama` and `Tanggung Jawab Utama`, plus `Ringkasan Lingkungan Kerja`.
5. **Bagian 4 — Sumber Referensi & Verifikasi:** Optional catalog picker from `/admin/data-sources` when populated, plus repeatable source rows (`Nama Sumber`, `Jenis Sumber`, `URL Sumber`, `Tanggal Verifikasi`).
6. **Action Bar:** `Arsipkan Profesi` (Edit mode if not `Archived`), `Batal`, `Simpan sebagai Draft` (`variant="secondary"`), and single primary solid `#0B7476` CTA `Kirim untuk Review` (`variant="primary"`).

## 12. Taxonomy Cascading Rules

- Changing `Kategori Bidang` (`categoryId`) retains `Subkategori` (`subcategoryId`) only if valid under the selected category; otherwise resets `subcategoryId` and `groupId` to `''`.
- Changing `Subkategori` (`subcategoryId`) retains `Grup Profesi` (`groupId`) only if valid under the selected subcategory; otherwise resets `groupId` to `''`.
- In Edit mode, if `detail.category` / `detail.subcategory` / `detail.group` is outside the first taxonomy page, the option is merged cleanly from the API detail snapshot (never hardcoded).
- No hardcoded taxonomy master data exists; options are populated exclusively from `GET /api/admin/categories`, `GET /api/admin/subcategories`, and `GET /api/admin/occupation-groups`.

## 13. Draft vs Kirim untuk Review Rules

- **Simpan sebagai Draft** (`publication_status: 'Draft'`, secondary button): allows saving early editorial progress once mandatory identity and parent taxonomy fields are valid (`name`, `code`, `slug`, `category_id`, `subcategory_id`, `group_id`) plus valid source URLs/names for any non-empty source row. On Create success, replaces route cleanly to `/admin/profesi/:id` so A05 requirements and Archive actions become immediately available.
- **Kirim untuk Review** (`publication_status: 'Review'`, single primary Teal CTA): enforces full completeness across `summary`, `description`, ≥ 1 non-empty activity, ≥ 1 non-empty responsibility, `workplace_summary`, and ≥ 1 named reference source before calling `POST` / `PUT`.

## 14. Validation Rules

- Client-side validation runs before network calls (`0` mutation requests when invalid), populating top `ValidationSummary` (`role="alert"`) and inline `FormField` error messages + `aria-invalid`:
  - `name`: required, ≤ 255 chars
  - `code`: required, ≤ 60 chars, pattern `/^[A-Za-z0-9._-]+$/`
  - `slug`: required, kebab-case pattern `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`
  - `category_id`, `subcategory_id`, `group_id`: required
  - Non-empty source rows: `source_name` required when any row field is filled; `source_url` validated as `http://` or `https://` when present
  - Additional required checks on `Review`: `summary`, `description`, ≥ 1 activity, ≥ 1 responsibility, `workplace_summary`, ≥ 1 valid source
- Server `422` validation errors (`error.errors`) are normalized via `ApiClientError` and mapped back to matching fields and `ValidationSummary`.

## 15. Contract Alignment

- **Frontend Contract (`DOC-04` §11.1–11.2 + `endpoints.ts`):**
  - Uses `/api/admin/categories`, `/api/admin/subcategories`, `/api/admin/occupation-groups`, `/api/admin/data-sources`, `/api/admin/occupations`, `/api/admin/occupations/{id}`, `/api/admin/occupations/{id}/archive`.
  - Expects `PublicationStatus` `'Draft' | 'Review' | 'Published' | 'Archived'` and full `DOC-02` A04 occupation payload (`description`, `activities`, `responsibilities`, `workplace_summary`, `sources`, `category_id`, `subcategory_id`, `group_id`).
- **Observed Current Backend (`origin/feature/be01-career-domain`) Drift:**
  1. **Route prefix & groups path:** BE-01 registers `/api/admin/master-data/categories`, `/api/admin/master-data/subcategories`, `/api/admin/master-data/groups`, `/api/admin/master-data/occupations` instead of `DOC-04`'s `/api/admin/...` and `/api/admin/occupation-groups`.
  2. **Missing archive & source endpoints:** Neither `POST /api/admin/occupations/{id}/archive` nor `/api/admin/data-sources` exists yet in BE-01 `routes/api.php`.
  3. **Strict `#[FailOnUnknownFields]` on `AdminOccupationRequest`:** BE-01 currently accepts only `{ group_id, code, slug, name, summary, publication_status }` with lowercase enum `draft|review|published|archived`, rejecting `description`, `activities`, `responsibilities`, `workplace_summary`, `sources`, `category_id`, and `subcategory_id`.
- Per project rule, FE-01 kept frontend strictly aligned to `DOC-04` and did **not** mutate frontend routes/DTOs to fit unaligned BE-01 WIP routes.

## 16. Backend Dependencies

1. Align BE-01 route paths (`/api/admin/occupations`, `/api/admin/occupations/{id}`, `/api/admin/occupations/{id}/archive`, `/api/admin/categories`, `/api/admin/subcategories`, `/api/admin/occupation-groups`, `/api/admin/data-sources`) with `DOC-04` (or issue a ratified cross-team contract change).
2. Expand `AdminOccupationController` & `AdminOccupationRequest` to persist and return `description`, `activities`, `responsibilities`, `workplace_summary`, `sources`, plus nested `category`/`subcategory`/`group` relations on `GET /api/admin/occupations/{id}`, and standardize `PublicationStatus` casing (`Draft|Review|Published|Archived`).
3. Ensure local Laravel API (`http://127.0.0.1:8000`) is running for live HTTP/E2E testing.

## 17. UI States

- **Loading:** `FormPageSkeleton` while loading initial route / Edit detail.
- **Edit Load Errors:** `404` → `NotFoundState` (`Profesi Tidak Ditemukan` + link to `A03`); `403` → `ForbiddenState`; other errors → `ErrorState` with `request_id` + `"Coba Lagi"`.
- **Taxonomy Failure (non-blocking):** Warning banner `"Daftar taksonomi belum berhasil dimuat dari server."` with `"Muat Ulang Taksonomi"` retry button while keeping form layout inspectable.
- **Validation & Mutation Errors:** `ValidationSummary` (`role="alert"`) + field-level `FormField` alerts, including HTTP `422` mapping and `409`/network error messages without stack traces.
- **Success & Confirmation:** `NoticeBanner` (`tone="success"`) on Draft save, Review submission, and Archive; `ConfirmDialog` (`"Ya, Arsipkan Profesi"` / `"Batal"`) before `POST /archive`.

## 18. Accessibility

- Verified semantic `<h1>`, `CardTitle` hierarchy, explicit `<label htmlFor>` / `aria-label` bindings (`Aktivitas 1` vs `Hapus aktivitas 1`), `aria-invalid`, `role="status"` loading/notices, `role="alert"` validation alerts, and icon+text `StatusLabel`.
- Verified keyboard `Tab` navigation in headless Chrome with `#0B7476` (`rgb(11, 116, 118)`, `2px solid`) focus rings on valid controls (`#B42318` / `rgb(180, 35, 24)` on errored inputs).
- Verified `prefers-reduced-motion: reduce` support (`useReducedMotion()` disables entrance opacity/translate offset and uses `'auto'` scroll behavior).

## 19. Responsive

Verified in headless Chrome against `http://localhost:5173/admin/profesi/baru` (`dev_preview_admin`):

- **Desktop (`1440x900`):** `scrollWidth: 1425`, `innerWidth: 1440`, `overflow: false`.
- **Tablet (`768x900`):** `scrollWidth: 753`, `innerWidth: 768`, `overflow: false`.
- **Mobile (`390x844`):** `scrollWidth: 390`, `innerWidth: 390`, `overflow: false`, drawer open verified (`Buka navigasi admin` → `Tutup menu admin` visible).

## 20. Automated Verification (After Final Code Edit)

| Check | Command | Result |
|---|---|---|
| Lint | `npm --prefix frontend run lint` (`oxlint`) | **PASS** (`0 warnings, 0 errors`, 82 files, 116 rules) |
| Typecheck | `npm --prefix frontend run typecheck` (`tsc -b --noEmit`) | **PASS** (exit code `0`) |
| Tests | `npm --prefix frontend run test` (`vitest run`) | **PASS** (`6` test files, `23` tests passed — includes `6/6` A04 specs) |
| Build | `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** (exit code `0`, `dist/` generated) |

## 21. Browser Verification

Executed via headless Chrome (`chrome.exe --headless=new` over CDP) on local Vite dev server (`http://localhost:5173`):

- Guest access to `/admin/profesi/baru` and `/admin/profesi/21` redirected to `/masuk`.
- Non-admin (`role: 'user'`) access to `/admin/profesi/baru` redirected to `/403` (`Akses Tidak Diizinkan`).
- Admin preview session (`dev_preview_admin`) rendered `/admin/profesi/baru` (`h1: Tambah Profesi Baru`), `Simpan sebagai Draft` & `Kirim untuk Review` buttons, taxonomy unavailability warning, auto-slug generation (`Analis Kebijakan Publik` → `analis-kebijakan-publik`), dynamic activity row addition (`1` → `2`), client validation (`10` summary errors, `0` POST/PUT mutation requests), focus rings, reduced motion, and `/admin/profesi/21` `ErrorState` (`Gagal Memuat Detail Profesi`) while backend was offline.

## 22. Console / Network Result

- **Console errors (`consoleErrors`):** `0`
- **Uncaught JS exceptions (`exceptions`):** `0`
- **Client-validation mutation requests:** `0`
- **Network requests:** Only expected `GET /api/admin/categories`, `/api/admin/subcategories`, `/api/admin/occupation-groups`, `/api/admin/data-sources`, and (on edit route) `/api/admin/occupations/21`; failed with `net::ERR_CONNECTION_REFUSED` because local Laravel backend (`http://127.0.0.1:8000`) was offline (`BE: 0`).

## 23. Known Limitations

- Live E2E `POST /api/admin/occupations`, `GET/PUT /api/admin/occupations/{id}`, `POST /api/admin/occupations/{id}/archive`, and taxonomy hydration could not be executed against a live backend (`http://127.0.0.1:8000` not running + BE-01 contract drift listed above).
- Built-in Antigravity `browser` subagent remains unavailable due to `429` quota exhaustion; browser verification was performed via local headless Chrome CDP script instead.

## 24. Open Decisions

1. **BE-01 vs DOC-04 Alignment:** Align route prefix, `AdminOccupationRequest` fields (`description`, `activities`, `responsibilities`, `workplace_summary`, `sources`, `category_id`, `subcategory_id`), archive endpoint, data-sources endpoint, and `PublicationStatus` enum casing.
2. **Occupation Draft Update Semantics:** Confirm whether saving a `Review` or `Published` occupation as `Draft` via `PUT /api/admin/occupations/{id}` returns item cleanly to `Draft` or requires curation review transition (`A14`).

## 25. Final Verdict

**PASS — BACKEND DEPENDENCY PENDING**

A04 Occupation Form frontend implementation (`/admin/profesi/baru` and `/admin/profesi/:id`), `AdminLayout` & role/auth guards, `DOC-04` contract alignment, responsive layout (`1440x900`, `768x900`, `390x844`), accessibility (`#0B7476` focus rings, `prefers-reduced-motion`), `oxlint` (`0` warnings / `0` errors), `tsc` (`0` errors), `vitest` (`23/23` pass), `vite build`, and headless Chrome live checks all **PASS**; live E2E persistence awaits BE-01 alignment with `DOC-04` and a running backend runtime.
