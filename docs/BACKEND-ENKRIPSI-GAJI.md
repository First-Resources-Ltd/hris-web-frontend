# Enkripsi nominal gaji (disetujui 01-12-2026, sudah dipasang)

Status (01-12-2026): **selesai di backend lokal**, dan semua 76 tes HRIS lolos. Pemilik belum menyimpan salinan kuncinya. Saat kolom
diubah, database `hris_local` belum berisi data HRIS, jadi tidak ada
nominal lama yang perlu dikonversi. Enkripsi dipasang **sebelum** data November diimpor.

## Cara kerja

- Semua nominal gaji per karyawan disimpan sebagai teks terenkripsi (AES-256-GCM), dengan kunci khusus `HRIS_SALARY_KEY`.
  Kunci ini terpisah dari kunci nomor identitas dan rekening.
- Panjang teks sebelum dienkripsi disamakan, jadi besar kecilnya nominal tidak terlihat. Nominal yang sama juga menghasilkan teks yang berbeda.
- Setiap nilai diikat ke karyawan dan kolomnya. Nilai yang dipindah ke karyawan atau kolom lain, atau diubah, akan ditolak. Ikatan ini
  tidak mencegah nilai lama dikembalikan ke karyawan dan kolom yang sama.
- Nominal disimpan persis seperti aslinya. Misalnya, 7 cicilan pinjaman di data Oktober punya lebih dari 2 desimal, dan kolom DECIMAL(18,2)
  sekarang akan membulatkannya.
- Nominal dihitung sebagai desimal yang tepat di Laravel. Gaji pokok, serta nominal di audit, hanya dikirim ke pengguna yang punya
  akses menu Current Salary. Nominal transaksi dikirim ke pengguna yang punya akses menu transaksi itu, dalam cakupan karyawannya.
- Kalau kuncinya hilang atau salah, proses berhenti dengan pesan error. Nilainya tidak pernah dianggap 0.

## Kolom yang diubah

| Tabel | Kolom | Sekarang | Menjadi |
|---|---|---|---|
| `employees` | `base_salary` | DECIMAL(18,2) | `base_salary_encrypted` TEXT |
| `transaction_lines` | `amount`, `previous_amount` | DECIMAL(18,2) | `amount_encrypted`, `previous_amount_encrypted` TEXT |
| `transaction_lines` | `rate` (persentase kenaikan) | DECIMAL(9,6) | `rate_encrypted` TEXT |
| `employee_loans` | `principal_amount`, `installment_amount`, `eliminated_amount` | DECIMAL(18,2) | nama yang sama + `_encrypted`, TEXT |
| `employee_loan_changes` | `amount` | DECIMAL(18,2) | `amount_encrypted` TEXT |

Kolom wajib atau boleh kosong tetap seperti sekarang. Tidak ada tabel baru dan tidak ada kolom lain yang berubah.

## Nominal di kolom JSON

Kolomnya tidak berubah. Nominal di dalamnya juga dienkripsi, supaya tidak ada salinan yang masih terbaca.

| Tempat | Isi yang dienkripsi |
|---|---|
| `transactions.data` | Nominal Other Income & Deduction, Salary by Schedule, pinjaman, dan nanti semua komponen SK dan New Employee |
| `transactions.snapshot`, `transactions.undo_data` | Nominal saat Post dan nominal untuk Unpost |
| `master_records.data` | Nominal Salary by Criteria (`amounts`) |
| `audit_logs.before_value`, `after_value` | Nominal gaji sebelum dan sesudah perubahan |
| `employees.data`, `employee_assignments.data`, `transaction_lines.data` | Nominal gaji, kalau ada |

Deskripsi, catatan, alasan, dan nama file tidak dienkripsi. **Jangan menulis nominal gaji di kolom teks bebas.**

## Tidak dienkripsi

- Aturan umum, misalnya UMR, PTKP, tarif pajak, TER, dan batas BPJS. Nilainya bukan gaji karyawan.
- Kode komponen, periode, tanggal, tenor, status, dan jumlah interval. Data ini tetap dibutuhkan untuk pencarian.
- Golongan dan level jabatan. Data ini tidak berisi nominal, tetapi bisa memberi gambaran gaji.

Tabel hasil payroll, THR, pajak, dan pembayaran di Tahap 4-5 memakai aturan yang sama sejak awal: gaji per komponen, total, THP, BPJS,
pajak, dan nominal transfer. Kolomnya tetap diajukan lebih dulu.

## Kunci dekripsi

1. Program membuat kunci acak 32 byte. Kuncinya tidak tampil di layar, chat, log, atau git.
2. Server lokal menyimpan kunci di `hris-backend/.env.hrislocal`. File ini tidak masuk git. HRIS membutuhkan kunci ini untuk menghitung gaji.
3. Pemilik menjalankan `Simpan Kunci Gaji.cmd` dan memilih tempat penyimpanannya, misalnya USB. Claude tidak membuka file itu.
4. Pemilik menyimpan minimal dua salinan di tempat aman yang berbeda, **terpisah dari backup database**. File kunci tidak dikirim
   lewat email atau chat.
5. Cara membuka data dengan kunci ini ditulis di panduan serah terima. Disediakan juga program dekripsi tanpa internet, yang hanya bisa
   dipakai oleh pemegang kunci.
6. Kunci bisa diganti lewat perintah khusus. Program mengenkripsi ulang nominal gaji di semua tempat, kecuali audit. Audit tidak boleh diubah,
   jadi kunci lama tetap disimpan untuk membukanya. Backup lama juga membutuhkan kunci yang dipakai saat backup itu dibuat.
7. Server utama memakai **kunci baru**, bukan kunci di laptop. Saat pindah, data dienkripsi ulang dengan kunci itu.

**Kalau semua salinan kunci hilang, nominal gaji tidak bisa dibuka lagi.**

## Batas perlindungan

- Enkripsi melindungi nominal kalau seseorang hanya mendapatkan database atau backup-nya.
- Enkripsi tidak melindungi dari orang yang menguasai server aplikasi beserta kuncinya, atau dari pengguna yang memang punya hak melihat gaji.
- Laporan dan file bank yang diunduh tetap berisi nominal yang bisa dibaca.
- Backup JSON dan data browser di port 3100 **tidak** terenkripsi oleh perubahan ini.
- Database tidak bisa menjumlahkan atau mengurutkan nominal terenkripsi. Laravel yang melakukannya, jadi prosesnya sedikit lebih lama.
  Kecepatannya diuji dengan data semua karyawan di Tahap 4.

## Cara membuka data

Jalankan perintah ini di folder `hris-backend`, dengan database HRIS menyala dan `APP_ENV` yang sesuai. Kunci dan nominal tidak tampil di layar.

| Perintah | Fungsi |
|---|---|
| `php artisan hris:salary-keys` | Memastikan semua nominal bisa dibuka |
| `php artisan hris:salary-keys --key-file=FILE` | Memastikan file kunci milik pemilik bisa membuka semua nominal |
| `php artisan hris:salary-keys --key-file=FILE --export=HASIL.csv` | Menyimpan nominal yang sudah dibuka ke file CSV baru. **File itu tidak terenkripsi. Hapus setelah dipakai** |
| `php artisan hris:salary-keys --reseal` | Mengganti kunci. Isi dulu `HRIS_SALARY_KEY` dengan kunci baru dan pindahkan kunci lama ke `HRIS_SALARY_OLD_KEYS`. Pengguna tidak boleh memakai HRIS selama proses ini |

Format: `s1:<ID kunci>:<base64>`. Isi base64 adalah nonce 12 byte, tag 16 byte, lalu teks terenkripsi. Data pengikatnya (AAD) adalah
`hris-salary|` + tujuan, misalnya `employees.base_salary|<id karyawan>`. Teks aslinya diikuti byte `80`, lalu byte `00` sampai kelipatan 64.
Daftar lengkap tujuan ada di `SalaryStore.php` dan `SalaryVault.php`.

## Syarat lulus

1. Nominal contoh tidak bisa ditemukan sebagai teks biasa di semua tabel dan di file backup database.
2. Nominal hasil dekripsi sama persis dengan aslinya, termasuk desimal, 0, kosong, dan nominal terbesar.
3. Kunci yang salah, nilai yang diubah, dan nilai yang dipindah ke karyawan lain ditolak.
4. Pengguna tanpa akses Current Salary tidak menerima gaji pokok atau nominal di audit. Pengguna tanpa akses menu transaksi tidak bisa
   membuka transaksi itu.
5. Penggantian kunci berhasil seluruhnya atau tidak mengubah apa pun.
6. Post dan Unpost, dan nanti payroll Oktober 529/529, tetap memberi hasil yang sama.
