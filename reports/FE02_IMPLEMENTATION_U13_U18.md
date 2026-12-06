# CareerPath — FE02-03 Implementation Report (User Module U13–U18)

- **Task ID:** `FE02-03`
- **Owner:** `FE-02` (Anggota 2)
- **Branch Aktif:** `feature/fe02-user-admin` *(berbasis `integration`, tidak ada commit/push/merge dilakukan)*
- **Status:** `COMPLETED (FEATURE MODULES READY FOR FE-01 ROUTER WIRING & TECHNICAL REVIEW)`
- **Baseline Referensi:** `DOC-01`–`DOC-06`, `FE02_PROJECT_UNDERSTANDING.md`, `FE02_PAGE_ANALYSIS_U13_U18.md`, `CareerPath_UI_Figma_Export_Original.pdf` (Desktop hal. `144–149`, Tablet hal. `190–195`, Mobile hal. `220–225`), `FE02_FOUNDATION_HANDOVER.md`, `DECISION_LOG.md`.

---

## 1. Ringkasan Enam Halaman (`U13–U18`)

Keenam halaman User terakhir telah diimplementasikan secara berurutan di dalam `frontend/src/features/user/` dengan me-reuse penuh fondasi `FE-01` (`@/components/ui`, `@/api`, `@/types`, `useAuth`, `useToast`, `ROUTES`/`buildPath`, `config/skillLevels`, `useReducedMotionPreference`) tanpa menyentuh file shared `FE-01`, `backend/`, `P01–P07`, `A01–A10`, maupun `DOC-01`–`DOC-06`:

1. **`U13` — Skill Development Recommendation ([SkillDevelopmentPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/readiness/SkillDevelopmentPage.tsx)):** Menampilkan panduan latihan, praktik proyek, dan sumber belajar informatif dari `GET /api/occupations/{occupationId}/skill-development-guides` tanpa harga, checkout, marketplace, ataupun sertifikat generik. Frontend tidak menghitung status gap secara mandiri dan tidak mengasumsikan `GET guides` mengembalikan `current_level` personal; pengelompokan `Perlu Ditingkatkan`, `Belum Dimiliki`, dan `Belum Ada Informasi` hanya aktif bila status otoritatif backend tersedia (mis. diteruskan dari `U11`), sedangkan akses langsung menampilkan panduan netral beserta tautan ke `U11` dan `U17` dengan catatan `OPEN / API CLARIFICATION`.
2. **`U14` — Personalized Career Roadmap ([PersonalizedRoadmapPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/roadmap/PersonalizedRoadmapPage.tsx)):** Memuat detail roadmap template read-only dari `GET /api/me/roadmaps/{roadmapId}`, menampilkan `progress_summary` dari backend tanpa kalkulasi progres terpisah, membatasi aksi pengguna hanya pada pembaruan 3 enum status tahap (`Belum Dimulai`, `Sedang Berjalan`, `Selesai`) via `PATCH .../stages/{stageId}` dengan rollback saat gagal, dan **tidak mengimplementasikan `DELETE /api/me/roadmaps/{roadmapId}`** karena belum disetujui (`API-OD-11`).
3. **`U15` — Saved Careers ([SavedCareersPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/saved/SavedCareersPage.tsx)):** Memuat daftar profesi tersimpan milik user via `GET /api/me/saved-careers` dengan paginasi, tombol `Buka` menuju `P05` (`P05` slug fallback `readiness`), serta penghapusan via dialog konfirmasi aksesibel (`<ConfirmDialog>`) yang memanggil `DELETE /api/me/saved-careers/{occupationId}` tanpa redirect otomatis dan bertransisi ke `<EmptyState>` saat daftar kosong.
4. **`U16` — Analysis History ([AnalysisHistoryPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/history/AnalysisHistoryPage.tsx)):** Memuat *immutable snapshot* histori analisis dari `GET /api/me/analysis-history` dengan filter jenis dan rentang tanggal (`date_from`). Menghormati `OPEN CROSS-DOCUMENT DECISION` (`skill_gap` belum dimasukkan sebagai opsi filter yang dikunci sepihak, namun badge defensif tetap aman bila dikembalikan backend), menjaga `Eksplorasi` menampilkan `Tanpa skor`, dan **tidak pernah memanggil** endpoint `PROPOSED` `GET /api/me/analysis-history/{snapshotId}` (`API-OD-11`) — menampilkan dialog informatif `PROPOSED` apabila `target_route_id` tidak tersedia.
5. **`U17` — My Profile ([MyProfilePage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/profile/MyProfilePage.tsx)):** Menyajikan 6 kartu profil (`Informasi dasar` bebas NIK/data sensitif, `Pendidikan`, `Skill dan level`, `Pengalaman`, `Minat dan preferensi kerja`, dan `Pengaturan akun`), menjaga keunikan per `skill_id`, membedakan tegas `null` (`Belum Ada Informasi (Unknown)`) dari level `0`, membedakan sumber klaim (`self_reported`) dari asesmen/verifikasi, menggunakan endpoint aktif `PUT /api/me/profile`, `POST /api/me/skills`, dan `POST /api/me/experiences`, serta menandai ubah password & hapus akun sebagai kontrol disabled `TBD` bersama placeholder `DS-OD-08`.
6. **`U18` — AI Career Assistant ([AiAssistantPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/assistant/AiAssistantPage.tsx)):** Menyediakan percakapan berbasis data CareerPath (`GET/POST /api/ai/conversations`, `GET /api/ai/conversations/{id}`, `POST .../messages`), tanpa API key di frontend, menampilkan rujukan konteks internal (`citations`), menangani error/empty response dengan opsi kirim ulang, serta **tidak mengklaim AI live** sebelum `provider_status` terkonfigurasi — melabeli mode fallback/`MockAiAdapter` atau status `OPEN` (`API-OD-09`) secara jujur melalui banner status.

---

## 2. File yang Dibuat dan Diubah

### File Baru
1. [SkillDevelopmentPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/readiness/SkillDevelopmentPage.tsx) — Halaman **`U13`**.
2. [PersonalizedRoadmapPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/roadmap/PersonalizedRoadmapPage.tsx) — Halaman **`U14`**.
3. [SavedCareersPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/saved/SavedCareersPage.tsx) — Halaman **`U15`**.
4. [AnalysisHistoryPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/history/AnalysisHistoryPage.tsx) — Halaman **`U16`**.
5. [MyProfilePage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/profile/MyProfilePage.tsx) — Halaman **`U17`**.
6. [AiAssistantPage.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/assistant/AiAssistantPage.tsx) — Halaman **`U18`**.
7. [user-u13-u18.test.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/test/user-u13-u18.test.tsx) — `6` unit/component test khusus `U13–U18` (`TEST_FIXTURE_*`).
8. [FE02_IMPLEMENTATION_U13_U18.md](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/reports/FE02_IMPLEMENTATION_U13_U18.md) — Laporan implementasi ini.

### File FE-02 yang Diperbarui
- [index.ts](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/features/user/index.ts) — Menambahkan export `SkillDevelopmentPage`, `PersonalizedRoadmapPage`, `SavedCareersPage`, `AnalysisHistoryPage`, `MyProfilePage`, dan `AiAssistantPage` melengkapi export `U01–U12`.

---

## 3. Mapping Halaman terhadap Figma

| Frame | Komponen (`@/features/user`) | Referensi Figma (Desktop / Tablet / Mobile) | Catatan Kesesuaian & Perbaikan Visual |
| :--- | :--- | :--- | :--- |
| **U13** | `SkillDevelopmentPage` | Hal. `144` / `190` / `220` | 3 grup status (saat otoritatif tersedia), kartu 2 kolom (`Alasan`, `Tujuan belajar`, `Latihan dan proyek`, `Sumber belajar ↗`), checkbox roadmap, perbaikan `break-words`/`min-w-0` agar tidak clipping di `768px` & `390px`. |
| **U14** | `PersonalizedRoadmapPage` | Hal. `145` / `191` / `221` | Accordion tahapan read-only, counter progres dari backend, segmented status 3 tombol dengan `grid-cols-3` agar `Selesai` utuh di `390px` (fix `Selesa...`). |
| **U15** | `SavedCareersPage` | Hal. `146` / `192` / `222` | List baris horizontal (`Buka` + `Hapus`), modal konfirmasi aksesibel (`ConfirmDialog`), dan `<EmptyState>` (`Jelajahi Profesi`). |
| **U16** | `AnalysisHistoryPage` | Hal. `147` / `193` / `223` | 2 dropdown filter (`Semua jenis`, `Semua tanggal`), daftar kronologis ber-badge, `Tanpa skor` untuk `Eksplorasi`, perbaikan `h-auto` mencegah whitespace vertikal berlebih di `390px`. |
| **U17** | `MyProfilePage` | Hal. `148` / `194` / `224` | 6 kartu bertumpuk, `Informasi dasar` 4 kolom, `<ResponsiveDataTable>` `Skill dan level` (tabel 4 kolom → blok kartu mobile), aturan keunikan skill & anti-nol, placeholder `Pengaturan akun` (`TBD`). |
| **U18** | `AiAssistantPage` | Hal. `149` / `195` / `225` | Bubble chat user/asisten, blok `Rujukan konteks`, 3 chip `Contoh pertanyaan`, banner status jujur (`OPEN`/`MockAiAdapter`), input adaptif di `390px`. |

---

## 4. Endpoint dan DTO yang Digunakan

| Frame | Endpoint / Service FE-01 | DTO (`@/types`) |
| :--- | :--- | :--- |
| **U13** | `publicApi.getSkillDevelopmentGuides` (`GET /api/occupations/{occupationId}/skill-development-guides`), `userApi.createRoadmap` (`POST /api/me/roadmaps`) | `SkillDevelopmentGuideDto`, `SkillGapItemDto`, `SkillGapStatus`, `UserRoadmapDto` |
| **U14** | `userApi.getRoadmapDetail` (`GET /api/me/roadmaps/{roadmapId}`), `userApi.updateRoadmapStageStatus` (`PATCH /api/me/roadmaps/{roadmapId}/stages/{stageId}`) | `UserRoadmapDto`, `RoadmapStageStatus` |
| **U15** | `userApi.getSavedCareers` (`GET /api/me/saved-careers`), `userApi.removeSavedCareer` (`DELETE /api/me/saved-careers/{occupationId}`) | `SavedCareerDto`, `PaginationMeta` |
| **U16** | `userApi.getAnalysisHistory` (`GET /api/me/analysis-history`) *(tidak memanggil `getAnalysisSnapshot` yang berstatus `PROPOSED`)* | `AnalysisSnapshotDto`, `AnalysisHistoryType`, `PaginationMeta` |
| **U17** | `userApi.getProfile`, `userApi.updateProfile`, `userApi.getSkills`, `userApi.addSkill`, `userApi.getExperiences`, `userApi.createExperience`, `apiClient.get(API_ENDPOINTS.SUPPORTING.SKILLS)`, `publicApi.getCategories` | `UserProfileDto`, `UserSkillDto`, `UserExperienceDto`, `SkillClaimSource`, `SkillDto`, `CategoryDto` |
| **U18** | `userApi.getAiConversations`, `userApi.createAiConversation`, `userApi.getAiConversation`, `userApi.sendAiMessage` | `AiConversationDto`, `AiMessageDto` |

---

## 5. Open Decisions yang Belum Selesai

1. **`U13` — `OPEN / API CLARIFICATION` (`current_level` & Status Gap):** `GET /api/occupations/{occupationId}/skill-development-guides` belum ditetapkan mengembalikan `current_level` personal maupun status gap. Cara pengambilan data personal saat `U13` dibuka langsung/di-refresh menunggu konfirmasi `BE-02`.
2. **`U13 → U14` — `selected_priorities` (`OPEN`):** Parameter opsional `selected_priorities` pada `POST /api/me/roadmaps` belum tercantum di signature `userApi.createRoadmap` dan menunggu pengesahan kontrak `BE-02`.
3. **`U14` — `DELETE /api/me/roadmaps/{roadmapId}` (`NOT APPROVED` / `API-OD-11`):** Penghapusan roadmap belum disetujui dan sengaja tidak diimplementasikan.
4. **`U15` — Duplikasi Save (`200/201` vs `409`, `OPEN`):** Kontrak respons duplikasi simpan profesi masih terbuka dan tidak dikunci pada satu kode status saja.
5. **`U16` — `OPEN CROSS-DOCUMENT DECISION` (`skill_gap`) & `PROPOSED` Snapshot Detail (`API-OD-11`):** (a) Penyertaan `skill_gap` pada filter jenis analisis (`DOC-02`/Figma 3 tipe vs `DOC-04` 4 tipe) masih `OPEN` di Project Lead + `BE-02`; (b) `GET /api/me/analysis-history/{snapshotId}` masih berstatus `PROPOSED` sehingga tidak dipanggil oleh frontend.
6. **`U17` — `PROPOSED` & `TBD` (`DS-OD-07`, `DS-OD-08`):** Endpoint `PUT/DELETE /api/me/skills/{id}` dan `/api/me/experiences/{id}` masih berstatus `PROPOSED`; fitur `Ubah password`, `Hapus akun`, serta naskah kebijakan penghapusan data masih berstatus `TBD` (`[PLACEHOLDER]`).
7. **`U18` — `API-OD-09` & `DS-OD-09` (`OPEN`):** Provider AI nyata, model, timeout, retry, fallback, operasional status, dan retensi percakapan masih `OPEN`; kebijakan penyimpanan percakapan memakai `[PLACEHOLDER]`.

---

## 6. Dependensi `BE-01` dan `BE-02`

- **`BE-02` (Owner Utama Modul `U13–U18`):**
  - Finalisasi endpoint guides `U13` (termasuk kejelasan penyaluran status personal), roadmap (`U14`, `selected_priorities`, serta larangan `DELETE`), saved careers (`U15`, `200/201` vs `409`), analysis history & keputusan `API-OD-11` (`U16`), profil/skill/pengalaman termasuk status `PROPOSED` `PUT/DELETE` (`U17`), serta AI conversation + context builder + `AiProviderInterface` / `provider_status` (`U18`).
- **`BE-01` (Fondasi & Master Referensi):**
  - Master `occupations`, `skills` (`/api/skills`), dan `data_sources` untuk FK `U13`/`U17`; auth Sanctum, ownership/policy guards, konfigurasi pusat `.env` / API key AI yang hanya tersimpan di backend, route registry, serta kejelasan domain Auth `TBD` untuk `Ubah password` & `Hapus akun` (`U17`).

---

## 7. Kebutuhan Koordinasi `FE-01`

1. **Router Wiring (`src/app/router.tsx`):** Mohon menghubungkan route `U13–U18` (menggantikan `<FoundationRouteShell />`) ke komponen di `@/features/user`:

| Frame | Constant Route (`src/config/routes.ts`) | Path Resmi | Layout Wrapper | Komponen FE-02 (`@/features/user`) |
| :--- | :--- | :--- | :--- | :--- |
| **U13** | `ROUTES.APP_SKILL_DEVELOPMENT` | `/app/pengembangan-skill/:occupationId` | `<UserLayout />` | `<SkillDevelopmentPage />` |
| **U14** | `ROUTES.APP_ROADMAP` | `/app/roadmap/:id` | `<UserLayout />` | `<PersonalizedRoadmapPage />` |
| **U15** | `ROUTES.APP_SAVED` | `/app/tersimpan` | `<UserLayout />` | `<SavedCareersPage />` |
| **U16** | `ROUTES.APP_HISTORY` | `/app/riwayat` | `<UserLayout />` | `<AnalysisHistoryPage />` |
| **U17** | `ROUTES.APP_PROFILE` | `/app/profil` | `<UserLayout />` | `<MyProfilePage />` |
| **U18** | `ROUTES.APP_AI_ASSISTANT` | `/app/asisten` | `<UserLayout />` | `<AiAssistantPage />` |

2. **Koordinasi Service Helper (`src/api/services/`):**
   - `MyProfilePage` menggunakan `apiClient.get<SkillDto[]>(API_ENDPOINTS.SUPPORTING.SKILLS)` secara langsung (konsisten dengan `U07`) karena `publicApi.getSkills` belum tersedia.
   - `userApi.createRoadmap` saat ini belum menerima `selected_priorities` (menunggu pengesahan kontrak `BE-02` & koordinasi `FE-01`).

---

## 8. Responsive Behavior

- **`U13`:** Header skill + checkbox rapi menumpuk pada `< sm`, body panduan 2 kolom (`md:grid-cols-2`) menjadi 1 kolom di mobile, teks & URL sumber belajar memakai `break-words min-w-0`.
- **`U14`:** Badge nomor/centang tahap sejajar di kiri, segmented control `grid-cols-3` tampil utuh di `390px` tanpa memotong `"Selesai"`, tombol footer menumpuk penuh di mobile.
- **`U15`:** Daftar profesi tersimpan berubah menjadi tumpukan vertikal pada `< sm` dengan tombol `Buka` dan `Hapus` selebar layar, serta `<ConfirmDialog>` ramah viewport kecil (`p-4`).
- **`U16`:** 2 filter select berjajar di `sm+` dan menumpuk 1 kolom di mobile; kartu riwayat memakai `h-auto py-4` agar bebas celah vertikal berlebih.
- **`U17`:** `Informasi dasar` `lg:grid-cols-4 md:grid-cols-2`, `<ResponsiveDataTable>` `Skill dan level` otomatis berubah menjadi kartu vertikal pada tablet & mobile, form tambah skill/pengalaman adaptif.
- **`U18`:** Bubble user/assistant `max-w-[85%]` di desktop/tablet dan lebar penuh aman di mobile; 3 chip contoh menumpuk vertikal di `< sm`; input + tombol `Kirim` menyusun baris aman tanpa placeholder terpotong.

---

## 9. Hasil Testing Aktual (`typecheck`, `lint`, `test`)

Seluruh perintah dijalankan pada `careerpath-frontend/frontend/` setelah seluruh edit kode `U13–U18` dan test selesai:

| Pemeriksaan | Perintah | Hasil Aktual |
| :--- | :--- | :--- |
| TypeScript | `npm run typecheck` (`tsc -b --noEmit`) | **PASS** — exit code `0`, 0 error |
| Lint | `npm run lint` (`oxlint`) | **PASS** — `Found 0 warnings and 0 errors. Finished in 80ms on 101 files with 116 rules using 16 threads.` |
| Unit & Component Tests | `npm run test` (`vitest run`) | **PASS** — `Test Files  6 passed (6)`, `Tests  32 passed (32)` (`0` gagal, `0` dilewati) dalam `6.75s` |

Cakupan `6` test case baru pada [user-u13-u18.test.tsx](file:///c:/Users/M-SI/Documents/CAREERPATH-WORKSPACE/careerpath-frontend/frontend/src/test/user-u13-u18.test.tsx):
1. **`U13`:** panduan informatif tanpa harga/sertifikat generik, tidak mengarang status gap saat dibuka langsung (`OPEN` notice), mengelompokkan `Perlu Ditingkatkan` & `Belum Ada Informasi` bila ada data `U11`, dan membuka roadmap `U14`.
2. **`U14`:** merender `progress_summary` backend, memanggil `PATCH` status tahap, melakukan rollback saat gagal, serta memastikan tidak ada aksi `DELETE` roadmap.
3. **`U15`:** membuka `P05` via tautan `Buka`, mewajibkan `ConfirmDialog` sebelum `DELETE`, dan bertransisi ke `EmptyState` tanpa redirect.
4. **`U16`:** merender `Matching` ber-versi algoritma & `Eksplorasi` `Tanpa skor`, tidak memasukkan `skill_gap` ke filter select secara sepihak, dan **tidak memanggil** `userApi.getAnalysisSnapshot` (`PROPOSED`).
5. **`U17`:** menjaga `null` (`Belum Ada Informasi (Unknown)`) terpisah dari `Level 0`, memisahkan sumber klaim, menyimpan `PUT /api/me/profile`, dan menandai `Ubah password (TBD)` / `Hapus akun (TBD)` disabled.
6. **`U18`:** tidak mengklaim AI live ketika `API-OD-09` `OPEN` atau `provider_status` memakai `MockAiAdapter fallback`, dan merender `citations` tautan internal dengan aman.

---

## 10. Build Result

- `npm run build` (`tsc -b && vite build` dengan Vite `v8.4.1`): **PASS** — `2806 modules transformed`, **`✓ built in 1.05s`**, exit code `0`.
- Artefak produksi dihasilkan pada `frontend/dist/` (`index.html` `0.70 kB`, CSS `55.52 kB`, bundle JS utama `670.92 kB` dengan catatan bawaan Vite tentang ukuran chunk `> 500 kB` sebelum code-splitting rute di `router.tsx`).

---

## 11. Known Issues

1. **Router Placeholder Masih Aktif:** `U13–U18` belum terhubung ke URL browser sebelum FE-01 mengganti `<FoundationRouteShell />` pada `src/app/router.tsx`.
2. **Integrasi Laravel Riil & Keputusan Terbuka:** Seluruh pengujian masih memakai fixture `TEST_FIXTURE_*` di Vitest/jsdom sambil menunggu penyelesaian item `OPEN`, `PROPOSED`, `TBD`, dan `OPEN CROSS-DOCUMENT DECISION` oleh Project Lead, `BE-01`, dan `BE-02`.
3. **Alur Lintas-Halaman `U13` Direct Refresh:** Saat user membuka `/app/pengembangan-skill/:occupationId` secara langsung atau me-refresh browser, status personal `U11` belum termuat otomatis karena kontrak `GET guides` vs endpoint pengambilan gap tersimpan masih `OPEN / API CLARIFICATION`.

---

## 12. Konfirmasi Batas Scope FE-02

- **Branch aktif:** `feature/fe02-user-admin`
- **Kepatuhan file (`git status --short`):**
  - Pekerjaan **`U01–U12`** tetap utuh dan tidak dihapus/ditimpa.
  - `0` file fondasi `FE-01` (`src/app/*`, `src/layouts/*`, `src/components/ui/*`, `src/api/*`, `src/types/*`, `src/config/*`, `src/styles/*`) dimodifikasi.
  - Tidak ada perubahan pada `backend/`, `P01–P07`, `A01–A10`, `A11–A20`, `package.json`, `package-lock.json`, maupun `DOC-01`–`DOC-06`.
  - Tidak ada operasi `git commit`, `git push`, `git merge`, maupun perpindahan branch.
