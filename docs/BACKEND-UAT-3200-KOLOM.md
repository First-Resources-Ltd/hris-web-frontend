# UAT di port 3200 (disetujui pemilik pada 01-12-2026, sudah dibuat)

Permintaan pemilik (01-12-2026): UAT langsung di 3200, dengan data Oktober dan master terbaru. Pemilik akan meng-upload ulang
semua transaksi November dan memproses payroll November.

## Kenapa perlu mode sementara

Payroll, THR, pajak, pembayaran, laporan, New Employee, cuti, dan absensi belum ada di server. Semua itu tidak bisa dibuat dan
dicocokkan dengan aman dalam satu malam.

## Mode UAT sementara

- Layar dan rumus sama dengan 3100. **Perhitungan masih berjalan di browser**, belum di server.
- Data disimpan di database lokal (MariaDB), bukan di browser. Login, pengecekan hak akses, dan catatan audit dilakukan server.
- Seluruh isi data dienkripsi di database, termasuk semua nominal gaji, dengan kunci gaji yang sudah ada.
- Hanya grup Administrator yang bisa masuk, karena browser menerima data semua karyawan.
- Kalau dua browser menyimpan data yang sama, simpan yang kedua ditolak dan tidak ada data yang tertimpa.
- Aturan transaksi di server (PCN, SK, termination, dan lainnya) **tidak dipakai** di mode ini. Hasil UAT ini belum membuktikan
  aturan atau mesin payroll di server.
- Mode ini hanya untuk UAT di laptop, bukan untuk produksi. Setelah modul server selesai, data ini harus dimigrasikan dan dicek lagi.

## Satu tabel baru: `uat_records`

| Kolom | Tipe | Isi |
|---|---|---|
| `id` | bigint, primary key | Nomor baris |
| `collection` | varchar(120) | Nama daftar data, misalnya daftar karyawan |
| `part` | varchar(40), default kosong | Bagian data, misalnya bulan payroll |
| `payload_encrypted` | longtext | Seluruh isi data, terenkripsi |
| `version` | int unsigned | Versi data, untuk menolak perubahan yang bertabrakan |
| `created_at`, `updated_at` | datetime(6) | Waktu dibuat dan diubah |
| `created_by`, `updated_by` | bigint, boleh kosong | Pengguna |

`collection` + `part` harus unik. Tabel lain tidak berubah.

## Data awal

- Data karyawan, transaksi, dan payroll diambil dari backup final Oktober 2026 (529/529), tanpa transaksi November.
- Master dan setting diambil dari backup 3100 terbaru.
- Kedua file backup hanya dibaca. Data di 3100 tidak berubah.
- Hasil pengecekan: 295 data dibaca ulang dan isinya sama persis. Semua kode yang dicek ada di master. Hitung ulang Oktober sama untuk
  531 dari 531 karyawan. Hasil perhitungan Oktober (531 karyawan) dan November sebelum upload (522 karyawan) sama persis dengan 3100.
- Total PPh 21 Oktober adalah Rp2.718.094.594 untuk 531 karyawan. Tanpa dua Advisor di J37 dan J38 (Rp38.700.000), totalnya sama dengan
  acuan 529 karyawan, yaitu Rp2.679.394.594. Kedua karyawan ini ditemukan dari selisih pajaknya dan belum dikonfirmasi pemilik.
- Cara memakainya ada di `PANDUAN-UAT-3200.md`.
- Sebelum produksi, ganti kode di dalam halaman yang sekarang diizinkan lewat `script-src-attr 'unsafe-inline'` di `serve-hris.mjs`.
