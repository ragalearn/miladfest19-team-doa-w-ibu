# BE-02 v7 (dari v5/v6)
## Baru
- 16 FormRequest + 1 kelas basis di app/Http/Requests/Be02 (validasi dipindah dari controller; aturan sama).
- Pagination seragam (?page=&per_page=, default 20, maks 100 dari config) di semua endpoint daftar; meta: current_page, per_page, total, last_page.
- Field request_id pada envelope (dari attribute request_id / header X-Request-Id, bila tidak ada = null).
- API Admin: guides, learning_resources, template roadmap + tahap (route prefix /api/admin/...), dilindungi middleware Be02AdminOnly.
  MATI secara default (CP_ADMIN_API_ENABLED=false) dan deny-by-default sampai Gate dari BE-01 ada.
- Test: Be02PaginationTest (8), Be02AdminApiTest (14).
- Postman: folder 09 Admin (opsional), parameter page/per_page (nonaktif) di request list. 55 request.
## Diubah (Replace)
config/careerpath.php, app/Http/Concerns/BE02ApiResponse.php, routes/be02_api.php, 8 controller user.
## Provisional (menunggu BE-01/Project Lead)
Format envelope, pagination (20/100), status publikasi (draft/published/archived), nama permission admin.
Belum dijalankan di mesin pembuat (tanpa PHP).
## Perbaikan v7.1
- Be02PaginationTest: test request_id diganti `test_envelope_contains_request_id_key`. Middleware BE-01 sudah mengisi attribute request_id (format req_...), yang diprioritaskan trait atas header klien. Test kini memeriksa struktur + request_id string tidak kosong (dan sama dengan header respons bila ada). Tidak ada perubahan kode aplikasi.
## Perbaikan v7.2 (konfirmasi BE-01)
- Envelope disamakan dengan baseline BE-01: sukses = data, message, meta, request_id; error = data (null), message, errors, request_id. Field `success` dihapus; `errors` hanya di response error, `meta` hanya di response sukses.
- Diubah: app/Http/Concerns/BE02ApiResponse.php, app/Http/Middleware/Be02AdminOnly.php (envelope 403/404).
- Test disesuaikan (Be02AdminApiTest, Be02PaginationTest) dan skrip Postman (cek key envelope baru).
- Pagination tidak berubah (disetujui BE-01). API Admin tetap MATI; scope BE-02 dikonfirmasi: guides, learning resources, template roadmap + tahap. Tidak ada Gate/permission baru dari BE-02.
