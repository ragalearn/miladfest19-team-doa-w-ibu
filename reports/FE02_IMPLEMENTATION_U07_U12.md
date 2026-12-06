# CareerPath — FE02-02 Implementation Report (User Module U07–U12)

- **Task ID:** `FE02-02` (Revisi Terarah Akhir: `FE02-02-R1`)
- **Owner:** `FE-02` (Anggota 2)
- **Branch Aktif:** `feature/fe02-user-admin` *(berbasis `integration`, tidak ada commit/push/merge dilakukan)*
- **Status:** `COMPLETED (FEATURE MODULES READY FOR FE-01 ROUTER WIRING & TECHNICAL REVIEW)`
- **Baseline Referensi:** `DOC-01`–`DOC-06`, `FE02_PROJECT_UNDERSTANDING.md`, `FE02_PAGE_ANALYSIS_U07_U12.md`, `CareerPath_UI_Figma_Export_Original.pdf` (`U07–U12` desktop hal. `138–143`, tablet hal. `184–189`, mobile hal. `214–219`), `FE02_FOUNDATION_HANDOVER.md`, `DECISION_LOG.md`.

---

## 1. Ringkasan Implementasi

Keenam halaman User berikutnya (**`U07–U12`**) telah diimplementasikan secara berurutan di bawah `frontend/src/features/user/` dengan mengonsumsi seluruh fondasi bersama FE-01 (`UserLayout`, `@/components/ui`, `@/api`, `@/types`, `ROUTES`/`buildPath`, `config/skillLevels`, `useReducedMotionPreference`, dan `useToast`) tanpa menduplikasi komponen UI, router, API client, atau mengubah file fondasi FE-01.

Sesuai aturan kepemilikan FE-02, `frontend/src/app/router.tsx` dan `frontend/src/config/routes.ts` tidak dimodifikasi sepihak. Seluruh komponen `U07–U12` telah diekspor bersama `U01–U06` melalui barrel [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/index.ts) agar FE-01 dapat langsung menghubungkannya ke `router.tsx`.

---

## 2. Daftar File yang Dibuat / Diperbarui

### File Baru
1. [matchingDraftStorage.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/matchingDraftStorage.ts) — Helper `sessionStorage` untuk menyimpan draft 6 bagian *career matching* (`MatchingInputSnapshot`) serta cache hasil `run` (`MatchingRunResponse`, mis. saat navigasi antar `U07`, `U08`, `U09`) tanpa menambah Context Provider global baru.
2. [CareerMatchingFormPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/CareerMatchingFormPage.tsx) — Implementasi halaman **`U07`** (*Career Matching Profile Form*).
3. [CareerMatchingReviewPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/CareerMatchingReviewPage.tsx) — Implementasi halaman **`U08`** (*Career Matching Review*).
4. [CareerMatchingResultsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/CareerMatchingResultsPage.tsx) — Implementasi halaman **`U09`** (*Career Matching Results*).
5. [WorkplaceRecommendationsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/workplace/WorkplaceRecommendationsPage.tsx) — Implementasi halaman **`U10`** (*Workplace and Industry Recommendations*).
6. [SkillGapAnalysisPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/readiness/SkillGapAnalysisPage.tsx) — Implementasi halaman **`U11`** (*Skill Gap Analysis*).
7. [EducationPathFinderPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/education/EducationPathFinderPage.tsx) — Implementasi halaman **`U12`** (*Education Path Finder*).
8. [user-u07-u12.test.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/test/user-u07-u12.test.tsx) — Suite unit/component test khusus **`U07–U12`** dengan seluruh fixture berlabel `TEST_FIXTURE_*`.
9. [FE02_IMPLEMENTATION_U07_U12.md](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/reports/FE02_IMPLEMENTATION_U07_U12.md) — Laporan implementasi ini.

### File FE-02 yang Diperbarui
- [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/index.ts) — Menambahkan export `CareerMatchingFormPage`, `CareerMatchingReviewPage`, `CareerMatchingResultsPage`, `WorkplaceRecommendationsPage`, `SkillGapAnalysisPage`, dan `EducationPathFinderPage` di samping export `U01–U06`.

---

## 3. Rincian Implementasi U07–U12

### U07 — Career Matching Profile Form ([CareerMatchingFormPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/CareerMatchingFormPage.tsx))
- Menggunakan `<Stepper>` FE-01 untuk 6 langkah resmi: `Pendidikan`, `Skill`, `Pengalaman`, `Minat`, `Preferensi kerja`, dan `Wilayah` (mendukung `?step=1..6` untuk kembali dari `U08`).
- Melakukan prefill awal dari `userApi.getProfile`, `userApi.getSkills`, dan `userApi.getExperiences`, serta mengambil daftar master skill via `apiClient.get<SkillDto[]>(API_ENDPOINTS.SUPPORTING.SKILLS)` dan kategori minat via `publicApi.getCategories` secara *best-effort*.
- Menolak duplikasi skill, tidak menyertakan input sertifikasi apa pun, dan menyetel default skill baru ke `level: null` (*"Pilih level (Belum Ada Informasi)"*) yang terpisah tegas dari `"Level 0 — Belum Dimiliki"` (`0`).
- Tidak menghitung completeness atau skor matching di frontend; tombol lanjut akhir mengarahkan ke `ROUTES.APP_MATCHING_REVIEW` (`U08`).

### U08 — Career Matching Review ([CareerMatchingReviewPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/CareerMatchingReviewPage.tsx))
- Menampilkan banner peringatan bahwa *"Data yang kosong ditandai \"Belum Ada Informasi\", bukan nol"*.
- Menampilkan ringkasan seluruh 6 bagian dengan tautan `Ubah` per bagian yang kembali ke `/app/matching?step=1..6`, serta merinci jumlah skill menjadi `terisi`, `belum dimiliki`, dan `Belum Ada Informasi` secara terpisah.
- Mengirim payload `MatchingInputSnapshot` bersih (tanpa `user_id`) ke `POST /api/career-matching/runs` melalui `userApi.createMatchingRun`. Validasi kelengkapan minimum sepenuhnya didelegasikan ke backend; error `422` backend ditampilkan otoritatif. Saat `201 Created`, menyinkronkan cache dan menavigasi ke `ROUTES.APP_MATCHING_RESULTS` (`U09`).

### U09 — Career Matching Results ([CareerMatchingResultsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/matching/CareerMatchingResultsPage.tsx))
- Memuat hasil run melalui `userApi.getMatchingRun(runId)` (`GET /api/career-matching/runs/{runId}`), menampilkan `algorithm_version`, metadata `created_at` (jika tersedia), dan peringatan `completeness` dari backend.
- Menampilkan maksimal 3 kartu hasil awal dengan tombol ekspansi `"Lihat N hasil lainnya →"` tanpa melakukan ranking ulang di client.
- Memisahkan blok `Syarat wajib` (`Terpenuhi`, `Belum Terpenuhi`, `Belum Ada Informasi`) dari indikator `relevance_label` (serta `relevance_score` **hanya** apabila non-null).
- Menyediakan seluruh 5 aksi: ke `U11` (`APP_SKILL_GAP`), `U10` (`APP_WORKPLACE`), `U12` (`APP_EDUCATION`), `P05` (`PUBLIC_PROFESSION_DETAIL`), serta tombol `Simpan` profesi ke `U15` (`userApi.saveCareer` dengan kompatibilitas respons `200`/`201`/`409`).

### U10 — Workplace and Industry Recommendations ([WorkplaceRecommendationsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/workplace/WorkplaceRecommendationsPage.tsx))
- Memuat rekomendasi dari `publicApi.getWorkplaces(occupationId)` (`GET /api/occupations/{occupationId}/workplaces`).
- Menampilkan disclaimer netral non-rekrutmen: *"Informasi ini menjelaskan lingkungan kerja profesi, bukan informasi rekrutmen. Tidak ada informasi tentang organisasi yang sedang merekrut."*
- Menampilkan daftar `Bidang industri yang relevan` dan grid `Jenis tempat kerja` (`lg:grid-cols-3`, turun ke 1 kolom pada tablet/mobile) serta menangani `<EmptyState>`, `403`, dan `404` tanpa istilah lowongan atau klaim organisasi sedang merekrut.

### U11 — Skill Gap Analysis ([SkillGapAnalysisPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/readiness/SkillGapAnalysisPage.tsx))
- Mengeksekusi analisis kesiapan melalui `userApi.createSkillGapAnalysis(occupationId, sourceRunId)` (`POST /api/skill-gap/analyses`) tanpa menghitung gap atau status di frontend.
- Merender status otoritatif backend (`Sesuai`, `Perlu Ditingkatkan`, `Belum Dimiliki`, `Belum Ada Informasi`, `Data target belum tersedia`), menjaga `current_level === null` tampil sebagai `'—'` (terpisah dari level `0`), menggunakan `<ResponsiveDataTable>` 6 kolom yang berubah menjadi kartu bertumpuk di mobile, dan menautkan navigasi ke `U13`, `U06`, dan `U09`.

### U12 — Education Path Finder ([EducationPathFinderPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/education/EducationPathFinderPage.tsx))
- Mengambil jalur pendidikan dari `publicApi.getEducationPaths(occupationId)` (`GET /api/occupations/{occupationId}/education-paths`).
- Menggunakan `<Tabs>` FE-01 untuk memisahkan tiga relasi jalur (`Formal`, `Relevan`/`Relevant`, `Alternatif`/`Alternative`), menampilkan badge `Wajib` vs `Disarankan`, sumber referensi serta `verified_at` dengan fallback eksplisit (`"Belum tersedia"` / `"Tanggal verifikasi belum tersedia"`), dan `<EmptyState>` per tab.
- Bebas dari harga, peringkat, komisi, ataupun elemen marketplace, serta mendukung aksi pembuatan/pembukaan roadmap profesi melalui `userApi.createRoadmap(occupationId, runId)` (`POST /api/me/roadmaps` → `U14`). Label tombol `'Tambahkan ke Roadmap'` dipertahankan sementara agar tidak mengubah desain Figma tanpa persetujuan, sedangkan toast keberhasilan (`FE02-02-R1`) menyatakan `'Roadmap profesi berhasil dibuat'` (*"Roadmap untuk profesi target telah dibuat dan dibuka."*) tanpa mengklaim program pendidikan tertentu sudah masuk sebagai item roadmap.

---

## 4. Endpoint dan DTO yang Digunakan

| Halaman | Endpoint / Service FE-01 | DTO (`@/types`) |
| :--- | :--- | :--- |
| **U07** | `userApi.getProfile`, `userApi.getSkills`, `userApi.getExperiences`, `apiClient.get(API_ENDPOINTS.SUPPORTING.SKILLS)`, `publicApi.getCategories` | `MatchingInputSnapshot`, `UserProfileDto`, `UserEducationInput`, `UserSkillDto`, `UserExperienceDto`, `SkillDto`, `CategoryDto` |
| **U08** | `userApi.getProfile`, `userApi.getSkills`, `userApi.getExperiences`, `userApi.createMatchingRun` (`POST /api/career-matching/runs`) | `MatchingInputSnapshot`, `MatchingRunResponse` |
| **U09** | `userApi.getMatchingRun` (`GET /api/career-matching/runs/{runId}`), `userApi.getSavedCareers`, `userApi.saveCareer` | `MatchingRunResponse`, `MatchingResultItem`, `MatchingRequirementCheck`, `SavedCareerDto` |
| **U10** | `publicApi.getWorkplaces` (`GET /api/occupations/{occupationId}/workplaces`) | `WorkplaceRecommendationDto` |
| **U11** | `userApi.createSkillGapAnalysis` (`POST /api/skill-gap/analyses`) | `SkillGapAnalysisResponse`, `SkillGapItemDto` |
| **U12** | `publicApi.getEducationPaths` (`GET /api/occupations/{occupationId}/education-paths`), `userApi.createRoadmap` (`POST /api/me/roadmaps`) | `EducationPathDto`, `EducationRelationshipType`, `UserRoadmapDto` |

---

## 5. Dependensi Backend dan Open Decisions

Item berikut dicatat sesuai status riilnya sebagai **OPEN / TBD / Proposed** (tidak diklaim sudah final):
1. **`API-OD-04` (`OPEN`):** Skala level skill (`0..4`) pada `config/skillLevels.ts` harus tetap selaras dengan framework skill backend sebelum freeze integrasi.
2. **`API-OD-05` (`OPEN`):** Format final `algorithm_version`, bobot/visibilitas `relevance_score`, dan aturan ranking hasil `U09`.
3. **U09 (`API-OD-06` — `OPEN`):** `completeness` opsional (`{ is_sufficient, warnings }`) tersedia pada DTO shared FE-01 (`MatchingRunResponse` di `src/types/user.ts`), tetapi belum tercantum eksplisit dalam `DOC-04` Table 23 (§7.3). `API-OD-06` (aturan kelengkapan minimum matching pada `U08`/`U09`) tetap **`OPEN`** (`Project Lead + BE-02`). Frontend hanya membaca field tersebut bila dikirim backend dan tidak menghitung sendiri.
4. **U11 (`source_run_id` vs `matching_run_id/readiness_id` — `OPEN`):** Ketidaksesuaian nama field payload opsional antara `DOC-04` Table 25 (`matching_run_id` / `readiness_id`) dan `DOC-04` Appendix A3 / `userApi.createSkillGapAnalysis` (`source_run_id`) tetap **`OPEN`**. Menunggu konfirmasi **`BE-02`**; FE-02 tidak mengubah `user.api.ts` maupun mengganti nama field secara sepihak.
5. **U12 (Pembuatan Roadmap & Semantik Tombol — `OPEN`):** Kontrak `DOC-04` §9.1 (`POST /api/me/roadmaps`) saat ini baru menerima `{ occupation_id, source_analysis_id }` dan belum menyediakan mekanisme untuk menambahkan item jalur pendidikan spesifik ke roadmap. Konfirmasi apakah `runId` dapat dipakai sebagai `source_analysis_id` menunggu **`BE-02`**, dan keputusan perubahan semantik/label tombol `'Tambahkan ke Roadmap'` menunggu **Project Lead**.
6. **`API-OD-07` (`OPEN`):** Enum final pendidikan, `experience_type`, dan `interests` pada `U07`/`U08`.
7. **`API-OD-11` (`OPEN` / `Proposed`):** Kemungkinan endpoint `GET` hasil skill gap tersimpan (`U11`) dan konsistensi status duplikasi simpan karier `409` vs `200` (`U09`).
8. **Nuansa Kepemilikan Endpoint `BE-01` vs `BE-02`:** Pembagian final ownership `U10` (`/workplaces`) dan `U12` (`/education-paths`) antara `BE-01` dan `BE-02`.

---

## 6. Kebutuhan Koordinasi FE-01

1. **Router Wiring (`src/app/router.tsx`):** FE-01 dimohon mengganti `<FoundationRouteShell />` untuk rute `U07–U12` dengan komponen dari `@/features/user`:

| Frame | Constant Route (`src/config/routes.ts`) | Path | Layout Wrapper | Komponen FE-02 (`@/features/user`) |
| :--- | :--- | :--- | :--- | :--- |
| **U07** | `ROUTES.APP_MATCHING` | `/app/matching` | `<UserLayout />` | `<CareerMatchingFormPage />` |
| **U08** | `ROUTES.APP_MATCHING_REVIEW` | `/app/matching/tinjau` | `<UserLayout />` | `<CareerMatchingReviewPage />` |
| **U09** | `ROUTES.APP_MATCHING_RESULTS` | `/app/matching/hasil/:runId` | `<UserLayout />` | `<CareerMatchingResultsPage />` |
| **U10** | `ROUTES.APP_WORKPLACE` | `/app/workplace/:occupationId` | `<UserLayout />` | `<WorkplaceRecommendationsPage />` |
| **U11** | `ROUTES.APP_SKILL_GAP` | `/app/skill-gap/:occupationId` | `<UserLayout />` | `<SkillGapAnalysisPage />` |
| **U12** | `ROUTES.APP_EDUCATION` | `/app/pendidikan/:occupationId` | `<UserLayout />` | `<EducationPathFinderPage />` |

2. **Helper API Master Skills:** Saat ini `publicApi` dan `userApi` belum mengekspos helper khusus untuk `API_ENDPOINTS.SUPPORTING.SKILLS` (`/api/skills`), sehingga `U07` memakai `apiClient.get<SkillDto[]>(API_ENDPOINTS.SUPPORTING.SKILLS)` secara langsung tanpa mengubah `src/api/*`. Disarankan FE-01 mempertimbangkan penambahan `publicApi.getSkills` pada rilis integrasi berikutnya.

---

## 7. Responsive Behavior

Seluruh halaman disusun responsif mengikuti breakpoint referensi (`1440px`, `768px`, `390px`):
- `U07`: Stepper 6 langkah teratur rapi, kontrol form dan tombol navigasi menyesuaikan lebar mobile tanpa overflow.
- `U08`: Baris ringkasan 6 bagian dan tombol `Ubah` tersusun bertumpuk bersih di viewport sempit.
- `U09`: Kartu hasil dengan daftar `Syarat wajib`, badge `relevance_label`, dan 5 tombol aksi *wrap* rapi di tablet/mobile.
- `U10`: Grid `Jenis tempat kerja` `lg:grid-cols-3` menyusut menjadi 1 kolom pada tablet dan mobile (`390px`).
- `U11`: `<ResponsiveDataTable>` menampilkan tabel 6 kolom pada desktop dan otomatis menjadi kartu bertumpuk pada layar kecil.
- `U12`: `<Tabs>` 3 jalur (`Formal`, `Relevan`, `Alternatif`) dan daftar kartu rekomendasi menyesuaikan lebar viewport tanpa *horizontal scroll*.

---

## 8. Hasil Pengujian Aktual (`typecheck`, `lint`, `test`, `build`)

Seluruh pemeriksaan dijalankan setelah seluruh file `U07–U12` dan test selesai ditulis:

| Pemeriksaan | Perintah (`frontend/`) | Hasil Aktual |
| :--- | :--- | :--- |
| TypeScript | `npm run typecheck` (`tsc -b --noEmit`) | **PASS** — exit code `0`, 0 error |
| Lint | `npm run lint` (`oxlint`) | **PASS** — `Found 0 warnings and 0 errors. Finished in 87ms on 94 files with 116 rules using 16 threads.` |
| Unit & Component Tests | `npm run test` (`vitest run`) | **PASS** — `Test Files  5 passed (5)`, `Tests  26 passed (26)` (`0` gagal, `0` dilewati) dalam `6.63s` |
| Production Build | `npm run build` (`tsc -b && vite build`) | **PASS** — `2806 modules transformed`, `✓ built in 990ms`, exit code `0` |

Rincian `5` file test yang lulus (`26` test total):
- `src/test/api-client.test.ts` (`4` tests)
- `src/test/guards-layouts.test.tsx` (`3` tests)
- `src/test/ui-primitives.test.tsx` (`4` tests)
- `src/test/user-u07-u12.test.tsx` (`6` tests):
  1. `U07`: prefill 6 langkah, pemisahan tegas `Unknown` (`null`) vs level `0`, pencegahan duplikasi skill, dan ketiadaan field sertifikasi.
  2. `U08`: review seluruh 6 bagian, delegasi validasi completeness ke backend (`422`), dan navigasi ke `U09` saat `201`.
  3. `U09`: tampilan hasil backend, pemisahan persyaratan wajib vs relevansi, dan tautan `U10`/`U11`/`U12`/`P05`/`U15`.
  4. `U10`: tampilan lingkungan kerja & industri netral tanpa klaim rekrutmen/lowongan.
  5. `U11`: status gap otoritatif backend dan pemisahan `current_level=null` dari `0`.
  6. `U12`: tab `Formal`/`Relevan`/`Alternatif`, badge `Wajib` vs `Disarankan`, dan ketiadaan ranking/marketplace.
- `src/test/user-u01-u06.test.tsx` (`9` tests)

---

## 9. Known Issues

1. **Router Placeholder Masih Aktif di `router.tsx`:** Rute `/app/matching*`, `/app/workplace/:occupationId`, `/app/skill-gap/:occupationId`, dan `/app/pendidikan/:occupationId` masih menunjuk `<FoundationRouteShell />` hingga FE-01 melakukan *router wiring*.
2. **Integrasi Backend Laravel Riil:** Pengujian saat ini menggunakan fixture `TEST_FIXTURE_*` di Vitest/jsdom sambil menunggu kesiapan endpoint backend riil dan finalisasi open decisions (`API-OD-04`..`07`, `API-OD-11`).
3. **Peringatan Ukuran Chunk Build Vite:** `vite build` mencatat chunk utama `dist/assets/index-C83Jzjde.js` berukuran `670.92 kB` (`> 500 kB`), normal sebelum code-splitting rute di `router.tsx`.

---

## 10. Konfirmasi Ruang Lingkup & Git Status

- **Branch aktif:** `feature/fe02-user-admin`
- **Status Git (`git status --short`):**
  - Tidak ada satu pun file existing di luar folder fitur `FE-02` yang termodifikasi (`0` modified files).
  - Tidak ada perubahan pada `backend/`, `src/app/*`, `src/layouts/*`, `src/components/ui/*`, `src/api/*`, `src/types/*`, `src/config/*`, `src/styles/*`, `P01–P07`, `A01–A10`, `U13–U18`, `package.json`, `package-lock.json`, ataupun `DOC-01`–`DOC-06`.
  - Tidak ada operasi `git commit`, `git push`, `git merge`, maupun perpindahan branch.
