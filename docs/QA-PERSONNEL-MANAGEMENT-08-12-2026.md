# QA Modul Personnel Management — Temuan & Perbaikan (08-12-2026)

Pengujian penuh modul **Personnel Management** di lingkungan lokal (UI port 3200 + API `hris-api`, DB lokal `hris` dari `01-hris.sql`).
Setiap form dites **Add → Save → Edit → Delete/Cancel**, dan untuk transaksi juga **Approve → Post → Unpost**. Hasilnya dicek di layar (frontend) dan di database (backend).

- Branch perbaikan: `fix/hris-bugfixes` (di repo `hris-backend` dan `hris-web-frontend`)
- Akun uji: `uatadmin` (UI) dan `qatest` (API)
- Backup DB sebelum tes: `~/hris-backup/hris-sebelum-test-pm-20261208-1316.sql`

## Ringkasan

| # | Masalah | Layar | Tingkat | Lokasi perbaikan | Status |
|---|---------|-------|---------|------------------|--------|
| 1 | Nama master tidak bisa berisi angka, `&`, `( )`, `/` | Semua master (Award Type, Department, …) | Sedang | FE `21-compile4.js` | ✅ Diperbaiki |
| 2 | Kolom "Approved by" dan "Posted by" kosong | Semua transaksi + New Employee | Sedang | BE `TransactionController`, `NewEmployeeController`; FE `39-hris-server.js`, `42-hris-newemp.js` | ✅ Diperbaiki |
| 3 | Pesan "No all record." di tab All | Semua list transaksi | Rendah | FE `10-trx.js` | ✅ Diperbaiki |
| 4 | Tab Award dan Violation di PDC kosong walau sudah Posted | Personal Data Center | Tinggi | FE `47-hris-pdc.js` | ✅ Diperbaiki |
| 5 | Jumlah per status dan footer list basi setelah Approve/Post | Semua list transaksi | Sedang | FE `75-hris-pagination.js` | ✅ Diperbaiki |
| 6 | Review New Employee salah hitung (Family 0/0; Education/Work Experience kosong tertulis "1/1 filled") | New Employee | Rendah | FE `19-compile2.js` | ✅ Diperbaiki |
| 7 | Status **Drafts** memicu request 422 berulang tanpa henti (ratusan per detik) | **Semua** layar transaksi (PCN, Award, Violation, New Employee, …) | **Kritis** | FE `75-hris-pagination.js` | ✅ Diperbaiki |
| 8 | New Employee tanpa rekening bank ditolak server ("Choose the bank") saat Save dan Edit | New Employee | Tinggi | FE `42-hris-newemp.js` | ✅ Diperbaiki |
| 9 | "Next number (preview)" salah: tampil 2026120205 / PCN/2026/0001, padahal server memberi 2026120002 / PCN/2026/0002 | Setup › Policy (semua policy dengan penomoran) | Sedang | BE endpoint baru `GET policies/numbers`; FE `15-policy.js`, `43-hris-modules.js` | ✅ Diperbaiki |
| 10 | "Changed by" / nama pembuat tertulis karyawan lain (ZAKI GUNAWAN DUMMY), bukan user login | Change log Policy dan ±75 tempat yang memakai `meName()` | Sedang | FE `03-spec2.js` | ✅ Diperbaiki |
| 11 | Violation tidak bisa dilepas dari Violation Level ("Records on the server are not deleted") | Disciplinary Setup | Sedang | FE `37x-discipline.js`, `45-hris-settings.js` | ✅ Diperbaiki |
| D1 | Data kotor: policy Rehire "Copy contact & emergency contact" berisi `hr-uat@contoh.local` (seharusnya Yes/No) | Personnel Policy › Rehire | Sedang | Data (dari dump), diperbaiki lewat UI | ✅ Diperbaiki (data) |

---

## Detail perbaikan (Sebelum → Sesudah)

### 1. Nama master menolak angka dan simbol
- **Sebelum:** mengetik `Long Service Award (25 years) & Plaque` di Award Type otomatis menjadi `Long Service Award  years  Plaque`; angka, `&`, `( )` dan `/` terhapus. Filter "huruf saja" (untuk nama orang) ikut berlaku di nama master.
- **Penyebab:** guard input di `prototype/src/21-compile4.js` memakai regex huruf saja untuk semua field `nama`.
- **Sesudah:** nama orang tetap huruf saja. Form master (CFG dengan status `.st`) menerima angka, `&`, `( )`, `/`. Record QAT2 tersimpan dengan nama lengkap, dan tag HTML tetap di-escape.

### 2. "Approved by" dan "Posted by" kosong
- **Sebelum:** detail transaksi yang sudah Approved/Posted (Award, Violation, PCN, New Employee) hanya menampilkan "Created by". Approved by dan Posted by kosong karena API tidak mengirim nama.
- **Penyebab:** `TransactionController@index/row/view` hanya join `users as creator`. `NewEmployeeController` tidak mengirim nama approver/poster.
- **Sesudah:** API mengirim `approved_by_name` dan `posted_by_name` (join `users as approver/poster`, atau lookup di `view()`), lalu FE memetakannya ke `approved_by` dan `posted_by`. Kolom Created, Approved dan Posted by kini terisi nama user.

### 3. "No all record."
- **Sebelum:** tab All yang kosong menampilkan teks janggal "No all record.".
- **Sesudah:** "No record." (atau "No record to process." di tampilan To-do). Tab status lain tetap "No posted record." dan sejenisnya.

### 4. Tab Award / Violation di Personal Data Center kosong
- **Sebelum:** AWD/2026/0001 dan VIO/2026/0001-0002 sudah Posted untuk karyawan 9936219278, tetapi tab Award dan Violation di PDC tertulis kosong. Tab membaca `DB['/award_entry']` lokal yang di mode server tidak memuat transaksi karyawan itu.
- **Sesudah:** `secRows` untuk section award/violation mengambil dari server (`transactions?with_data=1&type=…&employee_no=…`, cache 20 detik, tanpa yang Canceled), lalu render ulang. Kedua tab kini menampilkan datanya (Award: 1, Violation: 2).

### 5. Count dan footer list basi setelah Approve/Post
- **Sebelum:** setelah Approve/Post, chip "To process (1)" dan footer "1 data" tetap, walau baris sudah pindah status.
- **Penyebab:** cache halaman server `XP2` tidak di-reset setelah aksi tulis.
- **Sesudah:** setiap `sapi` non-GET ke `transactions/*` atau `new-employees/*` me-reset kunci `XP2`, sehingga list membaca ulang. Contohnya setelah post PCN: "To process (0)" dan "0 data".

### 6. Review New Employee salah hitung
- **Sebelum:** Review menampilkan Family "0 / 0 filled" padahal ada 1 anggota keluarga, sedangkan Education dan Work Experience yang kosong tertulis "1 / 1 filled", karena string JSON `"[]"` dianggap terisi.
- **Sesudah:** fungsi `neFilled()` menganggap daftar JSON kosong sebagai belum terisi, dan Family ikut dihitung. Hasil uji: Family **1 / 1**, Education **0 / 1**, Work Experience **0 / 1**.

### 7. Status "Drafts" → loop request 422 tanpa henti (KRITIS)
- **Sebelum:** setelah *Save as Draft* (atau memilih status "Drafts"), list memanggil `GET new-employees?status=Draft` / `transactions?status=Draft`. Server menolak (422, karena Draft bukan status server), lalu layar membaca ulang di setiap render. Tercatat **±850 request dalam 3 detik**, terus berjalan sampai halaman di-reload. Browser dan server terbebani, dan draft tidak pernah tampil.
- **Penyebab:** di `75-hris-pagination.js`, `xpOn()` tetap aktif untuk tab Draft. Saat request gagal, `XP2[r]` tidak terisi, sehingga `page()` memanggil `srvLoad` lagi tanpa henti.
- **Sesudah:**
  1. `xpOn()` mati untuk tab Draft, sehingga draft dibaca dari `drafts?route=…` (loader di `48-hris-paging.js`).
  2. `page()` tidak membaca ulang bila `SRV.err[r]` ada.

  Hasil: pilih Drafts → **2 request** `GET /drafts … 200`, draft tampil. Sudah dicek di New Employee, PCN, Award dan Violation.

### 8. New Employee tanpa rekening bank ditolak
- **Sebelum:** Bank dan No. Rekening di form tidak wajib (tanpa tanda *), tetapi Save gagal 422 dengan pesan "Choose the bank." dan "Fill the account number.". Account Type yang dibiarkan kosong dipaksa menjadi `TAB` oleh FE (`42-hris-newemp.js`), sehingga server mewajibkan bank. Saat dibuka untuk Edit, nilai kosong juga diubah kembali menjadi `TAB`.
- **Sesudah:** Account Type hanya diisi `TAB` bila ada bank atau nomor rekening. Kalau keduanya kosong, nilainya `''`, sama seperti aturan server (`NewEmployeeService::bankAndBpjs`). Hasil: POST 201, Edit PUT 200, Approve dan Post 200. Karyawan **2026120001** terbentuk tanpa record rekening.

### 9. Preview "Next number" di Setup › Policy salah
- **Sebelum:** Personnel Policy › Numbering menampilkan Employee ID **2026120205**, PCN **PCN/2026/0001**, VIO **VIO/2026/0001**, AWD **AWD/2026/0001**. Padahal counter server (`number_sequences`) sudah emp.empid=1, pcn=1, vio=3, awd=2. Preview dihitung di browser (`DB.policy.cnt`, atau jumlah karyawan + 11).
- **Sesudah:**
  - Backend: endpoint baca-saja baru `GET /hris-api/policies/numbers` mengembalikan `last_number` per counter per periode reset. Endpoint ini tidak mengambil nomor.
  - Frontend: memformat preview dengan format yang sedang dilihat atau diedit. Counter yang belum ada di server dimulai dari 0, bukan dari seed.
  - Hasil: **2026120002, PCN/2026/0002, VIO/2026/0004, AWD/2026/0003**, sama dengan nomor yang akan diberikan server.
  - Tes baru: `PolicyTest::test_the_next_number_preview_reads_the_counters_without_taking_a_number`.

### 10. Nama user login salah ("Changed by")
- **Sebelum:** user `uatadmin` tidak terhubung ke karyawan yang terlihat di data scope-nya, sehingga `meName()` jatuh ke karyawan pertama di daftar. Akibatnya Change log Policy mencatat **ZAKI GUNAWAN DUMMY**, padahal audit server benar ("Admin UAT").
- **Sesudah:** bila user tidak terhubung ke karyawan, `meName()` memakai nama akun login. Hasil: `meName()` = "Admin UAT". Fungsi ini dipakai di ±75 tempat ("created by", catatan, dan sebagainya).

### 11. Disciplinary Setup: violation tidak bisa dilepas dari level
- **Sebelum:** "Remove V0002" dari SURAT TEGURAN 1 gagal dengan pesan "Not saved — Records on the server are not deleted. Make a record inactive instead." Link level ↔ violation tidak bisa dibuang sama sekali.
- **Sesudah:**
  - Di mode server, Remove membuat link **Inactive** (PUT `masters/{id}`).
  - Daftar per level dan kolom "Also in level" mengabaikan link Inactive.
  - Menambah ulang pasangan yang sama mengaktifkan link lama, bukan membuat duplikat (key unik level + violation).
  - Hasil: Remove → PUT 200 (count 0); Add lagi → PUT 200 dengan id yang sama; Remove → `status=Inactive`, version 4.

### D1. Data kotor policy Rehire
- **Sebelum:** `master_records /policy emp.rh_contact = "hr-uat@contoh.local"` (dari dump). Saat Rehire, kontak dan kontak darurat tidak ikut disalin karena nilainya bukan "Yes".
- **Sesudah:** diubah lewat UI (Edit Rehire → Yes → Save Policy), version 2, tercatat di audit server. Validasi backend kini menolak nilai di luar Yes/No, jadi ini sisa data lama, bukan bug kode.

---

## Matriks pengujian

| Layar | Add | Edit | Delete / Cancel | Approve / Post / Unpost | Cek DB | Hasil |
|-------|-----|------|-----------------|--------------------------|--------|-------|
| Master: Award Type, PCN Type, Employee Type*, ID Card Type, Education Level, Other Status Type, Other Attribute Type, Family Relation | ✅ | ✅ | ✅ (record tak terpakai) | – | ✅ | Lulus setelah #1 |
| Award Entry | ✅ | ✅ | ✅ AWD/0002 | ✅ AWD/0001 Posted | ✅ | Lulus setelah #2, #4, #5 |
| Violation | ✅ | ✅ | ✅ VIO/0003 | ✅ VIO/0001-0002 Posted; cek duplikat & tanggal akhir otomatis | ✅ | Lulus |
| Personnel Change (PCN) – Mutasi | ✅ | ✅ | – | ✅ PCN/0001 Posted → lokasi GPA → OF01-13 | ✅ `employees`, `employee_assignments` | Lulus |
| Personal Data Center – Family | ✅ | ✅ | ✅ (soft delete `is_active=0`) | – | ✅ `employee_details` | Lulus; relasi lama (Istri/Anak/Suami) tetap terbaca |
| Personal Data Change | ✅ (via PDC › Request Change + dokumen) | – | ✅ Cancel | ✅ Approve → Post (Jayapura → Merauke) → Unpost (kembali Jayapura) | ✅ `employees.birth_place` | Lulus |
| New Employee (12 langkah) | ✅ + Save as Draft | ✅ | ✅ draft terhapus otomatis saat Save | ✅ Approve → Post → karyawan 2026120001 | ✅ `employees`, `employee_details`, `employee_assignments` | Lulus setelah #6, #7, #8 |
| Personnel Policy | – | ✅ Rehire | – | – | ✅ `master_records` + audit | Lulus setelah #9, #10, D1 |
| Disciplinary Setup | ✅ | – | ✅ (Inactive) | – | ✅ | Lulus setelah #11 |
| Reminder Setup | ✅ | ✅ | ✅ + Make inactive | – | ✅ | Lulus |
| Letter Templates | ✅ (.docx uji) | – | ✅ | ✅ Post → Unpost | ✅ `letter_templates` | Lulus |
| Facecard | – | – | – | – | – | Lulus (pilih karyawan; karyawan baru tampil). Export/Print tidak diklik karena mengunduh file |
| Search Employee, Reminders, 21 layar PM lainnya | tampil tanpa error API/JS | | | | | Lulus |

\* Employee Type: by design hanya kolom `bulan` yang bisa diedit (`LOCKF`/`ONLYF` di `22-compile5.js`). Ini bukan bug.

## Observasi (belum diperbaiki, butuh keputusan)
1. **Award Received** tidak terisi otomatis dari Award Type yang dipilih.
2. Kolom **Updated** pada master baru kosong sampai diedit pertama kali.
3. Placeholder filter bulan tampil aneh ("--------- ----").
4. **Audit chain** rusak mulai baris 25 (akibat kunci audit yang sempat salah di awal setup lokal). Sengaja dibiarkan; `hris:audit-verify` akan melaporkannya.
5. New Employee: flag "Domicile same as KTP" kembali ke "No" saat record dibuka lagi. Alamatnya tetap benar karena flag ini tidak disimpan.
6. New Employee Review tidak menandai Work Experience sebagai wajib, padahal Save menolak bila kosong (bukan fresh graduate). Validasi saat Save sudah benar.
7. **Change log Policy** hanya dari memori browser: setelah reload kembali "No change yet", padahal audit server mencatatnya. Sebaiknya dibaca dari audit server.

## Hasil tes otomatis
- `php artisan test tests/Feature/Hris/PolicyTest.php` → **Tests: 2 passed (44 assertions)** (DB terpisah `hris_test`, kunci acak).
- `TransactionTest` + `TransactionDeleteTest` → **15 passed, 1 failed**. Yang gagal adalah `test_two_connections_never_get_the_same_number`, dan **juga gagal tanpa perubahan ini** (dicek dengan `git stash`). Penyebabnya MariaDB lokal 13.0.2 dengan `innodb_snapshot_isolation=1` (error 1020 di `number_sequences`), bukan kode.
- `NewEmployeeTest` tidak bisa jalan: fatal error *access level of `person()`* di baris 79 (file tidak diubah; masalah lama).
- Frontend `npm run test:parity` → **parity ok**.

## Data uji yang tersisa di DB lokal
- Master: Award Type **QAT2** (dipakai AWD/2026/0001).
- Transaksi:
  - **AWD/2026/0001**, **VIO/2026/0001-0002**, **PCN/2026/0001**: Posted. Karyawan 9938114078 sekarang berlokasi OF01-13.
  - **PDR/2026/0001**: Canceled.
  - **NE/2026/0930**: Posted, menghasilkan karyawan **2026120001 QA TEST KARYAWAN BARU**.
- Status non-aktif:
  - Family id 2435 (non-aktif).
  - Link violation-level 37467 (Inactive).
  - Letter template id 5 (Deleted).
- Policy `emp`: `rh_contact` = Yes.
- Akun `qatest`, DB `hris_test`, dan file `.env.hristest` (kunci acak; gitignored).

Semua bisa dikembalikan dengan backup `~/hris-backup/hris-sebelum-test-pm-20261208-1316.sql`.
