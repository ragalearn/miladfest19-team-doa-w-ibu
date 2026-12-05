# CAREERPATH — PAKET DOKUMENTASI TIM

**Versi paket:** 1.1  
**Tanggal konsolidasi:** 4 Desember 2026  
**Status paket:** Siap dibagikan  
**Status dokumen sumber:** DRAFT — PROJECT LEAD REVIEW

## 1. Tujuan paket
Paket ini menggabungkan acuan produk, desain, arsitektur, API, workflow, pembagian tugas empat anggota, dan prompt per role untuk Hackathon Web Innovation.

> **Penting:** “Siap dibagikan” berarti file sudah dikumpulkan dan disusun dalam arsip. Ini bukan pernyataan bahwa DOC-00 sampai DOC-06 telah disetujui sebagai baseline final. Project Lead tetap harus menetapkan versi dokumen yang disetujui dan menutup keputusan teknis yang relevan.

## 2. Isi paket

### Dokumen bersama
1. DOC-00 — Global Master Prompt.
2. DOC-01 — Hackathon PRD.
3. DOC-02 — Design Specification.
4. DOC-03 — Technical Blueprint.
5. DOC-04 — API Contract.
6. DOC-05 — Team Development Workflow & Task Management.
7. DOC-06 — Role Prompt Pack.
8. PEMBAGIAN_TUGAS_FINAL_CareerPath_v1.1 — ringkasan ownership FE-01, FE-02, BE-01, BE-02 yang diselaraskan dengan DOC-05/DOC-06.

### Prompt dan referensi tambahan
- `MASTER_PROMPT_UI_CareerPath.md`: referensi UI/UX pendukung, bukan pengganti DOC-02.
- `Prompt_Fase_8B_CareerPath_REFERENSI.docx`: contoh kedalaman task prompt frontend; **referensi saja**, bukan instruksi implementasi langsung dan bukan sumber scope baru.
- Empat Role Prompt individual: FE-01, FE-02, BE-01, BE-02.

## 3. Urutan baca wajib
1. DOC-00 — aturan universal untuk AI assistant, scope produk, aturan kompetisi, phase gates, dan open decisions.
2. DOC-01 — PRD, fitur, aturan bisnis, dan acceptance criteria.
3. DOC-02 — desain, navigasi, frame, state, interaksi, dan responsive.
4. DOC-03 — stack, arsitektur, keamanan, dan integrasi.
5. DOC-04 — endpoint, payload, data contract, dan API-OD.
6. DOC-05 — ownership, branch, dependency, task lifecycle, gate, checkpoint.
7. DOC-06 — kumpulan Role Prompt; dalam pemakaian harian gunakan file Role Prompt individual yang cocok.
8. Pembagian Tugas Final v1.1 — ringkasan cepat pembagian anggota.

## 4. Pembagian untuk dibagikan
- **Anggota 1 — FE-01:** pakai `FE-01_ROLE_PROMPT.md`. Owner frontend foundation/shared components, P00, Public P01–P07, Admin A01–A10, dan integrasi frontend.
- **Anggota 2 — FE-02:** pakai `FE-02_ROLE_PROMPT.md`. Owner User U01–U18 dan Admin A11–A20; gunakan fondasi bersama FE-01.
- **Anggota 3 — BE-01:** pakai `BE-01_ROLE_PROMPT.md`. Owner Laravel foundation, auth/authorization, public catalog, master data, admin governance, Excel Import, audit, dan Postman base collection.
- **Anggota 4 — BE-02:** pakai `BE-02_ROLE_PROMPT.md`. Owner user profile, exploration, readiness, matching, skill gap, development, roadmap, saved/history, dan AI domain.

**Jangan tertukar:** BE-01 = Anggota 3; BE-02 = Anggota 4. Pembagian ini mengikuti DOC-05 dan DOC-06.

## 5. Acuan utama vs Prompt Fase 8B
DOC-00 sampai DOC-06 adalah acuan utama. Prompt Fase 8B hanya dipakai untuk mengambil pola kerja prompt yang rinci: pemetaan frame, pemeriksaan repository, identifikasi field/aksi, integrasi, pengujian, dan laporan.

Jangan menyalin batas fase lama Prompt 8B secara langsung. Batas lama berupa hanya A10–A16, A17–A20 placeholder, tanpa integrasi Laravel/MySQL, serta melanjutkan repository lama tidak menggantikan scope dan aturan di DOC-00 sampai DOC-06. Target CareerPath tetap seluruh 46 frame.

## 6. Aturan penggunaan AI coding assistant
1. Berikan DOC-00 sampai DOC-05 sebagai shared context, lalu berikan Role Prompt sesuai anggota.
2. Minta AI melakukan preflight/analysis only terlebih dahulu: ringkas pemahaman, ownership, dependency, keputusan terbuka, dan kondisi repository/environment yang benar-benar ditemukan.
3. Jangan izinkan perubahan file produk sebelum countdown resmi dimulai, repository hackathon sah tersedia, task READY, dan gate/approval yang diperlukan terpenuhi.
4. Setiap task harus menyebut Task ID, tujuan, frame/route/endpoint, referensi dokumen, file scope, file yang tidak boleh disentuh, dependency, acceptance criteria, dan cara test.
5. AI wajib melaporkan file yang berubah, test yang benar-benar dijalankan, hasil, branch/commit, blocker, dan variance. Jangan menerima klaim test tanpa bukti.
6. Perubahan API, schema, auth, permission, design, atau business rule tidak boleh dilakukan diam-diam.

## 7. Batas kompetisi dan repository lama
Persiapan sebelum countdown hanya mencakup kegiatan yang diizinkan panitia seperti riset, desain, dokumentasi, perencanaan, dan kesiapan environment. Dilarang membuat pre-build produk, prototype fungsional, database/API integration, atau menggunakan ulang source code, migration, seeder, database, maupun komponen dari repository/prototype CareerPath lama tanpa **izin tertulis panitia** yang secara eksplisit membolehkan. Jika izin tidak ada, implementasikan dari clean repository setelah countdown.

## 8. Jadwal kunci dari pengumuman yang tersedia
- Countdown mulai: Sabtu, 5 Desember 2026 pukul 10.00 WIB.
- Code freeze: Minggu, 6 Desember 2026 pukul 10.00 WIB.
- Istirahat/tidur tidak menghentikan countdown.
- Ikuti pengumuman panitia terbaru apabila ada perubahan resmi.

## 9. Struktur folder
- `00_PANDUAN/`: README, validasi/open decisions, manifest checksum.
- `01_DOKUMEN_BERSAMA/`: DOC-00 sampai DOC-06 dan Pembagian Tugas Final.
- `02_ROLE_PROMPT/`: Role Prompt individual.
- `03_REFERENSI_DESAIN/`: Master Prompt UI.
- `04_REFERENSI_PROMPT_FASE/`: Prompt Fase 8B sebagai referensi tambahan.

## 10. Checklist penerimaan anggota
- [ ] Membaca README ini.
- [ ] Membaca DOC-00 sampai DOC-05.
- [ ] Membaca Role Prompt sesuai assignment.
- [ ] Memahami file ownership dan branch sendiri.
- [ ] Melakukan preflight tanpa mengubah file.
- [ ] Mencatat blocker dan dependency sebelum mengambil task.
- [ ] Tidak coding sebelum countdown resmi dan task/gate READY.
