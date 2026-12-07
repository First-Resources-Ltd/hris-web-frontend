# Daftar kolom Tahap 2 (disetujui 01-12-2026)

Status: **disetujui, dan tabelnya sudah dibuat** hanya di database lokal `hris_local` dan `hris_test`. `hris_local` belum berisi data HRIS.

Tahap 2 mencakup data karyawan, transaksi dengan approval, pinjaman, master, dan pengaturan. Tahap 3 memasukkan **salinan** backup
Oktober ke tabel ini. Tabel hasil payroll, THR, pajak, dan pembayaran dibahas di Tahap 4-5. Cuti, absensi, dan dokumen lampiran
dibahas sebelum modulnya dihubungkan.

## Cara data HRIS disimpan

Backup final Oktober berisi 91 daftar yang ada isinya. Daftar itu dikelompokkan seperti ini:

| Data di HRIS | Tabel baru |
|---|---|
| Personal Data Center (654 karyawan, termasuk yang sudah resign) | `employees` |
| Keluarga (1.621), pendidikan (654), kartu identitas (1.279), kontak darurat, pengalaman kerja, dan data pribadi lain | `employee_details` |
| PTKP, KPP, template PPh, template gaji, BPJS Kesehatan, BPJS TK, dan riwayat lokasi | `employee_assignments` |
| Rekening bank (518) | `employee_bank_accounts` |
| New Employee, PCN, perubahan gaji/SK (589), termination (132), pelanggaran, award, Other Income & Deduction (123), pembayaran terjadwal (23), TP, dan transaksi lain dengan approval | `transactions` dan `transaction_lines` |
| Pinjaman (206) | `employee_loans` dan `employee_loan_changes` |
| Master dan pengaturan, misalnya kota, organization, job title, bank, dan policy | `master_records` |
| Nomor dokumen otomatis | `number_sequences` |

Daftar yang masih kosong dan modul yang belum dihubungkan dicatat di daftar impor Tahap 3, supaya tidak ada data yang terlewat tanpa alasan.

## Aturan untuk semua tabel

- Aturan Tahap 1 tetap berlaku: InnoDB, `utf8mb4`, waktu UTC, `version`, dan audit. **Kolom standar** = `version`, `created_at`,
  `created_by`, `updated_at`, `updated_by`. `created_by` dan `updated_by` adalah FK ke `users`.
- Uang = `DECIMAL(18,2)` dan persen = `DECIMAL(9,6)`. Uang **tidak** disimpan sebagai angka pecahan biasa (float).
- Tanggal tanpa jam = `DATE`. Periode payroll = `CHAR(7)`, misalnya `2026-11`.
- Nama master tidak disimpan ulang, jadi selalu diambil dari kodenya. Pengecualiannya adalah `snapshot`, yaitu salinan data saat
  transaksi di-Post.
- Kolom `data` (JSON) hanya untuk field tambahan. Daftar field yang diizinkan, tipenya, dan aturan wajibnya ditetapkan per jenis di
  server. Field yang tidak dikenal ditolak. Nilai uang di JSON ditulis sebagai teks desimal.
- `legacy_table` dan `legacy_id` menyimpan asal data dari 3100, dengan kombinasi unik. Impor yang diulang tidak membuat data ganda,
  dan setiap data bisa dicocokkan dengan sumbernya.
- `request_id` (unik) mencegah data tersimpan dua kali kalau tombol diklik dua kali atau koneksi terputus.
- Nomor identitas, NPWP, rekening, dan nomor anggota BPJS **dienkripsi**. `*_hash` = hash berkunci dari nomor yang formatnya sudah
  disamakan, untuk mencari data dan mengecek nomor ganda. `*_last4` dipakai untuk tampilan ringkas.

## 1. `employees` (karyawan)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_no | VARCHAR(30), unik | Ya | NIK karyawan |
| previous_employee_no | VARCHAR(30), indeks | Tidak | NIK lama untuk Rehire |
| full_name | VARCHAR(255), indeks | Ya | |
| employment_status | ENUM('Active','Inactive'), indeks | Ya | Nilai lain dari 3100 dipetakan dan dilaporkan sebelum impor |
| company_code | VARCHAR(20), indeks | Ya | |
| department_code | VARCHAR(30), indeks | Ya | |
| job_title_code, job_level_code | VARCHAR(30), indeks | Ya | |
| employee_type_code | VARCHAR(20), indeks | Ya | |
| grade_code | VARCHAR(20) | Tidak | Golongan |
| physical_location_code, payroll_location_code | VARCHAR(20), indeks | Ya | |
| cost_center_code, homebase_code | VARCHAR(50) | Tidak | |
| point_of_hire_code | VARCHAR(50) | Tidak | Kode provinsi atau kota |
| manager_employee_id | BIGINT, FK `employees` | Tidak | Atasan |
| join_date | DATE, indeks | Ya | |
| start_date | DATE | Tidak | `tanggal_awal` di 3100 |
| contract_start, contract_end | DATE | Tidak | |
| resign_date | DATE, indeks | Tidak | |
| termination_code | VARCHAR(20) | Tidak | |
| gender | ENUM('Male','Female') | Tidak | |
| birth_date | DATE | Tidak | |
| birth_place | VARCHAR(255) | Tidak | Nama kota, karena data 3100 menyimpan nama |
| marital_status_code, religion_code, ethnicity_code, nationality_code | VARCHAR(20) | Tidak | |
| blood_type | VARCHAR(5) | Tidak | |
| is_foreign_worker | BOOLEAN | Ya | |
| work_email, personal_email | VARCHAR(255) | Tidak | |
| phone_1, phone_2, home_phone | VARCHAR(30) | Tidak | |
| id_card_address, domicile_address | TEXT | Tidak | |
| postal_code | VARCHAR(10) | Tidak | |
| tax_number_encrypted, tax_number_hash, tax_number_last4 | TEXT, CHAR(64) dengan indeks, VARCHAR(4) | Tidak | NPWP |
| base_salary | DECIMAL(18,2) | Tidak | Gaji pokok aktif untuk tampilan. Payroll memakai transaksi gaji sesuai tanggal efektifnya |
| data | JSON | Tidak | Field tambahan yang terdaftar |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

Karyawan tidak dihapus. Nilai wajib yang kosong di 3100 **dilaporkan sebelum impor**, tidak diisi otomatis.

## 2. `employee_details` (data pendukung karyawan)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_id | BIGINT, FK `employees`, indeks | Ya | |
| section | VARCHAR(50), indeks | Ya | Misalnya family, education, id_card, emergency, atau job_experience |
| sequence | SMALLINT UNSIGNED | Ya | Urutan; unik bersama employee_id dan section |
| name | VARCHAR(255) | Tidak | Misalnya nama anggota keluarga, institusi, atau perusahaan |
| type_code | VARCHAR(50) | Tidak | Misalnya jenis kartu, hubungan keluarga, atau jenjang |
| date_from, date_to | DATE | Tidak | |
| number_encrypted, number_hash, number_last4 | TEXT, CHAR(64) dengan indeks, VARCHAR(4) | Tidak | Nomor KTP, paspor, atau kartu lain |
| is_active | BOOLEAN | Ya | Data yang dihapus di layar menjadi tidak aktif, sehingga riwayatnya tetap ada |
| data | JSON | Tidak | |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

## 3. `employee_assignments` (data dengan tanggal berlaku)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_id | BIGINT, FK `employees` | Ya | |
| type | ENUM('PTKP','KPP','PPH_TEMPLATE','SALARY_TEMPLATE','BPJS_HEALTH','BPJS_EMPLOYMENT','LOCATION') | Ya | |
| code | VARCHAR(50) | Tidak | PTKP, KPP, template, atau lokasi |
| registration_code | VARCHAR(50) | Tidak | Kode NPP atau badan usaha BPJS |
| member_no_encrypted, member_no_hash, member_no_last4 | TEXT, CHAR(64) dengan indeks, VARCHAR(4) | Tidak | Nomor anggota BPJS |
| is_member | BOOLEAN | Tidak | Khusus BPJS |
| reason_code | VARCHAR(50) | Tidak | Alasan tidak terdaftar BPJS |
| effective_from | DATE | Ya | Untuk BPJS, ini tanggal kepesertaan dan boleh berbeda dari tanggal bergabung |
| effective_to | DATE | Tidak | |
| source_transaction_id | BIGINT, FK `transactions` | Tidak | Transaksi yang membuat data ini |
| is_active | BOOLEAN | Ya | |
| data | JSON | Tidak | Termasuk tahun pajak dan sumber data |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

Indeks: employee_id + type + effective_from. Server menolak periode aktif yang tumpang tindih untuk karyawan dan jenis yang sama.

## 4. `employee_bank_accounts` (rekening bank)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| employee_id | BIGINT, FK `employees`, indeks | Ya | |
| bank_code | VARCHAR(50), indeks | Tidak | Boleh kosong untuk CASH |
| account_encrypted, account_hash, account_last4 | TEXT, CHAR(64) dengan indeks, VARCHAR(4) | Tidak | Wajib untuk TAB |
| account_holder | VARCHAR(255) | Tidak | Wajib untuk TAB |
| account_type | ENUM('TAB','CASH') | Ya | |
| effective_from | DATE | Ya | |
| effective_to | DATE | Tidak | |
| is_active | BOOLEAN | Ya | |
| source_transaction_id | BIGINT, FK `transactions` | Tidak | |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

## 5. `transactions` (transaksi dengan approval)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| type | VARCHAR(100), indeks | Ya | Menu transaksi, misalnya `/new_employee` |
| number | VARCHAR(100) | Tidak | Unik bersama type. Dibuat otomatis kalau modulnya memakai nomor |
| employee_id | BIGINT, FK `employees`, indeks | Tidak | Kosong untuk New Employee yang belum di-Post |
| subject_name | VARCHAR(255) | Tidak | Nama calon karyawan; tidak dipakai untuk menentukan hak akses |
| company_code, location_code, department_code, job_level_code | VARCHAR(30), indeks | Tidak | Untuk cakupan data dan approval saat transaksi dibuat. Nilainya ditentukan server |
| transaction_date | DATE, indeks | Ya | |
| effective_date | DATE, indeks | Tidak | |
| effective_to | DATE | Tidak | |
| period | CHAR(7), indeks | Tidak | Periode payroll, kalau berlaku |
| reason_code | VARCHAR(50) | Tidak | Misalnya jenis PCN, termination, atau peringatan |
| description | TEXT | Tidak | |
| status | ENUM('Open','Approved','Posted','Canceled'), indeks | Ya | Hanya bisa diubah melalui proses yang diizinkan di server |
| approved_at, approved_by | DATETIME(3), FK `users` | Tidak | |
| posted_at, posted_by | DATETIME(3), FK `users` | Tidak | |
| canceled_at, canceled_by | DATETIME(3), FK `users` | Tidak | |
| cancel_reason | TEXT | Tidak | |
| is_historical | BOOLEAN | Ya | Transaksi lama dari impor; tidak mengubah data karyawan lagi |
| data | JSON | Ya | Field tambahan. Nomor identitas dan rekening di dalamnya dienkripsi |
| snapshot | JSON | Tidak | Data penting saat Post, termasuk nama master; nomor sensitif tetap dienkripsi |
| undo_data | JSON | Tidak | Data sebelum Post, untuk Unpost yang aman; nomor sensitif tetap dienkripsi |
| request_id | CHAR(36), unik | Tidak | |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

- **Approval:** langkah Post langsung atau Approve lalu Post mengikuti Policy setiap modul.
- **Post dan Unpost:** semua perubahannya berhasil semua atau dibatalkan semua. Unpost ditolak kalau sudah ada data berikutnya yang
  memakai hasilnya, atau payroll periodenya sudah di-Post.
- **Riwayat:** alasan Unapprove dan Unpost dicatat di audit. Setelah data di-Unpost, transaksi kembali ke Approved, sama seperti di 3100.

## 6. `transaction_lines` (rincian nilai transaksi)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| transaction_id | BIGINT, FK `transactions` | Ya | |
| line_no | SMALLINT UNSIGNED | Ya | Unik bersama transaction_id |
| item_code | VARCHAR(50), indeks | Tidak | Item gaji, pendapatan, atau potongan |
| previous_amount, amount | DECIMAL(18,2) | Tidak | |
| rate | DECIMAL(9,6) | Tidak | Misalnya persen TP |
| quantity | DECIMAL(18,6) | Tidak | Misalnya interval pembayaran |
| effective_from, effective_to | DATE | Tidak | |
| description | VARCHAR(500) | Tidak | |
| data | JSON | Tidak | Misalnya tabel TP atau nilai bukan angka |

Rincian hanya bisa diubah saat transaksi masih Open. Versinya mengikuti versi transaksi.

## 7. `employee_loans` (pinjaman)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| transaction_id | BIGINT, FK `transactions`, unik | Ya | Nomor, status, dan approval pinjaman |
| employee_id | BIGINT, FK `employees`, indeks | Ya | Satu karyawan boleh punya beberapa pinjaman |
| loan_type_code | VARCHAR(50), indeks | Ya | |
| handover_date | DATE | Tidak | |
| first_installment_period | CHAR(7), indeks | Ya | Dihitung dari `effective_date` |
| principal_amount | DECIMAL(18,2) | Ya | |
| original_tenor, tenor | SMALLINT UNSIGNED | Ya | |
| installment_amount | DECIMAL(18,2) | Ya | |
| eliminated_at | DATE | Tidak | |
| eliminated_amount | DECIMAL(18,2) | Tidak | |
| elimination_type | VARCHAR(50) | Tidak | |
| elimination_reason | TEXT | Tidak | |
| Kolom standar | | | |

## 8. `employee_loan_changes` (mutasi pinjaman)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| loan_id | BIGINT, FK `employee_loans`, indeks | Ya | |
| type | ENUM('Installment','Payment','Elimination','Adjustment','Reversal') | Ya | |
| period | CHAR(7), indeks | Tidak | |
| change_date | DATE | Ya | |
| amount | DECIMAL(18,2) | Ya | Nilai positif mengurangi saldo, nilai negatif menambah saldo |
| source_type, source_id | VARCHAR(50), VARCHAR(100) | Tidak | Asal mutasi, misalnya payroll; unik bersama loan_id dan type |
| reversal_of_id | BIGINT, FK `employee_loan_changes`, unik | Tidak | Satu mutasi hanya bisa dibatalkan satu kali |
| description | VARCHAR(500) | Tidak | |
| created_at, created_by | DATETIME(3), FK `users` | created_at wajib | |

Saldo = pokok pinjaman dikurangi semua mutasi. Mutasi **hanya ditambah**; pembatalan dicatat sebagai mutasi baru (Reversal).

## 9. `master_records` (master dan pengaturan)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| collection | VARCHAR(100) | Ya | Nama daftar, misalnya `/kota` |
| record_key | VARCHAR(191) | Ya | Kode atau kunci data; unik bersama collection |
| name | VARCHAR(255), indeks | Tidak | |
| parent_key | VARCHAR(191), indeks | Tidak | Misalnya parent organization atau provinsi dari kota |
| effective_from, effective_to | DATE, indeks | Tidak | Untuk master yang punya tanggal berlaku |
| status | ENUM('Active','Inactive'), indeks | Ya | |
| data | JSON | Ya | |
| legacy_table, legacy_id | VARCHAR(100), VARCHAR(100) | Tidak | |
| Kolom standar | | | |

Daftar `collection` yang diizinkan dan bentuk datanya ditetapkan di server. Kode yang sudah dipakai tidak bisa diubah atau dihapus;
datanya hanya bisa dinonaktifkan. Kalau beberapa tanggal berlaku memakai kode yang sama, tanggalnya menjadi bagian dari `record_key`.
Password dan rahasia tidak disimpan di tabel ini.

## 10. `number_sequences` (nomor otomatis)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| sequence_key | VARCHAR(100) | Ya | Misalnya jenis transaksi dan perusahaan |
| reset_key | VARCHAR(20) | Ya | Misalnya `2026` atau `2026-11`. Kunci utama: sequence_key + reset_key |
| last_number | BIGINT UNSIGNED | Ya | Dikunci saat nomor baru dibuat, supaya tidak ada nomor ganda |
| updated_at | DATETIME(3) | Ya | |

Nomor yang batal dipakai boleh terlewat, tetapi tidak dipakai ulang.

## Hak akses database

| Tabel | Hak akun aplikasi |
|---|---|
| `employee_loan_changes` | Baca dan tambah |
| `transaction_lines` | Baca, tambah, ubah, dan hapus; server hanya mengizinkan perubahan saat transaksi masih Open |
| Tabel lainnya | Baca, tambah, dan ubah; tidak bisa menghapus |

Cakupan data diperiksa **di server** untuk semua akses: daftar, detail, pencarian, export, perubahan, dan approval. Untuk transaksi
karyawan, organisasi karyawan saat ini dan organisasi di transaksi **keduanya** harus termasuk cakupan akses pengguna. Untuk calon
karyawan, yang diperiksa adalah organisasi di transaksi.

## Yang sudah disetujui

1. Nama dan kolom kesepuluh tabel di atas.
2. Enkripsi nomor identitas, NPWP, rekening, dan nomor BPJS. **Usulan: ya.** Kunci enkripsi dan kunci hash wajib dibackup di tempat
   terpisah dari database. Tanpa kunci enkripsi, nomor tersebut tidak bisa dibuka lagi.
3. Nilai kosong atau tidak valid dari 3100 **dilaporkan sebelum impor** dan tidak diisi otomatis.
