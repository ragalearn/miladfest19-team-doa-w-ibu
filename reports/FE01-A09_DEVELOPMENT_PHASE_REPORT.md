# FE01-A09 — Occupation–Workplace Mapping Development Phase Report

## 1. Feature

`A09` — **Occupation–Workplace Mapping** (**Pemetaan profesi dan tempat kerja**, `/admin/pemetaan-tempat-kerja`)

## 2. Canonical Number

- **Canonical Order:** `A09` (konsisten antara `DOC-01`, `DOC-02`, `DOC-04`, `DOC-05`, `MASTER_PROMPT_UI_CareerPath.md`, Figma Page 158, dan [`FRAME_INVENTORY`](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts#L132)).

## 3. Source Documents

- [DOC-00_Global_Master_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.docx)
- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`A09 — Occupation-Workplace Mapping`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & §779–791 (`A09`)
- [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) (`occupation_workplaces`: `occupation_id, workplace_type_id, relevance_reason, activity_example, source_id`)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`GET/POST /api/admin/occupation-workplace-mappings`) & §15 (`Admin occupation-workplace mapping API`)
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4 (`A09`)
- [CareerPath_UI_Figma_Export.pdf](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/CareerPath_UI_Figma_Export.pdf) Page 158 (`Admin / Master Data / Pemetaan Tempat Kerja`)
- Inspeksi remote `origin/feature/be01-career-domain:backend/routes/api.php` (read-only).

## 4. Figma Frame

- **Page 158 (`Admin / Master Data / Pemetaan Tempat Kerja`):** Header `Pemetaan profesi dan tempat kerja`, subjudul `Hubungan banyak-ke-banyak antara profesi dan jenis tempat kerja.`, CTA tunggal `Simpan Pemetaan`, Card form (`Profesi`, `Tempat kerja`, `Sumber`, `Deskripsi relevansi`, `Contoh aktivitas umum`), dan Card tabel `Pemetaan yang ada` (`Profesi`, `Tempat kerja`, `Deskripsi relevansi`, `Sumber`, `Aksi`: `Ubah` / `Hapus`).

## 5. Branch & Commits

- **Branch:** `feature/fe01-a09-admin` (local only — NOT pushed, NO PR, NOT merged)
- **Base commit:** `7fe6a4b` (`frontend/integration`)
- **Implementation commit:** `f935673` (`feat(fe01-a09): implement workplace mapping management`)
- **Report commit:** `docs(fe01-a09): add A09 development phase report`

## 6. Route

- **Route:** `/admin/pemetaan-tempat-kerja` (`ROUTES.ADMIN_WORKPLACE_MAPPING`)
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />`
- **Tautan terkait:** `Daftar Profesi` (`/admin/profesi`, A03), `Industri & Tempat Kerja` (`/admin/industri-tempat-kerja`, A08), dan `Antrean Review` (`/admin/review`, A14).

## 7. Files Changed

| File | Status | Purpose |
|---|---|---|
| [workplace.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/workplace.ts) | Modified | Menambahkan `OccupationWorkplaceMappingDto`, `AdminWorkplaceMappingQuery`, dan `AdminWorkplaceMappingPayload`. |
| [endpoints.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts) | Modified | Menambahkan `OCCUPATION_WORKPLACE_MAPPING_BY_ID: (id) => '/admin/occupation-workplace-mappings/' + seg(id)`. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Menambahkan `getWorkplaceTypes`, `getWorkplaceMappings`, `createWorkplaceMapping`, `updateWorkplaceMapping`, dan `deleteWorkplaceMapping`. |
| [AdminWorkplaceMappingPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminWorkplaceMappingPage.tsx) | Created | Halaman `/admin/pemetaan-tempat-kerja` dengan form relasi many-to-many, tabel pemetaan, filter URL-synced, edit inline, dan konfirmasi hapus. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Menghubungkan `ROUTES.ADMIN_WORKPLACE_MAPPING` ke `AdminWorkplaceMappingPage`. |
| [admin-workplace-mapping.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-workplace-mapping.test.tsx) | Created | 5 pengujian Vitest untuk guard/role, loading/tabel pemetaan, retry+filter, validasi/create + `422` conflict, serta edit `PUT` & hapus `DELETE` dengan `ConfirmDialog`. |

## 8. API Endpoints

- `GET /api/admin/occupation-workplace-mappings` (`adminApi.getWorkplaceMappings`)
- `POST /api/admin/occupation-workplace-mappings` (`adminApi.createWorkplaceMapping`)
- `PUT /api/admin/occupation-workplace-mappings/{id}` (`adminApi.updateWorkplaceMapping`)
- `DELETE /api/admin/occupation-workplace-mappings/{id}` (`adminApi.deleteWorkplaceMapping`)
- Soft lookup pickers (non-blocking): `GET /api/admin/occupations?per_page=100`, `GET /api/admin/workplace-types?per_page=100`, `GET /api/admin/data-sources`.

## 9. Request & Response DTO

- **List Query (`AdminWorkplaceMappingQuery`):** `{ search?, occupation_id?, workplace_type_id?, page?, per_page? }`
- **Create / Update Request (`AdminWorkplaceMappingPayload`):** `{ occupation_id, workplace_type_id, relevance_reason, activity_example?, source_id?, source_name? }`
- **Response Item (`OccupationWorkplaceMappingDto`):** `{ id, occupation_id, workplace_type_id, occupation?, occupation_name?, workplace_type?, workplace_type_name?, industry_name?, relevance_reason, activity_example?, source_id?, source_name?, source?, publication_status? }` + `PaginationMeta`.

## 10. UI Behavior & States

- **UI Behavior:** Form atas memilih `Profesi`, `Tempat kerja`, `Sumber` (dropdown dari `/admin/data-sources` atau input teks bila katalog kosong), `Deskripsi relevansi`, dan `Contoh aktivitas umum`. Klik `Ubah` mengisi form ke mode edit (`Batal Ubah` tersedia). Klik `Hapus` membuka `ConfirmDialog` sebelum `DELETE`.
- **States:** Loading (`LoadingState`), Empty (`EmptyState` katalog kosong vs filter kosong), Error + Retry (`ErrorState` `"Coba Lagi"`), Forbidden (`ForbiddenState`), Success (`NoticeBanner`), Validation (`FormField` + `ValidationSummary`), Confirmation (`ConfirmDialog`), Mutation loading.

## 11. Validation

- Validasi klien: `occupation_id`, `workplace_type_id`, dan `relevance_reason` wajib diisi sebelum mengirim `POST`/`PUT`.
- Error `422` / duplikasi pasangan many-to-many dari server dipetakan ke field error dan `ValidationSummary`.

## 12. Accessibility, Responsive & Motion

- **Accessibility:** Satu `<h1>`, breadcrumb semantik, form label selalu terlihat (`FormField`), error ring `#B42318` dan fokus valid `#0B7476` (`2px solid`), `ConfirmDialog` tutup `Escape`.
- **Responsive:** Terverifikasi pada `1440x900` (`scrollWidth: 1425`), `768x900` (`scrollWidth: 753`), dan `390x844` (`scrollWidth: 390`) tanpa horizontal overflow; drawer mobile bekerja normal.
- **Motion:** Memakai `motion.div` + `useReducedMotion()` (`duration: 0` dan `initial={false}` saat `prefers-reduced-motion: reduce`; `scrollIntoView` saat edit juga menghormati `prefersReducedMotion`).

## 13. Verification Results

- **Lint (`npm --prefix frontend run lint`):** PASS — `0` warning, `0` error (`82` file, `116` rule).
- **Typecheck (`npm --prefix frontend run typecheck`):** PASS — `0` error.
- **Tests (`npm --prefix frontend run test`):** PASS — `6` file, `22/22` test lolos (termasuk `5/5` di [admin-workplace-mapping.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-workplace-mapping.test.tsx)).
- **Build (`npm --prefix frontend run build`):** PASS — `vite build` selesai dalam `1.15s`.
- **Browser Verification (`verify-a09.mjs` headless Chrome CDP ke `http://localhost:5173/admin/pemetaan-tempat-kerja`):** PASS (`guest -> /masuk`, `user -> /403`, offline `ErrorState` + retry `GET /api/admin/occupation-workplace-mappings`, `1440/768/390` tanpa overflow, drawer mobile, validasi form kosong, `ConfirmDialog` hapus, focus ring `Tab`, `prefers-reduced-motion: reduce`, `0` console error, `0` uncaught exception).

## 14. Backend Dependency & Contract Gaps

- **Expected (`DOC-04` §11.2 & DOC-02 §787):** `GET/POST /api/admin/occupation-workplace-mappings` serta `PUT/DELETE /api/admin/occupation-workplace-mappings/{id}` plus data lookup `workplace-types`, `occupations`, dan `data-sources`.
- **Current backend (`origin/feature/be01-career-domain`):** `backend/routes/api.php` **belum** mengimplementasikan endpoint `/occupation-workplace-mappings`, `/workplace-types`, ataupun `/data-sources`.
- **Dependency:** BE-01 perlu mengimplementasikan endpoint CRUD `occupation-workplace-mappings` dan master lookup pendukung sesuai `DOC-04`.

## 15. Open Decisions & Known Limitations

- **`API-OD-03` / `API-OD-11`:** Format final pengiriman sumber referensi (`source_id` FK ke tabel sources vs string `source_name`) menunggu ratifikasi payload final BE-01; UI mengirim keduanya sesuai ketersediaan `/admin/data-sources`.

## 16. Final Verdict & Git Status

- **Final Verdict:** **`PASS — BACKEND DEPENDENCY PENDING`**
- **Working Tree:** Clean setelah commit laporan ini pada `feature/fe01-a09-admin`.
