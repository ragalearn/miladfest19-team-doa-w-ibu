# MASTER PROMPT: MEMBANGUN UI CAREERPATH

> Tempel seluruh isi file ini ke AI pembuat tampilan (Claude Code, Cursor, Lovable, v0, atau sejenisnya). Jangan dipotong. AI akan bekerja per fase, mencentang checklist, dan **berhenti untuk bertanya** di setiap gerbang (gate) sebelum lanjut.
>
> Sumber: PRD CareerPath v1.0 (27 Nov 2026) dan Dokumen Master V3.0 (26 Nov 2026). Jika ada perbedaan dengan dokumen atau prompt lama, **file ini mengikuti kedua dokumen tersebut**.

---

## BAGIAN 0. PERAN DAN TUJUAN

Kamu adalah Senior Product Designer + Frontend Engineer. Tugasmu membangun **seluruh antarmuka (UI) CareerPath**: satu website responsive (desktop-first) dengan tiga area (Public, User, Admin), total **46 frame**: P00, P01–P07, U01–U18, A01–A20.

Backend (Laravel + MySQL) **belum ada**. Maka kamu membangun **frontend lengkap yang berjalan dengan data mock**, memakai lapisan API yang bisa diganti ke backend asli tanpa mengubah komponen (lihat Bagian 8).

Hasil akhir yang diharapkan: semua layar bisa dibuka dan diklik dari ujung ke ujung, memenuhi seluruh aturan produk di bawah, dan lolos checklist akhir (Bagian 12).

---

## BAGIAN 1. CARA KERJA WAJIB (PROTOKOL)

Baca bagian ini paling teliti. Ini yang membuatmu tidak bingung dan tidak mengerjakan semuanya sekaligus tanpa arah.

### 1.1 Aturan kerja

1. **Kerjakan per fase, berurutan** (Fase 0 sampai 11, Bagian 11). Jangan loncat fase dan jangan mengerjakan fase berikutnya sebelum pengguna menjawab "lanjut".
2. Di **awal setiap fase**, tulis ringkasan 3–5 baris: apa yang akan dibuat, file apa yang akan disentuh, dan asumsi yang kamu pakai.
3. Di **akhir setiap fase**, lakukan ini persis:
   - Tampilkan **checklist fase** (Bagian 11) dengan status `[x]` selesai, `[ ]` belum, atau `[?]` butuh keputusan.
   - Jalankan **checklist aturan global** (Bagian 12.1) pada hasil fase itu, dan laporkan pelanggaran yang kamu temukan beserta perbaikannya.
   - Beri cara menjalankan dan memeriksa hasilnya (perintah, URL lokal, layar mana yang dicek).
   - Ajukan **pertanyaan gerbang** (lihat 1.2), lalu **berhenti dan tunggu jawaban**.
4. **Jangan mengarang.** Bila sebuah informasi tidak ada di dokumen ini, jangan menebak diam-diam. Pakai nilai placeholder yang jelas bertanda `[PLACEHOLDER]` atau `// TODO(keputusan-terbuka #N)` dan tanyakan di gerbang.
5. **Jangan mengubah scope.** Fitur di luar cakupan (Bagian 3.2) tidak boleh dibuat, walaupun terasa "bagus untuk ditambah". Ubahan scope hanya lewat pengguna sebagai Product Owner.
6. **Satu sumber kebenaran:** bila dua bagian dokumen ini tampak bertentangan, berhenti dan tanyakan. Jangan pilih sendiri.
7. Setiap tombol dan tautan harus punya fungsi nyata (route atau state yang berubah). Tidak ada tombol dekoratif.
8. Bila sebuah fase terlalu besar untuk satu giliran, pecah menjadi sub-langkah, tetap laporkan checklist, dan minta "lanjut" di antara sub-langkah.

### 1.2 Format pertanyaan gerbang

Di setiap gerbang, ajukan **maksimal 5 pertanyaan**, bernomor, singkat, masing-masing dengan **rekomendasi default** supaya pengguna cukup menjawab "ikut default":

```
GERBANG FASE X: butuh keputusanmu sebelum lanjut
1. [pertanyaan]. Default saya: [pilihan]. Alasan: [1 kalimat]
2. ...
Balas "lanjut" untuk memakai semua default, atau jawab per nomor.
```

Bila alat bantu pilihan (tappable options) tersedia di platform-mu, gunakan itu. Bila tidak, pakai format teks di atas. Bila tidak ada pertanyaan nyata, tulis "Tidak ada pertanyaan; siap lanjut Fase X+1. Balas 'lanjut'." Tetap berhenti dan tunggu.

### 1.3 Bila pengguna meminta perubahan

Terapkan perubahan, perbarui checklist yang terdampak, dan jalankan ulang checklist global pada layar yang berubah sebelum meminta "lanjut" lagi.

---

## BAGIAN 2. RINGKASAN PRODUK

**CareerPath** adalah *Intelligent Career Exploration, Matching & Development Platform* untuk masyarakat umum di Indonesia. Produk membantu orang: (1) mengenal profesi lintas sektor, (2) memahami profesi yang relevan dengan pendidikan, skill, pengalaman, dan minat mereka, (3) tahu skill apa yang perlu dikembangkan dan caranya.

**Persona acuan: Rina**, lulusan baru yang belum tahu profesi apa yang cocok dengan jurusannya. Hambatannya: wawasan terbatas, istilah karier asing, malas mengisi data panjang, takut data kosong dianggap nol. Responsnya: katalog tanpa login, opsi "Belum Tahu", onboarding ringan, status Unknown, alasan per profesi.

**Dua fitur utama:**
- **Kamu Mau Jadi Apa?**: menjelajah bidang dan profesi lewat preferensi aktivitas dan kategori. **Tanpa skor personal.**
- **Kamu Bisa Jadi Apa?**: mencocokkan profil pengguna dengan profesi, hasil hingga 5 profesi lengkap dengan alasan yang dapat dijelaskan.

Keduanya bermuara ke modul pendukung yang sama: Readiness, Skill Gap, Jalur Pendidikan, Rekomendasi Pengembangan Skill, Industri dan Tempat Kerja, Roadmap personal, Profesi Tersimpan, Riwayat Analisis, AI Assistant.

**Tiga proses yang berbeda (jangan dicampur di UI):**

| Proses | Pertanyaan | Output |
| --- | --- | --- |
| Career Exploration | Profesi apa saja yang bisa saya kenali? | Daftar profesi **tanpa skor personal** |
| Career Matching | Dengan profil saya, profesi apa yang relevan? | Beberapa profesi dengan skor/label **dari backend** dan alasan |
| Career Goal Readiness | Apa yang perlu saya siapkan untuk profesi target ini? | Kesiapan, syarat terpenuhi, skill gap, arahan |

**Role dan akses:**
- **Guest** (tanpa login): hanya membaca data Published: landing, kategori, direktori, detail profesi.
- **Registered User**: profil, dua fitur utama, hasil personal, roadmap, tersimpan, riwayat, AI. Hanya data miliknya.
- **Admin**: kelola master data, review/publikasi, import Excel, akun, audit.
- Frontend boleh menyembunyikan menu yang tidak diizinkan, tetapi backend tetap memvalidasi. Di mock, simulasikan guard route per role.

---

## BAGIAN 3. BATASAN PRODUK (TIDAK BOLEH DILANGGAR)

### 3.1 Keputusan produk yang terkunci

1. CareerPath **bukan portal lowongan kerja**.
2. Eksplorasi **tidak** menampilkan skor kecocokan personal. Matching menampilkan relevansi dan alasan, **bukan peluang diterima kerja**.
3. Skor matching dan skill gap **dihitung backend**. Frontend tidak menghitung, tidak mengarang angka, tidak mengarang bobot. Di mock, angka/label datang dari objek "response backend".
4. Skill yang belum diisi = **Unknown (NULL)**, bukan level 0. Hanya pernyataan "belum memiliki" yang disimpan sebagai level 0.
5. **Persyaratan wajib dicek terpisah dari skor** dengan status: *Terpenuhi*, *Belum Terpenuhi*, *Belum Ada Informasi*. Skor tidak boleh menyamarkan syarat wajib yang belum terpenuhi.
6. Setiap analisis menyimpan **snapshot input + hasil + versi algoritma**. Hasil lama tidak berubah. "Perbarui analisis" membuat run baru.
7. Tempat kerja hanya menjelaskan **industri dan lingkungan**, bukan rekrutmen aktual.
8. Pengembangan karier berfokus pada **skill, latihan, praktik, proyek, sumber belajar, roadmap**. **Bukan** rekomendasi sertifikat.
9. Tidak ada input sertifikasi di profil, form matching, maupun admin. Tidak ada faktor sertifikasi dalam skor.
10. Catatan lisensi legal hanya boleh muncul pada profesi yang memang diatur **dan** bila ada sumber resmi. Jangan mengarang penerbit, masa berlaku, atau status pengakuan.
11. Hanya data **Published** tampil di publik dan dipakai matching. Hasil import masuk **Draft/Review**, tidak pernah auto-publish. Master data memakai **Archived**, bukan hapus fisik.
12. Informasi yang belum ada tampil **"belum tersedia"**, bukan tebakan. Info "wajib" selalu dibedakan dari "relevan/disarankan".
13. Preferensi, minat, dan wilayah adalah **sinyal**, bukan pembatas mutlak.
14. Level skill dari klaim mandiri **tidak disamakan** dengan hasil asesmen/verifikasi. Tampilkan sumber klaim: *self-reported*, *assessed*, *verified*.
15. AI hanya menjelaskan data CareerPath. Tidak mengarang profesi, syarat, level, sumber, lisensi, atau status rekrutmen. Tidak mengubah skor.

### 3.2 Di luar cakupan (jangan dibuat)

Portal/lamaran lowongan, tombol Apply, kirim CV, status perusahaan merekrut; dashboard recruiter/employer; marketplace kursus (tidak ada checkout/pembayaran/harga); feed, forum, follower, pesan antar pengguna; tes psikologi formal (tidak mendiagnosis kepribadian); rekomendasi/daftar sertifikat; jaminan hasil karier; ranking kampus, akreditasi, atau biaya tanpa data valid.

### 3.3 Kata dan elemen terlarang di UI

- **Dilarang** muncul di teks UI: "Lowongan", "Apply", "Lamar", "Sedang Membuka Posisi", "Sedang Merekrut", "Beli", "Checkout", "Keranjang", "Harga", "Sertifikat/Sertifikasi" sebagai rekomendasi (lihat pengecualian lisensi), "Tes kepribadian", "Peluang diterima".
- **Dilarang** secara visual: grafik, statistik, badge, banner, ilustrasi, gradient, atau animasi yang bersifat dekoratif.
- **Dilarang** meminta: NIK atau data sensitif yang tidak perlu, sertifikasi.

### 3.4 Istilah yang dianjurkan

"Bidang Industri yang Relevan", "Jenis Tempat Kerja", "Kamu Bisa Bekerja di Lingkungan Seperti". Pada U10 wajib ada label informatif bahwa **ini bukan lowongan**. Contoh nama organisasi hanya boleh jadi contoh informatif bila sumbernya jelas, dan tidak boleh menyiratkan organisasi itu sedang merekrut.

---

## BAGIAN 4. REFERENSI TAMPILAN (SITUS RESMI)

Referensi ini dipakai untuk **pola struktur dan alur**, bukan untuk disalin. **Jangan menyalin logo, teks, gambar, ikon, warna, atau aset apa pun** dari situs referensi. Identitas visual CareerPath tetap memakai token di Bagian 5. Sebelum mulai Fase 3, buka masing-masing situs (bila kamu punya akses web) dan konfirmasi pola yang diambil; bila tidak bisa dibuka, kerjakan dari deskripsi di bawah dan sebutkan itu di laporan.

| Referensi | Yang diambil (pola) | Dipakai di | Yang **tidak** diambil |
| --- | --- | --- | --- |
| **My Next Move / O*NET** (U.S. Department of Labor; mynextmove.org). Aplikasi yang sengaja dibuat ringkas agar pencari kerja tidak kewalahan | Tiga pintu masuk yang jelas: cari kata kunci, telusuri per bidang/industri, atau mulai dari minat. Laporan profesi yang bertahap dan fokus | P01, P02, U03, P05 | Skor minat/RIASEC dan tes minat (bukan tes psikologi), label "Bright Outlook", statistik prospek, gaji |
| **National Careers Service** (UK; nationalcareers.service.gov.uk). Situs layanan publik bergaya sederhana dan mudah diakses | "Explore careers": telusuri per sektor atau lihat semua profil berurutan abjad dengan filter kategori dan pagination ("Showing 1 to 20 of N"). Halaman profil dengan bagian terpisah *How to become* (jalur masuk), *What it takes* (skill dan pengetahuan), *Related careers*, lalu ajakan asesmen di bawah | P02–P05, U12 | Gaji, tautan "find a job/vacancies", video/foto testimoni, banner pengumuman, tombol apply. (Catatan: situs ini menampilkan pemberitahuan perubahan layanan; fokus ke pola halamannya saja) |
| **roadmap.sh** (roadmap belajar berurutan dengan penanda progres) | Gagasan tahapan berurutan dan penandaan status per langkah (belum/sedang/selesai) | U14 | Graf node yang padat, fitur komunitas, AI tutor, penghitung pengguna/statistik, ajakan bergabung Discord/GitHub |
| **GOV.UK Design System** (pola aksesibilitas formulir; dari pengetahuan umum, bukan hasil pembukaan langsung) | Label selalu terlihat, pesan galat dekat field dan ringkasan galat di atas form, satu pertanyaan fokus per langkah pada form panjang, link "kembali" yang konsisten | U01, U07, U08, P06, P07, A04 | Identitas visual pemerintah UK |

**Terjemahan pola ke CareerPath (ringkas):**
- **Landing (P01):** satu CTA "Jelajahi Profesi" + tiga cara menjelajah secara sederhana (telusuri bidang, cari nama, mulai dari preferensi), tanpa ilustrasi dekoratif.
- **Direktori (P04):** daftar vertikal rapat, tiap item nama + ringkasan satu-dua kalimat + bidang + tautan detail; filter kategori ringan; pagination bergaya "Menampilkan 1–20 dari N profesi".
- **Detail profesi (P05):** bagian bertahap (progressive disclosure) dengan urutan: Identitas dan ringkasan → Peran dan aktivitas → Lingkungan kerja → Pendidikan (jalur masuk) → Skill (apa yang dibutuhkan) → Pengalaman → Pengembangan → Informasi regulasi (bila ada) → Profesi terkait → Sumber dan tanggal verifikasi. Di bawahnya satu ajakan "Daftar/Masuk untuk analisis personal".
- **Roadmap (U14):** daftar tahap vertikal berurutan, tiap tahap bisa dibuka; kontrol status 3 pilihan; ringkasan progres sederhana berupa teks (mis. "2 dari 6 tahap selesai"), bukan grafik.

---

## BAGIAN 5. DESIGN SYSTEM (Frame P00)

**Arah:** *minimal editorial SaaS*: profesional, tenang, ringan, human-centered. Sederhana **tidak** berarti membuang fungsi; informasi dibuka bertahap.

### 5.1 Token

```
Navy        #18324B   identitas, heading, teks kuat
Teal        #0F8B8D   aksen utama + tombol aksi primer
Blue        #3D78A8   aksen sekunder, seperlunya
Background  #F7F9FA   latar halaman
Surface     #FFFFFF   area kerja, form, tabel
Text        #22313F   teks utama
Border      #D8E1E7   garis pembatas dan input
Warning/Danger         hanya untuk status yang perlu perhatian
```

Definisikan sebagai CSS variables dan petakan ke `tailwind.config`. **Jangan memakai warna di luar token** kecuali varian status (warning/danger/success) dan turunan kontras (hover/disabled). Pastikan kontras teks memenuhi WCAG AA (periksa teks putih di atas Teal #0F8B8D dan Blue #3D78A8; bila tidak lolos, gunakan varian lebih gelap untuk tombol/teks kecil dan catat di P00).

### 5.2 Tipografi, bentuk, ikon

- Font **Inter** (fallback sans-serif sistem). Body 14–16 px, line-height nyaman. Heading berwarna Navy.
- Radius 8–12 px, border tipis, shadow sangat halus atau tanpa shadow.
- Ikon **outline** yang konsisten (mis. lucide-react), tidak dipakai sebagai ornamen. Setiap ikon punya fungsi atau menyertai label.
- Spasi berbasis kelipatan 4/8 px. Grid kolom konten maksimal ±1200 px pada desktop 1440 px.

### 5.3 Prinsip layout

- Satu kolom konten utama bila cukup. Hindari banyak kartu/panel berdampingan.
- **Satu tombol aksi utama per layar** (Teal, solid). Aksi sekunder = tombol outline atau link.
- Jangan mengulang informasi yang sama di beberapa komponen.
- Progressive disclosure untuk form panjang dan detail profesi.
- **Tabel untuk data tabular** (Skill Gap, seluruh layar admin). Jangan ubah semua jadi kartu.
- Jangan membuat desktop terasa seperti layar ponsel yang diperbesar.
- Bahasa Indonesia natural, label jelas, helper text singkat.

### 5.4 Tiga layout

| Layout | Pola |
| --- | --- |
| **PublicLayout** | Header horizontal sederhana: logo, Jelajahi Karier, Daftar Profesi, Tentang (bila perlu), Masuk/Daftar. Footer ringkas |
| **UserLayout** | Sidebar kiri ramping + topbar tipis + konten lega. Menu: Ringkasan, Kamu Mau Jadi Apa?, Kamu Bisa Jadi Apa?, Profesi Tersimpan, Riwayat Analisis, Profil Saya, AI Assistant |
| **AdminLayout** | Sidebar ramping berkelompok: **Ringkasan**, **Master Data**, **Kurasi dan Publikasi**, **Pengguna**, **Import Data**. Breadcrumb/topbar. Area kerja berfokus pada tabel/form |

### 5.5 State UI wajib (varian dari frame terkait, bukan frame tambahan)

| State | Perilaku |
| --- | --- |
| Loading | Skeleton atau indikator sederhana; jangan layar kosong tanpa konteks |
| Empty | Jelaskan mengapa kosong + **satu** tindakan lanjutan |
| Error | Pesan mudah dipahami, **tanpa trace teknis**; tombol "Coba lagi" bila relevan; tampilkan `request_id` kecil bila ada |
| Success | Konfirmasi singkat (toast) |
| Validation | Pesan di dekat field + ringkasan galat di atas form panjang |
| Confirmation | Dialog untuk aksi destruktif dan commit import |
| Unauthorized / Not Found | Jelaskan dan arahkan ke tempat aman |

### 5.6 Aksesibilitas

Label form selalu terlihat (bukan hanya placeholder); kontras memadai; seluruh interaksi bisa dengan keyboard dan punya focus state yang jelas; **status tidak hanya dibedakan lewat warna** (selalu ikon + teks); tabel punya alternatif tampilan mobile; heading berurutan; `aria-label` pada kontrol ikon; dialog menjebak fokus dan bisa ditutup dengan Esc.

### 5.7 Responsif

Rancang utama pada **1440 px**, adaptasi **768 px** (tablet) dan **390 px** (mobile). Mobile **menyusun ulang** layout (sidebar menjadi drawer/bottom navigation, tabel menjadi daftar baris bertumpuk), bukan sekadar mengecilkan. Gunakan layout fluid sejak awal; adaptasi final dilakukan di Fase 11 setelah desktop disetujui.

---

## BAGIAN 6. STACK DAN STRUKTUR PROYEK

**Target:** React + TypeScript + Tailwind CSS; React Router; (disarankan) komponen primitif aksesibel seperti Radix/shadcn-ui. Tanyakan di Gerbang 0 bila pengguna ingin alat lain.

```
src/
  app/            router, providers, guards (RequireAuth, RequireRole)
  layouts/        PublicLayout, UserLayout, AdminLayout
  components/ui/  Button, Input, Select, Checkbox, Tabs, Table, Breadcrumb,
                  StatusLabel, Dialog, Toast, Skeleton, EmptyState, ErrorState,
                  FormField, Pagination, SearchInput, Stepper
  features/       auth, profile, career-exploration, career-matching, occupations,
                  workplaces, skill-gap, education-path, skill-development,
                  roadmap, saved-careers, analysis-history, ai-assistant,
                  admin, excel-import
  api/            client.ts (kontrak), adapters/mock/*, adapters/http/* (kosong dulu)
  mocks/          data contoh bertipe + handler (SEMUA ditandai MOCK)
  types/          tipe domain sesuai kontrak
  config/         token, label status, konstanta (skala level dari config)
  lib/            util
```

Prinsip: taksonomi dan master data **selalu diambil lewat lapisan API** (mock sekarang). Tidak ada daftar kategori hardcode di komponen. Controlled form + validasi. Backend (mock) adalah sumber kebenaran hasil matching dan skill gap.

---

## BAGIAN 7. KEPUTUSAN TERBUKA YANG MEMENGARUHI UI

Jangan menetapkan sendiri. Bangun UI yang **digerakkan oleh config/mock** sehingga mudah diubah, tandai `// TODO(keputusan-terbuka #N)`, dan tanyakan pada gerbang yang disebut.

| No | Keputusan terbuka | Perlakuan UI sementara | Ditanyakan di |
| --- | --- | --- | --- |
| 1 | Bobot faktor dan metode skor matching | Tampilkan hanya `relevance_label`/`relevance_score` dari response mock. Tidak ada rumus di client. Tampilkan "Versi algoritma: [mock-v0]" | Gerbang 6 |
| 2 | Skala level skill (rentang dan definisi tiap level) | Ambil dari `config/skillLevels` (sementara mock 0–4 dengan nama level). Komponen tidak hardcode angka | Gerbang 1 |
| 3 | Definisi "data minimum cukup" untuk menjalankan matching | Di U08 tampilkan peringatan kelengkapan dari response mock (`completeness`), tombol mulai aktif/nonaktif sesuai flag dari mock | Gerbang 6 |
| 5 | Detail auth: lupa password, verifikasi email, login admin | P06 dan P07 sesuai PRD; "Lupa password" = Should, buat sebagai tautan non-aktif bertanda, tanyakan | Gerbang 3 |
| 6 | Aturan penyesuaian roadmap terhadap gap | Roadmap ditampilkan sesuai urutan dari response; tidak ada logika urut di client | Gerbang 7 |
| 7 | Metadata lisensi legal pada profesi diatur | Blok "Informasi regulasi" muncul hanya bila data ada + sumber resmi; selain itu disembunyikan | Gerbang 3 |
| 8 | Retensi percakapan AI dan penghapusan data user | U18 dan U17: sediakan tempat teks kebijakan `[PLACEHOLDER]` | Gerbang 8 |
| 9 | Batas ukuran file/jumlah sheet/baris import | A17 menampilkan batas dari `config` `[PLACEHOLDER]` | Gerbang 10 |
| 10 | Penyedia AI, hosting, analitik | U18 memakai mock yang meniru respons AI dengan rujukan konteks | Gerbang 8 |

---

## BAGIAN 8. DATA MOCK DAN KONTRAK API

### 8.1 Aturan data mock

- Semua data contoh dalam Bahasa Indonesia yang natural dan **ditandai MOCK** di kode (komentar/nama file) dan dengan penanda kecil di UI hanya pada mode dev.
- **Jangan mengarang sumber nyata.** Sumber pada data contoh ditulis jelas sebagai "Sumber contoh (data dummy)". Tanggal verifikasi contoh boleh ada, tetapi bukan klaim nyata.
- **Jangan membuat angka statistik palsu** untuk dekorasi. Angka hanya bila fungsi layar membutuhkannya (mis. "3 dari 6 tahap selesai", jumlah baris import).
- Siapkan minimal: 14 kategori (C01–C14), 2–3 subkategori per kategori terpilih, 12–20 profesi lintas sektor (mis. perawat, guru SD, teknisi listrik, analis data, desainer grafis, petugas administrasi, petani/agronom, akuntan, teknisi laboratorium, pekerja sosial), 25–40 skill, beberapa jalur pendidikan, tempat kerja, panduan skill, 2–3 roadmap referensi.
- Siapkan **skenario uji** dalam mock: user baru (profil kosong), user dengan skill Unknown, user dengan skill level 0 eksplisit, user dengan syarat wajib Belum Terpenuhi, keadaan error, keadaan kosong.
- Siapkan akun mock: `user@contoh.id` (role user), `admin@contoh.id` (role admin).

### 8.2 Kontrak (konseptual) yang harus ditiru lapisan API

Format response konsisten: `{ data, message, errors, meta, request_id }`.

- **Public:** kategori, anak kategori, daftar profesi, detail profesi.
- **User:** `/api/me/*`, eksplorasi, matching (run + hasil), readiness, skill gap, jalur pendidikan, panduan skill, workplace, roadmap, saved, riwayat, AI.
- **Admin:** taksonomi, profesi + requirement, skill, pendidikan, workplace, roadmap, sumber, review, audit, user, import (upload, validasi/preview, commit, riwayat).
- **Tidak ada endpoint sertifikasi.**

Tiap fungsi API di `api/client.ts` bertipe kuat; adapter mock mengimplementasikannya dengan penundaan kecil agar state loading terlihat. Adapter HTTP dibiarkan kosong untuk diisi nanti.

### 8.3 Bentuk data penting (acuan tipe)

- `UserSkill { skillId, level: number | null, source: 'self_reported' | 'assessed' | 'verified' }` (`null` = Unknown; `0` = belum memiliki; pasangan (user, skill) unik).
- `SkillGapRow { skill, userLevel: number | null, targetLevel, status: 'Sesuai' | 'Perlu Ditingkatkan' | 'Belum Dimiliki' | 'Belum Ada Informasi', priority, firstAction }`.
- `RequirementStatus = 'Terpenuhi' | 'Belum Terpenuhi' | 'Belum Ada Informasi'` (terpisah dari skor).
- `MatchResult { occupation, category, relevance_label, relevance_score?, reasons[], supportingSkills[], gaps[], requirementStatus, algorithmVersion }`.
- `Snapshot { id, type: 'eksplorasi' | 'readiness' | 'matching', createdAt, inputSummary, algorithmVersion }`.
- `PublishStatus = 'Draft' | 'Review' | 'Published' | 'Archived'`.
- `RoadmapStageStatus = 'Belum Dimulai' | 'Sedang Berjalan' | 'Selesai'`.

### 8.4 Status skill gap (logika tampilan)

| Kondisi | Status | Tindakan awal yang ditampilkan |
| --- | --- | --- |
| Skill belum diisi | Belum Ada Informasi | "Konfirmasi dulu; belum tentu kamu tidak punya skill ini" |
| Pengguna menyatakan belum memiliki | Belum Dimiliki | Sarankan latihan dasar |
| Level pengguna ≥ target | Sesuai | Pertahankan atau tingkatkan |
| Level pengguna < target | Perlu Ditingkatkan | Sarankan latihan dan proyek |

(Status ditentukan oleh data mock/backend; UI hanya menampilkan dan **tidak** menghitung ulang.)

---

## BAGIAN 9. ALUR UTAMA

- **Guest:** P01 → P02–P04 (jelajah) → P05 (detail) → Daftar/Masuk bila ingin analisis personal atau menyimpan.
- **Pengguna baru:** P07 → U01 → U02. **Pengguna lama:** P06 → U02. Admin: P06 → A01.
- **Kamu Mau Jadi Apa?:** U03 → U04 → U05 → U06 → U11 / U12 / U13 → U14 → U15 / U16.
- **Kamu Bisa Jadi Apa?:** U07 → U08 → U09 (hingga 5 profesi) → U10 dan U11 → U12 / U13 → U14 → U15 / U16.
- **Admin:** Import atau input manual → Draft → Review (A14) → Published → dipakai otomatis oleh eksplorasi dan matching.

---

## BAGIAN 10. SPESIFIKASI 46 FRAME

Rute adalah **usulan**; konfirmasi di Gerbang 1. "Aksi utama" = satu-satunya tombol Teal solid pada layar (usulan).

### 10.1 Design System

| ID | Isi wajib | Catatan |
| --- | --- | --- |
| **P00** Design System Board (`/_design`, hanya dev) | Logo, tagline, warna, tipografi, spacing, grid, border, radius; contoh button/input/select/tabel/status/dialog/toast; contoh Public header, User sidebar, Admin sidebar; semua state UI | Dibuat **pertama**; menjadi acuan seluruh frame. Tanpa navigasi produk |

### 10.2 Public (P01–P07), tanpa login

| ID | Rute | Isi wajib | Aksi utama | Navigasi |
| --- | --- | --- | --- | --- |
| **P01** Landing | `/` | Header; hero dengan headline jelas; **satu CTA** "Jelajahi Profesi"; pengenalan dua fitur utama secara sederhana; ringkasan cara kerja; footer ringkas | Jelajahi Profesi | P02/P03/P04/P05/P06/P07 |
| **P02** Explore Fields | `/jelajahi` | Daftar kategori bidang (**dari API**, hanya Published), pencarian sederhana, deskripsi singkat; tanpa statistik/kartu dekoratif | Pilih bidang / cari | P03/P04 |
| **P03** Field Explorer | `/jelajahi/:kategori` | Kategori aktif, subkategori, grup profesi, **breadcrumb**; pilihan anak muncul setelah parent dipilih; bisa kembali ke parent | Lanjut ke daftar profesi | P02/P04 |
| **P04** Directory | `/profesi` | Search, filter kategori secukupnya, daftar profesi (nama, ringkasan, bidang, tautan detail), pagination | Buka profesi | P05/P03 |
| **P05** Profession Detail | `/profesi/:slug` | Bagian: identitas (nama, kategori/subkategori/grup, ringkasan); peran dan aktivitas; lingkungan kerja; pendidikan (**wajib** dibedakan dari **relevan/disarankan**); skill (level target, kepentingan, alasan); pengalaman; pengembangan; **informasi regulasi hanya bila ada + sumber resmi**; profesi terkait; sumber dan tanggal verifikasi; info kosong = "belum tersedia". CTA daftar/masuk untuk analisis personal dan simpan. **Guest tidak dipaksa login untuk membaca** | Daftar untuk analisis personal | P04/P06/P07; setelah login ke U06/U07 |
| **P06** Login | `/masuk` | Email + password, validasi dekat field, tautan daftar; "Lupa password" (Should, keputusan #5). Redirect: user → U02, admin → A01 | Masuk | U02/A01/P07 |
| **P07** Register | `/daftar` | Nama tampilan, email, password + konfirmasi; persetujuan ketentuan bila ditetapkan. Sukses → U01 | Daftar | U01/P06 |

### 10.3 User (U01–U18), login sebagai user

| ID | Rute | Isi wajib | Aksi utama | Navigasi |
| --- | --- | --- | --- | --- |
| **U01** Onboarding | `/app/onboarding` | Nama tampilan, pendidikan/status, jurusan/bidang; usia/rentang usia dan wilayah **opsional**; boleh dilewati dan dilengkapi nanti. **Tanpa NIK/sertifikasi** | Simpan dan lanjut | U02/U17 |
| **U02** Dashboard | `/app` | Sapaan sederhana; kelengkapan profil ringkas bila berguna; **dua aksi utama** yang jelas (mulai eksplorasi, mulai matching); pintasan roadmap/tersimpan/riwayat bila ada | (dua pintu setara; tentukan hierarkinya, lihat catatan di bawah tabel) | U03/U07/U14/U15/U16/U17/U18 |
| **U03** Preferensi Aktivitas | `/app/eksplorasi/preferensi` | Multi-select: analitis dan berpikir; praktik dan fisik; sosial dan pelayanan; kreatif dan desain; lapangan dan alam; administratif dan pengelolaan; kombinasi; **belum tahu**. Pilihan tidak hilang saat kembali; tidak mengunci pada satu jenis profesi | Lanjut | U04 |
| **U04** Filter Berjenjang | `/app/eksplorasi/filter` | Cascading kategori → subkategori → grup; pencarian; "Jelajahi Semua Bidang"; "Belum Tahu, bantu saya menjelajah"; **mengubah induk mereset anak yang tidak relevan** | Lihat hasil | U03/U05 |
| **U05** Hasil Eksplorasi | `/app/eksplorasi/hasil` | Daftar profesi: nama, bidang, deskripsi pendek, aktivitas dan lingkungan kerja singkat. **Tanpa persentase/skor kecocokan.** Aksi: detail, simpan, pilih target readiness. Sesi tersimpan sebagai snapshot (muncul di U16) | Cek kesiapan untuk profesi ini | P05/U06/U15 |
| **U06** Readiness | `/app/readiness/:occupationId` | Ringkasan kesiapan (informatif); yang mendukung (pendidikan/skill/pengalaman); gap; **status persyaratan wajib terpisah**; item Unknown yang perlu dikonfirmasi | Lihat Skill Gap | U11/U12/U13/U14/U15/P05 |
| **U07** Form Matching | `/app/matching` | Form bertahap (stepper): pendidikan, skill + level, pengalaman/proyek, minat, preferensi kerja, wilayah opsional. **Prefill dari profil.** Level boleh kosong (Unknown) dan ada opsi "Belum memiliki". Tanpa sertifikasi. Simpan draft hanya bila didukung (Could) | Lanjut tinjau data | U08/U17 |
| **U08** Review | `/app/matching/tinjau` | Ringkasan per bagian dengan tautan edit; **peringatan:** data kosong belum tentu berarti tidak punya skill; wilayah bila diisi | Mulai matching | U07/U09 |
| **U09** Hasil Matching | `/app/matching/hasil/:runId` | **Hingga 5** profesi utama + "lihat lainnya". Tiap hasil: nama, kategori, skor/label **dari backend**, alasan, pendidikan/skill/pengalaman relevan, gap, **status persyaratan wajib terpisah dari skor**, aksi lanjutan (detail, workplace, skill gap, pendidikan, pengembangan, roadmap, simpan). "Perbarui analisis" membuat run baru. Tampilkan versi algoritma. Indikator proses saat dijalankan (target ≤ 5 dtk) | Lihat Skill Gap (per hasil) | P05/U10/U11/U12/U13/U14/U15/U07 |
| **U10** Workplace dan Industri | `/app/workplace/:occupationId` | Bidang industri relevan, jenis tempat kerja, alasan relevansi, aktivitas umum; **label informatif "bukan lowongan"**; tanpa kata Lowongan/Apply/Sedang Membuka Posisi | Kembali ke hasil | U09/P05 |
| **U11** Skill Gap | `/app/skill-gap/:occupationId` | **Tabel**: skill, level user, level target, status (4 status Bagian 8.4), prioritas, tindakan awal; status tidak hanya warna; alternatif mobile | Lihat rekomendasi pengembangan | U13/U14/U06/U09 |
| **U12** Jalur Pendidikan | `/app/pendidikan/:occupationId` | **Tab** Formal / Relevan / Alternatif; wajib vs disarankan dibedakan; tujuan, alasan, sumber + tanggal verifikasi bila ada; **tanpa ranking kampus, akreditasi, biaya** tanpa data | Tambahkan ke roadmap | U14/U06/U09/P05 |
| **U13** Pengembangan Skill | `/app/pengembangan-skill/:occupationId` | Profesi target; skill prioritas; level target; alasan; tujuan belajar; latihan/praktik/proyek; sumber belajar terkurasi (referensi informatif); pengelompokan: perlu ditingkatkan / belum dimiliki / unknown. **Tanpa daftar sertifikat, tanpa pembelian/harga** | Tandai untuk roadmap | U11/U14/U06/U09 |
| **U14** Roadmap | `/app/roadmap/:id` | Tahap berurutan: tujuan, skill terkait, aktivitas latihan/proyek, pendidikan bila relevan, sumber belajar; status per tahap (Belum Dimulai/Sedang Berjalan/Selesai); ringkasan progres berupa teks. User **tidak** mengubah template. Estimasi waktu hanya bila ada dasar | Ubah status tahap | U11/U12/U13/U06/U09 |
| **U15** Profesi Tersimpan | `/app/tersimpan` | Daftar: profesi, kategori, ringkasan, tanggal simpan; buka/hapus; **dialog konfirmasi hapus**; empty state jelas | Buka profesi | P05/P02/U03/U02 |
| **U16** Riwayat Analisis | `/app/riwayat` | Filter jenis (eksplorasi/readiness/matching) dan tanggal; daftar kronologis: tanggal, ringkasan input, tipe, aksi lihat hasil; catatan snapshot dan versi algoritma. Hasil lama **tidak berubah** | Lihat hasil | U05/U06/U09/U02 |
| **U17** Profil Saya | `/app/profil` | Bagian: informasi dasar, pendidikan, skill + level + **sumber klaim**, pengalaman, minat dan preferensi, pengaturan akun (+ tempat kebijakan hapus data `[PLACEHOLDER]`). Edit/simpan/batal. **Tanpa form sertifikasi** | Simpan | U07/U02 |
| **U18** AI Assistant | `/app/asisten` | Area percakapan sederhana; contoh prompt (profesi, skill gap, pengembangan, pendidikan, workplace, roadmap); jawaban menampilkan **rujukan konteks** dan tautan ke halaman terkait; mengakui bila data tidak ada; tidak mengubah skor; (Should) | Kirim | U06/U09/U11/U12/U13/U14/P05 |

> **Catatan U02:** dokumen menyebut "dua aksi utama", sedangkan prinsip layout menyebut "satu tombol aksi utama per layar". Usulan: jadikan "Kamu Bisa Jadi Apa?" tombol solid dan "Kamu Mau Jadi Apa?" tombol outline, atau sebaliknya. **Tanyakan di Gerbang 4.**

### 10.4 Admin (A01–A20), login sebagai admin

Semua layar admin: **tabel/form**, bukan kartu dekoratif. Setiap perubahan konten berstatus Draft → Review → Published → Archived (lihat A14). Aksi destruktif memakai dialog konfirmasi. Gunakan **Archive**, bukan hapus fisik, untuk master data.

| ID | Rute | Isi wajib | Aksi utama |
| --- | --- | --- | --- |
| **A01** Overview | `/admin` | Hitungan data seperlunya (tanpa statistik dekoratif); **item review yang perlu tindakan**; pintasan Master Data dan Import | Buka antrean review |
| **A02** Taksonomi | `/admin/taksonomi` | Tabel kategori/subkategori/grup: kode, status, pencarian; tambah/edit/arsip; urutan dan hierarki | Tambah |
| **A03** Profesi | `/admin/profesi` | Tabel: nama, kode, grup, status publikasi, sumber; cari/filter; buka persyaratan | Tambah profesi |
| **A04** Form Profesi | `/admin/profesi/baru`, `/:id` | Identitas, taksonomi, deskripsi, aktivitas, tanggung jawab, lingkungan kerja, sumber; **Simpan draft** atau **Kirim review** | Kirim review |
| **A05** Persyaratan | `/admin/profesi/:id/persyaratan` | Pemetaan pendidikan, skill target + level, tipe (**Required/Recommended**), kepentingan, pengalaman/portofolio, sumber | Simpan |
| **A06** Skill | `/admin/skill` | Kode, nama, kategori, deskripsi, kerangka level, status; **cek duplikat sebelum membuat skill baru** | Tambah skill |
| **A07** Pendidikan | `/admin/pendidikan` | Jenjang, bidang/program, deskripsi, institusi bila relevan, relasi profesi, sumber | Tambah |
| **A08** Industri dan Tempat Kerja | `/admin/industri-tempat-kerja` | Master industri, jenis organisasi/lingkungan, status | Tambah |
| **A09** Pemetaan Profesi–Tempat Kerja | `/admin/pemetaan-tempat-kerja` | Pilih profesi + tempat kerja; deskripsi relevansi; sumber (many-to-many) | Simpan pemetaan |
| **A10** Roadmap | `/admin/roadmap` | Daftar roadmap per profesi: versi, status, jumlah tahap | Buat roadmap |
| **A11** Form Roadmap | `/admin/roadmap/baru`, `/:id` | Nama, deskripsi, profesi; tahap (urutan **dapat disusun ulang**): tujuan, skill terkait, aksi praktik, pendidikan bila relevan, sumber belajar | Kirim review |
| **A12** Panduan dan Sumber Belajar | `/admin/panduan-sumber-belajar` | Relasi skill: tujuan belajar, aktivitas latihan, proyek/studi kasus, target level; sumber belajar (URL/provider); hubungan ke skill dan tahap roadmap | Simpan |
| **A13** Sumber dan Verifikasi | `/admin/sumber` | Nama sumber, tipe, URL, tanggal diperiksa, catatan, **record yang memakai sumber** | Tambah sumber |
| **A14** Review dan Publikasi | `/admin/review` | Antrean Draft/Review: sumber, catatan reviewer, perubahan; aksi **Approve / Return / Archive**; **Publish hanya setelah disetujui**; riwayat status | Approve |
| **A15** Pengguna | `/admin/pengguna` | Daftar user: status akun, role, waktu dibuat, cari, detail minimal; aktif/nonaktif | Ubah status akun |
| **A16** Audit Log | `/admin/audit` | **Hanya baca**: waktu, aktor, aksi, objek, hasil; filter rentang tanggal dan jenis | Terapkan filter |
| **A17** Import Data | `/admin/import` | Unduh **template V3**; petunjuk; area upload **hanya .xlsx** (.xlsm ditolak; formula/makro tidak dieksekusi); batas file `[PLACEHOLDER]` | Periksa dan validasi |
| **A18** Preview dan Validasi | `/admin/import/:batchId/preview` | Ringkasan **per sheet**: valid/error/warning/duplikat; rincian sheet/baris/kolom/nilai; pilih **mode** (Tambah Data Baru / Tambah dan Perbarui, dengan perbandingan nilai lama vs baru); dialog konfirmasi commit; commit **dinonaktifkan** bila ada error kritis (all-or-nothing) | Commit import |
| **A19** Hasil Import | `/admin/import/:batchId/hasil` | Batch ID, nama file, jumlah dibuat/diubah, status, pernyataan bahwa data masuk **Draft/Review (bukan Published)**, unduh laporan error | Lanjut ke review (A14) |
| **A20** Riwayat Import | `/admin/import/riwayat` | Daftar batch: uploader, waktu, versi template, jumlah record, status; buka detail/laporan | Buka detail |

**Template Excel V3** = 17 sheet bernomor 00–16 (struktur rinci di Lampiran A Dokumen Master). Untuk A17/A18, UI cukup menampilkan nama sheet dari data mock; **jangan mengarang** isi kolom per sheet. Tanyakan di Gerbang 10 bila daftar sheet diperlukan.

---

## BAGIAN 11. FASE DAN CHECKLIST

Kerjakan **berurutan**. Di setiap akhir fase: tampilkan checklist, jalankan checklist global (12.1), lalu ajukan pertanyaan gerbang dan **berhenti**.

### FASE 0. Pra-pemeriksaan (tanpa menulis kode)

Tugas: baca seluruh prompt ini; ringkas pemahamanmu dalam ≤ 15 baris; daftar hal yang kamu anggap ambigu.

- [ ] Ringkasan pemahaman produk (dua fitur, tiga area, 46 frame) sudah ditulis
- [ ] Aturan terkunci (3.1) dan di luar cakupan (3.2) diulang singkat untuk konfirmasi
- [ ] Daftar ambiguitas dan konflik antar-bagian ditulis (bila ada)

**GERBANG 0, tanyakan:**
1. Target keluaran: **kode React+TS+Tailwind dengan data mock** (default), atau desain Figma/prototipe saja, atau keduanya?
2. Pustaka komponen: shadcn/ui + Radix (default), atau komponen tulis sendiri, atau yang lain?
3. Package manager, Node version, dan apakah proyek sudah ada atau dibuat baru? (default: proyek baru, Vite + pnpm/npm)
4. Bahasa UI seluruhnya Bahasa Indonesia, bagaimana dengan nama rute (Indonesia atau Inggris)? (default: rute Indonesia seperti Bagian 10)
5. Apakah ada logo/nama merek final? (default: logotype teks "CareerPath" berwarna Navy sebagai placeholder)

### FASE 1. Fondasi proyek, token, layout

Tugas: inisialisasi proyek; token Tailwind dari Bagian 5.1; font Inter; routing + guard role (mock auth); tiga layout (Public/User/Admin) dengan navigasi sesuai 5.4; lapisan `api/` + adapter mock kosong; struktur folder Bagian 6.

- [ ] Proyek jalan (`dev` tanpa galat), TypeScript strict
- [ ] Token warna/tipografi/radius dimasukkan; kontras tombol Teal diperiksa
- [ ] PublicLayout, UserLayout, AdminLayout tampil dengan menu yang benar
- [ ] Guard: guest tidak bisa buka `/app/*` dan `/admin/*`; user tidak bisa buka `/admin/*`; halaman Unauthorized dan Not Found ada
- [ ] Skala level skill dibaca dari `config/skillLevels` (keputusan #2)
- [ ] Tidak ada string terlarang (3.3) di kode

**GERBANG 1, tanyakan:** (a) konfirmasi rute usulan Bagian 10; (b) skala level skill: pakai mock 0–4 dengan nama level (default) atau ada definisi dari Product/Data Curator?; (c) sidebar User/Admin: bisa diciutkan atau tetap?; (d) apakah ada warna status (warning/danger/success) yang sudah dipilih?

### FASE 2. P00 Design System Board dan komponen inti

Tugas: bangun komponen `components/ui/*` dan halaman `/_design` yang menampilkan semuanya, termasuk seluruh state (loading, empty, error, success, validation, confirmation, unauthorized/not found).

- [ ] Button (primer/outline/link; disabled; loading), Input, Select, Checkbox/Radio, FormField (label selalu terlihat + helper + error)
- [ ] Table (+ varian mobile bertumpuk), Tabs, Breadcrumb, Pagination, SearchInput, Stepper
- [ ] **StatusLabel**: ikon + teks (bukan warna saja) untuk: Terpenuhi/Belum Terpenuhi/Belum Ada Informasi; Sesuai/Perlu Ditingkatkan/Belum Dimiliki/Belum Ada Informasi; Draft/Review/Published/Archived; Belum Dimulai/Sedang Berjalan/Selesai
- [ ] Dialog (fokus terjebak, Esc menutup), Toast, Skeleton, EmptyState (satu tindakan), ErrorState (tanpa trace, ada "Coba lagi")
- [ ] Contoh Public header, User sidebar, Admin sidebar muncul di P00
- [ ] Navigasi keyboard + focus state terlihat di semua komponen

**GERBANG 2, tanyakan:** tampilan komponen sudah sesuai arah "minimal editorial"? Ada yang perlu lebih ringan/tegas? Radius 8 atau 12 px sebagai default? (default: 10)

### FASE 3. Area Public (P01–P07) + auth

Tugas: P01–P07 sesuai 10.2 dan pola referensi Bagian 4; mock auth (masuk/daftar/keluar) dengan redirect per role; guard.

- [ ] P01: satu CTA; dua fitur diperkenalkan sederhana; cara kerja; footer; **tanpa** elemen dekoratif
- [ ] P02: kategori dari API mock (bukan hardcode); pencarian bekerja
- [ ] P03: breadcrumb; parent→anak; kembali ke parent
- [ ] P04: search, filter, pagination "Menampilkan x–y dari N"
- [ ] P05: semua bagian; wajib vs disarankan dibedakan; "belum tersedia" untuk data kosong; blok regulasi hanya bila ada sumber; guest bisa baca tanpa login; CTA daftar
- [ ] P06/P07: validasi dekat field + ringkasan galat; redirect benar (user→U02, admin→A01, daftar→U01)
- [ ] State loading/empty/error ada di P02–P05

**GERBANG 3, tanyakan:** (a) "Lupa password": tampilkan tautan non-aktif, sembunyikan, atau buat alurnya? (default: sembunyikan sampai keputusan #5); (b) login satu pintu memakai email saja (default) atau email/username?; (c) perlu halaman "Tentang"? (default: tidak); (d) blok informasi regulasi: tampilkan satu contoh di mock atau tidak sama sekali? (default: satu contoh dengan sumber dummy); (e) persetujuan ketentuan di P07, ada atau tidak?

### FASE 4. User dasar (U01, U02, U17)

- [ ] U01: field opsional bisa dilewati; **tanpa NIK/sertifikasi**
- [ ] U02: hierarki dua aksi utama sesuai keputusan Gerbang 4; kelengkapan profil ringkas
- [ ] U17: bagian pendidikan, skill (+level +sumber klaim), pengalaman, minat/preferensi, pengaturan akun; Unknown bisa dibiarkan kosong; (user, skill) unik (tidak bisa menambah skill ganda); edit/simpan/batal
- [ ] Skala level memakai config; opsi "Belum memiliki" (= 0) berbeda dari kosong (= Unknown)
- [ ] Profil kosong dan profil terisi sama-sama tampil benar

**GERBANG 4, tanyakan:** (a) di U02 tombol solid untuk "Kamu Bisa Jadi Apa?" atau "Kamu Mau Jadi Apa?"? (default: Kamu Mau Jadi Apa? untuk user baru berprofil minim, Kamu Bisa Jadi Apa? untuk profil terisi); (b) bagaimana UI mengisi level skill: select bernama level (default) atau slider/segmented?; (c) tampilan kelengkapan profil: teks "Profil 3 dari 5 bagian terisi" (default) atau tanpa?

### FASE 5. Kamu Mau Jadi Apa? + Readiness (U03–U06)

- [ ] U03: multi-select 8 pilihan, termasuk "Belum tahu" dan "Kombinasi"; pilihan tidak hilang saat kembali
- [ ] U04: cascading; **mengubah induk mereset anak yang tidak relevan**; "Jelajahi Semua Bidang"; "Belum Tahu, bantu saya menjelajah" tetap menghasilkan profesi
- [ ] U05: **tidak ada persentase/skor**; aksi detail/simpan/pilih target; sesi tersimpan ke riwayat
- [ ] U06: pendukung, gap, status syarat wajib **terpisah**, Unknown terlihat; bersifat informatif; aksi ke U11/U12/U13/U14/U15
- [ ] Simpan profesi bekerja (toast + muncul di U15 nanti)

**GERBANG 5, tanyakan:** (a) U05: tampilan daftar ringkas (default) atau tabel?; (b) di U06, "ringkasan kesiapan" berbentuk kalimat naratif dari mock (default) atau butuh label tertentu (mis. "Sebagian besar sesuai")? Catatan: jangan menghitung di client; (c) ada profesi contoh yang ingin dipakai untuk demo alur ini?

### FASE 6. Kamu Bisa Jadi Apa? + Workplace (U07–U10)

- [ ] U07: stepper, prefill dari profil, level kosong = Unknown, "Belum memiliki" = 0, **tanpa sertifikasi**, wilayah opsional
- [ ] U08: ringkasan per bagian + tautan edit; peringatan data kosong ≠ tidak punya skill; tombol mulai mengikuti flag kelengkapan dari mock (keputusan #3)
- [ ] U09: ≤ 5 hasil + "lihat lainnya"; tiap hasil memuat alasan, skill pendukung, gap, status syarat wajib **terpisah dari skor**, versi algoritma; indikator proses; "Perbarui analisis" membuat run baru dan hasil lama tetap ada
- [ ] Tidak ada rumus/bobot di kode client
- [ ] U10: label "bukan lowongan"; tanpa kata terlarang
- [ ] Skenario: syarat wajib Belum Terpenuhi tetap terlihat walau skor tinggi

**GERBANG 6, tanyakan:** (a) U09 menampilkan **label** (mis. "Sangat Relevan") atau **angka** atau keduanya? Bobot belum ditetapkan (keputusan #1), jadi default saya: label dari mock + angka disembunyikan; (b) definisi "data minimum cukup" (keputusan #3): default mock = minimal 1 pendidikan + 1 skill terisi; (c) simpan draft form (Could): dibuat atau ditunda? (default: ditunda); (d) nama versi algoritma placeholder yang dipakai?

### FASE 7. Modul pengembangan (U11–U16)

- [ ] U11: tabel dengan kolom lengkap; 4 status dengan ikon+teks; tindakan awal sesuai 8.4; alternatif mobile; aksi ke U13 dan roadmap
- [ ] U12: tab Formal/Relevan/Alternatif; wajib vs disarankan; sumber + tanggal verifikasi; **tanpa ranking/akreditasi/biaya**
- [ ] U13: skill prioritas, target, alasan, tujuan belajar, latihan/proyek, sumber belajar; **tanpa sertifikat/harga/pembelian**; tiga kelompok (perlu ditingkatkan/belum dimiliki/unknown)
- [ ] U14: tahap berurutan, status 3 pilihan berfungsi, ringkasan progres berupa teks; template tidak bisa diubah user; estimasi waktu hanya bila ada di data
- [ ] U15: hapus dengan dialog konfirmasi; empty state dengan satu tindakan
- [ ] U16: filter jenis + tanggal; hasil lama tidak berubah setelah profil/mock diubah; tampil versi algoritma

**GERBANG 7, tanyakan:** (a) aturan penyesuaian roadmap terhadap gap (keputusan #6): default = urutan apa adanya dari response mock; (b) U14: tampilan daftar vertikal yang bisa dibuka (default) atau stepper horizontal?; (c) U13: sumber belajar dibuka di tab baru dengan ikon tautan luar (default); (d) U16: apakah snapshot bisa dibuka ulang ke layar hasil aslinya (default: ya)?

### FASE 8. AI Assistant (U18, Should)

- [ ] Percakapan sederhana; contoh prompt; jawaban mock menyertakan **rujukan konteks** dan tautan halaman terkait
- [ ] Bila data tidak ada, jawaban mengaku tidak tahu (skenario mock)
- [ ] AI tidak mengubah skor; tidak ada API key di frontend
- [ ] State loading (mengetik), error, dan kosong
- [ ] Placeholder kebijakan retensi percakapan (keputusan #8)

**GERBANG 8, tanyakan:** (a) U18 dibangun penuh atau hanya kerangka karena berstatus Should? (default: kerangka + mock); (b) penyedia AI sudah ditentukan? (default: belum, hanya antarmuka); (c) teks kebijakan retensi?

### FASE 9. Admin: master data dan kurasi (A01–A16)

- [ ] AdminLayout dengan 5 kelompok menu
- [ ] A02–A09: tabel + form, pencarian, status, arsip (bukan hapus); A06 mengecek duplikat sebelum membuat skill
- [ ] A04/A11: **Simpan draft** vs **Kirim review**; A11 tahap bisa disusun ulang
- [ ] A05: tipe Required/Recommended; A12, A13 (record yang memakai sumber)
- [ ] A14: Approve/Return/Archive; **Publish hanya setelah disetujui**; riwayat status
- [ ] A15 aktif/nonaktif; A16 hanya baca + filter
- [ ] Dialog konfirmasi untuk aksi destruktif

**GERBANG 9, tanyakan:** (a) A01: hitungan apa yang berguna (default: jumlah item Review, Draft, Published terakhir diperbarui, tanpa grafik)?; (b) role admin tunggal (default) atau ada Admin vs Curator?; (c) reorder tahap roadmap: drag-and-drop (default, dengan alternatif tombol naik/turun untuk keyboard)?

### FASE 10. Admin: import Excel (A17–A20)

- [ ] A17: unduh template V3 (file mock), petunjuk, upload **.xlsx saja** (tolak .xlsm dan tipe lain dengan pesan jelas), batas file dari config
- [ ] A18: ringkasan per sheet, error/warning/duplikat, rincian sheet/baris/kolom, mode Tambah vs Tambah-dan-Perbarui (+ perbandingan lama/baru); **commit nonaktif bila error kritis**; dialog konfirmasi
- [ ] A19: batch ID, jumlah dibuat/diubah, status, data masuk **Draft/Review**, unduh laporan error
- [ ] A20: riwayat batch dengan filter/pencarian
- [ ] Skenario mock: file valid, file dengan kode referensi salah (tidak bisa commit), file .xlsm ditolak

**GERBANG 10, tanyakan:** (a) batas ukuran file/sheet/baris (keputusan #9): default `[PLACEHOLDER]` 5 MB; (b) nama 17 sheet template V3: gunakan daftar dari Lampiran A Dokumen Master? (kamu perlu diberi daftarnya); (c) laporan error diunduh sebagai CSV (default) atau .xlsx?

### FASE 11. Responsif, aksesibilitas, QA akhir

- [ ] Seluruh layar diperiksa di **1440 / 768 / 390 px**; mobile menyusun ulang layout (sidebar→drawer, tabel→daftar bertumpuk)
- [ ] Keyboard: seluruh alur utama bisa diselesaikan tanpa mouse; focus state jelas
- [ ] Kontras diperiksa; status tidak hanya warna
- [ ] Skenario uji wajib (12.2) semuanya lulus
- [ ] Checklist global (12.1) lolos pada seluruh 46 frame
- [ ] Pemindaian string terlarang (3.3) pada seluruh `src/` bersih
- [ ] README: cara menjalankan, struktur, cara mengganti adapter mock ke HTTP, daftar `TODO(keputusan-terbuka)` yang tersisa

**GERBANG 11 (penutup), tanyakan:** daftar `TODO(keputusan-terbuka)` yang masih terbuka dan siapa yang perlu menutupnya; apakah lanjut ke integrasi backend atau polish visual.

---

## BAGIAN 12. CHECKLIST KUALITAS

### 12.1 Checklist global (jalankan di akhir **setiap** fase pada layar yang baru dibuat)

**Produk**
- [ ] Tidak ada elemen/kata terlarang (3.3); tidak ada fitur di luar cakupan (3.2)
- [ ] Tidak ada skor kecocokan personal di layar eksplorasi (U03–U05)
- [ ] Tidak ada angka/rumus dihitung di client; angka berasal dari objek response
- [ ] Unknown ≠ Belum Dimiliki di mana pun; "Belum Ada Informasi" tidak diperlakukan sebagai nol
- [ ] Syarat wajib tampil **terpisah** dari skor (U06, U09)
- [ ] Info kosong = "belum tersedia", bukan tebakan; wajib dibedakan dari disarankan
- [ ] Tidak ada field/menu/teks sertifikasi sebagai rekomendasi; lisensi hanya bila ada sumber resmi
- [ ] Analisis menampilkan versi algoritma/snapshot; run baru tidak menimpa hasil lama
- [ ] Tidak ada tombol Apply/lamar/beli; U10 memuat label "bukan lowongan"

**Visual dan UX**
- [ ] Hanya token Bagian 5.1; Inter; radius 8–12 px; ikon outline
- [ ] **Satu** tombol aksi utama per layar
- [ ] Tidak ada grafik/statistik/badge/banner/ilustrasi/gradient/animasi dekoratif
- [ ] Tabel untuk data tabular; tidak semuanya dijadikan kartu
- [ ] Informasi tidak diulang di beberapa komponen
- [ ] State loading/empty/error/success/validation/confirmation ada di layar yang relevan

**Teknis dan aksesibilitas**
- [ ] Semua data dari lapisan API (tidak hardcode kategori/master data di komponen)
- [ ] Setiap tombol/tautan berfungsi (route atau state nyata); tidak ada tautan mati
- [ ] Label form selalu terlihat; galat dekat field; fokus keyboard terlihat; status = ikon + teks
- [ ] Guard role benar; user A tidak bisa membuka data user B lewat mengganti ID (di mock: kembalikan Unauthorized)
- [ ] TypeScript tanpa galat; tidak ada `any` tanpa alasan; tidak ada console error

### 12.2 Skenario uji wajib (dijalankan di Fase 11, dilaporkan satu per satu)

- [ ] Guest membuka detail profesi tanpa login
- [ ] Mengubah kategori mengosongkan subkategori dan grup yang tidak cocok
- [ ] Memilih "Belum Tahu" tetap dapat menjelajahi profesi
- [ ] Skill yang belum diisi tampil **Belum Ada Informasi**, bukan Belum Dimiliki
- [ ] Pengguna yang menyatakan "belum memiliki" skill menerima saran latihan dasar
- [ ] Matching tidak meminta atau memakai data sertifikat
- [ ] Persyaratan pendidikan wajib yang belum diketahui tampil terpisah dari skor
- [ ] Workplace tidak memiliki tombol lamar atau label lowongan
- [ ] U13 hanya menyarankan skill, latihan, proyek, dan sumber yang ada di data
- [ ] Import dengan referensi kode salah **tidak dapat dikomit**
- [ ] Data hasil import tampil masuk Draft/Review, bukan Published
- [ ] User A tidak dapat membuka profil/roadmap User B dengan mengganti ID
- [ ] Hasil riwayat lama tetap sama setelah profil, master data, atau algoritma (mock) diperbarui
- [ ] Layar lolos pada 1440, 768, 390 px; keyboard dan kontras diperiksa

---

## BAGIAN 13. FORMAT LAPORAN SETIAP FASE

```
## FASE X: [nama] — SELESAI / SEBAGIAN
Dibuat: [daftar layar/komponen + path file]
Asumsi yang saya pakai: [daftar]
Cara menjalankan/memeriksa: [perintah + URL lokal + layar yang dicek]

Checklist fase:
[x] ...
[ ] ...  (alasan)
[?] ...  (butuh keputusan; lihat gerbang)

Pemeriksaan aturan global: [lolos / temuan + perbaikan]
TODO(keputusan-terbuka) baru: [daftar]

GERBANG FASE X: butuh keputusanmu sebelum lanjut
1. ... Default saya: ...
Balas "lanjut" untuk memakai semua default, atau jawab per nomor.
```

---

## BAGIAN 14. PERINTAH PERTAMA

**Mulai sekarang dengan FASE 0 saja.** Jangan menulis kode. Tulis ringkasan pemahamanmu, daftar ambiguitas, lalu ajukan pertanyaan **GERBANG 0** dan berhenti menunggu jawabanku.
