# Semua tabel yang tersisa (disetujui pemilik pada 02-12-2026)

Usulan ini mencakup semua modul yang belum punya tabel, supaya persetujuannya cukup satu kali. Tabelnya sudah dibuat di database tes, dan belum ada di database 3200.
Selama UAT, 3200 tidak diubah. Tabelnya dibuat dulu di database tes.

## Ringkasan: 10 tabel baru

| No. | Tabel | Dipakai untuk |
|---|---|---|
| 1 | `payroll_runs` | Proses gaji bulanan, THR/bonus, dan PPh21 Final |
| 2 | `payroll_results` | Hasil setiap karyawan |
| 3 | `payroll_result_lines` | Rincian setiap item gaji |
| 4 | `payroll_payments` | Transfer dan pembayaran, termasuk rekening yang dipakai |
| 5 | `statutory_payments` | Angka SIPP, e-Payment, e-Bupot, dan setoran per bulan |
| 6 | `leave_entries` | Jatah, pemakaian, dan penyesuaian cuti |
| 7 | `attendance_logs` | Data absensi dari mesin atau upload |
| 8 | `attendance_days` | Hasil absensi per karyawan per hari |
| 9 | `attachments` | Data file lampiran |
| 10 | `module_records` | Rekrutmen, pengembangan, medical, perjalanan dinas, dan menu lain yang belum ada datanya |

Pengajuan yang butuh approval tetap memakai `transactions`, dan TP Rate Annual memakai `master_records` dengan nominal terenkripsi.
Keduanya tidak butuh tabel baru. Laporan dibuat langsung dari tabel yang ada.

## Aturan

- Aturan Tahap 1 dan 2 tetap berlaku. **Kolom standar** = `version`, `created_at`, `created_by`, `updated_at`, `updated_by`.
- **Semua nominal gaji, pajak, dan pembayaran hanya disimpan terenkripsi** di kolom `*_encrypted`, dengan kunci gaji yang sudah ada.
  Perhitungannya memakai desimal, bukan float.
- Nomor rekening memakai kunci nomor yang sudah ada, sama seperti rekening karyawan.
- Hasil payroll yang sudah di-Post dikunci. Post, Unpost, Transfer, dan Payment dicek di server dan dicatat di audit.
- Data hasil tidak dihapus. Kalau di-Ungenerate, statusnya menjadi `Replaced`, jadi riwayatnya tetap ada.

## 1. `payroll_runs`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| type | ENUM('Salary','THR','Final Tax') | Ya | |
| code | VARCHAR(50), default kosong | Ya | Kode jenis THR; kosong untuk gaji |
| period | CHAR(7), indeks | Ya | Unik bersama type dan code |
| status | ENUM('Processed','Posted','Transferred','Paid') | Ya | |
| cutoff_date, transfer_date, payment_date | DATE | Tidak | |
| settings_encrypted | LONGTEXT | Tidak | Salinan aturan dan tarif yang dipakai saat dihitung |
| engine_version | VARCHAR(50) | Ya | Versi rumus, untuk menelusuri hasil |
| is_historical | BOOLEAN | Ya | Riwayat dari impor; tidak dihitung ulang |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | Asal data impor |
| Kolom standar | | | |

## 2. `payroll_results`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| run_id | BIGINT, FK `payroll_runs` | Ya | |
| employee_id | BIGINT, FK `employees`, indeks | Ya | |
| revision | INT UNSIGNED | Ya | Unik bersama run_id dan employee_id |
| status | ENUM('Processed','Posted','Replaced'), indeks | Ya | |
| company_code, physical_location_code, payroll_location_code, department_code, job_title_code, job_level_code, employee_type_code, cost_center_code | VARCHAR(50); company_code, department_code, dan payroll_location_code diindeks | Tidak | Data kerja pada akhir bulan itu |
| join_date, resign_date | DATE | Tidak | Data pada bulan itu |
| tax_status_code, tax_category | VARCHAR(50), VARCHAR(10) | Tidak | PTKP dan kategori TER |
| source_transaction_id | BIGINT, FK `transactions` | Tidak | Termination untuk PPh21 Final |
| totals_encrypted | LONGTEXT | Ya | Semua total: bruto, potongan, BPJS, dasar pajak, PPh 21, THP, prorata, gross-up, dan PPh final |
| posted_at, posted_by | DATETIME(3), FK `users` | Tidak | |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

## 3. `payroll_result_lines`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| result_id | BIGINT, FK `payroll_results` | Ya | |
| line_no | SMALLINT UNSIGNED | Ya | Unik bersama result_id |
| item_code | VARCHAR(50), indeks | Ya | |
| kind | ENUM('Income','Deduction','Employer','Tax','Information') | Ya | |
| amount_encrypted | TEXT | Ya | |
| source_type, source_id | VARCHAR(50), VARCHAR(100) | Tidak | Asal nilai, misalnya SK, pinjaman, atau Other Income |

Data di tabel ini hanya bisa ditambah.

## 4. `payroll_payments`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| run_id, result_id | BIGINT, FK `payroll_runs` dan `payroll_results` | Ya | |
| sequence | INT UNSIGNED | Ya | Unik bersama result_id; bertambah kalau transfer dibatalkan lalu dibuat lagi |
| method | ENUM('Transfer','Cash','No account') | Ya | |
| bank_code, account_holder | VARCHAR(50), VARCHAR(255) | Tidak | |
| account_encrypted, account_hash, account_last4 | TEXT, CHAR(64) dengan indeks, VARCHAR(4) | Tidak | Salinan rekening saat transfer disiapkan |
| amount_encrypted | TEXT | Ya | |
| status | ENUM('Prepared','Paid','Canceled'), indeks | Ya | |
| payment_date | DATE | Tidak | |
| Kolom standar | | | |

## 5. `statutory_payments`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| type | VARCHAR(50) | Ya | Misalnya BPJS_TK, BPJS_KES, PPH21, atau EBUPOT |
| period | CHAR(7), indeks | Ya | |
| registration_code | VARCHAR(50), default kosong | Ya | NPP, badan usaha BPJS, atau NPWP perusahaan. Unik bersama type, period, employee_id, dan sequence |
| employee_id | BIGINT, FK `employees` | Tidak | Hanya untuk bukti potong per karyawan. Server juga mencegah data ganda kalau kolom ini kosong |
| sequence | INT UNSIGNED | Ya | |
| reference_number | VARCHAR(100) | Tidak | Nomor bukti, billing, atau NTPN |
| payment_date | DATE | Tidak | |
| amounts_encrypted | LONGTEXT | Ya | Nilai SIPP, e-Payment, atau setoran |
| data | JSON | Tidak | Field tambahan yang terdaftar, tanpa nominal |
| Kolom standar | | | |

## 6. `leave_entries`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_id | BIGINT, FK `employees` | Ya | |
| leave_type_code | VARCHAR(50) | Ya | |
| entitlement_year | SMALLINT UNSIGNED | Ya | Diindeks bersama employee_id dan leave_type_code |
| kind | ENUM('Opening','Entitlement','Carry','Taken','Adjustment','Expired','Reversal') | Ya | |
| days | DECIMAL(6,2) | Ya | Plus menambah saldo, minus mengurangi saldo |
| date_from, date_to, expires_on | DATE | Tidak | |
| source_transaction_id | BIGINT, FK `transactions` | Tidak | |
| reversal_of_id | BIGINT, FK `leave_entries`, unik | Tidak | Satu data hanya bisa dibatalkan satu kali |
| description | VARCHAR(500) | Tidak | |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| created_at, created_by | DATETIME(3), FK `users` | created_at wajib | |

Saldo = jumlah `days`. Data hanya bisa ditambah; pembatalan dicatat sebagai Reversal.

## 7. `attendance_logs`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_id | BIGINT, FK `employees` | Ya | |
| tapped_at | DATETIME | Ya | Waktu setempat di lokasi kerja. Unik bersama employee_id dan source |
| source | VARCHAR(50) | Ya | Mesin, upload, atau koreksi |
| location_code, device_code | VARCHAR(50) | Tidak | |
| created_at, created_by | DATETIME(3), FK `users` | created_at wajib | |

Data di tabel ini hanya bisa ditambah. Koreksi dicatat sebagai transaksi.

## 8. `attendance_days`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_id | BIGINT, FK `employees` | Ya | |
| work_date | DATE, indeks | Ya | Unik bersama employee_id |
| shift_code, status_code | VARCHAR(50) | Tidak | Misalnya hadir, cuti, izin, atau alpa |
| time_in, time_out | DATETIME | Tidak | Waktu setempat |
| late_minutes, early_minutes, work_minutes, overtime_minutes | INT | Tidak | |
| source_transaction_id | BIGINT, FK `transactions` | Tidak | Cuti, lembur, atau koreksi |
| is_locked | BOOLEAN | Ya | Terkunci setelah payroll yang memakainya di-Post |
| data | JSON | Tidak | Field tambahan yang terdaftar |
| Kolom standar | | | |

## 9. `attachments`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| owner_type, owner_id | VARCHAR(50), BIGINT; diindeks bersama | Ya | Data yang memiliki lampiran. Hak aksesnya mengikuti data itu |
| employee_id | BIGINT, FK `employees` | Tidak | Untuk cakupan data |
| category | VARCHAR(50) | Tidak | |
| file_name_encrypted | TEXT | Ya | |
| mime_type | VARCHAR(100) | Ya | Hanya jenis file yang diizinkan |
| size | INT UNSIGNED | Ya | Dalam byte |
| storage_key | CHAR(36), unik | Ya | Nama acak. Isi file disimpan terenkripsi di luar folder web |
| content_hash | CHAR(64) | Ya | Untuk mengecek apakah isi file rusak atau berubah; hash memakai kunci |
| is_active | BOOLEAN | Ya | |
| Kolom standar | | | |

## 10. `module_records`

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| collection | VARCHAR(100) | Ya | Daftar yang diizinkan server, misalnya lowongan, kandidat, pelatihan, atau medical |
| record_key | VARCHAR(191) | Ya | Unik bersama collection |
| parent_id | BIGINT, FK `module_records` | Tidak | Misalnya kandidat dari satu lowongan |
| employee_id | BIGINT, FK `employees`, indeks | Tidak | |
| company_code, location_code, department_code, job_level_code | VARCHAR(50); company_code dan department_code diindeks | Tidak | Untuk cakupan data |
| record_date | DATE, indeks | Tidak | |
| status | VARCHAR(50), indeks | Ya | Perubahannya mengikuti langkah yang ditetapkan di server |
| data | JSON | Ya | Field yang terdaftar, tanpa nominal, data kesehatan, atau nomor identitas |
| private_encrypted | LONGTEXT | Tidak | Nominal, data kesehatan, dan data pribadi kandidat |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

## Hak akun database

| Tabel | Hak akun aplikasi |
|---|---|
| `payroll_result_lines`, `leave_entries`, `attendance_logs` | Baca dan tambah |
| Tabel lainnya | Baca, tambah, dan ubah; tidak bisa menghapus |

## Urutan pengerjaan

| Urutan | Pekerjaan | Syarat selesai |
|---|---|---|
| 1 | Impor ke database tes dan mesin payroll | Oktober sama per item untuk 531 karyawan, termasuk 529 karyawan acuan; November dicocokkan setelah hasilnya final |
| 2 | THR, pajak, PPh21 Final, Post, Transfer, dan Payment | Hasilnya sama dengan 3100 |
| 3 | File bank, e-Bupot, BPJS, dan laporan | Isi file dan laporan sama dengan 3100 |
| 4 | Cuti, absensi, dan lampiran | Hak akses, data ganda, dan pembatalan sudah dites |
| 5 | Rekrutmen, pengembangan, medical, dan perjalanan dinas | Alur setiap menu dicek bersama pemilik, karena datanya masih kosong |
| 6 | Semua layar 3200 memakai server, lalu diuji paralel dan diuji keamanannya | Semua selisih sudah dijelaskan dan disetujui |

## Yang sudah disetujui

1. Nama dan kolom 10 tabel di atas.
2. Semua nominal disimpan terenkripsi.
3. Hasil payroll, cuti, dan absensi tidak dihapus. Perubahannya disimpan sebagai riwayat.
4. Data Oktober boleh diimpor **terenkripsi ke database tes di laptop ini** untuk mencocokkan mesin payroll, lalu dihapus setelah selesai.
