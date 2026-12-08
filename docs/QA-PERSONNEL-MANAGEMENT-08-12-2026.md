# QA Modul Personnel Management — Temuan & Perbaikan (08-12-2026)

Pengujian penuh modul **Personnel Management** di lingkungan lokal (UI port 3200 + API `hris-api`, DB lokal `hris` dari `01-hris.sql`).
Setiap form dites **Add → Save → Edit → Delete/Cancel**, dan untuk transaksi juga **Approve → Post → Unpost**. Hasilnya dicek di layar (frontend) dan di database (backend).

- Branch perbaikan: `fix/hris-bugfixes` (di repo `hris-backend` dan `hris-web-frontend`)
- Commit: putaran 1 → backend `077c046`, frontend `5dfbbb0`; putaran 2 (#12-#28) → backend `56b20e1`, frontend: commit berikutnya di branch yang sama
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
| 12 | Award Received tidak terisi otomatis dari Award Type | Award Entry | Rendah | FE `09-pm.js` | ✅ Diperbaiki |
| 13 | Kolom **Updated** master baru kosong | Semua master | Rendah | FE `39-hris-server.js` | ✅ Diperbaiki |
| 14 | Placeholder filter bulan tampil "--------- ----" | Semua list transaksi | Rendah | FE `10-trx.js` | ✅ Diperbaiki |
| 15 | Flag "Domicile same as KTP" kembali "No" saat record dibuka lagi | New Employee | Rendah | FE `42-hris-newemp.js` | ✅ Diperbaiki |
| 16 | Review tidak menandai Work Experience wajib (Save menolak) | New Employee | Rendah | FE `19-compile2.js` | ✅ Diperbaiki |
| 17 | Change log Policy hilang setelah reload (hanya di memori browser) | Setup › Policy | Sedang | FE `43-hris-modules.js` | ✅ Diperbaiki |
| 18 | Identity Card dengan scan file ditolak server ("This field is not known. (file)") | Personal Data Center | Tinggi | BE `config/hris_employee.php` | ✅ Diperbaiki |
| 19 | **Training, Language, Special Ability, Ex-Organization, Other Attributes, Other Status, Documents** tertulis "saved" tetapi **hilang setelah reload** (tidak pernah dikirim ke server) | Personal Data Center | **Tinggi** | BE `config/hris_employee.php`; FE `39-hris-server.js`, `47-hris-pdc.js` | ✅ Diperbaiki |
| 20 | Nama Training/Document membuang angka ("K3 Dasar" → "K Dasar") | Personal Data Center | Sedang | FE `23-compile6.js` | ✅ Diperbaiki |
| 21 | Setiap Education baru ditolak server ("This field is not known. (file)") | Personal Data Center | Tinggi | BE `config/hris_employee.php` | ✅ Diperbaiki |
| 22 | Setiap Job Experience baru ditolak server (gaji_awal, gaji_akhir, kota, alamat, telp tidak dikenal) | Personal Data Center | Tinggi | BE `config/hris_employee.php` | ✅ Diperbaiki |
| 23 | Contact & Address: "7 field(s) updated" tetapi Home Phone, Emergency Contact, Height, Weight tidak tersimpan | Personal Data Center | **Tinggi** | BE `config/hris_employee.php`; FE `39-hris-server.js`, `47-hris-pdc.js` | ✅ Diperbaiki |
| 24 | Toast bertentangan: "… saved." lalu "Some changes were not saved." | Personal Data Center | Rendah | FE `47-hris-pdc.js` | ✅ Diperbaiki |
| 25 | Rehire hanya menyalin Nama (gender, tgl lahir, agama, kontak, KTP, keluarga, pendidikan kosong) | New Employee | **Tinggi** | FE `42-hris-newemp.js` | ✅ Diperbaiki |
| 26 | Rehire ditolak server karena data lama memakai "Istri/Anak/S2" (bukan nama master) | New Employee | Tinggi | FE `42-hris-newemp.js` | ✅ Diperbaiki |
| 27 | Suite test backend berhenti total: fatal error `person()` di `NewEmployeeTest` dan `MedicalAndChangeTest` | Tes otomatis | Sedang | BE `tests/Feature/Hris/*` | ✅ Diperbaiki |
| 28 | **Labor Cost**: fatal error PHP di setiap request (`paged()` private vs protected) | Labor Costing (di luar PM) | **Tinggi** | BE `LaborCostController.php` | ✅ Diperbaiki |
| D1 | Data kotor: policy Rehire "Copy contact & emergency contact" berisi `hr-uat@contoh.local` (seharusnya Yes/No) | Personnel Policy › Rehire | Sedang | Data (dari dump), diperbaiki lewat UI | ✅ Diperbaiki (data) |

---

## Perubahan field & kontrak data (untuk developer / AI)

Bagian ini mendaftar **setiap field, section, endpoint, dan pemetaan** yang berubah, supaya developer atau AI lain bisa menyesuaikan kodenya. Ringkasnya:
- **Tidak ada perubahan struktur database atau migrasi.** Semua section detail disimpan di tabel `employee_details`: `section` (string), `data` (JSON), plus kolom salinan `name`, `type_code`, `date_from`, `date_to` sesuai kunci `name/type/from/to` di config.
- Field yang tidak terdaftar di config **ditolak server** (422 "This field is not known."). Karena itu, **setiap field baru di form FE wajib ditambahkan juga di `config/hris_employee.php`.**

### A. Backend — `config/hris_employee.php` › `sections`

**Field ditambah ke section yang sudah ada**

| Section | Field | Tipe / aturan | Asal di form FE |
|---------|-------|---------------|-----------------|
| `id_card` | `file` | text, maks. 255 | upload scan, format `"nama · ukuran · #idLampiran"` |
| `education` | `file` | text, maks. 255 | upload ijazah |
| `job_experience` | `gaji_awal` | money | First Salary |
| `job_experience` | `gaji_akhir` | money | Last Salary |
| `job_experience` | `kota` | text | City |
| `job_experience` | `alamat` | area, maks. 2000 | Company Address |
| `job_experience` | `telp` | phone (pola `^\+?[0-9][0-9 ().-]{4,28}$`) | Phone |

**Field yang aturannya berubah**

| Section.field | Sebelum | Sesudah |
|---------------|---------|---------|
| `emergency.rel` | sel dari master `/family_relation`, **wajib** | sel dari `/family_relation` dengan `free => true`, maks. 50, **tidak wajib**. Nilai/kode master tetap diterjemahkan menjadi nama master (`101` → `Spouse`); kata lain (Parent, Relative, Other) disimpan apa adanya |
| `emergency.telp` | phone, **wajib** | phone, tidak wajib |

**Section baru** (kunci `XPS` di FE → section server)

| Section server | Kunci FE | Kolom salinan | Field (wajib = *) |
|----------------|----------|---------------|-------------------|
| `training` | `training` | name=`nama`, from=`mulai`, to=`selesai` | `nama`* text · `tgl`* date · `hasil` text≤50 · `nilai` num · `grade` text≤20 · `sumber` text≤50 · `kebutuhan` text≤50 · `mulai` date · `selesai` date · `ikatan` text · `ikatan_akhir` date · `ket` area≤2000 |
| `language` | `language` | name=`bahasa` | `bahasa`* text≤50 · `baca` · `tulis` · `bicara` (text≤20) |
| `skill` | `skill` | name=`skill`, type=`grup` | `skill`* text · `grup` text≤50 · `grade` text≤20 |
| `ex_organization` | `exorg` | name=`org`, from=`mulai`, to=`akhir` | `org`* text · `jab` text · `mulai` date · `akhir` date |
| `other_attribute` | `oattr` | name=`attr`, type=`kat` | `kat`* text≤50 · `attr`* text · `qty` num · `uom` text≤20 · `ket` text |
| `other_status` | `ostat` | type=`st`, from=`mulai`, to=`akhir` | `st`* text≤50 · `nilai` text · `mulai`* date · `akhir` date · `ket` text |
| `document` | `docs` | name=`nama`, from=`tgl`, to=`exp` | `nama`* text · `no` text≤100 · `rev` text≤20 · `tgl` date · `exp` date · `file` text≤255 |
| `physical` | `physical` | – | `tinggi` num · `berat` num (satu baris per karyawan) |

Untuk section yang punya from/to, server menolak bila tanggal akhir lebih awal dari tanggal mulai.

### B. Backend — kode
- `app/Services/Hris/FieldRules.php`: opsi baru **`free`** untuk field `sel` + `options_from`. Bila nilai cocok dengan master, yang disimpan nama master; bila tidak cocok, nilai diterima apa adanya (tidak 422). Saat ini hanya dipakai `emergency.rel`.
- `app/Http/Controllers/Hris/LaborCostController.php`: method private `paged()` diganti nama menjadi **`pagedLabor()`** (bentrok dengan `HrisController::paged()`).
- Putaran 1: endpoint baru `GET /hris-api/policies/numbers` (baca-saja, `{policy:{setting:{reset_key:last_number}}}`). Respons transaksi dan New Employee kini membawa `approved_by_name` dan `posted_by_name`.
- Test: helper `person()` lokal diganti nama menjadi `hire()` (`NewEmployeeTest`) dan `worker()` (`MedicalAndChangeTest`). Test baru: `EmployeeTest::test_every_list_of_the_personal_data_center_is_kept_on_the_server`.

### C. Frontend — pemetaan field form ↔ server
| Form FE (field) | Server | File |
|-----------------|--------|------|
| Contact & Address `no_telp_rumah` | `employees.home_phone` (peta `XPF`; sebelumnya hanya `telp_rumah`) | `47-hris-pdc.js`, `39-hris-server.js` |
| Contact & Address `emg_name` / `emg_rel` / `emg_phone` | baris pertama section `emergency` (`nama` / `rel` / `telp`); nama dikosongkan → baris dinonaktifkan | `47-hris-pdc.js` (save), `39-hris-server.js` (load) |
| Contact & Address `tinggi` / `berat` | baris pertama section `physical` | idem |
| PDC list `training, language, skill, exorg, oattr, ostat, docs, physical` | section di tabel A (peta `XPS` untuk simpan, `XPSM` untuk muat) | `47-hris-pdc.js`, `39-hris-server.js` |
| PDC `ostat`, baris hasil migrasi (`profiles=ostat`) | ditandai `__mig: 1` dan **tidak** dikirim ke server; baris baru → section `other_status` | `47-hris-pdc.js` (`xHist`, `xPdcChanges`), `39-hris-server.js` (`xMig`) |
| New Employee `nik_rehire` | sebelum salin, profil karyawan lama dibaca via `srvProfile()`; `family[].rel` dan `education[].jenjang` dipetakan ke nama master lewat `NESYN` (Istri→Spouse, Anak→Child, S2→MASTER, …) | `42-hris-newemp.js` |
| New Employee `same_addr` | tidak disimpan server; dihitung ulang saat dibuka (`domicile_address` == `id_card_address`) | `42-hris-newemp.js` |
| Award Entry `hadiah` | diisi otomatis dari master `/award_type.hadiah` saat `kode_award` berubah (isian manual tidak ditimpa) | `09-pm.js` |
| Master: kolom Updated | `updated_at` atau `created_at` | `39-hris-server.js` |
| Policy Change log | dibaca dari `GET audit-logs?record=Policy <kode>&limit=60` | `43-hris-modules.js` |
| Validasi input `nama` | "huruf saja" **tidak berlaku** di section `training` dan `docs` (nama orang tetap huruf saja) | `23-compile6.js` |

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

## Detail perbaikan putaran 2 (Sebelum → Sesudah)

### 12. Award Received tidak terisi otomatis
- **Sebelum:** memilih Award Type (mis. BSP, hadiah "Cash Rp 5,000,000") tidak mengisi field Award Received; user harus mengetik ulang.
- **Sesudah:** saat Award Type dipilih, Award Received diisi dari master. Kalau user sudah mengetik hadiah sendiri, isiannya tidak ditimpa. Uji: BSP → "Cash Rp 5,000,000"; ganti ke LSA → "Gold medal"; isian manual "Custom prize" tetap.

### 13. Kolom Updated master baru kosong
- **Sebelum:** master yang baru dibuat (mis. QAT2) menampilkan Updated "—" sampai diedit pertama kali, karena hanya `updated_at` yang dibaca.
- **Sesudah:** Updated memakai `updated_at`, atau `created_at` bila belum pernah diubah. QAT2 kini menampilkan jam pembuatannya.

### 14. Placeholder filter bulan
- **Sebelum:** filter bulan kosong tampil sebagai "--------- ----" (placeholder bawaan `<input type=month>`).
- **Sesudah:** saat kosong, input tampil sebagai teks "All months". Saat diklik, input berubah menjadi pemilih bulan dan picker langsung terbuka. Kalau dikosongkan, kembali ke "All months".

### 15. Flag "Domicile same as KTP"
- **Sebelum:** New Employee yang alamat domisilinya sama dengan alamat KTP selalu terbuka lagi dengan flag "No", karena flag tidak disimpan server.
- **Sesudah:** saat record dibuka, flag dihitung ulang: "Yes" bila alamat domisili sama dengan alamat KTP (spasi dan huruf besar/kecil diabaikan). Record QA TEST kini terbuka dengan "Yes".

### 16. Review tidak menandai Work Experience wajib
- **Sebelum:** layar Review tidak menyebut Work Experience sebagai wajib, tetapi Save ditolak server bila kosong (bukan Rehire, bukan fresh graduate, dan policy `ne_exp` ≠ No).
- **Sesudah:** Review memakai aturan yang sama dengan server (`neExpReq`) dan menampilkan "Required: Work Experience".

### 17. Change log Policy hanya di memori browser
- **Sebelum:** setelah reload, Change log tertulis "No change yet", padahal audit server mencatat perubahan.
- **Sesudah:** Change log dibaca dari `audit-logs?record=Policy <kode>` (60 terakhir, cache 15 detik), lengkap dengan waktu dan nama user. Cache dihapus setiap kali policy disimpan. User tanpa hak audit melihat keterangan bahwa log tidak bisa dibaca. Uji: perubahan Rehire 13:50 oleh Admin UAT tetap tampil setelah reload.

### 18. Identity Card dengan scan ditolak
- **Sebelum:** menambah Identity Card dengan file scan menghasilkan "Not saved — id_card: This field is not known. (file)". Field upload mengirim `file` = "nama · ukuran · #id lampiran", dan field ini tidak ada di konfigurasi server.
- **Sesudah:** `id_card.file` (teks, maks. 255) ditambahkan di `config/hris_employee.php`. Uji: lampiran 201, detail 201; Edit PUT 200 (nomor tetap terenkripsi, last4 4321, referensi file tetap); Delete PUT 200.

### 19. Tujuh daftar PDC hilang setelah reload (KRITIS)
- **Sebelum:** Add di Training, Language, Special Ability, Ex-Organization, Other Attributes, Other Status dan Documents memunculkan toast "… saved.", tetapi **tidak ada request ke server**. Setelah reload, datanya hilang. Sinkronisasi hanya mencakup Family, Education, Identity Card, Emergency dan Job Experience; catatan kode menulis "Other lists … are not on the server yet".
- **Sesudah:**
  - Backend: section baru `training`, `language`, `skill`, `ex_organization`, `other_attribute`, `other_status`, `document` di `config/hris_employee.php`, dengan validasi tipe (tanggal, angka, wajib, tanggal akhir ≥ tanggal mulai). Tidak perlu migrasi; semuanya disimpan di tabel `employee_details`.
  - Frontend: peta `XPS`/`XPSM` mencakup ketujuh daftar, untuk memuat (`GET employees/{id}`, laporan `employees/details`) dan menyimpan (`POST`/`PUT employees/{id}/details`).
  - Other Status hasil migrasi (`profiles=ostat`) ditandai `__mig`. Baris itu tetap tampil, tetapi tidak ikut dikirim sebagai baris baru.
  - Uji: Add di 6 daftar → **POST 201**; reload → data tetap ada; Edit Training → PUT 200; Delete Special Ability → PUT `is_active=false` 200.
  - Tes baru: `EmployeeTest::test_every_list_of_the_personal_data_center_is_kept_on_the_server`.

### 20. Nama Training/Document membuang angka
- **Sebelum:** "K3 Dasar" otomatis menjadi "K Dasar". Guard "huruf saja" untuk field `nama` (nama orang) ikut berlaku di Training Name dan Document Name.
- **Sesudah:** guard huruf saja tidak dipakai untuk `nama` di section `training` dan `docs`. Nama orang (Family, Emergency) tetap huruf saja. Uji: Edit Training → "K3 Dasar" tersimpan (PUT 200).

### 21. Education baru selalu ditolak
- **Sebelum:** setiap Add Education gagal 422 "education: This field is not known. (file)". Form mengirim `file` kosong (kolom upload ijazah), sedangkan server tidak mengenal field itu.
- **Sesudah:** `education.file` ditambahkan di konfigurasi server. Uji: Add Education → POST 201.

### 22. Job Experience baru selalu ditolak
- **Sebelum:** Add Job Experience gagal 422 karena 5 field form (`gaji_awal`, `gaji_akhir`, `kota`, `alamat`, `telp`) tidak dikenal server.
- **Sesudah:** kelima field ditambahkan: gaji sebagai `money`, alamat sebagai `area`, dan telepon dengan pola nomor telepon. Uji: POST 201.

### 23. Contact & Address tidak menyimpan semua field
- **Sebelum:** toast menulis "7 field(s) updated." dan "Saved on the server.", tetapi request hanya berisi `blood_type`. Home Phone (field form `no_telp_rumah`, sedangkan peta FE memakai `telp_rumah`), Emergency Contact Name/Relation/Phone, Height dan Weight hilang setelah reload. Selain itu, pilihan relasi di form (Parent, Relative, Other) tidak ada di master Family Relation.
- **Sesudah:**
  - Home Phone dipetakan ke `home_phone`.
  - Emergency Contact disimpan sebagai baris pertama section `emergency`. Relasi yang ada di master tetap disimpan dengan nama master; kata lain (Parent, Relative, Other) diterima apa adanya (opsi `free` di `FieldRules`, maks. 50). Relasi dan telepon tidak wajib, sama seperti di form.
  - Height/Weight disimpan di section baru `physical` (angka). **Tidak ada perubahan struktur database atau migrasi**; semua section baru memakai tabel `employee_details` yang sudah ada.
  - Mengosongkan nama Emergency Contact menonaktifkan barisnya.
  - Uji: PUT `employees/484` (home_phone) 200, POST emergency 201, POST physical 201. Setelah reload semua nilai tampil kembali. Edit (relasi → Parent, tinggi → 172) → PUT 200 dua baris.

### 24. Toast yang bertentangan
- **Sebelum:** saat server menolak, muncul "Identity Card saved." lalu "Some changes were not saved.".
- **Sesudah:** pesan kedua menjadi "The server refused a change: it is undone on the screen. See the reason.", dan dialog alasan tetap muncul.

### 25. Rehire hanya menyalin Nama
- **Sebelum:** memilih Previous Employee (Rehire) hanya mengisi Nama. Gender, Place/Date of Birth, Marital Status, Religion, Blood Type, KTP, alamat, telepon, keluarga dan pendidikan kosong, walaupun Policy › Rehire = Yes. Di mode server, baris karyawan di list hanya berisi kolom pekerjaan, dan profil lengkapnya belum dimuat.
- **Sesudah:** saat karyawan lama dipilih, profilnya dibaca dulu dari server (`srvProfile`), lalu proses salin berjalan. Uji (WAHYU PRATAMA UAT 9941718114): Male, 1998-04-27, SMG, MS001, AG003, gol. darah B, KTP, alamat domisili, HP, 3 anggota keluarga, pendidikan dan pengalaman kerja tersalin.

### 26. Rehire ditolak karena kata lama di data
- **Sebelum:** data karyawan lama memakai "Istri", "Anak" dan "S2". Server hanya menerima nama master (Spouse/Child, MASTER), sehingga Save Rehire gagal 422 "Choose an active value from the master." di Family dan Education.
- **Sesudah:** saat menyalin data Rehire, kata yang dikenal dipetakan ke nama master: Istri/Suami → Spouse, Anak → Child, Ayah → Father, Ibu → Mother, Saudara → Sibling, SD/SMP/SMA/D1-D4/S1-S3 → jenjang master. Kata yang tidak dikenal dibiarkan, supaya user tetap melihat error dan memilih sendiri. Uji: Rehire NE/2026/0933 → POST 201 → Approve 200 → Post 200 → karyawan **2026120002** (`previous_employee_no` 9941718114, Active), dengan detail education 1, family 3, id_card 1, job_experience 1.

### 27. Suite test backend berhenti total
- **Sebelum:** `php artisan test tests/Feature/Hris` berhenti dengan *Fatal error: Access level to …::person() must be protected*. `NewEmployeeTest` dan `MedicalAndChangeTest` punya helper `private person()` dengan signature berbeda dari `HrisTestCase::person()`, sehingga seluruh suite tidak bisa jalan.
- **Sesudah:** helper lokal diganti nama menjadi `hire()` dan `worker()` (isi tes tidak berubah). Hasil: NewEmployeeTest 9 passed, MedicalAndChangeTest 3 passed.

### 28. Labor Cost: fatal error di setiap request (di luar PM)
- **Sebelum:** `LaborCostController` mendeklarasikan `private function paged()`, sedangkan parent `HrisController` sudah punya `protected function paged()`. PHP menolak kelas ini ("Access level … must be protected"), sehingga **semua endpoint Labor Costing gagal 500**. Masalah ini juga menghentikan suite test.
- **Sesudah:** helper lokal diganti nama menjadi `pagedLabor()` (3 pemanggilan di file yang sama). Kelas bisa dimuat lagi dan suite test berjalan sampai akhir modul lain.

### Catatan: audit chain (sengaja tidak diperbaiki)
`hris:audit-verify` melaporkan rantai hash rusak mulai baris 25, karena kunci audit sempat salah di awal setup lokal. Memperbaikinya berarti menulis ulang hash audit, dan itu sama dengan memalsukan jejak audit. Karena itu **tidak dilakukan**. Solusinya adalah DB baru dari dump dengan kunci yang benar sejak awal. Ini hanya terjadi di DB lokal ini, bukan bug kode.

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
| Personnel Change (PCN) – Promotion | ✅ | – | – | ✅ PCN/0002 Approve → Post → level A1 → B1 | ✅ `employees.job_level_code` | Lulus |
| Personal Data Center – Identity Card (dengan scan) | ✅ | ✅ | ✅ | – | ✅ nomor terenkripsi | Lulus setelah #18 |
| Personal Data Center – Education, Job Experience | ✅ | – | – | – | ✅ | Lulus setelah #21, #22 |
| Personal Data Center – Training, Language, Special Ability, Ex-Organization, Other Attributes, Other Status | ✅ | ✅ Training | ✅ Special Ability | – | ✅ reload + `employee_details` | Lulus setelah #19, #20 |
| Personal Data Center – Contact & Address (Home Phone, Emergency, Height/Weight) | ✅ | ✅ | – | – | ✅ reload | Lulus setelah #23 |
| New Employee – Cancel | – | – | ✅ NE/0932 (alasan wajib dicek) | – | ✅ | Lulus |
| New Employee – Rehire | ✅ | – | – | ✅ NE/0933 → karyawan 2026120002 | ✅ | Lulus setelah #25, #26 |
| Personnel Policy | – | ✅ Rehire | – | – | ✅ `master_records` + audit | Lulus setelah #9, #10, D1 |
| Disciplinary Setup | ✅ | – | ✅ (Inactive) | – | ✅ | Lulus setelah #11 |
| Reminder Setup | ✅ | ✅ | ✅ + Make inactive | – | ✅ | Lulus |
| Letter Templates | ✅ (.docx uji) | – | ✅ | ✅ Post → Unpost | ✅ `letter_templates` | Lulus |
| Facecard | – | – | – | – | – | Lulus (pilih karyawan; karyawan baru tampil). Export/Print tidak diklik karena mengunduh file |
| Search Employee, Reminders, 21 layar PM lainnya | tampil tanpa error API/JS | | | | | Lulus |

- Documents di PDC: tanpa tombol Add (by design: "Documents from transactions · read only here"). Section `document` sudah tersedia di server bila nanti dibuka.

\* Employee Type: by design hanya kolom `bulan` yang bisa diedit (`LOCKF`/`ONLYF` di `22-compile5.js`). Ini bukan bug.

## Observasi (belum diperbaiki, butuh keputusan)
Observasi 1-3 dan 5-7 dari putaran pertama sudah diperbaiki (#12-#17). Yang tersisa:
1. **Audit chain** DB lokal rusak mulai baris 25. Sengaja tidak diubah; lihat catatan di atas.
2. **Data lama tidak sesuai master.** Karyawan seed memakai relasi "Istri/Anak" dan jenjang "S2". Rehire sudah menangani ini (#26), tetapi edit baris Family atau Education lama di PDC tetap harus memilih nilai master. Disarankan membersihkan data sekali jalan.
3. **Ringkasan PCN** hanya menulis nama level ("Job Level: NON STAFF"). Bila level lama dan baru bernama sama (A1 → B1, keduanya NON STAFF), perubahannya tidak terlihat. Saran: tampilkan kode, mis. "A1 → B1".
4. Tes `TransactionTest::test_two_connections_never_get_the_same_number` gagal karena MariaDB lokal (lihat di bawah), bukan karena kode.
5. Artisan butuh `APP_ENV=hrislocal` (tidak ada `.env` umum). Tanpa itu muncul "Access denied for user ''".

## Hasil tes otomatis
- **Putaran 1:** `PolicyTest` → 2 passed (44 assertions).
- **Putaran 2** (DB terpisah `hris_test`, kunci acak):
  - `EmployeeTest` + `RecruitmentBridgeTest` → **13 passed (345 assertions)**, termasuk tes baru `test_every_list_of_the_personal_data_center_is_kept_on_the_server`.
  - `NewEmployeeTest` + `MedicalAndChangeTest` → **12 passed** (sebelumnya tidak bisa jalan, lihat #27).
  - Seluruh `tests/Feature/Hris` → **208 tes lulus** sebelum suite berhenti karena batas memori PHP 128 MB (`SalaryVault.php`) di akhir `UatTemuanTest`. Ini masalah lingkungan lokal.
  - Tes yang gagal **juga gagal tanpa perubahan ini** (dicek dengan `git stash`):
    - 4 tes "requests at the same time …" / "two connections never get the same number": MariaDB lokal 13.0.2 dengan `innodb_snapshot_isolation=1` (error 1020).
    - `ModuleTest::leave uses the balance and gives it back` dan `SystemTest::on a server it makes the backups …`: sudah gagal di snapshot awal, di luar modul PM.
  - Satu regresi sempat muncul dan langsung diperbaiki: `RecruitmentBridgeTest` gagal karena relasi Emergency menjadi teks bebas (kode master "101" tidak lagi diterjemahkan menjadi "Spouse"). Solusinya opsi `free` di `FieldRules`: nilai master tetap diterjemahkan, kata lain (Parent, Relative) diterima apa adanya.
- **Temuan tambahan (di luar PM), sudah diperbaiki:** `LaborCostController::paged()` bertabrakan dengan `HrisController::paged()` (private vs protected). Ini **fatal error PHP di setiap request Labor Cost** dan juga menghentikan suite test. Method diganti nama menjadi `pagedLabor()`.
- **Frontend:** `npm run test:parity` → **parity ok**.

## Data uji yang tersisa di DB lokal
- Master: Award Type **QAT2** (dipakai AWD/2026/0001).
- Transaksi:
  - **AWD/2026/0001**, **VIO/2026/0001-0002**, **PCN/2026/0001**: Posted. Karyawan 9938114078 sekarang berlokasi OF01-13.
  - **PDR/2026/0001**: Canceled.
  - **NE/2026/0930**: Posted, menghasilkan karyawan **2026120001 QA TEST KARYAWAN BARU**.
  - **PCN/2026/0002** (Promotion): Posted. Karyawan 9936219278 sekarang level B1.
  - **NE/2026/0932** (QA CANCEL TEST): Canceled.
  - **NE/2026/0933** (Rehire WAHYU PRATAMA UAT): Posted, menghasilkan karyawan **2026120002**.
- Detail PDC karyawan 9936219278 (id 484): Identity Card + scan, Education, Job Experience, Training "K3 Dasar", Language, Ex-Organization, Other Attributes, Other Status (PoH Bali), Emergency "Budi QA", Height/Weight 172/65, Home Phone, blood type O. Special Ability "Welding" sudah non-aktif.
- Status non-aktif:
  - Family id 2435 (non-aktif).
  - Link violation-level 37467 (Inactive).
  - Letter template id 5 (Deleted).
- Policy `emp`: `rh_contact` = Yes.
- Akun `qatest`, DB `hris_test`, dan file `.env.hristest` (kunci acak; gitignored).

Semua bisa dikembalikan dengan backup `~/hris-backup/hris-sebelum-test-pm-20261208-1316.sql`.
