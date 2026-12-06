# Postman BE-02 — Panduan Cepat untuk FE-02

## Import
1. Postman -> Import -> pilih `CareerPath-BE02.postman_collection.json` dan `CareerPath-Local.postman_environment.json`.
2. Pilih environment **CareerPath Local** (pojok kanan atas).
3. Jalankan backend: `php artisan serve` (default http://localhost:8000).

## Siapkan data (sekali)
php artisan migrate
php artisan db:seed --class=Be02DemoSeeder

User demo: demo.be02@careerpath.test / password (hanya lokal).

## Urutan coba
00 Login -> 01 Sinkron skill -> 03 Eksplorasi -> 04 Matching -> 05 Skill gap -> 07 Roadmap -> 08 AI.
Token dan ID (run_id, occupation_id, roadmap_id, dst.) otomatis tersimpan lewat test script.
Bisa juga: klik kanan collection -> Run collection (folder 00 dulu).

## Catatan penting
- Base URL = `/api` (tanpa `/v1`).
- `current_level: null` = unknown, BUKAN 0.
- skill_id_1..4 default 1-4. Jika ID skill demo di DB-mu berbeda, ubah di tab Variables collection
  (cek: `php artisan tinker` -> `App\Models\Skill::pluck('id','name')`).
- Matching butuh minimal 3 skill ber-level (provisional) -> kalau 422 `insufficient_data`, jalankan Sinkron skill dulu.
- AI selalu mode `fallback` (ai_active=false); FE harus menampilkan labelnya.
- Jangan taruh `token` di Environment (akan menimpa variabel collection). Biarkan hanya `base_url` di environment.
- Nilai skala/bobot masih PROVISIONAL (config/careerpath.php).

## Tambahan v7
- Semua endpoint daftar mendukung `?page=&per_page=` (default 20, maks 100; provisional). Parameter sudah ada (nonaktif) di request list Postman.
- Response sekarang punya field `request_id` (diisi middleware BE-01; bila tidak ada, fallback ke header X-Request-Id, selain itu null).
- Folder 09 Admin bersifat OPSIONAL: hanya jalan jika backend menyalakan `CP_ADMIN_API_ENABLED=true` dan user punya permission admin dari BE-01. Selain itu respons 404/403 (normal).
