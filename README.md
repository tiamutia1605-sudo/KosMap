# KosMap

Platform pencarian dan pemetaan kos mahasiswa dengan antarmuka pastel yang ramah, API Express, dan database MySQL.

## Struktur proyek

- `frontend/` — React, Vite, Tailwind CSS; jalankan terpisah pada port 5173.
- `backend/` — API Express dan MySQL; jalankan terpisah pada port 4000.

### Jalankan aplikasi

1. Buat database MySQL, lalu salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan kredensial.
2. Di terminal pertama: `cd backend && npm install && npm run db:init && npm run dev`.
3. Di terminal kedua: `cd frontend && npm install && npm run dev`.
4. Buka URL Vite (biasanya `http://localhost:5173`). Pastikan MySQL 8+ berjalan.

Akun demo (dibuat oleh `npm run db:init`): `admin@kosmap.test` / `kosmap123`, `pemilik@kosmap.test` / `kosmap123`, `mahasiswa@kosmap.test` / `kosmap123`. Pilih peran dari menu akun untuk menguji tampilan tiap peran. Ganti secret JWT dan password demo sebelum deployment.

Backend menggunakan `POINT SRID 4326` untuk koordinat kos, spasial MySQL `ST_Distance_Sphere` untuk jarak, dan transaksi database saat booking. Riwayat yang berhasil dibuat tersimpan di `riwayat_sewa`; hak akses riwayat dibatasi berdasarkan pemilik kos, penyewa, atau admin.
