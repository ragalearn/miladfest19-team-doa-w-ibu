# CareerPath — FE02-01 Implementation Report (User Module U01–U06)

- **Task ID:** `FE02-01` (Revisi Terarah: `FE02-01-R1`)
- **Owner:** `FE-02` (Anggota 2)
- **Branch Aktif:** `feature/fe02-user-admin` *(berbasis `integration`, tidak ada commit/push/merge dilakukan)*
- **Status:** `COMPLETED (FEATURE MODULES & R1 CORRECTIONS READY FOR FE-01 ROUTER WIRING & REVIEW)`
- **Baseline Referensi:** `DOC-01`–`DOC-05`, `FE02_PROJECT_UNDERSTANDING.md`, `FE02_PAGE_ANALYSIS_U01_U06.md`, `CareerPath_UI_Figma_Export_Original.pdf` (hal. `132–137`, `178–183`, `208–213`), `FE02_FOUNDATION_HANDOVER.md`.

---

## 1. Ringkasan Implementasi

Keenam halaman User pertama (**`U01–U06`**) telah diimplementasikan secara berurutan di dalam folder fitur `frontend/src/features/user/` dengan mengonsumsi seluruh fondasi bersama FE-01 (`UserLayout`, `@/components/ui`, `@/api`, `@/types`, `AuthContext`, `ToastContext`, `ROUTES`/`buildPath`, `config/skillLevels`, dan `tokens.css`) tanpa menduplikasi komponen, router, API client, atau mengubah file fondasi FE-01 secara sepihak.

Sesuai aturan koordinasi fondasi (`D. REUSE FONDASI FE-01`), karena `frontend/src/app/router.tsx` saat ini masih menunjuk route `U01–U06` ke placeholder `<FoundationRouteShell />`, **konfigurasi router bersama tidak diubah sepihak**. Seluruh komponen halaman diekspor melalui barrel [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/index.ts) agar FE-01 dapat langsung menghubungkannya ke `router.tsx`.

---

## 2. Daftar File yang Dibuat

1. [explorationDraftStorage.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/explorationDraftStorage.ts) — Penyimpanan draft sesi eksplorasi (`sessionStorage`) agar pilihan `U03`, filter `U04`, dan `last_session_id` `U05` terjaga saat navigasi maju/kembali dan refresh tanpa membuat Context Provider global baru.
2. [workActivityOptions.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/workActivityOptions.ts) — Definisi konstanta 8 pilihan aktivitas kerja `U03` (terpisah dari komponen agar kompatibel dengan React Fast Refresh / `oxlint`).
3. [InitialOnboardingPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/onboarding/InitialOnboardingPage.tsx) — Implementasi halaman **`U01`** (*Initial Profile Onboarding*).
4. [UserDashboardPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/dashboard/UserDashboardPage.tsx) — Implementasi halaman **`U02`** (*User Dashboard Overview*).
5. [WorkActivityPreferencesPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/WorkActivityPreferencesPage.tsx) — Implementasi halaman **`U03`** (*Work Activity Preferences*).
6. [HierarchicalCareerFilterPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/HierarchicalCareerFilterPage.tsx) — Implementasi halaman **`U04`** (*Hierarchical Career Filter*).
7. [ExplorationResultsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/ExplorationResultsPage.tsx) — Implementasi halaman **`U05`** (*Profession Exploration Results*).
8. [CareerGoalReadinessPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/readiness/CareerGoalReadinessPage.tsx) — Implementasi halaman **`U06`** (*Career Goal Readiness*).
9. [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/index.ts) — Barrel export untuk `InitialOnboardingPage`, `UserDashboardPage`, `WorkActivityPreferencesPage`, `HierarchicalCareerFilterPage`, `ExplorationResultsPage`, dan `CareerGoalReadinessPage`.
10. [user-u01-u06.test.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/test/user-u01-u06.test.tsx) — Suite unit/component test khusus `U01–U06` dengan label fixture `TEST_FIXTURE_*`.
11. [FE02_IMPLEMENTATION_U01_U06.md](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/reports/FE02_IMPLEMENTATION_U01_U06.md) — Laporan implementasi ini.

---

## 3. Daftar File yang Diubah

- **File Existing yang Dimodifikasi:** `0` file.
- Konfirmasi kepatuhan ruang lingkup:
  - Tidak ada perubahan pada `backend/`, `src/app/*`, `src/layouts/*`, `src/components/ui/*`, `src/api/*`, `src/types/*`, `src/config/*`, `package.json`, `package-lock.json`, maupun `DOC-01`–`DOC-06`.

---

## 4. Rincian Implementasi U01–U06

### U01 — Initial Profile Onboarding ([InitialOnboardingPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/onboarding/InitialOnboardingPage.tsx))
- Dirancang untuk dibungkus `<UserLayout variant="minimal" />` milik FE-01 (tanpa membuat topbar duplikat di dalam halaman).
- Prefill awal melalui `userApi.getProfile` (menangani `404` untuk user baru dengan fallback `user.display_name` dari `useAuth`).
- Menampilkan eybrow `LANGKAH 1 DARI 1`, judul `Ceritakan sedikit tentang dirimu`, 3 field wajib (`Nama tampilan`, `Pendidikan terakhir atau status`, `Jurusan atau bidang`), sub-kotak `Opsional` (`Rentang usia`, `Wilayah`), catatan privasi *"Kami tidak meminta NIK atau data sensitif lainnya."*, serta validasi klien + mapping error `422` backend (`getFieldError`).
- Aksi `Simpan dan Lanjut` memanggil `PUT /api/me/profile` dan menavigasi ke `ROUTES.APP_HOME` (`U02`); `Lewati dulu` langsung mengarahkan ke `ROUTES.APP_HOME`.

### U02 — User Dashboard Overview ([UserDashboardPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/dashboard/UserDashboardPage.tsx))
- Memakai identitas user dari `useAuth()` (bersumber dari `GET /api/me` per `DOC-04` §6.3 / Table 35) dan menggabungkan `getProfile`, `getRoadmaps`, `getSavedCareers`, dan `getAnalysisHistory` secara paralel via `Promise.allSettled` (tanpa mengarang endpoint aggregate baru sebelum `API-OD-11` disetujui).
- Menampilkan sapaan `Halo, [NamaTampilan]`, dua jalur utama produk (*Kamu Mau Jadi Apa?* → `Mulai Menjelajah` ke `U03`; *Kamu Bisa Jadi Apa?* → `Mulai Matching` ke `U07`), dan bagian `Pintasan` (`Roadmap saya` → `U14` / `U03`, `Profesi tersimpan` → `U15`, `Riwayat analisis` → `U16`).
- **Keamanan Kelengkapan Profil (`U02`):** Jika `profile === null` (mis. `404` atau data belum tersedia), UI **tidak mengklaim `"0 dari 5 bagian"`** ataupun persentase yang tidak didukung data, melainkan menampilkan *"Kelengkapan profil belum tersedia"*. Jika `profile` tersedia, bagian `skills` hanya dihitung terisi apabila memiliki minimal satu skill dengan `level !== null` (`Belum Ada Informasi` maupun `null` tidak dianggap lengkap ataupun nol).

### U03 — Work Activity Preferences ([WorkActivityPreferencesPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/WorkActivityPreferencesPage.tsx))
- Menampilkan seluruh 8 kartu pilihan multi-select dengan label & deskripsi sesuai PDF Figma dan `<Checkbox>` bersama FE-01.
- Menerapkan aturan *mutual exclusion* persis `DOC-01`/`DOC-02`: memilih `Belum tahu` otomatis mengosongkan 7 opsi lain; memilih salah satu dari 7 opsi lain otomatis menghapus `Belum tahu`.
- Menyimpan state ke `explorationDraftStorage` agar pilihan tetap terjaga saat navigasi `U03 → U04 → U03` (tanpa mutasi backend hingga submit sesi eksplorasi per `DOC-04` §13).

### U04 — Hierarchical Career Filter ([HierarchicalCareerFilterPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/HierarchicalCareerFilterPage.tsx))
- Memuat taksonomi `Published` dari `publicApi.getCategories`, `getSubcategories`, dan `getOccupationGroups` (`GET /api/public/subcategories/{subcategoryId}/groups` berstatus **`Proposed`** pada `DOC-04` Table 17 / §6.1 yang memerlukan persetujuan `BE-01` dan belum merupakan kontrak final).
- Mengubah `Kategori` otomatis mereset `Subkategori` dan `Grup profesi` (`null`); mengubah `Subkategori` otomatis mereset `Grup profesi` (`null`). Apabila endpoint `Proposed` `groups` mengembalikan `404`/`501`, halaman menampilkan `<NoticeBanner>` informatif tanpa memblokir tombol `Lihat Hasil` berdasarkan Kategori/Subkategori.
- Menyediakan 2 tombol shortcut (`Jelajahi Semua Bidang` dengan `explore_all: true`, `Belum tahu, bantu saya menjelajah` dengan `undecided: true`) serta tombol `Lihat Hasil` yang memanggil `userApi.createExplorationSession` (`POST /api/career-exploration/sessions`) dan menavigasi ke `U05` (`?sessionId=...`), plus tombol `Kembali` ke `U03`.

### U05 — Profession Exploration Results ([ExplorationResultsPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/exploration/ExplorationResultsPage.tsx))
- **Sumber Sesi Eksplorasi (`DOC-04` Table 21):** Terikat penuh pada hasil `POST /api/career-exploration/sessions` dan `GET /api/career-exploration/results/{sessionId}` (`userApi.getExplorationResults`), **bukan** daftar katalog profesi publik umum (`publicApi.getOccupations` tidak dipanggil).
- **Zero Personal Score:** Menampilkan ringkasan filter dan disclaimer `"Daftar ini tidak memberi skor kecocokan. Gunakan sebagai bahan menjelajah."` tanpa persentase, ranking, atau skor relevansi, dengan filter defensif `Published`.
- **Duplicate Save (`DOC-04` Table 27):** Tombol `Simpan` memanggil `POST /api/me/saved-careers` dan kompatibel baik dengan respons sukses idempoten (`200`/`201`) maupun `409 Conflict` yang dikelola BE-01 (tidak mengunci `409` sebagai satu-satunya perilaku final).
- Setiap baris profesi menautkan ke `Lihat detail` (`buildPath.professionDetail(item.slug)` → `P05`), `Simpan`, dan `Cek kesiapan` (`buildPath.readiness(item.id)` → `U06`), dilengkapi `<Pagination>` dan state `Empty`/`403`/`404`/`Error`.

### U06 — Career Goal Readiness ([CareerGoalReadinessPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/readiness/CareerGoalReadinessPage.tsx))
- Memanggil `userApi.createReadinessAnalysis(occupationId, sourceRunId)` (`POST /api/readiness/analyses`) berbasis `:occupationId` dari route U06 dan merender seluruh hasil langsung dari backend tanpa kalkulasi klien.
- **Snapshot Guard (`API-OD-11`):** Jika query `?snapshotId=` diberikan, `U06` menghentikan pemanggilan `getAnalysisSnapshot` (`PROPOSED` di `DOC-04` §9.3) sebelum `API-OD-11` disetujui, serta menyediakan tombol aman `Evaluasi Kesiapan Terbaru` untuk kembali mengevaluasi menggunakan `occupationId`.
- Memisahkan blok `Persyaratan wajib (dinilai terpisah dari skor)` (`Terpenuhi`, `Belum Terpenuhi`, `Belum Ada Informasi` via `<StatusLabel />`), membandingkan `Yang sudah mendukung` vs `Yang perlu ditingkatkan` (`formatSkillLevelLabel(null)` = `Belum Ada Informasi`, tetap terpisah dari `Level 0 — Belum Dimiliki`), menampilkan `Perlu dikonfirmasi` + tautan `U17`.
- **Navigasi Lengkap Sesuai `DOC-02` U06 (`U11`, `U12`, `U13`, `U14`, `U15`, `P05`):**
  - `Lihat Skill Gap` → `buildPath.skillGap(id)` (`U11`).
  - `Simpan profesi` → `POST /api/me/saved-careers` (`U15`, mendukung `200`/`201`/`409`).
  - `Lihat Roadmap` / `Buat Roadmap` → mengecek `GET /api/me/roadmaps` untuk profesi terkait (`buildPath.roadmap(existingId)`), atau memanggil `POST /api/me/roadmaps` (`source_analysis_id: readiness_id`) lalu navigasi ke `buildPath.roadmap(createdId)` (`U14`).
  - `Lihat Jalur Pendidikan` → `buildPath.education(id)` (`U12`).
  - `Lihat Pengembangan Skill` → `buildPath.skillDevelopment(id)` (`U13`).
  - `Lihat Detail Profesi` → `buildPath.professionDetail(slug)` (`P05`, dengan fallback aman ke `ROUTES.PROFESSIONS` jika `slug` belum tersedia).

---

## 5. Pemetaan Setiap Halaman terhadap Figma

| Frame | Referensi PDF (D / T / M) | Kesesuaian & Catatan Visual |
| :--- | :--- | :--- |
| **U01** | Hal. `132` / `178` / `208` | Kartu terpusat, eyebrow `LANGKAH 1 DARI 1`, sub-kotak `Opsional` 2 kolom (`sm:grid-cols-2`) → 1 kolom mobile, privacy caption, CTA solid + outline sejajar. |
| **U02** | Hal. `133` / `179` / `209` | Greeting `Halo, [Nama]`, grid 2 kartu jalur utama (`md:grid-cols-2`), kartu kelengkapan profil lebar penuh (`Lengkapi profil →` turun di mobile), dan 3 pintasan (`lg:grid-cols-3` → stack berdivider di `< lg`). |
| **U03** | Hal. `134` / `180` / `210` | Grid 2×4 kartu aktivitas (`sm:grid-cols-2`), state terpilih `bg-teal-bg border-teal`, helper teks mutual-exclusion, serta perbaikan `break-words` pada `H1` agar bebas clipping di `390px`. |
| **U04** | Hal. `135` / `181` / `211` | Kartu filter 3 dropdown (`lg:grid-cols-3` desktop → 1 kolom `< lg`), helper reset hierarki, 2 shortcut stack full-width mobile (`w-full sm:w-auto`), plus `Lihat Hasil` & `Kembali`. |
| **U05** | Hal. `136` / `182` / `212` | Daftar berdivider tanpa card berat, 3 aksi kanan desktop → turun ke bawah deskripsi pada `< lg`, perbaikan spacing mobile & wrapping `H1` (menghilangkan `[CONTOH]` dan padding berlebih PDF hal. `212`). |
| **U06** | Hal. `137` / `183` / `213` | Callout `bg-teal-bg`, daftar `Persyaratan wajib` berdivider dengan pill turun ke bawah label pada mobile, perbandingan 2 kolom (`md:grid-cols-2`), `Perlu dikonfirmasi`, dan 4 aksi bawah sesuai PDF. |

---

## 6. Pemetaan Endpoint dan DTO yang Digunakan

Semua panggilan melalui `@/api` (`userApi`, `publicApi`) dan DTO `@/types` milik FE-01:

| Halaman | Service & Endpoint (`src/api`) | DTO yang Digunakan (`src/types`) | Status Kontrak |
| :--- | :--- | :--- | :--- |
| **U01** | `userApi.getProfile` (`GET /api/me/profile`), `userApi.updateProfile` (`PUT /api/me/profile`), `useAuth().refreshUser` | `UserProfileDto` | `Draft` (`DOC-04` §7.1) |
| **U02** | `useAuth` (`GET /api/me`), `userApi.getProfile`, `getRoadmaps`, `getSavedCareers`, `getAnalysisHistory` | `AuthUser`, `UserProfileDto`, `UserRoadmapDto`, `SavedCareerDto`, `AnalysisSnapshotDto` | `GET /api/me` (`Draft` Table 35); dashboard aggregate `API-OD-11` masih **optional/proposed** (tidak diklaim final) |
| **U03** | `userApi.getProfile` (prefill opsional) | `UserProfileDto` | `Draft` (`DOC-04` §7.1 & §13 `U03`) |
| **U04** | `publicApi.getCategories`, `getSubcategories`, `getOccupationGroups`; `userApi.createExplorationSession` (`POST /api/career-exploration/sessions`) | `CategoryDto`, `SubcategoryDto`, `OccupationGroupDto`, `ExplorationSessionRequest`, `ExplorationSessionResponse` | `categories` & `children` `Draft`; **`GET /api/public/subcategories/{subcategoryId}/groups` berstatus `Proposed` (`DOC-04` Table 17, menunggu persetujuan `BE-01`)** |
| **U05** | `userApi.getExplorationResults` (`GET /api/career-exploration/results/{sessionId}`), `userApi.getSavedCareers`, `userApi.saveCareer` (`POST /api/me/saved-careers`) | `ExplorationSessionResponse`, `OccupationSummaryDto`, `SavedCareerDto` | `Draft` (`DOC-04` Table 21); duplikasi `POST /api/me/saved-careers` (`409` vs `200`, Table 27) masih `OPEN` pada `BE-01` |
| **U06** | `userApi.createReadinessAnalysis` (`POST /api/readiness/analyses`), `userApi.getSavedCareers`, `userApi.saveCareer`, `userApi.getRoadmaps`, `userApi.createRoadmap` (`POST /api/me/roadmaps`) | `ReadinessAnalysisResponse`, `SkillGapItemDto`, `MatchingRequirementCheck`, `UserRoadmapDto` | `Draft`; `snapshotId` dijaga tidak memanggil **`API-OD-11` (`PROPOSED`)** sebelum disetujui |

---

## 7. Open Decisions dan Dependency Backend

1. **`API-OD-07` (`U01` opsi dropdown):** Daftar opsi `Pendidikan terakhir atau status` dan `Rentang usia` belum memiliki endpoint master di `DOC-04`; sementara dikelompokkan dalam konstanta lokal teranotasi `TODO(API-OD-07)`.
2. **`API-OD-11` (`U02` aggregate & `U06` snapshotId):** Endpoint agregat dashboard (`DOC-04` Table 35) masih optional/proposed sehingga `U02` hanya memakai `GET /api/me` + endpoint terpisah secara aman dan tidak mengklaim kelengkapan jika data/aturan belum tersedia; mode `?snapshotId=` di `U06` dijaga tidak mengaktifkan akses detail snapshot `GET /api/me/analysis-history/{snapshotId}` (`PROPOSED`) sebelum `API-OD-11` disetujui.
3. **`DOC-04` Table 17 (`U04` `Proposed` endpoint):** `GET /api/public/subcategories/{subcategoryId}/groups` berstatus **`Proposed`** (memerlukan persetujuan `BE-01`, bukan kontrak final); UI siap menurunkan ke filter Kategori/Subkategori bila belum aktif.
4. **`DOC-04` Table 27 (`U05`/`U06` duplicate saved career):** Keputusan respons `409 Conflict` vs `200 OK` berada di `BE-01`; kode kompatibel dengan kedua respons.
5. **`DS-OD-04` (`U02` hierarki CTA) & `API-OD-03` (`U03` enum aktivitas):** `Mulai Menjelajah` memakai varian `primary` dan `Mulai Matching` memakai `secondary` mengikuti visual PDF hal. `133` sambil menunggu keputusan gate; enum nilai aktivitas di `U03` diselaraskan akhir bersama `BE-02`.
6. **`U04` Search Input Variance (`DS-OD-01`):** Mengikuti referensi visual PDF hal. `135` tanpa input search teks selama keputusan ketidaksinkronan `DOC-02` §8.2 vs PDF masih `OPEN`.
7. **`U06` Navigasi Lengkap (`DOC-02` vs PDF):** Seluruh 6 tujuan navigasi `DOC-02` (`U11`, `U12`, `U13`, `U14`, `U15`, `P05`) kini tersedia pada `U06` (per revisi `FE02-01-R1`).

---

## 8. Kebutuhan Koordinasi FE-01

Karena FE-02 dilarang mengubah `src/app/router.tsx` dan `src/config/routes.ts` secara sepihak, **FE-01** dimohon menghubungkan komponen halaman berikut pada `src/app/router.tsx` (menggantikan `<FoundationRouteShell frameCode="U01".."U06" />`):

| Frame | Constant Route (`src/config/routes.ts`) | Path Resmi (`DOC-02` §8.2) | Layout Wrapper di `router.tsx` | Komponen FE-02 (`@/features/user`) |
| :--- | :--- | :--- | :--- | :--- |
| **U01** | `ROUTES.APP_ONBOARDING` | `/app/onboarding` | `<UserLayout variant="minimal" />` | `<InitialOnboardingPage />` |
| **U02** | `ROUTES.APP_HOME` | `/app` | `<UserLayout />` | `<UserDashboardPage />` |
| **U03** | `ROUTES.APP_EXPLORATION_PREFERENCES` | `/app/eksplorasi/preferensi` | `<UserLayout />` | `<WorkActivityPreferencesPage />` |
| **U04** | `ROUTES.APP_EXPLORATION_FILTER` | `/app/eksplorasi/filter` | `<UserLayout />` | `<HierarchicalCareerFilterPage />` |
| **U05** | `ROUTES.APP_EXPLORATION_RESULTS` | `/app/eksplorasi/hasil` | `<UserLayout />` | `<ExplorationResultsPage />` |
| **U06** | `ROUTES.APP_READINESS` | `/app/readiness/:occupationId` | `<UserLayout />` | `<CareerGoalReadinessPage />` |

---

## 9. Responsive Behavior

Seluruh halaman disusun dengan kelas responsif Tailwind (`sm:`, `md:`, `lg:`) sesuai breakpoint PDF (`1440px`, `768px`, `390px`):
- `U01`: Sub-grup `Opsional` 2 kolom di `sm+`, menumpuk 1 kolom pada `390px`.
- `U02`: Kartu jalur utama `md:grid-cols-2` → 1 kolom pada `390px`; `Pintasan` 3 kolom `lg:grid-cols-3` → daftar vertikal berdivider di tablet `768px` dan mobile `390px`.
- `U03`: 8 kartu aktivitas `sm:grid-cols-2` (2×4 di desktop & tablet `768px`), 1 kolom di `390px`; `break-words` mencegah clipping judul `H1` seperti pada export PDF hal. `210`.
- `U04`: 3 dropdown `lg:grid-cols-3` → 1 kolom di `< lg`; 2 tombol shortcut full-width vertikal pada `< sm` (`390px`).
- `U05`: Aksi item sejajar kanan pada `lg+`, turun ke bawah deskripsi pada tablet/mobile dengan spacing `py-4` yang bersih.
- `U06`: Pill `StatusLabel` pada `Persyaratan wajib` turun ke bawah label syarat di `< sm`; perbandingan kartu 2 kolom pada `md+` dan stack 1 kolom di `390px`.

---

## 10. Unit Test dan Hasil Pengujian Aktual

Seluruh perintah dijalankan setelah edit kode terakhir pada folder `frontend/`:

| Pemeriksaan | Perintah | Hasil Aktual |
| :--- | :--- | :--- |
| TypeScript | `npm run typecheck` (`tsc -b --noEmit`) | **PASS** — exit code `0`, 0 error |
| Lint | `npm run lint` (`oxlint`) | **PASS** — `Found 0 warnings and 0 errors. Finished in 38ms on 86 files` |
| Unit & Component Tests | `npm run test` (`vitest run`) | **PASS** — `4` file test (`api-client.test.ts`, `guards-layouts.test.tsx`, `ui-primitives.test.tsx`, `user-u01-u06.test.tsx`), `20` test case lulus (`0` gagal, `0` dilewati) |
| Production Build | `npm run build` (`tsc -b && vite build`) | **PASS** — `2806` modules transformed, built in `1.13s`, exit code `0` |

Ringkasan cakupan `9` test case di [user-u01-u06.test.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/test/user-u01-u06.test.tsx):
1. `U01`: validasi klien wajib isi (`display_name`, `education_status`, `field_of_study`), opsional (`age_range`, `location`) dikirim `null` saat dilewati, teks privasi tampil.
2. `U02`: sapaan nama user, 2 kartu jalur, kelengkapan `4 dari 5 bagian` + pesan anti-nol, serta state kosong 3 pintasan.
3. `U02 (R1)`: skill ber-`level: null` tidak dihitung lengkap (`3 dari 5 bagian`), dan saat profil tidak tersedia (`404`) tidak mengklaim `"0 dari 5 bagian"`.
4. `U03`: *mutual exclusion* `Belum tahu` ↔ 7 opsi aktivitas lainnya dan navigasi `Lanjut` ke `U04`.
5. `U04`: penyaringan kategori non-`Published` (`Draft` tidak tampil), reset pilihan turunan saat kategori induk berubah, dan shortcut `Belum tahu, bantu saya menjelajah` menuju `U05`.
6. `U04 (R1)`: penanganan halus ketika endpoint `Proposed` `GET /api/public/subcategories/{id}/groups` mengembalikan `404` tanpa memblokir `Lihat Hasil`.
7. `U05 (R1)`: memastikan data berasal dari `GET /api/career-exploration/results/{sessionId}` (tidak memanggil `publicApi.getOccupations`), bebas skor personal, serta kompatibilitas duplikasi simpan (`409` & `200`).
8. `U06 (R1)`: memisahkan `Persyaratan wajib`, membedakan `Unknown` (`Belum Ada Informasi`) dari `Level 0 — Belum Dimiliki`, seluruh 6 navigasi `DOC-02` (`U11`, `U12`, `U13`, `U14`, `U15`, `P05`), serta guard `?snapshotId=` yang tidak memanggil endpoint `API-OD-11` (`PROPOSED`) dan tetap bisa menjalankan evaluasi normal lewat `occupationId`.
9. `U06`: rendering `<ErrorState>` dengan `request_id` ketika request analisis kesiapan gagal (`HTTP 500`).

---

## 11. Build Result

- `npm run build` (`tsc -b && vite build` dengan Vite `v8.4.1`) berhasil bersih dalam `1.13s` (`2806 modules transformed`) dan menghasilkan artefak produksi di `frontend/dist/`. *(Catatan bawaan Vite: chunk utama `index` berukuran `670.92 kB`, berada dalam batas wajar fondasi awal sebelum code-splitting rute per fitur diintegrasikan pada `router.tsx`).*

---

## 12. Known Issues

1. **Placeholder Router Belum Di-wire:** Halaman `U01–U06` belum aktif saat membuka URL langsung di browser sebelum FE-01 mengganti `<FoundationRouteShell />` pada `src/app/router.tsx`.
2. **Backend API Belum Terpasang Lokal dalam Task Ini:** Verifikasi fungsional penuh terhadap Laravel API riil menunggu koordinasi integrasi backend serta finalisasi item `OPEN` (`API-OD-03`, `API-OD-07`, `API-OD-11`, `DS-OD-04`).

---

## 13. Bukti Tampilan Browser

- Verifikasi visual interaktif di browser untuk rute `/app/*` belum dapat menampilkan komponen `U01–U06` secara langsung karena `src/app/router.tsx` masih menggunakan `<FoundationRouteShell />` milik FE-01 dan dilarang diubah dalam scope `FE02-01` tanpa persetujuan FE-01. Perilaku UI, state, form, dan navigasi telah diverifikasi melalui jsdom Testing Library (`18/18` test lulus).
