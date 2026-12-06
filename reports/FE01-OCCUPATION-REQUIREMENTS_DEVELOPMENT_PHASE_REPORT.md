# FE01 — Occupation Requirement Management Development Phase Report

## 1. Feature name

**Occupation Requirement Management** — **Persyaratan Profesi**

## 2. Nomor/kode feature menurut setiap source jika berbeda

- **`DOC-01_Hackathon_PRD.docx`**, **`DOC-02_Design_Specification.docx` §8.3**, **`DOC-04_API_Contract.docx` §11.2**, **`DOC-05_Team_Development_Workflow_Task_Management.docx`**, **`MASTER_PROMPT_UI_CareerPath.md` §10.4**, dan [`FRAME_INVENTORY`](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts#L128-L129): menempatkan **Occupation Requirement Management** (`/admin/profesi/:id/persyaratan`) pada kode **`A05`**, sedangkan **Skill Management** (`/admin/skill`) pada kode **`A06`**.
- **Figma & prompt kerja sebelumnya (`feature/fe01-a05-admin`)**: menggunakan kode **`A05`** untuk **Skill Management** (`/admin/skill`).
- **Resolusi**: Pekerjaan ini **tidak** mengubah Skill Management (`feature/fe01-a05-admin` sudah PASS pada `/admin/skill`) dan **tidak** melakukan rename massal pada `FRAME_INVENTORY`. Route kanonik `ROUTES.ADMIN_OCCUPATION_REQUIREMENTS` (`/admin/profesi/:id/persyaratan`) langsung dihubungkan ke [`AdminOccupationRequirementsPage`](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminOccupationRequirementsPage.tsx) menggunakan penamaan fungsional **Occupation Requirement Management / Persyaratan Profesi**.

## 3. Scope

Mengimplementasikan **hanya** fitur **Occupation Requirement Management — Persyaratan Profesi** pada rute `/admin/profesi/:id/persyaratan`:

- Memakai fondasi FE-01 yang sudah ada: `RequireAuth`, `RequireRole(['admin'])`, `AdminLayout`, `adminApi`, `apiClient`, `normalizeUnknownError`, `@/config/skillLevels`, `@/config/routes`, serta seluruh UI primitives (`Breadcrumb`, `Card`, `ResponsiveDataTable`, `Dialog`, `ConfirmDialog`, `FormField`, `Input`, `Select`, `Textarea`, `Button`, `StatusLabel`, `EmptyState`, `ErrorState`, `ForbiddenState`, `NotFoundState`, `NoticeBanner`, `ValidationSummary`, `Skeleton`).
- Tiga bagian terpisah dengan badge `Required` vs `Recommended`, penghitung per tipe, dialog tambah/edit per bagian, konfirmasi hapus baris (`ConfirmDialog`), pelacakan perubahan belum tersimpan (`NoticeBanner` warning), dan penyimpanan batch eksplisit lewat tombol utama **`Simpan`** (`PUT /api/admin/occupations/{id}/requirements`).
- Tidak mengubah `backend/`, tidak menyentuh `P01`–`P07`, `A01`–`A04`, **Skill Management** (`/admin/skill`), ataupun scope `FE-02` / modul berikutnya (`A07`+).

## 4. Source documents

- [DOC-00_Global_Master_Prompt.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-00_Global_Master_Prompt.docx)
- [DOC-01_Hackathon_PRD.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-01_Hackathon_PRD.docx) (`Occupation Requirement Management` / `A05`)
- [DOC-02_Design_Specification.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-02_Design_Specification.docx) §5.1–5.2 & §8.3 (`A05 — Occupation Requirement Management`)
- [DOC-03_Technical_Blueprint.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-03_Technical_Blueprint.docx) (`occupation_skills`, `occupation_educations`, pengalaman/portofolio pendukung, sumber & verifikasi)
- [DOC-04_API_Contract.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-04_API_Contract.docx) §11.2 (`GET/PUT /api/admin/occupations/{id}/requirements`) & `API-OD-04`
- [DOC-05_Team_Development_Workflow_Task_Management.docx](file:///d:/Projects/careerpath-frontend/docs/careerpath/01_DOKUMEN_UTAMA/DOC-05_Team_Development_Workflow_Task_Management.docx)
- [FE-01_ROLE_PROMPT.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/02_PROMPT_ANGGOTA/FE-01_ANGGOTA_1/FE-01_ROLE_PROMPT.md)
- [PEMBAGIAN_TUGAS_FINAL.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/PEMBAGIAN_TUGAS_FINAL.md)
- [VALIDASI_DAN_OPEN_DECISIONS.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/00_MULAI_DI_SINI/VALIDASI_DAN_OPEN_DECISIONS.md)
- [MASTER_PROMPT_UI_CareerPath.md](file:///d:/Projects/careerpath-frontend/docs/careerpath/03_REFERENSI_DESAIN/MASTER_PROMPT_UI_CareerPath.md) §10.4
- Inspeksi remote backend (`origin/feature/be01-career-domain`, read-only): `backend/routes/api.php` dan `backend/app/Http/Requests/Admin/AdminOccupationSkillRequest.php`.

## 5. Figma frame

- Referensi UI: **Admin / Profesi / Persyaratan** (`Persyaratan: [Nama Profesi]`, subjudul `Bedakan Required (wajib) dari Recommended (disarankan). Setiap baris punya sumber.`, tiga bagian terpisah: **Pendidikan**, **Skill target**, **Pengalaman dan portofolio**, tombol **Simpan**, tombol tambah per bagian).
- Tanpa input sertifikasi / lisensi / dokumen resmi pada UI maupun DTO.

## 6. Branch

`feature/fe01-occupation-requirements` (local only — NOT pushed, NO PR, NOT merged)

## 7. Base commit

`7fe6a4b` (`frontend/integration` — `Merge pull request #6 from ragalearn/feature/fe01-02-public`)

## 8. Implementation commit

`e6fb395` (`feat(fe01): implement occupation requirement management`)

## 9. Report commit

Committed separately on `feature/fe01-occupation-requirements` with commit message: `docs(fe01): add occupation requirement development phase report` (immediately following `e6fb395`).

## 10. Route

- **Path:** `/admin/profesi/:id/persyaratan` (`ROUTES.ADMIN_OCCUPATION_REQUIREMENTS`, helper `buildPath.adminOccupationRequirements(id)` di [`routes.ts`](file:///d:/Projects/careerpath-frontend/frontend/src/config/routes.ts#L40))
- **Guards & Layout:** `<RequireAuth />` → `<RequireRole allowedRoles={['admin']} />` → `<AdminLayout pageTitle="Panel Administrasi CareerPath" />` (terdaftar di [`router.tsx`](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx#L198-L201))
- **Navigasi terhubung:** `Daftar Profesi` (`ROUTES.ADMIN_OCCUPATIONS`), `Edit Profesi` (`buildPath.adminOccupationEdit(id)`), `Dashboard Admin` (`ROUTES.ADMIN_HOME`).

## 11. Files changed

| File | Status | Purpose |
|---|---|---|
| [occupation.ts](file:///d:/Projects/careerpath-frontend/frontend/src/types/occupation.ts) | Modified | Memperluas `OccupationSkillRequirementDto` dan `OccupationEducationRequirementDto` dengan metadata sumber opsional; menambahkan `OccupationExperienceRequirementDto`, `OccupationRequirementsDto`, dan tipe input payload `AdminOccupationRequirementsPayload`. |
| [admin.api.ts](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts) | Modified | Menambahkan `getOccupationRequirements`, `updateOccupationRequirements`, dan `getEducationPrograms`, serta parameter `per_page` pada `getSkills`. |
| [AdminOccupationRequirementsPage.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/features/admin/AdminOccupationRequirementsPage.tsx) | Created | Mengimplementasikan halaman `/admin/profesi/:id/persyaratan` lengkap dengan 3 bagian tabel, dialog tambah/edit, `ConfirmDialog` hapus, badge `Required`/`Recommended`, dukungan `API-OD-04`, deteksi perubahan belum tersimpan, validasi `422`, dan seluruh UI state. |
| [router.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/app/router.tsx) | Modified | Menghubungkan `ROUTES.ADMIN_OCCUPATION_REQUIREMENTS` ke `AdminOccupationRequirementsPage`. |
| [admin-occupation-requirements.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-occupation-requirements.test.tsx) | Created | Menambahkan 5 pengujian Vitest + Testing Library untuk guard/role, loading + pemisahan `Required`/`Recommended` + `Unknown` vs `Level 0`, `404`/`500` retry/empty states, CRUD baris via dialog + `ConfirmDialog`, serta alur unsaved/`422`/`PUT /requirements`. |
| [FE01-OCCUPATION-REQUIREMENTS_DEVELOPMENT_PHASE_REPORT.md](file:///d:/Projects/careerpath-frontend/reports/FE01-OCCUPATION-REQUIREMENTS_DEVELOPMENT_PHASE_REPORT.md) | Created | Laporan fase pengembangan ini. |

## 12. API endpoints

Kontrak resmi yang dipakai ([`endpoints.ts`](file:///d:/Projects/careerpath-frontend/frontend/src/api/endpoints.ts#L72-L75) & [`admin.api.ts`](file:///d:/Projects/careerpath-frontend/frontend/src/api/services/admin.api.ts#L78-L113)):

- **Primary read:** `GET /api/admin/occupations/{id}/requirements` (`adminApi.getOccupationRequirements`)
- **Primary batch save:** `PUT /api/admin/occupations/{id}/requirements` (`adminApi.updateOccupationRequirements`)
- **Soft metadata / optional catalog pickers:**
  - `GET /api/admin/occupations/{id}` (`adminApi.getOccupationDetail`, dipanggil hanya jika `occupation.name` tidak disertakan dalam respons `/requirements`)
  - `GET /api/admin/skills?per_page=100` (`adminApi.getSkills`, non-blocking; form tetap mengizinkan input manual saat katalog belum tersedia)
  - `GET /api/admin/education-programs?per_page=100` (`adminApi.getEducationPrograms`, non-blocking; form tetap mengizinkan input manual saat katalog belum tersedia)

Tidak ada endpoint `DELETE`, `/archive`, atau `/occupation-skills` terpisah yang dikarang.

## 13. Request DTO

Payload batch pada `PUT /api/admin/occupations/{id}/requirements` ([`AdminOccupationRequirementsPayload`](file:///d:/Projects/careerpath-frontend/frontend/src/types/occupation.ts#L164-L169)):

- `education_requirements: AdminOccupationEducationRequirementInput[]` — `{ id?, education_program_id?, program_name, education_level, relationship_type ('Formal' | 'Relevant' | 'Alternative'), requirement_type ('Required' | 'Recommended'), is_mandatory, rationale, source_name, source_url?, verified_at? }`
- `skill_requirements: AdminOccupationSkillRequirementInput[]` — `{ id?, skill_id?, skill_name, requirement_type ('Required' | 'Recommended'), target_level (number | null), priority (string | null), rationale, source_name, source_url?, verified_at? }`
- `experience_requirements: AdminOccupationExperienceRequirementInput[]` — `{ id?, description, requirement_type ('Required' | 'Recommended'), rationale?, source_name, source_url?, verified_at? }`
- `experience_notes?: string | null`

Key lokal UI (`rowKey`) dihapus sebelum payload dikirim.

## 14. Response DTO

[`OccupationRequirementsDto`](file:///d:/Projects/careerpath-frontend/frontend/src/types/occupation.ts#L114-L125):

- `occupation?: { id, code?, name, publication_status? }`
- `education_requirements: OccupationEducationRequirementDto[]`
- `skill_requirements: OccupationSkillRequirementDto[]`
- `experience_requirements: OccupationExperienceRequirementDto[]`
- `experience_notes?: string | null`

## 15. Education requirement handling

- Ditampilkan pada Card **"Pendidikan"** dengan kolom **Jenjang / Program** (`program_name`, `education_level`, `relationship_type`, `rationale`), **Tipe**, **Sumber**, dan **Aksi** (`Edit`, `Hapus`).
- Dialog **"Tambah / Edit Persyaratan Pendidikan"** menyediakan pemilih opsional dari master pendidikan (`GET /api/admin/education-programs`), input wajib `Jenjang / Nama Program`, pilihan `Relasi Jalur Pendidikan` (`Formal`, `Relevant`, `Alternative`), pilihan `Tipe Persyaratan` (`Required` / `Recommended`, disinkronkan ke `is_mandatory`), `Sumber Referensi` wajib, `URL Sumber` opsional (`http://` / `https://`), dan `Keterangan Singkat`.

## 16. Skill requirement handling

- Ditampilkan pada Card **"Skill target"** dengan kolom **Skill** (`skill_name`, `rationale`), **Level Target**, **Tipe**, **Kepentingan**, **Sumber**, dan **Aksi**.
- Dialog **"Tambah / Edit Skill Target"** menyediakan pemilih opsional dari master skill (`GET /api/admin/skills`), input wajib `Nama Skill Target`, `Select` `Level Target` (`API-OD-04`), `Tipe Persyaratan`, input teks bebas `Kepentingan` (tanpa mengunci enum skala yang belum diratifikasi), serta `Sumber Referensi` dan `URL Sumber`.

## 17. Experience/portfolio handling

- Ditampilkan pada Card **"Pengalaman dan portofolio"** dengan kolom **Keterangan**, **Tipe**, **Sumber**, dan **Aksi**.
- Dialog **"Tambah / Edit Pengalaman & Portofolio"** menerima `Keterangan Pengalaman / Portofolio` (`Textarea` wajib), `Tipe Persyaratan`, `Sumber Referensi` wajib, dan `URL Sumber` opsional.
- Tidak ada field, label, validasi, ataupun placeholder terkait sertifikasi, lisensi profesi, maupun unggah dokumen.

## 18. Required/Recommended handling

- Setiap baris pada ketiga bagian memiliki `requirement_type: 'Required' | 'Recommended'` yang ditampilkan via `RequirementTypeBadge` (ikon + teks, tidak bergantung pada warna saja).
- Header tiap Card menampilkan ringkasan jumlah `Required` dan `Recommended` secara eksplisit.

## 19. Target level handling

- Mengikuti konfigurasi sementara [`@/config/skillLevels.ts`](file:///d:/Projects/careerpath-frontend/frontend/src/config/skillLevels.ts) (`API-OD-04`).
- Memisahkan nilai `null` (**`Belum Ada Informasi (Unknown)`**, nilai select internal `'__unknown__'`) secara tegas dari `0` (**`Level 0 — Belum Dimiliki`**), ditambah `Level 1 — Dasar` sampai `Level 4 — Mahir`.

## 20. Source/reference handling

- Setiap dialog mewajibkan `Sumber Referensi` (`source_name`) dan memvalidasi `URL Sumber` (`http://` / `https://`) bila diisi.
- Kolom **Sumber** menampilkan `source_name`, tautan eksternal `Tautan sumber` bila URL valid, serta tanggal verifikasi `Diverifikasi: YYYY-MM-DD` bila ada, atau teks jujur `"Belum tersedia"` bila data dari server belum memiliki sumber.

## 21. Delete/archive behavior

- Klik `Hapus` pada baris manapun membuka `ConfirmDialog` (`"Hapus Baris Persyaratan?"`) dengan deskripsi bahwa baris hanya dihapus dari rancangan lokal sampai tombol **`Simpan`** ditekan.
- Tidak ada panggilan `DELETE` ke backend yang tidak dikontrakkan oleh `DOC-04` §11.2.

## 22. Save behavior

- Menambah, mengubah, atau menghapus baris di dialog memperbarui rancangan di UI (`hasUnsavedChanges = true`) dan memunculkan `NoticeBanner` peringatan belum tersimpan — tanpa mengubah status menjadi tersimpan sebelum backend merespons.
- Menekan tombol utama **`Simpan`** mengirim `PUT /api/admin/occupations/{id}/requirements` dengan seluruh array `education_requirements`, `skill_requirements`, dan `experience_requirements`.
- Respons `200` menyinkronkan kembali state dengan DTO server, menghapus banner belum tersimpan, dan menampilkan `NoticeBanner` sukses.
- Respons `422` atau error server menampilkan `ValidationSummary` di bagian atas dan mempertahankan seluruh perubahan rancangan admin.

## 23. Backend contract alignment

- **Frontend contract (`DOC-04` §11.2 & `API_ENDPOINTS.ADMIN`):**
  - `GET /api/admin/occupations/{id}/requirements` dan `PUT /api/admin/occupations/{id}/requirements` sebagai endpoint batch persyaratan profesi (pendidikan, skill target dengan `target_level` boleh `null` atau `0..N`, tipe `Required` | `Recommended`, `priority`, `rationale`, pengalaman/portofolio, dan sumber referensi).
- **Current backend (`origin/feature/be01-career-domain`):**
  - `backend/routes/api.php` **belum** menyediakan `GET/PUT /api/admin/occupations/{id}/requirements`, **belum** menyediakan endpoint persyaratan pendidikan maupun pengalaman/portofolio.
  - Hanya terdapat `GET/POST/PUT/DELETE /api/admin/master-data/occupation-skills`, dengan `AdminOccupationSkillRequest` (`#[FailOnUnknownFields]`) yang mewajibkan `requirement_type` huruf kecil (`required`/`recommended`), `target_level` integer `>= 1` (menolak `0`), `priority` integer, dan menolak `rationale` atau `source_*`.
- **Dependency:** Frontend tetap mengikuti kontrak resmi `DOC-04` §11.2 tanpa mengubah kontrak secara sepihak; diperlukan penyelarasan endpoint & skema payload oleh `BE-01` sebelum integrasi E2E penuh pada rute ini.

## 24. Backend dependency

- **Endpoint batch wajib (`BE-01`):** `GET /api/admin/occupations/{id}/requirements` dan `PUT /api/admin/occupations/{id}/requirements` sesuai `DOC-04` §11.2 (termasuk sub-objek `occupation` atau penyediaan `GET /api/admin/occupations/{id}` untuk judul profesi, array `education_requirements`, `skill_requirements`, `experience_requirements`, serta penyimpanan atribut sumber & verifikasi).
- **Endpoint pendukung picker (opsional, non-blocking di UI):** `GET /api/admin/education-programs` agar dropdown `Pilih dari Master Pendidikan` terisi otomatis.

## 25. Open decisions

- **`API-OD-04`:** Skala final kerangka level skill (`target_level`) dan label bakunya masih menunggu ratifikasi Project Lead + BE-02 + FE-02; saat ini memakai `@/config/skillLevels.ts` dengan pemisahan eksplisit `Unknown (null)` vs `Level 0`.
- **Konflik penomoran kode frame (`A05` vs `A06`):** Tercatat pada Bagian 2 laporan ini; perlu sinkronisasi dokumen lintas tim bila ingin diseragamkan nanti.
- **Tipe `priority` & struktur pengalaman pada `PUT /requirements`:** Apakah `priority` memakai string deskriptif atau enum skala tertentu, dan apakah pengalaman disimpan sebagai tabel item atau catatan terstruktur, mengikuti payload `DOC-04` §11.2 yang menunggu realisasi backend.

## 26. Accessibility

- Heading hierarkis tunggal `<h1>` (`Persyaratan: {resolvedTitle}`), breadcrumb semantik (`aria-label`), dan caption tabel pada `ResponsiveDataTable`.
- Dialog menggunakan Radix Dialog melalui [`Dialog`](file:///d:/Projects/careerpath-frontend/frontend/src/components/ui/Dialog.tsx) dan [`ConfirmDialog`](file:///d:/Projects/careerpath-frontend/frontend/src/components/ui/ConfirmDialog.tsx) dengan penutupan via `Escape` serta pengembalian pesan validasi field inline (`aria-invalid` & helper error via `FormField`).
- Setiap badge `Required` / `Recommended` memakai ikon + teks.
- Tombol aksi baris memiliki `aria-label` kontekstual (`Edit pendidikan ...`, `Hapus skill target ...`, `Edit pengalaman ...`).
- Focus ring terverifikasi di browser lewat navigasi `Tab`: `2px solid rgb(11, 116, 118)` (`#0B7476`).
- Error penyimpanan (`ValidationSummary`) digulirkan ke tampilan atas secara aman.

## 27. Responsive

Terverifikasi pada 3 viewport utama di browser tanpa horizontal overflow:

- **Desktop `1440x900`:** `scrollWidth: 1425`, `innerWidth: 1440` (`overflow: false`).
- **Tablet `768x900`:** `scrollWidth: 753`, `innerWidth: 768` (`overflow: false`).
- **Mobile `390x844`:** `scrollWidth: 390`, `innerWidth: 390` (`overflow: false`), tampilan kartu responsif `ResponsiveDataTable` terpakai dan drawer navigasi admin berfungsi (`openedDrawerCount: 2` → `closedDrawerCount: 1`).

## 28. Motion

- Menggunakan `motion.div` + `useReducedMotion()` dari `motion/react` pada transisi masuk halaman (`0.16s` saat normal, `duration: 0` dan `initial={false}` saat `prefers-reduced-motion: reduce`).
- Pengguliran ke `ValidationSummary` otomatis memakai `behavior: 'auto'` saat `prefersReducedMotion` aktif.
- Tidak ada animasi berlebihan pada form atau dialog data-entry.

## 29. Automated verification

Seluruh pemeriksaan dijalankan setelah perubahan kode terakhir pada working tree sebelum commit `e6fb395`:

- `npm --prefix frontend run lint` (`oxlint`): **PASS** — `0 warnings`, `0 errors` (`82 files`, `116 rules`).
- `npm --prefix frontend run typecheck` (`tsc -b --noEmit`): **PASS** — `0` error.
- `npm --prefix frontend run test` (`vitest run`): **PASS** — `6` file test (`22/22` test lolos), termasuk `5/5` test pada [admin-occupation-requirements.test.tsx](file:///d:/Projects/careerpath-frontend/frontend/src/test/admin-occupation-requirements.test.tsx):
  1. Redirect guest ke `/masuk` & blokir user non-admin (`/403`).
  2. Loading skeleton, heading profesi, pemisahan `Required`/`Recommended`, `Level 3 — Terampil` vs `Belum Ada Informasi`, status sumber, dan absennya kata `"sertifikasi"`.
  3. Penanganan `404 NotFoundState`, `500 ErrorState` + tombol `Coba Lagi`, serta `EmptyState` ketiga bagian.
  4. Validasi dialog tambah pendidikan, tutup `Escape`, tambah baris dengan picker, edit baris skill ke `Level 4`, tambah baris skill `Level 0 — Belum Dimiliki`, dan hapus baris pengalaman lewat `ConfirmDialog`.
  5. Banner belum tersimpan (`NoticeBanner`), error validasi `422` pada `ValidationSummary` tanpa menghapus perubahan lokal, serta penyimpanan `PUT /api/admin/occupations/{id}/requirements` sukses.
- `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (`built in 1.18s`).

## 30. Browser verification

Verifikasi browser headless Chromium CDP dijalankan terhadap Vite dev server (`http://localhost:5173/admin/profesi/21/persyaratan`) dalam dua mode jujur:

1. **Live backend offline (`BE: 0`, `http://127.0.0.1:8000` tidak berjalan):**
   - Guest tanpa sesi diredirect ke `/masuk`.
   - Sesi non-admin (`role: 'user'`) diblokir di `/403` (`"Akses Tidak Diizinkan"`).
   - Sesi admin terhadap backend offline menampilkan `ErrorState` `"Persyaratan profesi belum dapat dimuat"` dan tombol `Coba Lagi` terverifikasi memicu request ulang `GET /api/admin/occupations/21/requirements`.
2. **Fixture terstruktur via CDP Fetch interception (untuk memverifikasi layout terisi & interaksi DOM):**
   - Tampilan terisi `Pendidikan`, `Skill target`, dan `Pengalaman dan portofolio` lolos pengecekan layout pada `1440x900`, `768x900`, dan `390x844` tanpa horizontal overflow, tombol `Simpan` tampil, dan tidak ada kata sertifikasi.
   - Validasi form dialog muncul saat field wajib kosong, penekanan tombol `Escape` menutup dialog, dialog konfirmasi hapus (`Hapus Baris Persyaratan?`) terbuka saat tombol `Hapus` diklik, focus ring `Tab` terverifikasi (`#0B7476`, `2px`), drawer mobile terbuka-tertutup normal, dan `prefers-reduced-motion: reduce` aktif.

## 31. Console/network result

- **Console errors:** `0` (`consoleErrors: []`).
- **Uncaught exceptions:** `0` (`exceptions: []`).
- **Network checks:** Saat backend offline, panggilan nyata ke `GET /api/admin/occupations/21/requirements`, `GET /api/admin/skills?per_page=100`, dan `GET /api/admin/education-programs?per_page=100` tercatat gagal koneksi secara wajar dan ditangani oleh `ErrorState` + non-blocking picker fallback. Saat mode fixture CDP, tidak ada request tak terduga ke endpoint yang tidak dikontrakkan.

## 32. Known limitations

- Backend lokal (`127.0.0.1:8000`) tidak aktif di workspace ini dan branch `origin/feature/be01-career-domain` belum mengimplementasikan `GET/PUT /api/admin/occupations/{id}/requirements` maupun persyaratan pendidikan/pengalaman; uji integrasi E2E terhadap database Laravel asli belum dapat dilakukan sampai `BE-01` menyelaraskan endpoint sesuai `DOC-04` §11.2.
- Picker `Master Pendidikan` (`/api/admin/education-programs`) bergantung pada ketersediaan endpoint backend tersebut; jika belum tersedia, admin tetap dapat mengisi jenjang/program pendidikan langsung di form dialog.

## 33. Final verdict

**`PASS — BACKEND DEPENDENCY PENDING`**

## 34. Working tree

Clean setelah commit laporan ini (`git status --short` kosong pada `feature/fe01-occupation-requirements`).
