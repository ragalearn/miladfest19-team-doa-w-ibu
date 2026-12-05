# FE01-A10 — Roadmap Management Development Phase Report

## 1. Feature

`A10` — **Roadmap Management** (**Roadmap**, `/admin/roadmap`)

## 2. Canonical Number

- **Canonical Order:** `A10` (konsisten antara `DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`, `MASTER_PROMPT_UI_CareerPath.md`, Figma Page 159, dan [`FRAME_INVENTORY`](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts#L133)).

## 3. Source Documents

- [DOC-00_Global_Master_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.docx)
- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`A10 — Roadmap Management`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & §792–804 (`A10 — Roadmap Management`, tabel ringkas tanpa statistik dekoratif)
- [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) (`career_roadmaps`, `roadmap_stages`)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.3 (`GET/POST /api/admin/roadmaps`, `GET/PUT /api/admin/roadmaps/{id}`) & §15 (`Admin roadmaps CRUD/list`)
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx) (`FE-01` UI A10, `FE-02` UI A11, `BE-02` backend domain)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 (`A10`)
- [CareerPath_UI_Figma_Export.pdf](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/CareerPath_UI_Figma_Export.pdf) Page 159 (`Admin / Master Data / Roadmap`)
- Inspeksi remote `origin/feature/be01-career-domain:backend/routes/api.php` dan `origin/feature/be02-career-domain` (`backend/routes/be02_api.php`, `AdminRoadmapController.php`, `AdminRoadmapRequest.php`).

## 4. Figma Frame

- **Page 159 (`Admin / Master Data / Roadmap`):** Header `Roadmap`, subjudul `Template roadmap per profesi. Pengguna hanya mengubah status tahap, bukan isinya.`, CTA tunggal `Buat Roadmap`, filter search + status, serta tabel ringkas kolom `Roadmap`, `Profesi`, `Versi`, `Status`, `Jumlah tahap`, `Aksi` (`Atur Tahap` ke A11, `Ubah`, `Arsipkan`/`Pulihkan`). Tanpa kartu statistik dekoratif sesuai `DOC-02` §804.

## 5. Branch & Commits

- **Branch:** `feature/fe01-a10-admin` (local only — NOT pushed, NO PR, NOT merged)
- **Base commit:** `7fe6a4b` (`frontend/integration`)
- **Implementation commit:** `9752849` (`feat(fe01-a10): implement roadmap management`)
- **Report commit:** `docs(fe01-a10): add A10 development phase report`

## 6. Route

- **Route:** `/admin/roadmap` (`ROUTES.ADMIN_ROADMAPS`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Tautan terkait:** `Form Tahap (A11)` (`/admin/roadmap/baru`), `Atur Tahap` (`/admin/roadmap/:id`, A11 milik FE-02), dan `Antrean Review` (`/admin/review`, A14).

## 7. Files Changed

| File | Status | Purpose |
|---|---|---|
| [roadmap.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/roadmap.ts) | Modified | Memperluas `AdminRoadmapDto` (`occupation?`, `version?`, `stages_count?`, `stages?`, `source_name?`, dukungan status fleksibel) serta menambahkan `AdminRoadmapListQuery` dan `AdminRoadmapFormPayload`. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Memperluas `getRoadmaps` dengan filter pencarian/profesi/status/paginasi serta menambahkan `getRoadmapDetail`, `createRoadmap`, dan `updateRoadmap`. |
| [AdminRoadmapsPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminRoadmapsPage.tsx) | Created | Halaman `/admin/roadmap` sesuai Figma Page 159 & `DOC-02` §804: tabel ringkas tanpa statistik dekoratif, filter URL-synced, modal `Buat` / `Ubah Metadata`, konfirmasi arsip/pulihkan, serta navigasi ke A11 & A14. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Menghubungkan `ROUTES.ADMIN_ROADMAPS` ke `AdminRoadmapsPage`. |
| [admin-roadmaps.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-roadmaps.test.tsx) | Created | 5 pengujian Vitest untuk guard/role, loading + fallback jujur tanpa skor/statistik palsu, retry + URL filter + pagination, create + server `422`, dan edit/arsip `ConfirmDialog`. |

## 8. API Endpoints

- `GET /api/admin/roadmaps` (`adminApi.getRoadmaps` — `{ search?, occupation_id?, status?, page?, per_page: 20 }`)
- `GET /api/admin/roadmaps/{id}` (`adminApi.getRoadmapDetail`)
- `POST /api/admin/roadmaps` (`adminApi.createRoadmap`)
- `PUT /api/admin/roadmaps/{id}` (`adminApi.updateRoadmap`)
- Soft lookup profesi: `GET /api/admin/occupations?per_page=100` (`adminApi.getOccupations`, non-blocking)

Tidak ada logika reorder tahap client-side, skor kesiapan/roadmap, atau AI generation yang diinvent di A10.

## 9. Request & Response DTO

- **List Query (`AdminRoadmapListQuery`):** `{ search?, occupation_id?, status?, page?, per_page? }`
- **Create / Update Request (`AdminRoadmapFormPayload`):** `{ occupation_id, title, description?, version?, source_name?, publication_status? }`
- **Response Item (`AdminRoadmapDto`):** `{ id, occupation_id, occupation_name?, occupation?, title, description, version?, stages_count?, stages?, source_name?, publication_status }` + `PaginationMeta`.

## 10. UI Behavior & States

- **UI Behavior:** Menampilkan tabel ringkas template roadmap (`Roadmap`, `Profesi`, `Versi`, `Status`, `Jumlah tahap`, `Aksi`). Nilai `Versi` atau `Jumlah tahap` yang belum dikirim server ditampilkan jujur sebagai `"Belum tersedia"`. Tombol **`Buat Roadmap`** membuka dialog pembuatan Draft (dengan tautan alternatif ke A11 `/admin/roadmap/baru`); aksi baris **`Atur Tahap`** langsung mengarahkan ke A11 (`/admin/roadmap/:id`), **`Ubah`** mengedit metadata via `PUT`, dan **`Arsipkan`** / **`Pulihkan`** memakai `ConfirmDialog`.
- **States:** Loading (`LoadingState`), Empty (`EmptyState`), Error + Retry (`ErrorState` `"Coba Lagi"`), Forbidden (`ForbiddenState`), Success (`NoticeBanner`), Validation (`FormField` + `ValidationSummary`), Confirmation (`ConfirmDialog`), Mutation loading.

## 11. Validation

- Validasi klien: `occupation_id` dan `title` wajib diisi sebelum submit create/edit.
- Error `422` dari server (misalnya aturan BE-02 `"Roadmap tanpa tahap tidak boleh dipublikasikan"` jika status diubah ke `Published` sebelum ada tahap) dipetakan langsung ke `fieldErrors` dan `ValidationSummary`.

## 12. Accessibility, Responsive & Motion

- **Accessibility:** Satu `<h1>` (`Roadmap`), breadcrumb semantik, kontrol berlabel terlihat (`FormField`), focus ring `#0B7476` (`2px`), status ikon + teks (`StatusLabel`), Dialog tutup dengan `Escape`.
- **Responsive:** Terverifikasi pada `1440x900`, `768x900`, dan `390x844` dengan `scrollWidth === innerWidth` (`0` overflow) dan drawer admin mobile berfungsi normal.
- **Motion:** Memakai `motion.div` + `useReducedMotion()` (`duration: 0` dan `initial={false}` saat `prefers-reduced-motion: reduce`).

## 13. Verification Results

- **Lint (`npm --prefix frontend run lint`):** PASS — `0` warning, `0` error (`82` file, `116` rule).
- **Typecheck (`npm --prefix frontend run typecheck`):** PASS — `0` error.
- **Tests (`npm --prefix frontend run test`):** PASS — `6` file, `22/22` test lolos (termasuk `5/5` di [admin-roadmaps.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-roadmaps.test.tsx)).
- **Build (`npm --prefix frontend run build`):** PASS — `vite build` selesai dalam `1.14s`.
- **Browser Verification (`verify-a10.mjs` headless Chrome CDP ke `http://localhost:5173/admin/roadmap`):** PASS (`guest -> /masuk`, `user -> /403`, offline `ErrorState` + retry `GET /api/admin/roadmaps`, `1440/768/390` tanpa overflow, drawer mobile, validasi dialog & `Escape`, `ConfirmDialog` arsip, focus ring `Tab` `#0B7476` `2px`, `prefers-reduced-motion: reduce`, `0` console error, `0` uncaught exception).

## 14. Backend Dependency & Contract Gaps

- **Expected (`DOC-04` §11.3):** `GET/POST /api/admin/roadmaps` dan `GET/PUT /api/admin/roadmaps/{id}` dengan informasi `occupation_id`/`occupation_name`, `title`, `description`, `version`, `stages_count`, dan `publication_status` (`Draft | Review | Published | Archived`).
- **Current backend:**
  - `origin/feature/be01-career-domain:backend/routes/api.php` belum memuat route `/api/admin/roadmaps` (belum me-require `be02_api.php`).
  - `origin/feature/be02-career-domain` (`be02_api.php` & `AdminRoadmapController.php` / `AdminRoadmapRequest.php`) sudah mendefinisikan `/api/admin/roadmaps` di bawah middleware `Be02AdminOnly` (`CP_ADMIN_API_ENABLED` + Gate `manage-be02-content`), namun saat ini: (a) belum menerima field `version` maupun mengembalikan `version` / `occupation_name` / `stages_count` pada `index()`; (b) memakai casing `publication_status` lowercase (`draft`/`published`/`archived`) serta filter query `publication_status` dan `occupation_id` tanpa `search`; (c) frontend tetap mempertahankan kontrak `DOC-04` serta menampilkan `"Belum tersedia"` dengan aman bila `version` / `stages_count` belum dikirim.
- **Dependency:** BE-01 perlu mengaktifkan/menyambungkan `be02_api.php` ke router aktif bersama BE-02 serta menyelaraskan DTO list `index()` (`occupation_name`, `stages_count`, `version`, `search`, dan casing `publication_status`).

## 15. Open Decisions & Known Limitations

- **`API-OD-03` / `API-OD-07`:** Kepastian casing `publication_status`, ketersediaan field `version`, dan muatan `stages_count` pada response list `GET /api/admin/roadmaps` menunggu penyelarasan BE-01 + BE-02.
- Manajemen tahapan detail (`sequence`, tambah/ubah/reorder stage) sengaja berada pada **A11** (`/admin/roadmap/baru`, `/admin/roadmap/:id`) yang dimiliki FE-02.

## 16. Final Verdict & Git Status

- **Final Verdict:** **`PASS — BACKEND DEPENDENCY PENDING`**
- **Working Tree:** Clean setelah commit laporan ini pada `feature/fe01-a10-admin`.
