# FE01-A05 — Skill Management Development Phase Report

## 1. Phase

`FE01-A05` — **Skill Management** (`/admin/skill`)

## 2. Scope

Implemented **only Skill Management** (`/admin/skill`) within the existing FE-01 Admin foundation:

- Reused `AdminLayout`, `RequireAuth`, `RequireRole(['admin'])`, `adminApi`, `apiClient`, `normalizeUnknownError`, `Breadcrumb`, `Card`, `ResponsiveDataTable`, `SearchInput`, `Select`, `StatusLabel`, `Pagination`, `Dialog`, `ConfirmDialog`, `FormField`, `ValidationSummary`, `Input`, `Textarea`, `LoadingState`, `EmptyState`, `ErrorState`, `ForbiddenState`, `NoticeBanner`, `Button`, `@/config/skillLevels`, and CareerPath design tokens.
- Implemented server-backed master skill table (**Kode**, **Nama Skill**, **Kategori**, **Kerangka Level**, **Status**, **Aksi**), URL-synced search (`?search=`), category filter (`?category=`), status filter (`?status=`), pagination (`?page=`, `per_page = 20`), primary CTA `"Tambah Skill"`, Create/Edit Skill modal dialog, server-authoritative duplicate/conflict feedback, Archive confirmation via `PUT /api/admin/skills/{id}`, and collapsible configured skill level framework reference (`API-OD-04`).
- Preserved `ROUTES.ADMIN_OCCUPATION_REQUIREMENTS` (`/admin/profesi/:id/persyaratan`) untouched, did **not** modify `backend/`, did **not** touch `P01`–`P07`, `A01`–`A04`, or `FE-02` scopes.

## 3. Source Documents

- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`Skill Management`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & `Skill Management` (`/admin/skill`)
- [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) (`skills`: `id, code, name, category/description, level_framework_ref`, normalized duplicate prevention)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`GET/POST /api/admin/skills`, `GET/PUT /api/admin/skills/{id}`) & `API-OD-04`
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx) (`Skill Management` — FE-01 + BE-01)
- [DOC-00_Global_Master_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.docx)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 & Fase 9
- Remote backend inspection (`origin/feature/be01-career-domain`): `backend/routes/api.php`, `backend/app/Http/Controllers/Admin/AdminSkillController.php`, `backend/app/Http/Requests/Admin/AdminSkillRequest.php`.

## 4. Figma Frame

- **Figma Frame A05 (`Admin / Master Data / Skill`):** heading `Skill`, subtitle `Master skill beserta kerangka levelnya. Sistem mengecek duplikat sebelum skill baru dibuat.`, primary CTA `Tambah Skill`, search kode/nama skill, filter kategori & status, master skill table, duplicate-check sebelum menyimpan, status publikasi.
- **Document Numbering Conflict Recorded:** In `DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`, `MASTER_PROMPT_UI_CareerPath.md` §10.4, and `FRAME_INVENTORY` ([routes.ts](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts)), **Skill Management** (`/admin/skill`) is numbered `A06` while `A05` denotes Occupation Requirement Management (`/admin/profesi/:id/persyaratan`). In Figma & this task brief, **Skill Management** (`/admin/skill`) is referenced as `A05`. Frontend wired **Skill Management** to canonical route `ROUTES.ADMIN_SKILLS` (`/admin/skill`) and left `ROUTES.ADMIN_OCCUPATION_REQUIREMENTS` (`/admin/profesi/:id/persyaratan`) untouched.

## 5. Branch

`feature/fe01-a05-admin` (local only — NOT pushed, NO PR, NOT merged)

## 6. Base Commit

`7fe6a4b` (`frontend/integration` — `Merge pull request #6 from ragalearn/feature/fe01-02-public`)

## 7. Implementation Commit

`6a90057` (`feat(fe01-a05): implement A05`)

## 8. Report Commit

Dedicated commit on `feature/fe01-a05-admin`: `docs(fe01-a05): add A05 development phase report` (recorded cleanly in git history immediately following `6a90057`).

## 9. Files Changed

| File | Status | Purpose |
|---|---|---|
| [skill.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/skill.ts) | Modified | Made `SkillDto.code` nullable (`string | null`) and added `AdminSkillListQuery` and `AdminSkillFormPayload`. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Extended `adminApi.getSkills` with `category` and `status` filters; added `getSkillDetail`, `createSkill`, and `updateSkill` targeting `/api/admin/skills`. |
| [AdminSkillsPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminSkillsPage.tsx) | Created | Implemented Skill Management page (`/admin/skill`) with search/category/status filtering, pagination, Create/Edit/Archive flows, server duplicate handling, level reference, and all UI states. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Wired `ROUTES.ADMIN_SKILLS` (`/admin/skill`) to `AdminSkillsPage` inside `RequireAuth` → `RequireRole(['admin'])` → `AdminLayout`. |
| [admin-skills.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-skills.test.tsx) | Created | Added 5 Vitest + Testing Library specs covering guards, loading/table/level framework, search/filter/pagination/retry, validation & `409` duplicate flow, and Edit/Archive confirmation. |
| [FE01-A05_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-A05_DEVELOPMENT_PHASE_REPORT.md) | Created | This phase report. |

## 10. Route

- **Route:** `/admin/skill` (`ROUTES.ADMIN_SKILLS`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Connected Link:** `Antrean Review` → `/admin/review` (`ROUTES.ADMIN_REVIEW`)

## 11. API Endpoints

- `GET /api/admin/skills` (`adminApi.getSkills`, query params `{ search?, category?, status?, page?, per_page: 20 }`)
- `POST /api/admin/skills` (`adminApi.createSkill`)
- `GET /api/admin/skills/{id}` (`adminApi.getSkillDetail`)
- `PUT /api/admin/skills/{id}` (`adminApi.updateSkill` — used both for Edit and Archive via `publication_status: 'Archived'`)

No uncontracted `/archive`, `/restore`, `/check-duplicate`, or `DELETE` endpoints were invented.

## 12. Request / Response DTO

- **List/Detail Response (`SkillDto`):** `{ id, code, name, category, description, level_framework_ref?, publication_status? }` + `PaginationMeta` (`current_page`, `per_page`, `total`, `last_page`).
- **List Query (`AdminSkillListQuery`):** `{ search?, category?, status?, page?, per_page? }`.
- **Create / Update Request (`AdminSkillFormPayload`):** `{ code, name, category, description, level_framework_ref, publication_status? }`.

## 13. Contract Alignment

- **Frontend Contract (`DOC-04` §11.2 + [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts)):** Uses `/api/admin/skills` and `/api/admin/skills/{id}` with `category`, `level_framework_ref`, `publication_status` (`Draft | Review | Published | Archived`), and query filters `search`, `category`, `status`, `page`, `per_page`.
- **Observed Remote BE-01 Drift (`origin/feature/be01-career-domain`):**
  1. **Route prefix:** BE-01 currently mounts `/api/admin/master-data/skills` instead of `DOC-04`'s `/api/admin/skills`.
  2. **Strict `#[FailOnUnknownFields]` in `AdminSkillRequest`:** BE-01 accepts only `{ code, name, description }`, rejecting `category`, `level_framework_ref`, and `publication_status`.
  3. **Missing filter params:** `AdminSkillController@index` supports `search`, `page`, `per_page`, but not `category` or `status`.
  4. **Destroy vs Archive governance:** BE-01 registers `DELETE /api/admin/master-data/skills/{skill}` (409 when referenced by `occupation_skills`), whereas `DOC-04` §11.2 & `DOC-02` expect status-based governance (`PUT /api/admin/skills/{id}`) rather than hard delete.
- Frontend remained strictly aligned to `DOC-04` and did **not** adapt endpoints or DTOs to unaligned BE-01 WIP routes.

## 14. Skill Level Framework Handling

- Displayed `level_framework_ref` in the table without fabricating or locking a backend enum.
- Added an optional collapsible `"Referensi Kerangka Level Skill"` card driven by `CONFIGURED_SKILL_LEVELS` and `UNKNOWN_SKILL_LEVEL_OPTION` from [skillLevels.ts](file:///d:/Projects/careerpath-frontend/frontend/src/config/skillLevels.ts), explicitly preserving `Unknown / Belum Ada Informasi` (`null`) separately from `Level 0 — Belum Dimiliki` while keeping final scale ratification under `API-OD-04`.
- Create/Edit dialog treats `level_framework_ref` as an optional nullable text reference (`string | null`) so no business rule is invented client-side.

## 15. Duplicate-Check Handling

- No client-side similarity or string-matching heuristic was written.
- Duplicate detection relies strictly on server responses to `POST /api/admin/skills` and `PUT /api/admin/skills/{id}`.
- When the server returns `409 Conflict` (`kind === 'conflict'`) or a duplicate-related validation message, the dialog stays open, shows a clear warning banner (`Potensi Duplikat Skill Terdeteksi`) with normalized message (no raw stack traces), keeps field-level errors inline, and offers `"Cari Skill Terkait di Daftar"` (queries `GET /api/admin/skills?search=...` so the curator can inspect existing skills without inventing an uncontracted force-override API).

## 16. Backend Dependency

1. Align BE-01 route prefix from `/api/admin/master-data/skills` to `DOC-04`'s `/api/admin/skills`.
2. Add `category`, `level_framework_ref`, and `publication_status` persistence/validation to `Skill` / `AdminSkillRequest` and expose `category` / `status` filtering on `GET /api/admin/skills`.
3. Define server-side duplicate check contract (`409 Conflict` / pre-check endpoint or force-create policy if Figma override-with-reason is ratified) and finalize `API-OD-04` skill level framework schema.
4. Start local Laravel backend (`http://127.0.0.1:8000`) for live HTTP verification.

## 17. UI States

- **Loading:** `LoadingState variant="table"` (`SkeletonTableRows`) while fetching.
- **Success:** `ResponsiveDataTable` + `Pagination` (`per_page = 20`) + `NoticeBanner` (`tone="success"`) on create/update/archive.
- **Empty:** Contextual `EmptyState` for unfiltered catalog (`"Tambah Skill"`) vs filtered results (`"Reset Filter"`).
- **Error & Retry:** `ErrorState` with normalized message, `request_id`, and `"Coba Lagi"`.
- **Forbidden (`403`):** `ForbiddenState` (`"Akses Tidak Diizinkan"`).
- **Validation & Duplicate Conflict:** `ValidationSummary` + inline `FormField` errors; dedicated conflict banner with `"Cari Skill Terkait di Daftar"`.
- **Confirmation:** `ConfirmDialog` (`"Arsipkan Skill Ini?"`) before archiving via `PUT /api/admin/skills/{id}`.

## 18. Accessibility

- Verified semantic `<h1>`, `<table>`/`<dl>` responsive semantics, explicit `<label htmlFor>` / `aria-label` on action buttons (`Edit skill ...`, `Arsipkan skill ...`), `aria-expanded` on framework toggle, `aria-invalid`, `role="status"`, `role="alert"`, Radix Dialog focus trap & `Escape` closing, and non-color-only `StatusLabel`.
- Verified headless Chrome keyboard `Tab` focus rings rendered as `2px solid rgb(11, 116, 118)` (`#0B7476`).

## 19. Responsive

Verified in headless Chrome against `http://localhost:5173/admin/skill` (`dev_preview_admin`):

- **Desktop (`1440x900`):** `scrollWidth: 1440`, `innerWidth: 1440`, `overflow: false`.
- **Tablet (`768x900`):** `scrollWidth: 753`, `innerWidth: 768`, `overflow: false`.
- **Mobile (`390x844`):** `scrollWidth: 390`, `innerWidth: 390`, `overflow: false`, drawer opens and closes cleanly (`openedDrawerCount: 2` → `closedDrawerCount: 1`).

## 20. Motion / Reduced-Motion

- Used subtle `motion.div` entrance (`160ms easeOut`) gated by `useReducedMotion()` (`prefers-reduced-motion: reduce` verified `true` in headless Chrome) alongside Radix `Dialog` transitions without theatrical or decorative animations.

## 21. Automated Verification (After Final Code Edit)

| Check | Command | Result |
|---|---|---|
| Lint | `npm --prefix frontend run lint` (`oxlint`) | **PASS** (`0 warnings, 0 errors`, 82 files, 116 rules) |
| Typecheck | `npm --prefix frontend run typecheck` (`tsc -b --noEmit`) | **PASS** (exit code `0`) |
| Tests | `npm --prefix frontend run test` (`vitest run`) | **PASS** (`6` test files, `22/22` tests passed — includes `5/5` skill management specs) |
| Build | `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** (`vite build` exit code `0`) |

## 22. Browser Verification

Executed via headless Chrome (`chrome.exe --headless=new` over CDP) on `http://localhost:5173/admin/skill`:

- Guest access redirected to `/masuk`; non-admin (`dev_preview_user`) blocked at `/403` (`Akses Tidak Diizinkan`).
- Admin preview session (`dev_preview_admin`) rendered `<h1>Skill</h1>`, subtitle, `"Tambah Skill"` button, `#a05-skill-search`, `#a05-skill-category-filter`, `#a05-skill-status-filter`, `ErrorState` + `"Coba Lagi"` retry, level framework toggle (`Level 0 — Belum Dimiliki` + `Belum Ada Informasi (Unknown)`), search URL sync `?search=sql` firing `GET http://127.0.0.1:8000/api/admin/skills?per_page=20&search=sql&page=1`, Create dialog validation (`3` alerts, `0` POST calls) + `Escape` close, `#0B7476` focus rings, and 0 horizontal overflow across `1440x900`, `768x900`, and `390x844`.

## 23. Console / Network Result

- **Console errors:** `0`
- **Uncaught JS exceptions:** `0`
- **Network requests:** Only expected `GET http://127.0.0.1:8000/api/admin/skills` (+ `OPTIONS` preflight); failed with `net::ERR_CONNECTION_REFUSED` because local Laravel backend (`http://127.0.0.1:8000`) is offline (`BE: 0`).

## 24. Known Limitations

- Live E2E skill listing, filtering, duplicate `409` responses, create/edit persistence, and `Archived` updates could not be exercised against a live backend (`BE: 0` + BE-01 contract drift above).
- Built-in Antigravity `browser` subagent hit quota `429`; headless Chrome CDP verification covered UI, responsive, keyboard, and network behavior directly.

## 25. Open Decisions

1. **Frame Numbering Alignment (`A05` vs `A06`):** Reconcile Figma label (`A05 = Skill`) with `DOC-01`–`DOC-05` / `FRAME_INVENTORY` (`A05 = Occupation Requirement Management`, `A06 = Skill Management`) before upcoming `Occupation Requirement Management` task.
2. **`API-OD-04` Skill Level Framework:** Finalize level scale, labels, and schema reference structure (`level_framework_ref`).
3. **Duplicate Override Policy:** Confirm whether backend supports only `409` rejection or an explicit pre-check / override-with-reason contract.

## 26. Final Verdict

**PASS — BACKEND DEPENDENCY PENDING**

Frontend Skill Management implementation on `/admin/skill`, guards, `DOC-04` API integration, server-authoritative duplicate handling, `API-OD-04` config-driven level reference, responsive layouts (`1440`/`768`/`390`), accessibility (`#0B7476`, `reduced-motion`), `oxlint`, `tsc`, `vitest` (`22/22`), `vite build`, and headless Chrome live checks all **PASS**; live E2E persistence awaits BE-01 alignment with `DOC-04` and a running Laravel backend.

## 27. Working Tree Status

Clean after report commit (`git status --short` empty; local branch `feature/fe01-a05-admin` only).
