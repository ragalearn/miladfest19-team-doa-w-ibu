# FE01-A08 — Industry & Workplace Management Development Phase Report

## 1. Feature

`A08` — **Industry and Workplace Type Management** (**Industri dan tempat kerja**, `/admin/industri-tempat-kerja`)

## 2. Canonical Number

- **Canonical Order:** `A08` (konsisten antara `DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`, `MASTER_PROMPT_UI_CareerPath.md`, Figma Page 157, dan [`FRAME_INVENTORY`](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts#L131)).

## 3. Source Documents

- [DOC-00_Global_Master_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.docx)
- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`A08 — Industry and Workplace Type Management`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & §766–778 (`A08`)
- [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) (`industries`, `workplace_types`, non-recruitment rule)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`GET/POST /api/admin/industries`, `GET/POST /api/admin/workplace-types`) & §15 (`Admin industries/workplace types CRUD`)
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 (`A08`)
- [CareerPath_UI_Figma_Export.pdf](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/CareerPath_UI_Figma_Export.pdf) Page 157 (`Admin / Master Data / Industri dan Tempat Kerja`)
- Inspeksi remote `origin/feature/be01-career-domain:backend/routes/api.php` (read-only).

## 4. Figma Frame

- **Page 157 (`Admin / Master Data / Industri dan Tempat Kerja`):** Header `Industri dan tempat kerja`, subjudul `Informasi lingkungan kerja, bukan lowongan.`, satu tombol CTA utama `Tambah`, serta dua panel tabel berdampingan: **Industri** (`Kode`, `Nama`, `Status`, `Aksi`) dan **Jenis tempat kerja** (`Nama`, `Lingkungan`, `Status`, `Aksi`).

## 5. Branch & Commits

- **Branch:** `feature/fe01-a08-admin` (local only — NOT pushed, NO PR, NOT merged)
- **Base commit:** `7fe6a4b` (`frontend/integration`)
- **Implementation commit:** `8f95323` (`feat(fe01-a08): implement industry and workplace management`)
- **Report commit:** `docs(fe01-a08): add A08 development phase report`

## 6. Route

- **Route:** `/admin/industri-tempat-kerja` (`ROUTES.ADMIN_INDUSTRY_WORKPLACE`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Tautan terkait:** `Pemetaan Tempat Kerja` (`/admin/pemetaan-tempat-kerja`, A09) dan `Antrean Review` (`/admin/review`, A14).

## 7. Files Changed

| File | Status | Purpose |
|---|---|---|
| [workplace.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/workplace.ts) | Modified | Menambahkan `industry_name?`, `industry?` opsional pada `WorkplaceTypeDto`, serta `AdminWorkplaceListQuery`, `AdminIndustryFormPayload`, dan `AdminWorkplaceTypeFormPayload`. |
| [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts) | Modified | Menambahkan `INDUSTRY_BY_ID` dan `WORKPLACE_TYPE_BY_ID` melengkapi `INDUSTRIES` dan `WORKPLACE_TYPES`. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Menambahkan `getIndustries`, `createIndustry`, `updateIndustry`, `getWorkplaceTypes`, `createWorkplaceType`, dan `updateWorkplaceType`. |
| [AdminIndustriesWorkplacesPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminIndustriesWorkplacesPage.tsx) | Created | Mengimplementasikan halaman `/admin/industri-tempat-kerja` berdampingan untuk master Industri & Jenis Tempat Kerja beserta filter URL, pagination, modal Create/Edit, dan konfirmasi arsip. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Menghubungkan `ROUTES.ADMIN_INDUSTRY_WORKPLACE` ke `AdminIndustriesWorkplacesPage`. |
| [admin-industries-workplaces.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-industries-workplaces.test.tsx) | Created | 5 pengujian Vitest untuk guard/role, loading & kedua panel tabel non-rekrutmen, retry & URL filter, create dengan relasi `industry_id` + error `422`, dan edit/arsip `ConfirmDialog`. |

## 8. API Endpoints

- `GET /api/admin/industries` (`adminApi.getIndustries`)
- `POST /api/admin/industries` (`adminApi.createIndustry`)
- `PUT /api/admin/industries/{id}` (`adminApi.updateIndustry`)
- `GET /api/admin/workplace-types` (`adminApi.getWorkplaceTypes`)
- `POST /api/admin/workplace-types` (`adminApi.createWorkplaceType`)
- `PUT /api/admin/workplace-types/{id}` (`adminApi.updateWorkplaceType`)

## 9. Request & Response DTO

- **Industry (`IndustryDto` / `AdminIndustryFormPayload`):** `{ id, code, name, description, publication_status? }`
- **Workplace Type (`WorkplaceTypeDto` / `AdminWorkplaceTypeFormPayload`):** `{ id, industry_id, industry_name?, industry?, code, name, description, publication_status? }`
- **List Query (`AdminWorkplaceListQuery`):** `{ search?, status?, industry_id?, page?, per_page? }`

## 10. UI Behavior & States

- **UI Behavior:** Menampilkan dua Card sejajar (**Industri** dan **Jenis tempat kerja**), bilah pencarian/filter sinkron URL (`?search=`, `?industry_id=`, `?status=`, `?ind_page=`, `?wp_page=`), resolusi nama industri induk ke kolom `Lingkungan`, tombol CTA `Tambah` (dapat memilih jenis data saat create) serta tombol cepat per panel, dan konfirmasi arsip/pulihkan lewat `ConfirmDialog`.
- **States:** Loading (`LoadingState` per tabel), Empty (`EmptyState`), Error + Retry (`ErrorState` `"Coba Lagi"`), Forbidden (`ForbiddenState`), Success (`NoticeBanner`), Validation (`FormField` + `ValidationSummary`), Confirmation (`ConfirmDialog`), Mutation loading.

## 11. Validation

- Validasi klien: `code` dan `name` wajib pada kedua entitas; `industry_id` (Industri Induk) wajib dipilih saat membuat atau mengubah Jenis Tempat Kerja.
- Error `422`/duplikasi dari server dipetakan ke field (`fieldErrors`) dan `ValidationSummary`.

## 12. Accessibility, Responsive & Motion

- **Accessibility:** Satu `<h1>` (`Industri dan tempat kerja`), `ResponsiveDataTable` semantik dengan `caption`, label terlihat pada semua kontrol form, `StatusLabel` ikon + teks, Radix `Dialog`/`ConfirmDialog` dengan tutup `Escape`, focus ring `#0B7476` (`2px`).
- **Responsive:** Terverifikasi pada `1440x900` (`scrollWidth: 1440`), `768x900` (`scrollWidth: 753`), dan `390x844` (`scrollWidth: 390`) tanpa horizontal overflow; grid 2 kolom di desktop otomatis bertumpuk di tablet/mobile dan drawer navigasi admin berfungsi normal.
- **Motion:** Memakai `motion.div` dan `useReducedMotion()` (`duration: 0` dan `initial={false}` saat `prefers-reduced-motion: reduce`).

## 13. Verification Results

- **Lint (`npm --prefix frontend run lint`):** PASS — `0` warning, `0` error (`82` file, `116` rule).
- **Typecheck (`npm --prefix frontend run typecheck`):** PASS — `0` error.
- **Tests (`npm --prefix frontend run test`):** PASS — `6` file, `22/22` test lolos (termasuk `5/5` di [admin-industries-workplaces.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-industries-workplaces.test.tsx)).
- **Build (`npm --prefix frontend run build`):** PASS — `vite build` selesai dalam `990ms`.
- **Browser Verification (`verify-a08.mjs` headless Chrome CDP ke `http://localhost:5173/admin/industri-tempat-kerja`):** PASS (`guest -> /masuk`, `user -> /403`, offline `ErrorState` + retry request nyata ke `GET /api/admin/industries`, `1440/768/390` tanpa overflow, drawer mobile, validasi dialog & `Escape`, `ConfirmDialog` arsip, focus ring `Tab` `2px solid rgb(11, 116, 118)`, `prefers-reduced-motion: reduce`, `0` console error, `0` uncaught exception).

## 14. Backend Dependency & Contract Gaps

- **Expected (`DOC-04` §11.2 & §15):** Endpoint `/api/admin/industries` (`GET/POST`) & `/api/admin/industries/{id}` (`PUT`), serta `/api/admin/workplace-types` (`GET/POST`) & `/api/admin/workplace-types/{id}` (`PUT`) dengan validasi kode unik dan `industry_id`.
- **Current backend (`origin/feature/be01-career-domain`):** `backend/routes/api.php` **belum** memiliki endpoint `/industries` ataupun `/workplace-types`.
- **Dependency:** BE-01 perlu menyediakan endpoint master `industries` dan `workplace-types` sesuai `DOC-04` sebelum integrasi live penuh.

## 15. Open Decisions & Known Limitations

- **`API-OD-03` / `API-OD-11`:** Detail akhir semantik arsip (lewat `PUT` `publication_status: 'Archived'` vs endpoint `/archive` khusus) dan struktur response relasi `industry` pada list `workplace-types` menunggu implementasi final BE-01 (frontend sudah menangani baik `row.industry.name`, `row.industry_name`, maupun lookup `industry_id`).

## 16. Final Verdict & Git Status

- **Final Verdict:** **`PASS — BACKEND DEPENDENCY PENDING`**
- **Working Tree:** Clean setelah commit laporan ini pada `feature/fe01-a08-admin`.
