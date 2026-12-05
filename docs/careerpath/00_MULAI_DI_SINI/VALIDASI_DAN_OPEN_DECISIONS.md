# CATATAN VALIDASI & KEPUTUSAN TERBUKA — CAREERPATH

**Tanggal:** 4 Desember 2026  
**Versi paket:** 1.1  
**Cakupan:** DOC-00 sampai DOC-06, empat Role Prompt, Master Prompt UI, Prompt Fase 8B sebagai referensi, dan Pembagian Tugas Final v1.1.

## 1. Hasil konsolidasi

| Area | Hasil pemeriksaan | Catatan |
|---|---|---|
| Identitas produk | Konsisten | CareerPath adalah platform eksplorasi, pencocokan, dan pengembangan karier; bukan portal lowongan/rekrutmen. |
| Scope frame | Konsisten | Target 46 frame: P00, P01–P07, U01–U18, A01–A20. P00 developer-only. |
| Pembagian role | Konsisten | FE-01 = Anggota 1; FE-02 = Anggota 2; BE-01 = Anggota 3; BE-02 = Anggota 4. |
| Frontend ownership | Konsisten | FE-01: foundation, P00, P01–P07, A01–A10. FE-02: U01–U18, A11–A20. |
| Backend ownership | Konsisten | BE-01: backend foundation, auth, public/master/admin governance/import/audit. BE-02: user/career domain, matching, readiness, skill gap, development, roadmap, saved/history, AI. |
| Stack | Konsisten | React + TypeScript + Tailwind CSS; PHP 8.5 + Laravel 13; MySQL; Sanctum; Eloquent; REST/JSON. |
| Arsitektur | Konsisten | React SPA → Laravel REST API → MySQL; modular monolith, backend authoritative untuk validasi dan business logic. |
| Aturan data | Konsisten | Data master publik/matching harus Published; import tidak auto-publish; unknown skill = NULL; matching/skill-gap dihitung server-side. |
| Workflow | Konsisten | G0–G6, task lifecycle, branch ownership, review dan test evidence; code freeze 6 Desember 2026 10.00 WIB. |
| Batas kompetisi | Konsisten | Tidak ada pre-build atau reuse repository/source lama tanpa izin tertulis panitia. |
| Desain | Konsisten sebagai spesifikasi | DOC-02 menjadi acuan spesifikasi; Master Prompt UI dan Prompt Fase 8B adalah referensi pendukung, bukan pengganti DOC-02. |

## 2. Klarifikasi ownership penting
1. **BE-01 adalah Anggota 3**, bukan Anggota 4. **BE-02 adalah Anggota 4**, bukan Anggota 3.
2. BE-01 mengelola master skill dan master education. BE-02 mengelola data personal pengguna dan logika penggunaannya.
3. DOC-05/DOC-06 menempatkan domain Skill Development Guides/Resources serta Roadmap Reference/Template pada BE-02. FE-01 memiliki UI A10, FE-02 memiliki UI A11–A12. Perubahan owner membutuhkan revisi ownership dan API contract, bukan perubahan diam-diam.
4. FE-01 memiliki shared layouts, API client, DTO/types, error handler, dan komponen bersama. FE-02 menggunakannya dan tidak membuat duplikat.
5. Frontend ownership berbeda dari backend counterpart. Pemilik UI tidak otomatis menjadi pemilik endpoint atau business logic.

## 3. Prompt Fase 8B — cara pemakaian
Prompt Fase 8B disertakan sebagai referensi gaya task prompt frontend. Pemetaan frame, pemeriksaan workspace/repository, field/aksi, integrasi antarmodul, test, responsive check, dan laporan akhir dapat dijadikan pola.

Prompt Fase 8B **tidak berlaku langsung sebagai scope saat ini**. Instruksi lamanya hanya A10–A16, A17–A20 placeholder, tidak mengintegrasikan Laravel/MySQL, dan meneruskan repository lama. Hal itu tidak menggantikan scope 46 frame, role ownership, stack, API contract, atau aturan kompetisi dalam DOC-00 sampai DOC-06. Jangan melanjutkan repository/source lama tanpa izin tertulis panitia.

## 4. Catatan approval — jangan salah menafsirkan
1. **Status approval:** DOC-00–DOC-06 yang dikonsolidasikan berstatus draft/review. Paket ini belum mengubah status dokumen menjadi APPROVED. Project Lead harus menetapkan baseline versi yang disetujui.
2. **Sanctum:** Laravel Sanctum telah dipilih, tetapi mode Bearer Token atau stateful cookie/session belum final. Kandidat Bearer 7 hari + sessionStorage dari diskusi lama tidak boleh dianggap keputusan final.
3. **Source code lama:** API-OD-12 tetap memerlukan bukti izin tertulis panitia. Tanpa izin, jangan menggunakan repository, source, migration, seeder, database, atau komponen lama.
4. **Environment:** port, API base URL, CORS origin, database name, versi Node/package manager, hosting, dan struktur repository aktual harus diperiksa di lokasi hackathon; jangan menebak.
5. **Target 46 frame:** target penuh tetap berlaku. Risiko waktu tidak mengizinkan penghapusan frame atau penggantian dengan screenshot statis/route kosong. Jika terancam, eskalasi ke Project Lead.
6. **AI Assistant:** jangan menyebut AI live bila provider belum benar-benar terpasang dan diuji. Mock/fallback harus ditandai secara jujur.

## 5. Daftar API-OD yang harus diputuskan

| ID | Keputusan | Owner persiapan |
|---|---|---|
| API-OD-01 | Mode Sanctum (Bearer vs stateful cookie), lifetime, storage, logout/revocation | Project Lead + BE-01; FE-01 untuk client |
| API-OD-02 | Role Admin/Curator dan matriks permission per endpoint | Project Lead + BE-01 |
| API-OD-03 | Format identifier, field casing, dan nullable rules final | BE-01 + BE-02 + FE-01 |
| API-OD-04 | Skill-level framework, rentang dan label level | Project Lead + BE-01 + BE-02 |
| API-OD-05 | Metode/bobot matching, label/score, algorithm version, evaluasi | Project Lead + BE-02 |
| API-OD-06 | Minimum data completeness untuk menjalankan matching | Project Lead + BE-02 |
| API-OD-07 | Final schema tabel/FK/index dan migration order | BE-01 + BE-02 |
| API-OD-08 | Batas upload/row/sheet, template Excel, mode import, error report | BE-01 |
| API-OD-09 | AI provider/model, timeout/retry/fallback, retention | Project Lead + BE-02 |
| API-OD-10 | Base URL, port, CORS origins, hosting/demo | FE-01 + BE-01 |
| API-OD-11 | Dashboard aggregate, snapshot detail, delete/archive semantics | FE-01 + BE-01 + BE-02 |
| API-OD-12 | Izin tertulis penggunaan kode/repository backend lama | Project Lead; panitia sebagai pemberi izin |

Keputusan yang memblokir task harus ditutup sebelum task terkait berstatus READY. Keputusan integrasi luas (terutama auth mode, role/permission, response envelope, schema dasar, dan API base URL/CORS) harus dibereskan pada G1 atau sebelum integrasi yang bergantung padanya.

## 6. Rekomendasi approval sebelum dijadikan baseline kerja

Project Lead melakukan:
- [ ] Menyetujui atau mengembalikan DOC-00–DOC-06 per versi.
- [ ] Menegaskan 46 frame sebagai target dan menerima pembagian ownership.
- [ ] Menetapkan keputusan awal API-OD-01 dan API-OD-02 atau menandai task terkait BLOCKED.
- [ ] Memastikan status API-OD-12: izin tertulis ada atau clean implementation wajib.
- [ ] Memastikan repository hackathon yang sah dan aturan panitia terbaru.
- [ ] Mengumumkan versi paket/dokumen yang menjadi single source of truth.

## 7. Checklist penerimaan tiap anggota
- [ ] Membaca README_MULAI_DI_SINI.md.
- [ ] Membaca DOC-00 sampai DOC-05.
- [ ] Membaca Role Prompt sesuai assignment.
- [ ] Memahami file ownership dan branch sendiri.
- [ ] Melakukan preflight tanpa mengubah file.
- [ ] Mencatat blocker dan dependency sebelum mengambil task.
- [ ] Tidak coding sebelum countdown resmi dan gate/task READY.

## 8. Batas validasi
Pemeriksaan ini adalah konsolidasi dokumen dan cross-check isi yang dapat dibaca dari berkas. Ini bukan audit repository, bukan validasi runtime, bukan uji API, bukan uji database, bukan approval panitia, dan bukan persetujuan implementasi. Tidak ada source code produk yang dibuat atau diubah dalam proses penyusunan paket ini.
