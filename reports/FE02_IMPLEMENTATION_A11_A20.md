# CareerPath — FE02-04 Implementation Report (Admin Module A11–A20, UI-First / API HOLD)

- **Task ID:** `FE02-04`
- **Owner:** `FE-02` (Anggota 2)
- **Branch Aktif:** `feature/fe02-user-admin` *(tidak ada commit, push, merge, atau modifikasi histori Git)*
- **Status:** `COMPLETED (UI-FIRST COMPLETE, API INTEGRATION HOLD — READY FOR FE-02 TECHNICAL REVIEW)`
- **Baseline Referensi:** `DOC-01`–`DOC-06`, `FE02_PAGE_ANALYSIS_A11_A20.md`, `CareerPath_UI_Figma_Export_Original.pdf` (Desktop hal. `160–169`, Tablet hal. `198–199`, Mobile hal. `228–229`), `admin.api.ts`, `import.api.ts`, `src/types/admin.ts`, `src/types/import.ts`.

---

## 1. Implementasi UI yang Sudah Selesai (`A11–A20`)

Seluruh sepuluh halaman Admin milik FE-02 telah diimplementasikan secara *UI-first* di `frontend/src/features/admin/` menggunakan penuh komponen dan token FE-01 (`@/components/ui`, `ROUTES`, `buildPath`, `CONFIGURED_SKILL_LEVELS`, `useToast`, `useReducedMotionPreference`, `formatDateWib`) tanpa mengarang kontrak backend maupun mengaktifkan mutasi palsu:

1. **Helper Bersama (`HOLD` Banner):** [ApiIntegrationHoldBanner.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/components/ApiIntegrationHoldBanner.tsx) — Banner eksplisit `API Integration Pending (<frameCode> — HOLD)` berbasis `<NoticeBanner tone="info">` agar status *HOLD* selalu terlihat jujur.
2. **`A11` — Roadmap Form:** [RoadmapFormPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/roadmap/RoadmapFormPage.tsx) — Mendukung mode baru (`/admin/roadmap/baru`) dan ubah (`/admin/roadmap/:id`), field utama template (`Judul template`, `Profesi`, `Deskripsi`), daftar tahapan dinamis (`Tambah tahap`), tombol keyboard reorder (`Naik`/`Turun` + ikon drag grip), dialog konfirmasi hapus tahap (`<ConfirmDialog>`), dan tombol `Simpan Draft` / `Kirim Review`.
3. **`A12` — Learning Resources:** [LearningResourcesPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/learning/LearningResourcesPage.tsx) — Menyajikan dua `<ResponsiveDataTable>` terpisah (`Panduan per skill` dan `Sumber belajar`), modal `Tambah/Ubah Panduan`, modal `Tambah/Ubah Sumber Belajar` (ketat bebas input harga/checkout/sertifikat), serta `<ConfirmDialog>` untuk hapus sumber.
4. **`A13` — Data Sources & Verification:** [DataSourcesPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/sources/DataSourcesPage.tsx) — Filter `Cari nama sumber` + `Semua tipe`, tabel 6 kolom, modal `Tambah Sumber` / `Ubah` (mempertahankan `verified_at = null` sebagai `Belum diperiksa` tanpa fabrikasi tanggal), serta panel `Lihat record` yang menyatakan relasi pemakai masih *OPEN/pending*.
5. **`A14` — Content Review & Publication:** [ContentReviewPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/review/ContentReviewPage.tsx) — Tabel antrean review + panel inspeksi (`Perubahan yang diajukan`, `Riwayat status`, `Catatan reviewer` dengan placeholder `"Tulis catatan untuk kurator..."`), memisahkan 4 aksi `Approve`, `Return`, `Archive` (`<ConfirmDialog>`), dan `Publish` (`disabled` dengan catatan `"Publish aktif hanya setelah Approve."`).
6. **`A15` — User Management:** [AdminUsersPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/users/AdminUsersPage.tsx) — Banner privasi & audit log, filter `Cari nama atau email`, `Semua role`, `Semua status`, tabel 6 kolom (`Nama`, `Email`, `Role`, `Status akun`, `Dibuat`, `Aksi`), modal `Detail` minimal, dan modal konfirmasi `Aktifkan`/`Nonaktifkan` dengan alasan opsional (ketat tanpa kontrol ubah role dan tanpa baris user fiktif default).
7. **`A16` — Activity Logs:** [AuditLogsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/audit/AuditLogsPage.tsx) — Notice `read-only`, bar filter (`Dari tanggal`, `Sampai tanggal`, `Semua jenis aksi`, `Cari aktor`, `Terapkan Filter`), tabel 5 kolom read-only, modal `Detail Log Aktivitas (Read-Only)`, dan nol tombol edit/hapus.
8. **`A17` — Bulk Data Import:** [BulkImportPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/BulkImportPage.tsx) — Kartu `1. Unduh template` (menampilkan 17 sheet `00_README` sampai `16_learning_resources`), `2. Petunjuk Pengisian` dengan `[PLACEHOLDER — menunggu keputusan API-OD-08]`, `3. Unggah File Import` dropzone `.xlsx`, dan tautan `Riwayat Import`.
9. **`A18` — Import Preview & Validation:** [ImportPreviewPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/ImportPreviewPage.tsx) — Tombol `Commit Import` (terkunci `disabled` jika ada error kritis / `can_commit: false`), `<RadioGroup>` `Mode import` (`create_only` vs `create_and_update`), 3 `<ResponsiveDataTable>` (`Ringkasan per Sheet`, `Rincian Error dan Warning`, `Perbandingan (mode Tambah dan Perbarui)`), serta `<ConfirmDialog>` komitmen batch Draft/Review.
10. **`A19` — Import Result:** [ImportResultPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/ImportResultPage.tsx) — 4 kartu ringkasan (`Dibuat`, `Diubah`, `Dilewati` menampilkan `'—'` bila dihilangkan oleh DTO, `Error / Duplikat`), banner wajib `"Semua data hasil import masuk sebagai Draft/Review, bukan Published. Lanjutkan ke Review dan Publikasi untuk menyetujuinya."`, tabel `Ringkasan per Sheet`, CTA `Lanjut ke Review` (`ROUTES.ADMIN_REVIEW`), dan `Unduh laporan error (CSV)`.
11. **`A20` — Import History:** [ImportHistoryPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/ImportHistoryPage.tsx) — Filter `Cari batch atau nama file` + `Semua status`, tabel 8 kolom dengan badge `whitespace-nowrap`, tautan kondisional `Buka detail` (`Committed`/`Failed` -> `A19`, state preview -> `A18`), tombol `Import Data Baru` (`ROUTES.ADMIN_IMPORT`), dan tanpa tombol cancel/retry.
12. **Barrel Export:** [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/index.ts) — Mengekspor seluruh 10 komponen halaman Admin `A11–A20` dan tipe props terkait.

---

## 2. Interaksi Lokal yang Sudah Berjalan

- **Validasi form lokal & ringkasan error (`<ValidationSummary>`):**
  - `A11`: memvalidasi `Judul template`, `Profesi`, minimal 1 tahap, serta judul/tujuan tiap tahap sebelum menyentuh `Simpan Draft` / `Kirim Review`.
  - `A12`: memvalidasi `Nama skill`, `Tujuan belajar`, dan format URL `http://` / `https://` pada modal panduan/sumber belajar.
  - `A13`: memvalidasi `Nama sumber`, `Tipe sumber`, dan URL `http://` / `https://` tanpa mengisi `verified_at` secara otomatis.
  - `A14`: mewajibkan `Catatan reviewer` terisi sebelum aksi `Return` dilanjutkan.
  - `A17`: menerima file `.xlsx` lokal dan menolak keras berkas `.xlsm`, `.csv`, atau format lain dengan pesan error eksplisit.
- **Manipulasi draft lokal & kontrol UI aksesibel:**
  - `A11`: tambah tahap, edit inline field tahap, reorder urutan tahap via tombol keyboard `Naik`/`Turun` (memperbarui nomor `sequence` otomatis), dan konfirmasi hapus tahap via `<ConfirmDialog>`.
  - `A13`, `A14`, `A15`, `A16`, `A20`: pencarian dan filter dropdown bekerja secara lokal pada array `initial*` yang disuntikkan (baik kosong `[]` di runtime standalone maupun fixture di unit test).
  - `A18`: guard UI menonaktifkan `Commit Import` saat `criticalErrorCount > 0` atau `!can_commit`, dan `<RadioGroup>` mengganti mode antara `create_only` dan `create_and_update`.
- **Toast & Banner HOLD jujur:** Setiap aksi mutasi/unduh yang bergantung pada backend menampilkan pesan informatif `"API integration pending"` tanpa memalsukan keberhasilan simpan/approve/commit.

---

## 3. Integrasi API yang Masih HOLD

Seluruh pemanggilan HTTP ke backend sengaja **tidak diaktifkan** pada `A11–A20` (terverifikasi pada unit test bahwa `apiClient.get`/`post` tidak dipanggil):

- **`A11`:** `GET /api/admin/roadmaps/{id}`, `POST /api/admin/roadmaps`, `PUT /api/admin/roadmaps/{id}`, `POST/PUT/DELETE/reorder` tahapan roadmap, serta dropdown master profesi, skill, dan sumber data.
- **`A12`:** `GET/POST/PUT/DELETE` untuk `/api/admin/skill-development-guides` dan `/api/admin/learning-resources`.
- **`A13`:** `GET /api/admin/data-sources`, `POST /api/admin/data-sources`, `PUT /api/admin/data-sources/{id}`, dan query record pemakai per sumber.
- **`A14`:** `GET /api/admin/reviews`, detail field diff, `POST .../approve`, `.../return`, `.../archive`, `.../publish`, serta riwayat status publikasi.
- **`A15`:** `GET /api/admin/users` (dengan query filter `search`, `role`, `status`) dan endpoint aktivasi/penonaktifan akun.
- **`A16`:** `GET /api/admin/audit-logs` (dengan filter `date_from`, `date_to`, `action`, `actor`) dan detail log.
- **`A17–A20`:** `GET /api/admin/import/template` (berautentikasi Bearer), `POST /api/admin/import/upload`, `GET /api/admin/import/{batchId}/preview`, `POST /api/admin/import/{batchId}/commit`, `GET /api/admin/import/{batchId}/result`, ekspor CSV laporan error, dan `GET /api/admin/import/history`.

---

## 4. Dependensi Shared-Service / DTO (Koordinasi dengan FE-01)

Berikut gap pada shared layer FE-01 yang teridentifikasi selama `PREP-02D` dan `FE02-04` agar ditangani FE-01 saat status HOLD dibuka (FE-02 tidak mengubah shared files tersebut):

1. **`frontend/src/api/admin.api.ts`:**
   - Baru menyediakan `getRoadmaps()`, `getDataSources()`, `getReviewQueue()`, `approveReview()`, `getUsers()`, `getAuditLogs()` tanpa parameter filter untuk users/audit/sources dan tanpa helper `create/update` untuk `A11`, `A12`, `A13`, `A14` (`return`/`archive`/`publish`/`history`), maupun `A15` (`updateUserStatus`).
2. **`frontend/src/api/import.api.ts`:**
   - `getTemplateDownloadUrl()` hanya mengembalikan string URL polos tanpa mekanisme unduh berheader `Authorization: Bearer ...`.
   - `getImportHistory()` belum menerima parameter filter `search` / `status`.
   - Belum ada helper unduh laporan error CSV untuk `A19`.
3. **`frontend/src/types/import.ts`:**
   - `ImportValidationPreviewDto` (`A18`) belum memiliki `file_name` dan array perbandingan `Nilai lama` / `Nilai baru` untuk mode `create_and_update`.
   - `ImportBatchSummaryDto` (`A19`) belum memiliki `skipped_count` dan breakdown `Dibuat`/`Diubah`/`Dilewati` per sheet.
4. **`frontend/src/app/router.tsx`:**
   - Route `A11–A20` saat ini masih terpasang ke `<FoundationRouteShell>` milik FE-01 dan siap disambungkan oleh FE-01 ke export dari `@/features/admin` setelah fase HOLD selesai.

---

## 5. OPEN Decisions yang Dicatat

1. **Ownership `A11–A12` (BE-01 vs BE-02):** `DOC-05` Table 10 & 31 menunjuk BE-02, sedangkan `DOC-04` §13 Table 35 memakai pemetaan umum BE-01. Status tetap `OPEN`.
2. **`A14` Approve vs Publish & Publication History:** Figma (`p163/p198/p228`) memisahkan aksi `Approve` dan `Publish` (`"Publish aktif hanya setelah Approve."`), sedangkan `DOC-04` Table 32 baru menyediakan `/approve` dan belum mendefinisikan endpoint riwayat status. Status tetap `OPEN`.
3. **`A17` Batas File & Baris (`API-OD-08`):** Masih `OPEN` (`[PLACEHOLDER]` pada UI — FE-02 sengaja tidak mengunci batas `5 MB` secara sepihak).
4. **`A18` Field Diff & `file_name`:** Struktur array `Nilai lama`/`Nilai baru` dan `file_name` pada `ImportValidationPreviewDto` masih `OPEN`.
5. **`A19` `skipped_count` & Breakdown per Sheet:** Field `skipped_count` dan rincian `Dibuat`/`Diubah`/`Dilewati` per sheet masih `OPEN` (UI menampilkan `'—'` secara jujur).
6. **`A13`, `A15`, `A16`, `A20` Query Params & Relasi:** Endpoint `PUT /api/admin/data-sources/{id}`, `Lihat record` relasi pemakai sumber (`A13`), filter server-side (`A15`, `A16`, `A20`), serta delete/reorder tahapan `A11` dan update/archive `A12` masih menunggu konfirmasi kontrak backend.

---

## 6. Catatan Kesesuaian Figma & Responsive

- **Frame Figma Resmi yang Diverifikasi:** Desktop `A11–A20` (`hal. 160–169`), Tablet `A14` (`hal. 198`) & `A18` (`hal. 199`), serta Mobile `A14` (`hal. 228`) & `A18` (`hal. 229`).
- **Status `PROPOSED` untuk Responsive Non-Figma:** Halaman Admin selain `A14` dan `A18` (`A11`, `A12`, `A13`, `A15`, `A16`, `A17`, `A19`, `A20`) **tidak memiliki frame tablet/mobile resmi di PDF Figma**. Perilaku adaptif pada halaman tersebut mengikuti pattern responsive standar FE-01 (`<ResponsiveDataTable>`, grid breakpoint Tailwind `sm:`/`md:`/`lg:`/`xl:`) dan dicatat berstatus **`PROPOSED`**.
- **Perbaikan Clipping/Overflow dari Audit Visual `PREP-02D-R1`:**
  1. **`A11` (`RoadmapFormPage.tsx`):** Field input `Tujuan` pada grid kartu tahap diberi `w-full min-w-0` agar tidak terpotong di viewport sempit (`p160`).
  2. **`A18` (`ImportPreviewPage.tsx`):** Heading `Perbandingan (mode Tambah dan Perbarui)` diberi `min-w-0 break-words` agar tidak terpotong di mobile `390px` (`p229`).
  3. **`A20` (`ImportHistoryPage.tsx`):** Badge status (`Gagal Validasi`, `Selesai`, dll.) diberi `whitespace-nowrap` serta kolom ringkas agar label badge tidak terpotong menjadi `Gagal validas...` (`p169`).

---

## 7. Hasil Check & Test Aktual

Dijalankan setelah edit final di `careerpath-frontend\frontend`:

1. `npm run typecheck` (`tsc -b --noEmit`): **PASS** (exit code `0`).
2. `npm run lint` (`oxlint`): **PASS** — `Found 0 warnings and 0 errors. Finished in 128ms on 114 files with 116 rules using 16 threads.`
3. `npm run test` (`vitest run`): **PASS** — `7 test files passed (7)`, `42 tests passed (42)` dalam `9.28s`:
   - `src/test/api-client.test.ts` (4 tests) — PASS
   - `src/test/guards-layouts.test.tsx` (3 tests) — PASS
   - `src/test/ui-primitives.test.tsx` (4 tests) — PASS
   - `src/test/user-u01-u06.test.tsx` (9 tests) — PASS
   - `src/test/user-u07-u12.test.tsx` (6 tests) — PASS
   - `src/test/user-u13-u18.test.tsx` (6 tests) — PASS
   - `src/test/admin-a11-a20.test.tsx` (10 tests) — PASS *(termasuk verifikasi nol panggilan `apiClient.get`/`post` pada mode HOLD, validasi lokal, keyboard reorder, `.xlsm` rejection, commit guard, non-auto-publish banner, dan routing kondisional `A20` -> `A18`/`A19`)*.
4. `npm run build` (`tsc -b && vite build`): **PASS** — `2806 modules transformed`, selesai dalam `1.09s` (`dist/assets/index-BkZEVV-9.js 670.92 kB`).

---

## 8. File yang Dibuat / Diubah

### File Baru
1. [ApiIntegrationHoldBanner.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/components/ApiIntegrationHoldBanner.tsx)
2. [RoadmapFormPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/roadmap/RoadmapFormPage.tsx) (`A11`)
3. [LearningResourcesPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/learning/LearningResourcesPage.tsx) (`A12`)
4. [DataSourcesPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/sources/DataSourcesPage.tsx) (`A13`)
5. [ContentReviewPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/review/ContentReviewPage.tsx) (`A14`)
6. [AdminUsersPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/users/AdminUsersPage.tsx) (`A15`)
7. [AuditLogsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/audit/AuditLogsPage.tsx) (`A16`)
8. [BulkImportPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/BulkImportPage.tsx) (`A17`)
9. [ImportPreviewPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/ImportPreviewPage.tsx) (`A18`)
10. [ImportResultPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/ImportResultPage.tsx) (`A19`)
11. [ImportHistoryPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/imports/ImportHistoryPage.tsx) (`A20`)
12. [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/admin/index.ts)
13. [admin-a11-a20.test.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/test/admin-a11-a20.test.tsx)
14. [FE02_IMPLEMENTATION_A11_A20.md](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/reports/FE02_IMPLEMENTATION_A11_A20.md)

---

## 9. Konfirmasi Batas Kepemilikan

Berdasarkan verifikasi `git -C careerpath-frontend branch --show-current` (`feature/fe02-user-admin`) dan `git -C careerpath-frontend status --short`:
- Seluruh pekerjaan hanya berada pada `frontend/src/features/admin/`, `frontend/src/test/admin-a11-a20.test.tsx`, dan `reports/FE02_IMPLEMENTATION_A11_A20.md` (bersama implementasi FE-02 User `U01–U18` sebelumnya).
- **Tidak ada** file shared `FE-01` (`admin.api.ts`, `import.api.ts`, `endpoints.ts`, `src/types/*`, `router.tsx`, `routes.ts`, `AdminLayout.tsx`, `components/ui/*`, guards, providers), halaman `P01–P07`, `A01–A10`, `backend/`, `DOC-01–DOC-06`, maupun `package.json` yang diubah.
- Tidak ada `git commit`, `git push`, `git merge`, atau perubahan histori Git yang dilakukan.
