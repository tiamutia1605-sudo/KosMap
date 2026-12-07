# KosMap

Platform pencarian dan pemetaan kos mahasiswa dengan antarmuka pastel yang ramah, API Express, dan database MySQL.

## Struktur proyek

- `frontend/` — React, Vite, dan Tailwind CSS; jalankan terpisah pada port 5173.
- `backend/` — API Express dan MySQL; jalankan terpisah pada port 4000.

## Jalankan aplikasi

1. Buat database MySQL, misalnya `kosmap`, lalu jalankan `backend/sql/schema.sql`.
2. Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan kredensial MySQL serta `JWT_SECRET`.
3. Di terminal pertama: `cd backend && npm install && npm run seed && npm run dev`.
4. Di terminal kedua: `cd frontend && npm install && npm run dev`.
5. Buka URL Vite yang ditampilkan (biasanya http://localhost:5173).

Akun demo (jalankan seed terlebih dahulu):

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Mahasiswa | `mahasiswa@kosmap.test` | `kosmap123` |
| Pemilik | `pemilik@kosmap.test` | `kosmap123` |
| Admin | `admin@kosmap.test` | `kosmap123` |

Fitur inti: pencarian dan filter kos, peta OpenStreetMap dengan pin hati pink, perbandingan 2–3 kos, favorit, booking dan QR check-in, riwayat sewa sesuai peran, ulasan terverifikasi, pesan pemilik, dashboard, dan POS. API menghitung jarak memakai `ST_Distance_Sphere` pada kolom MySQL `POINT`.

> Untuk QR, endpoint `POST /api/riwayat/scan` menerima `kosId`, `kamarId`, dan token autentikasi pengguna. Implementasi ini menyediakan alur check-in API; pembuatan QR fisik dapat dihubungkan pada UI/operasional berikutnya.
