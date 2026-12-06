# BE-02 v6 (tambahan dari v5) — hanya menambah file test, tidak mengubah code aplikasi
- tests/Feature/Be02ProfileCrudTest.php (17 test): CRUD educations/experiences/interests, ownership, validasi,
  profil upsert, preferensi kerja, skill (hapus milik sendiri, 0 vs null, validasi).
- tests/Feature/Be02MatchingEdgeTest.php (13 test): level 0 vs NULL, batas minimum, run insufficient_data,
  profesi tanpa syarat / semua syarat unknown / draft, minat, label, urutan & rank, bobot required, ownership riwayat.
Nilai config matching dikunci di setUp test (tidak ikut pecah bila nilai provisional berubah).
Belum dijalankan di mesin pembuat (tanpa PHP).
