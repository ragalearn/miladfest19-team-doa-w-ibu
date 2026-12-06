# FE01-A07 — Education Management Development Phase Report

## 1. Feature

`A07` — **Education and Program Management** (**Pendidikan**, `/admin/pendidikan`)

## 2. Canonical Number

- **Canonical Order:** `A07` (konsisten antara `DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`, `MASTER_PROMPT_UI_CareerPath.md`, Figma Page 156, dan [`FRAME_INVENTORY`](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts#L130)).

## 3. Source Documents

- [DOC-00_Global_Master_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.docx)
- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`A07 — Education and Program Management`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & §753–765 (`A07 — Education and Program Management`)
- [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) (`education_programs`, `occupation_educations`)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`GET/POST /api/admin/education-programs`) & §15 (`Admin education programs CRUD`)
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 (`A07 Pendidikan`)
- [CareerPath_UI_Figma_Export.pdf](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/CareerPath_UI_Figma_Export.pdf) Page 156 (`Admin / Master Data / Pendidikan`)
- Inspeksi remote `origin/feature/be01-career-domain:backend/routes/api.php` (read-only).

## 4. Figma Frame

- **Page 156 (`Admin / Master Data / Pendidikan`):** Header `Pendidikan`, subjudul `Jenjang dan bidang pendidikan beserta relasinya ke profesi.`, tombol CTA tunggal `Tambah`, search `Cari jenjang atau program`, filter `Semua jenjang` & `Semua status`, tabel kolom (`Jenjang`, `Program / bidang`, `Institusi (opsional)`, `Terkait profesi`, `Sumber`, `Status`, `Aksi`), serta catatan editorial `"Tidak ada peringkat kampus, akreditasi, atau biaya karena belum ada data valid."`

## 5. Branch & Commits

- **Branch:** `feature/fe01-a07-admin` (local only — NOT pushed, NO PR, NOT merged)
- **Base commit:** `7fe6a4b` (`frontend/integration`)
- **Implementation commit:** `9900ecb` (`feat(fe01-a07): implement education management`)
- **Report commit:** `docs(fe01-a07): add A07 development phase report`

## 6. Route

- **Route:** `/admin/pendidikan` (`ROUTES.ADMIN_EDUCATION`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Tautan terkait:** `Antrean Review` (`/admin/review`), `Persyaratan Profesi` (`/admin/profesi/:id/persyaratan` pada relasi profesi).

## 7. Files Changed

| File | Status | Purpose |
|---|---|---|
| [education.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/education.ts) | Modified | Memperluas `EducationProgramDto` (`code: string | null`, `institution?`, `related_occupations?`, `occupation_names?`, `source_name?`, `source_url?`, `verified_at?`, `publication_status?`) serta menambahkan `AdminEducationListQuery` dan `AdminEducationFormPayload`. |
| [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts) | Modified | Menambahkan `EDUCATION_PROGRAM_BY_ID: (id) => '/admin/education-programs/' + seg(id)` mendampingi `EDUCATION_PROGRAMS`. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Menambahkan `getEducationPrograms`, `getEducationProgramDetail`, `createEducationProgram`, dan `updateEducationProgram`. |
| [AdminEducationPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminEducationPage.tsx) | Created | Halaman master data pendidikan `/admin/pendidikan` dengan search/filter URL-synced, pagination, modal Create/Edit, konfirmasi arsip/pulihkan, relasi profesi, sumber referensi, serta seluruh UI state. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Menghubungkan `ROUTES.ADMIN_EDUCATION` ke `AdminEducationPage`. |
| [admin-education.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-education.test.tsx) | Created | 5 pengujian Vitest untuk guard/role, loading/tabel/disclaimer, filter+pagination+retry, create+422 validation, dan edit+archive `ConfirmDialog`. |

## 8. API Endpoints

- `GET /api/admin/education-programs` (`adminApi.getEducationPrograms` — `{ search?, level?, status?, page?, per_page: 20 }`)
- `POST /api/admin/education-programs` (`adminApi.createEducationProgram`)
- `GET /api/admin/education-programs/{id}` (`adminApi.getEducationProgramDetail`)
- `PUT /api/admin/education-programs/{id}` (`adminApi.updateEducationProgram` — edit data & arsip/pulihkan status via `publication_status`)
- Soft lookup relasi profesi: `GET /api/admin/occupations?per_page=100` (`adminApi.getOccupations`, non-blocking jika endpoint belum siap)

## 9. Request & Response DTO

- **List Query (`AdminEducationListQuery`):** `{ search?, level?, status?, page?, per_page? }`
- **Create / Update Request (`AdminEducationFormPayload`):** `{ code?, level, field, program_name, institution?, description?, occupation_ids?, source_name?, source_url?, verified_at?, publication_status? }`
- **Response Item (`EducationProgramDto`):** `{ id, code, level, field, program_name, institution?, description, related_occupations?, occupation_names?, source_name?, source_url?, verified_at?, publication_status? }` + `PaginationMeta`

## 10. UI Behavior & States

- **UI Behavior:** Menampilkan tabel `ResponsiveDataTable` (tabel semantik di tablet/desktop, kartu bertumpuk di mobile), pencarian & filter jenjang/status sinkron URL (`?search=`, `?level=`, `?status=`, `?page=`), paginasi 20 item per halaman, modal form tambah/ubah dengan pilihan relasi profesi opsional, konfirmasi arsip/pulihkan dengan `ConfirmDialog`, serta catatan kejujuran tanpa klaim peringkat/akreditasi/biaya.
- **States:** Loading (`LoadingState` table skeleton), Empty (katalog kosong vs hasil filter kosong + tombol reset), Error + Retry (`ErrorState` `"Coba Lagi"`), Forbidden (`ForbiddenState` HTTP 403), Success (`NoticeBanner`), Confirmation (`ConfirmDialog`), Validation (`FormField` inline + `ValidationSummary` untuk error `422`), Mutation loading (`Menyimpan...`).

## 11. Validation

- Validasi klien sebelum submit: `level`, `field`, dan `program_name` wajib diisi; `source_url` divalidasi berawalan `http://` atau `https://` bila diisi.
- Error `422` atau error konflik server dipetakan ke masing-masing field (`fieldErrors`) dan dirangkum dalam `ValidationSummary`.

## 12. Accessibility, Responsive & Motion

- **Accessibility:** Satu `<h1>` (`Pendidikan`), breadcrumb semantik, kontrol form berlabel jelas (`FormField` + `aria-invalid`), fokus ring `#0B7476` (`2px`), badge status ikon + teks (`StatusLabel`), dan Radix `Dialog`/`ConfirmDialog` yang dapat ditutup lewat `Escape`.
- **Responsive:** Terverifikasi pada `1440x900`, `768x900`, dan `390x844` dengan `0` horizontal overflow (`scrollWidth === innerWidth`), serta drawer admin mobile terbuka dan tertutup normal.
- **Motion:** Memakai `motion.div` dan `useReducedMotion()` (`duration: 0` dan `initial={false}` saat `prefers-reduced-motion: reduce`).

## 13. Verification Results

- **Lint (`npm --prefix frontend run lint`):** PASS — `0` warning, `0` error (`82` file, `116` rule).
- **Typecheck (`npm --prefix frontend run typecheck`):** PASS — `0` error.
- **Tests (`npm --prefix frontend run test`):** PASS — `6` file, `22/22` test lolos (termasuk `5/5` di [admin-education.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-education.test.tsx)).
- **Build (`npm --prefix frontend run build`):** PASS — `vite build` selesai dalam `1.13s`.
- **Browser Verification (`verify-a07.mjs` headless Chrome CDP ke `http://localhost:5173/admin/pendidikan`):** PASS (`guest -> /masuk`, `user -> /403`, offline `ErrorState` + retry request nyata ke `GET /api/admin/education-programs`, desktop/tablet/mobile tanpa overflow, drawer mobile, validasi dialog & `Escape`, `ConfirmDialog` arsip, focus ring `Tab` `2px solid rgb(11, 116, 118)`, `prefers-reduced-motion: reduce`, `0` console error, `0` uncaught exception).

## 14. Backend Dependency & Contract Gaps

- **Expected (`DOC-04` §11.2 & §15):** `GET/POST /api/admin/education-programs` dan CRUD detail/update `GET/PUT /api/admin/education-programs/{id}` (termasuk `level`, `field`, `program_name`, `institution?`, relasi profesi, `source_name`, `publication_status`).
- **Current backend (`origin/feature/be01-career-domain`):** `backend/routes/api.php` **belum** mengimplementasikan endpoint `/api/admin/education-programs` sama sekali.
- **Dependency:** BE-01 perlu mengimplementasikan endpoint CRUD `/api/admin/education-programs` (dan `PUT /api/admin/education-programs/{id}` sesuai pola REST `DOC-04`) sebelum integrasi live penuh.

## 15. Open Decisions & Known Limitations

- **`API-OD-03` / `API-OD-11`:** Detail final bentuk payload relasi `related_occupations` / `occupation_ids` dan mekanisme arsip (via `PUT` status `Archived` vs endpoint khusus) pada `/api/admin/education-programs` menunggu konfirmasi akhir BE-01.
- Pengujian live database Laravel belum dapat dijalankan karena backend lokal (`127.0.0.1:8000`) offline dan endpoint backend belum tersedia.

## 16. Final Verdict & Git Status

- **Final Verdict:** **`PASS — BACKEND DEPENDENCY PENDING`**
- **Working Tree:** Clean setelah commit laporan ini pada `feature/fe01-a07-admin`.
