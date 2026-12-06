# FE01-A03 — A03 Admin Occupation Management Development Phase Report

## 1. Phase

`FE01-A03` — `A03 — Occupation Management` (`/admin/profesi`)

## 2. Scope

Implemented **only A03 Occupation Management** (`/admin/profesi`) within the existing FE-01 Admin foundation:

- Reused `AdminLayout`, `RequireAuth`, `RequireRole(['admin'])`, `adminApi.getOccupations()`, `adminApi.archiveOccupation()`, `ResponsiveDataTable`, `SearchInput`, `Select`, `StatusLabel`, `Pagination`, `ConfirmDialog`, `LoadingState`, `EmptyState`, `ErrorState`, `ForbiddenState`, `NoticeBanner`, `Badge`, `Button`, and CareerPath design tokens.
- Implemented occupation listing table displaying **Nama Profesi**, **Kode**, **Grup**, **Status Publikasi**, and **Sumber** with URL-synced search (`?search=`), status filter (`?status=`), pagination (`?page=`, `per_page = 20`), primary CTA `"Tambah Profesi"` (`ROUTES.ADMIN_OCCUPATION_NEW`), row actions `"Persyaratan"` (`A05`), `"Edit"` (`A04`), and `"Arsip"` (`ConfirmDialog` calling `POST /api/admin/occupations/{id}/archive`), plus link to `"Antrean Review"` (`A14`).
- Did **not** implement `A04` (`/admin/profesi/baru`, `/admin/profesi/:id`), `A05` (`/admin/profesi/:id/persyaratan`), `A02`, `A06`–`A20`, or modify `backend/`.

## 3. Source Documents

- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §8.3 (`A03 — Occupation Management`)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`Occupations dan requirements`)
- [DOC-00_Global_Master_Prompt.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.md)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [DECISION_LOG.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/DECISION_LOG.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 (`A03`)
- Remote backend inspection (`origin/feature/be01-career-domain`): `backend/routes/api.php`, `AdminOccupationController.php`, `AdminOccupationRequest.php`.

## 4. Branch

`feature/fe01-a03-admin` (local only — NOT pushed, NO PR, NOT merged)

## 5. Base Commit

`7fe6a4b` (`frontend/integration` — `Merge pull request #6 from ragalearn/feature/fe01-02-public`)

## 6. Implementation Commit

`1513c71` (`feat(fe01-a03): implement A03`)

## 7. Files Changed

| File | Status | Purpose |
|---|---|---|
| [AdminOccupationsPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminOccupationsPage.tsx) | Created | A03 Admin Occupation Management page with table, search, status filter, pagination, links to A04/A05/A14, archive `ConfirmDialog`, and full UI states. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Wired `ROUTES.ADMIN_OCCUPATIONS` (`/admin/profesi`) to `AdminOccupationsPage` under `RequireAuth`, `RequireRole(['admin'])`, and `AdminLayout`. |
| [occupation.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/occupation.ts) | Modified | Added optional `group_id`, `source_name`, and `sources` display properties to `OccupationSummaryDto` without breaking existing consumers. |
| [admin-occupations.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-occupations.test.tsx) | Created | Added 4 Vitest + Testing Library specs covering `403` guard, API listing + `A04`/`A05` links, search/pagination/empty/archive `ConfirmDialog`, and `ErrorState` + retry. |
| [FE01-A03_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-A03_DEVELOPMENT_PHASE_REPORT.md) | Created | This phase report. |

## 8. Route

- **Primary Route:** `/admin/profesi` (`ROUTES.ADMIN_OCCUPATIONS`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Target Links:**
  - `A04` Create: `/admin/profesi/baru` (`ROUTES.ADMIN_OCCUPATION_NEW`)
  - `A04` Edit: `/admin/profesi/:id` (`buildPath.adminOccupationEdit(row.id)`)
  - `A05` Requirements: `/admin/profesi/:id/persyaratan` (`buildPath.adminOccupationRequirements(row.id)`)
  - `A14` Review Queue: `/admin/review` (`ROUTES.ADMIN_REVIEW`)
  - `A01` Admin Home: `/admin` (`ROUTES.ADMIN_HOME`)

## 9. API Endpoints

- `GET /api/admin/occupations` (`adminApi.getOccupations`, query params `search`, `status`, `page`, `per_page: 20`)
- `POST /api/admin/occupations/{id}/archive` (`adminApi.archiveOccupation`)

No uncontracted `DELETE` or custom endpoints were invented.

## 10. DTO / Types

- Canonical `OccupationSummaryDto` (`id`, `code?`, `slug`, `name`, `category`, `subcategory?`, `group?`, `group_id?`, `short_description`, `activity_summary`, `workplace_summary`, `source_name?`, `sources?`, `publication_status?`)
- `PaginationMeta` (`current_page`, `per_page`, `total`, `last_page`)
- `PublicationStatus` (`Draft` | `Review` | `Published` | `Archived`)

## 11. Contract Alignment

- Frontend aligns strictly with `DOC-04` §11.2, existing FE-01 `API_ENDPOINTS.ADMIN` (`/admin/occupations`, `/admin/occupations/{id}/archive`), and `adminApi.getOccupations()` / `adminApi.archiveOccupation()`.
- **Observed Remote BE-01 Drift (`origin/feature/be01-career-domain` vs `DOC-04` / FE-01 Foundation):**
  1. **Route prefix:** BE-01 currently mounts `/api/admin/master-data/occupations` instead of `DOC-04`'s `/api/admin/occupations`.
  2. **Archive endpoint:** `POST /api/admin/occupations/{id}/archive` (`DOC-04` §11.2) is not yet registered in BE-01 `routes/api.php`.
  3. **Status filter query param & casing:** Existing `adminApi.getOccupations()` sends `status` (`Draft | Review | Published | Archived`) whereas BE-01 `AdminOccupationController@index` filters by `publication_status` (lowercase `'draft' | 'review' | 'published' | 'archived'`).
  4. **Summary relation fields:** BE-01 `AdminOccupationController@index` returns raw `Occupation` rows (`group_id`, without expanded `group.name` or `source_name`/`sources`). `AdminOccupationsPage` displays `group.name` or `"Grup #{group_id}"` fallback and `"Belum tersedia"` for missing source safely.

## 12. Backend Dependencies

1. Align BE-01 occupation routes to `DOC-04` §11.2 (`/api/admin/occupations` and `POST /api/admin/occupations/{id}/archive`) or ratify a contract change across `DOC-04` & `endpoints.ts`.
2. Standardize `status` vs `publication_status` filter param and `PublicationStatus` casing between BE-01 and FE-01.
3. Expose `group` and `sources` summary relations on `GET /api/admin/occupations` per `DOC-02` A03 requirements.
4. Start local Laravel runtime (`http://127.0.0.1:8000`) for live HTTP verification.

## 13. UI States

- **Loading:** `LoadingState variant="table"` (`SkeletonTableRows`) while loading.
- **Success:** `ResponsiveDataTable` + `Pagination` (`per_page = 20`) + `NoticeBanner tone="success"` on archive.
- **Empty:** Contextual `EmptyState` for unfiltered empty catalog (`"Tambah Profesi"`) vs filtered empty results (`"Reset Filter Profesi"`).
- **Error & Retry:** `ErrorState` showing normalized user-friendly message, `request_id`, and `"Coba Lagi"` retry button.
- **Forbidden (`403`):** `ForbiddenState` (`"Akses Tidak Diizinkan"`).
- **Confirmation & Not Found (`404`):** `ConfirmDialog` (`"Ya, Arsipkan"` / `"Batal"`) before archiving; clear `404` message on stale archive without raw backend trace.

## 14. Accessibility

- Verified semantic `<h1>`, `<h2>`, `<label>` bindings (`Cari profesi`, `Status publikasi`), `aria-label` on row Edit/Archive links/buttons, `role="status"` loading, `role="alert"` error banners, and non-color-only `StatusLabel` badges.
- Verified keyboard `Tab` progression in headless Chrome with `#0B7476` (`rgb(11, 116, 118)`, `2px solid`) visible focus rings across inputs, selects, buttons, and links.
- Verified `prefers-reduced-motion: reduce` (`animationDuration: 1e-05s`).

## 15. Responsive

Verified via headless Chrome on `http://localhost:5173/admin/profesi`:

- **Desktop (`1440x900`):** `scrollWidth = 1440 <= 1440` (`overflow: false`), `AdminLayout` sidebar (`sidebarCount: 1`), zero `"Analitik Produk"`.
- **Tablet (`768x900`):** `scrollWidth = 768 <= 768` (`overflow: false`), mobile/tablet drawer opens/closes with `overflowWithDrawer: false`.
- **Mobile (`390x844`):** `scrollWidth = 390 <= 390` (`overflow: false`), mobile/tablet drawer opens/closes with `overflowWithDrawer: false`.

## 16. Automated Verification (After Final Code Edit)

| Check | Command | Result |
|---|---|---|
| Lint | `npm --prefix frontend run lint` (`oxlint`) | **PASS** (`0 warnings, 0 errors`, 82 files) |
| Typecheck | `npm --prefix frontend run typecheck` (`tsc -b --noEmit`) | **PASS** (exit code `0`) |
| Tests | `npm --prefix frontend run test` (`vitest run`) | **PASS** (`6` files, `21` tests passed; includes 4 A03 specs) |
| Build | `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** (`vite build` exit code `0`) |

## 17. Browser Verification

Executed via headless Chrome (`chrome.exe --headless=new` over CDP) on `http://localhost:5173/admin/profesi`:

- Unauthenticated visit redirects to `/masuk`; non-admin (`dev_preview_user`) rejected with `/403`.
- Admin (`dev_preview_admin`) renders `<h1>Manajemen Profesi</h1>`, `"Tambah Profesi"` link, `#a03-search`, `#a03-status-filter`, `ErrorState` + `"Coba Lagi"` retry, search `?search=perawat` triggering `GET http://127.0.0.1:8000/api/admin/occupations?per_page=20&search=perawat&page=1`, 0 overflow at `1440x900`/`768x900`/`390x844`, `#0B7476` focus rings, and reduced motion.

## 18. Console / Network Result

- **Console errors:** `0`
- **Uncaught JS exceptions:** `0`
- **Network requests:** Only expected `GET /api/admin/occupations` (+ `OPTIONS` preflight); failed with `net::ERR_CONNECTION_REFUSED` because local backend `http://127.0.0.1:8000` is offline.

## 19. Known Limitations

- Live E2E occupation listing, archive mutation, and `A04`/`A05` page content require live backend runtime + remaining `A04`/`A05` pages.
- Built-in Antigravity `browser` subagent remains rate-limited (`429`); local headless Chrome CDP verification was run instead.

## 20. Open Decisions

1. **BE-01 vs DOC-04 Alignment:** Resolve route prefix (`/admin/occupations` vs `/admin/master-data/occupations`), `status` vs `publication_status` query param + TitleCase/lowercase enum casing, `POST /api/admin/occupations/{id}/archive`, and expanded `group`/`sources` fields.
2. **Archive Child Impact Policy (`API-OD-11`):** Confirm server-side archive rules and historical snapshot preservation response details.

## 21. Final Verdict

**PASS — BACKEND DEPENDENCY PENDING**

A03 Occupation Management frontend implementation, `AdminLayout` + guard integration, `DOC-04` occupation list/archive API integration, responsive layout (`1440`/`768`/`390`), accessibility (`#0B7476`, `reduced-motion`), `oxlint`, `tsc`, `vitest` (`21/21`), `vite build`, and headless Chrome checks all **PASS**; live E2E persistence awaits BE-01 alignment with `DOC-04` and a running backend server.
