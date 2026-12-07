# Daftar kolom Tahap 1 (disetujui 01-12-2026)

Status: **disetujui dan sudah dibuat di database lokal** `hris_local`, tanpa perubahan kolom. Laravel juga membuat tabel teknis
`migrations`. `settings` berisi satu baris tambahan, `audit_head`, yang menyimpan hash audit terakhir. Di `is_admin_view`, 1 = All Group
dan 0 = Own Group. Cakupan Tahap 1 hanya login, hak akses, dan audit. Kolom
untuk data karyawan, transaksi, dan payroll diserahkan sebelum tahap masing-masing.

Database: **baru**, khusus HRIS, dan hanya di laptop sampai serah terima disetujui. Database lama tidak disentuh.

Aturan untuk semua tabel:
- MariaDB InnoDB, `utf8mb4`.
- `id` = `BIGINT UNSIGNED AUTO_INCREMENT`, kunci utama.
- Waktu disimpan dalam UTC sebagai `DATETIME(3)` dan ditampilkan dalam zona waktu aplikasi.
- Akun dan grup dinonaktifkan, tidak dihapus, supaya riwayat audit tetap lengkap.
- `version` naik 1 setiap kali data disimpan. Kalau versinya sudah berbeda, server menolak supaya data pengguna lain tidak tertimpa.

## 1. `access_groups` (grup akses)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| code | VARCHAR(50), unik | Ya | Kode grup |
| name | VARCHAR(255) | Ya | Nama grup |
| type | VARCHAR(50) | Ya | Jenis grup, misalnya Administrator |
| is_core | BOOLEAN | Ya | Grup bawaan; tidak bisa dinonaktifkan |
| member_rule | JSON | Tidak | Aturan anggota dan trustee, sama dengan 3100 |
| criteria | JSON | Tidak | Kriteria organisasi, level jabatan, dan lokasi |
| data_scope | JSON | Tidak | Cakupan data: lokasi, level jabatan, dan organisasi |
| status | ENUM('Active','Inactive') | Ya | |
| version | INT UNSIGNED | Ya | |
| created_at, created_by, updated_at, updated_by | DATETIME(3), BIGINT | created_at wajib | Diisi oleh server |

## 2. `access_group_companies` (perusahaan per grup)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| group_id | BIGINT, FK `access_groups` | Ya | |
| company_code | VARCHAR(20) | Ya | Kunci utama: group_id + company_code |

Arti grup tanpa baris perusahaan mengikuti 3100. Aturan ini diuji sebelum Tahap 1 lulus.

## 3. `access_group_menus` (menu dan tombol per grup)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| group_id | BIGINT, FK `access_groups` | Ya | |
| menu_route | VARCHAR(150) | Ya | Alamat menu, misalnya `/new_employee` |
| buttons | JSON | Ya | Tombol yang diizinkan, misalnya Add, Upload, dan Approve |
| | | | Kunci utama: group_id + menu_route |

Menu atau tombol yang tidak terdaftar **ditolak**, kecuali untuk Administrator.

## 4. `users` (akun)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| user_id | VARCHAR(50), unik | Ya | User ID untuk login; huruf besar dan kecil dianggap sama |
| name | VARCHAR(255) | Ya | |
| employee_no | VARCHAR(30), indeks | Tidak | NIK karyawan |
| email | VARCHAR(255) | Tidak | Untuk reset password, kalau email server sudah tersedia |
| group_id | BIGINT, FK `access_groups` | Ya | |
| is_admin_view | BOOLEAN | Ya | Sama dengan `adminView` di 3100 |
| initiator | JSON | Tidak | Pengaturan pembuat transaksi, sama dengan 3100 |
| extra_menus | JSON | Tidak | Pengecualian menu dan tombol untuk akun ini |
| extra_menu_release | JSON | Tidak | Sama dengan `exMenuRel` di 3100 |
| extra_data_scope | JSON | Tidak | Pengecualian cakupan data untuk akun ini |
| password_hash | VARCHAR(255) | Tidak | Hanya hash; kosong = belum bisa login |
| must_change_password | BOOLEAN | Ya | Wajib ganti password saat login berikutnya |
| password_changed_at | DATETIME(3) | Tidak | Untuk masa berlaku password |
| failed_attempts | SMALLINT UNSIGNED | Ya | Jumlah salah password berturut-turut |
| locked_until | DATETIME(3) | Tidak | Akhir masa akun dikunci sementara |
| last_login_at | DATETIME(3) | Tidak | |
| status | ENUM('Active','Inactive') | Ya | |
| version | INT UNSIGNED | Ya | |
| created_at, created_by, updated_at, updated_by | DATETIME(3), BIGINT | created_at wajib | Diisi oleh server |

Password dari 3100 **tidak dipindahkan**. Setiap akun mendapat password awal acak sekali pakai dan wajib menggantinya.

## 5. `user_sessions` (sesi login)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | CHAR(64) | Ya | Hash token sesi. Token aslinya hanya ada di cookie `HttpOnly` |
| user_id | BIGINT, FK `users`, indeks | Ya | |
| csrf_hash | CHAR(64) | Ya | Hash token untuk mencegah permintaan palsu dari situs lain |
| ip_address | VARCHAR(45) | Tidak | |
| user_agent | VARCHAR(255) | Tidak | |
| created_at, last_activity_at | DATETIME(3) | Ya | Batas waktu tanpa aktivitas mengikuti Security Policy (awal: 30 menit) |
| expires_at | DATETIME(3), indeks | Ya | Batas terakhir sesi, walaupun masih aktif |
| revoked_at | DATETIME(3) | Tidak | Diisi saat logout, reset password, atau akun dinonaktifkan |

## 6. `settings` (pengaturan)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| setting_key | VARCHAR(100) | Ya | Kunci utama; di Tahap 1 hanya `security`, ditambah `audit_head` untuk kebutuhan sistem |
| value | JSON | Ya | Panjang minimum, kerumitan, masa berlaku password, batas salah password, dan waktu sesi |
| version | INT UNSIGNED | Ya | |
| updated_at, updated_by | DATETIME(3), BIGINT | updated_at wajib | Diisi oleh server |

Rahasia seperti password database **tidak** disimpan di tabel ini, tetapi di konfigurasi server.

## 7. `audit_logs` (catatan aktivitas)

| Kolom | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | BIGINT | Ya | |
| occurred_at | DATETIME(3), indeks | Ya | |
| user_id | BIGINT, FK `users` | Tidak | Kosong kalau User ID tidak dikenal |
| user_code, user_name, group_name | VARCHAR(255) | Tidak | Data saat kejadian; tidak berubah walaupun akunnya diubah |
| action | VARCHAR(50), indeks | Ya | Login, Update, Approve, Post, dan lainnya |
| result | VARCHAR(20) | Ya | Success, Failed, atau Denied |
| route | VARCHAR(150) | Tidak | Menu |
| record | VARCHAR(255), indeks | Tidak | Nomor atau nama data |
| before_value, after_value | JSON | Tidak | Nilai sebelum dan sesudah; password dan token tidak pernah dicatat |
| detail | TEXT | Tidak | |
| ip_address, device | VARCHAR(45), VARCHAR(255) | Tidak | |
| previous_hash, row_hash | CHAR(64) | row_hash wajib | Setiap baris terhubung ke baris sebelumnya, supaya perubahan langsung di database bisa terdeteksi |

Akun database aplikasi hanya boleh **menambah dan membaca** tabel ini, tidak bisa mengubah atau menghapus isinya.

## Yang sudah disetujui

1. Nama dan kolom ketujuh tabel di atas.
2. Password dari 3100 tidak dipindahkan. Semua akun mulai dengan password sekali pakai.
3. Lama sesi maksimal walaupun masih aktif. Usulan: **12 jam**. Batas 30 menit tanpa aktivitas tetap bisa diatur.
4. Lama penyimpanan audit. Usulan: **tidak dihapus otomatis** sampai perusahaan menentukan aturannya.
