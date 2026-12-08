# KosMap 🏡💕

KosMap adalah platform pencarian dan pemetaan kos mahasiswa dengan UI soft-pastel, React + Tailwind CSS, API Express.js, dan MySQL. Frontend dan backend berjalan di folder serta terminal terpisah.

## Struktur proyek

```text
frontend/   React, Vite, Tailwind CSS, Leaflet/OpenStreetMap
backend/    Express API, autentikasi JWT, MySQL
  sql/      Skema database
  src/      API dan data demo
```

## Menjalankan aplikasi

Persyaratan: Node.js 18+, MySQL 8+, dan dua terminal.

1. Buat database beserta tabel dengan menjalankan `backend/sql/schema.sql` pada MySQL. Skrip tersebut membuat database `kosmap`.
2. Salin `backend/.env.example` menjadi `backend/.env`, kemudian isi kredensial MySQL dan ganti `JWT_SECRET` dengan nilai acak yang kuat.
3. Terminal pertama — API:

   ```bash
   cd backend
   npm install
   npm run seed
   npm run dev
   ```

   API tersedia di `http://localhost:4000`; pemeriksaan status di `http://localhost:4000/api/health`.

4. Terminal kedua — web:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Buka URL yang ditampilkan Vite, biasanya `http://localhost:5173`. Jika API berjalan di host lain, atur `VITE_API_URL` di `frontend/.env` (contoh: `VITE_API_URL=http://localhost:4000/api`).

## Akun demo

Seed membuat akun demo dengan kata sandi `kosmap123`:

| Peran | Email |
| --- | --- |
| Mahasiswa/penyewa | `mahasiswa@kosmap.test` |
| Pemilik kos | `pemilik@kosmap.test` |
| Admin | `admin@kosmap.test` |

## Fitur

- Jelajahi kos dengan pencarian, filter harga/fasilitas, kartu foto, jarak, fasilitas, dan peta OpenStreetMap dengan penanda berbentuk hati.
- Pilih kos terlebih dahulu untuk melihat kamar yang tersedia, kemudian lakukan booking. Booking dan check-in QR yang berhasil menyimpan baris baru di `riwayat_sewa` serta menandai kamar tidak tersedia dalam satu transaksi database.
- Riwayat penyewaan dibatasi menurut peran: mahasiswa hanya melihat riwayat miliknya, pemilik hanya riwayat kos yang dimilikinya, dan admin dapat melihat seluruh riwayat.
- Favorit, perbandingan kos, ulasan penyewa terverifikasi, dan pesan antara penyewa dengan pemilik.
- Dashboard untuk pemilik dan admin, data transaksi, serta POS dengan metode pembayaran tunai, transfer, dan QRIS.

Endpoint `POST /api/riwayat/scan` adalah endpoint check-in QR: kirim token Bearer pengguna yang masuk serta JSON `{ "kosId": 1, "kamarId": 1 }`. Integrasi kamera atau generator QR fisik dapat ditambahkan di atas alur API ini.

## Perintah tambahan

- Backend: `npm start` untuk menjalankan API tanpa nodemon; `npm run seed` untuk mengisi atau memperbarui akun demo, data kos, dan kamar.
- Frontend: `npm run build` untuk membuat build produksi; `npm run preview` untuk meninjau build tersebut.
