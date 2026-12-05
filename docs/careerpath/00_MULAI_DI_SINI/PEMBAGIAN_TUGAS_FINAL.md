# CAREERPATH — PEMBAGIAN TUGAS TIM

**Versi:** 1.1  
**Acuan:** DOC-05 Team Development Workflow & Task Management dan DOC-06 Role Prompt  
**Status:** DRAFT — menunggu persetujuan Project Lead  
**Tujuan:** Menjadi ringkasan pembagian ownership empat anggota; tidak menggantikan DOC-00 sampai DOC-06.

## 1. Ringkasan empat anggota

| Anggota | Role ID | Posisi | Fokus |
|---|---|---|---|
| Anggota 1 | FE-01 | Frontend Lead + Project Lead/koordinator produk | Frontend foundation, Public P01–P07, Admin A01–A10, integrasi frontend |
| Anggota 2 | FE-02 | Frontend Developer | User U01–U18, Admin A11–A20 |
| Anggota 3 | BE-01 | Backend Developer 1 + Backend Lead | Laravel foundation, auth, public catalog, master data, admin governance/import/audit |
| Anggota 4 | BE-02 | Backend Developer 2 | User profile, career intelligence, skill gap, roadmap personal, saved/history, AI |

**Penting:** BE-01 = Anggota 3 dan BE-02 = Anggota 4. Penomoran ini mengikuti DOC-05 dan DOC-06. Jangan menukar ID role, nama branch, atau task prefix.

## 2. Frontend

### Anggota 1 — FE-01
**Fokus:** Frontend Foundation, Public Pages, Admin A01–A10.  
**Kepemilikan frame:** P00, P01–P07, A01–A10.

| Area | Tanggung jawab |
|---|---|
| Frontend foundation | React + TypeScript setup, router, providers, route guards, konfigurasi frontend |
| Shared UI | PublicLayout, UserLayout, AdminLayout, design tokens, global CSS, shared components |
| API foundation | Shared API client, DTO/types, error handler, integrasi lintas halaman |
| Public | P01–P07: landing, bidang, eksplorasi bidang, direktori dan detail, authentication UI sesuai pemetaan frame |
| Admin | A01–A09: dashboard dan master data taxonomy, occupation, requirements, skill, education, workplace, mapping |
| Roadmap Admin UI | A10: UI untuk roadmap reference sesuai desain; domain backend dimiliki BE-02 |
| Koordinasi | Frontend integration, shared files, package.json/lockfile frontend |

FE-01 adalah owner file bersama frontend. FE-02 menggunakan fondasi ini dan tidak membuat duplikat shared layout, API client, DTO, atau error handler.

### Anggota 2 — FE-02
**Fokus:** User Pages dan Admin A11–A20.  
**Kepemilikan frame:** U01–U18, A11–A20.

| Area | Tanggung jawab |
|---|---|
| User foundation | U01–U02: onboarding dan dashboard |
| User profile | U17 dan UI profil, pendidikan, skill, pengalaman, minat/preferensi sesuai desain |
| Exploration & readiness | U03–U06: preferensi kerja, filter, hasil eksplorasi, readiness |
| Matching & workplace | U07–U10: form/review/hasil matching dan workplace recommendations |
| Development | U11–U14: skill gap, education path, skill development, roadmap/progress |
| Saved/history/AI | U15–U18: saved careers, analysis history/snapshot, AI Assistant |
| Admin | A11–A20: roadmap form, guides/resources, source/review/publication UI, user administration, audit, import UI |
| QA | Regression User dan Admin, responsive, route sweep sesuai area owner |

FE-02 memakai shared layout, UI components, API client, DTO/types, dan error handler milik FE-01.

## 3. Backend

### Anggota 3 — BE-01
**Fokus:** Backend Foundation, Knowledge Base & Admin Governance.  
**Backend counterpart:** Public P01–P07, taxonomy read U04, master workplace/education read U10/U12, A01–A09, A13–A20, serta fondasi backend bersama.

| Area | Tanggung jawab |
|---|---|
| Laravel foundation | Bootstrap/config pusat, route registry, shared response/error, CORS dan integrasi pusat |
| Authentication | Register, login, logout, Sanctum sesuai keputusan API-OD-01 |
| Authorization | Role, middleware, permission sesuai keputusan API-OD-02; default deny sampai disepakati |
| Knowledge base | Taxonomy, occupation catalog, occupation requirements, master skill, master education, industry/workplace |
| Admin master data | Backend CRUD A02–A09 dan dashboard A01 |
| Governance | Source/verification, review/publication, user administration, audit log |
| Excel import | Template, upload, validasi, staging, preview, transactional commit, result/history/error report |
| Quality/integration | Postman base environment/collection, Auth/Public/Admin tests, migration review, backend integration |

BE-01 mengoordinasikan composer.json/composer.lock dan menyetujui konvensi serta urutan migration. BE-01 memiliki master data; BE-02 menggunakan referensinya dan tidak menggandakan tabel master.

### Anggota 4 — BE-02
**Fokus:** User & Career Intelligence.  
**Backend counterpart:** U01–U09, U11, U13–U18, serta domain A10–A12.

| Area | Tanggung jawab |
|---|---|
| User profile | Profil, education, skills, experiences, interests, preferences |
| Career exploration | Session dan hasil eksplorasi profesi; tanpa personal matching score |
| Readiness | Career Goal Readiness logic dan API |
| Career matching | Kandidat profesi, pencocokan, alasan, status mandatory requirements, algorithm version dan hasil |
| Snapshots | Matching/analysis snapshots immutable; rerun membuat hasil/run baru |
| Skill gap | Analisis kesenjangan skill, membedakan unknown/null dari 0 |
| User development | Skill development guides/resources domain dan Education Path pengguna |
| Roadmap | Roadmap reference/template, user roadmap, stages dan progress; A10–A12 domain |
| Saved/history | Saved careers dan analysis history |
| AI | AI conversation/context/adapter dan fallback yang diberi label jujur |
| Testing | Unit/feature tests untuk profile, exploration, matching, readiness, skill gap, roadmap, ownership, snapshot |

BE-02 menggunakan master occupation, taxonomy, skill, education, workplace dan source dari BE-01. BE-02 tidak mengubah fondasi, auth, response/error pusat, atau master tables tanpa koordinasi.

## 4. Batas kepemilikan lintas domain

| Fitur | Owner utama | Kolaborasi |
|---|---|---|
| Authentication & Authorization | BE-01 | FE-01, FE-02 |
| Master occupation/taxonomy/skill/education/workplace | BE-01 | BE-02, FE-01, FE-02 |
| User Profile dan data personal | BE-02 | BE-01 untuk auth/master reference; FE-02 |
| Career Exploration, Readiness, Matching | BE-02 | FE-02; BE-01 untuk master reference |
| Skill Gap | BE-02 | FE-02; BE-01 untuk master skill |
| Workplace/Education master read | BE-01 | BE-02, FE-02 |
| Education Path pengguna | BE-02 | BE-01 untuk master education; FE-02 |
| Skill Development Guides/Resources | BE-02 | FE-02; memakai sumber/master relevan dari BE-01 bila dibutuhkan |
| Roadmap Template/Reference dan Roadmap User | BE-02 | FE-01 untuk A10 UI; FE-02 untuk A11–A12 UI |
| Saved Careers, History, AI | BE-02 | FE-02 |
| Source/Verification/Publication | BE-01 | FE-02 |
| Excel Import dan Audit | BE-01 | FE-02 |
| Admin User Management | BE-01 | FE-02 |

**Penjelasan dua batas penting:**

1. BE-01 memiliki master skill dan master education. BE-02 memiliki logika penggunaan skill/pendidikan pengguna, analisis, dan pengembangan personal.
2. DOC-05/DOC-06 menempatkan domain roadmap reference/template dan skill development guides/resources pada BE-02. FE-01 memiliki UI A10; FE-02 memiliki UI A11–A12. Perubahan owner memerlukan revisi dokumen dan kontrak API, bukan perubahan diam-diam.

## 5. Aturan kerja

1. Satu file/domain mempunyai satu owner utama. Kolaborasi tidak berarti mengambil alih ownership.
2. Jangan mengubah schema, endpoint, field casing, nullable, enum, permission, atau business rules tanpa koordinasi dan change log.
3. FE menampilkan hasil API; matching/readiness/skill gap dihitung di backend.
4. User hanya boleh membaca/mengubah data miliknya; ownership diperiksa di server dan diuji negatif.
5. Guest/public hanya membaca data Published. Draft/Review/Archived tidak boleh bocor ke katalog publik atau analisis baru.
6. Unknown skill (`null`) berbeda dari 0/Belum Dimiliki.
7. Snapshot analisis lama immutable; analisis ulang menghasilkan run baru.
8. Seluruh target 46 frame tetap dipertahankan. Pembagian tugas bukan alasan menghilangkan frame, membuat halaman screenshot-only, atau menjadikan halaman kosong.
9. Role prompt dan task prompt tidak memberi izin mengimplementasikan produk sebelum countdown hackathon resmi dimulai dan gate/otorisasi terkait terpenuhi.
10. Jangan memakai ulang source code/repository/prototype lama tanpa izin tertulis panitia.

## 6. Keputusan teknis yang masih terbuka

Keputusan ini tercatat sebagai API-OD dalam DOC-04. Pemilik menyiapkan opsi dan bukti; keputusan final tetap pada Project Lead/otoritas yang disepakati.

| ID | Keputusan | Owner persiapan |
|---|---|---|
| API-OD-01 | Mode Sanctum, token/session, lifetime, storage, logout/revoke | BE-01, FE-01 |
| API-OD-02 | Role Admin/Curator dan permission matrix | BE-01, Project Lead |
| API-OD-03 | Identifier, field casing, nullable rules | BE-01 + BE-02 + FE-01 |
| API-OD-04 | Skill-level framework dan labels | BE-01 + BE-02 |
| API-OD-05 | Matching method, weights, score/labels, version/testing | BE-02 |
| API-OD-06 | Minimum profile completeness | BE-02 |
| API-OD-07 | Final schema, FK, index, migration order | BE-01 + BE-02 |
| API-OD-08 | Excel template, sheets, upload boundaries, validation | BE-01 |
| API-OD-09 | AI provider/model, timeout/retry/fallback/retention | BE-02 |
| API-OD-10 | API base URL, port, CORS, hosting | BE-01 + FE-01 |
| API-OD-11 | Dashboard aggregate, snapshot detail, delete/archive semantics | BE-01 + BE-02 |
| API-OD-12 | Izin tertulis penggunaan kode/repository lama | Project Lead |

**Status:** semua keputusan harus dianggap OPEN sampai dicatat disetujui. Daftar di atas tidak mengubah statusnya.

## 7. Cara menggunakan Prompt Fase 8B

`Prompt_Fase_8B_CareerPath_REFERENSI.docx` disertakan sebagai referensi kualitas dan kedalaman task prompt frontend. Gunakan pola pemetaan frame, pemeriksaan repository, daftar field/aksi, integrasi antarmodul, pengujian dan laporan.

Prompt Fase 8B **bukan** instruksi implementasi yang berlaku langsung. Batas lamanya—hanya A10–A16, A17–A20 placeholder, tanpa integrasi Laravel/MySQL, dan melanjutkan repository lama—tidak menggantikan keputusan DOC-00 sampai DOC-06 dan aturan kompetisi. Acuan utamanya tetap DOC-00 sampai DOC-06 serta Role Prompt FE-01/FE-02.

---

**Catatan status:** Dokumen ini adalah ringkasan pembagian tugas yang telah diselaraskan dengan DOC-05 dan DOC-06. Status formal keseluruhan dokumentasi tetap DRAFT — PROJECT LEAD REVIEW sampai Project Lead menyetujuinya.
