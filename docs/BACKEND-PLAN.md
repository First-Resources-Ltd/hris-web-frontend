# Rencana Backend HRIS (menunggu persetujuan)

Status (01-12-2026): **Tahap 0 selesai. Tahap 1 selesai di laptop, termasuk halaman login di port 3200.** **Tahap 2 sedang dikerjakan** dengan kolom yang
sudah disetujui di [BACKEND-TAHAP2-KOLOM.md](BACKEND-TAHAP2-KOLOM.md). Tahap 3-7 belum dimulai. Port 3100 belum terhubung ke backend. Semua pekerjaan dilakukan di laptop, tanpa push, merge, atau koneksi ke server.

| Lokasi | Isi |
|---|---|
| `C:UserssantrDownloadshris-backend` | Kode backend, branch `feat/hris-backend`, tanpa remote git dan tanpa `.env` lama |
| `C:UserssantrDownloadshris-tools` | PHP 8.3.37, Composer 2.11.3, dan MariaDB 10.11.20 (hanya `127.0.0.1:3307`). Folder `secret` **tidak boleh** dibagikan |

- Menjalankan port 3200: klik dua kali `Mulai HRIS Server Lokal.cmd`. Saat pertama kali, Anda membuat akun Administrator sendiri.
  Password sekali pakai hanya ditulis ke file di `hris-toolssecret`. Hapus file itu setelah password diganti.
- Alamat: `http://127.0.0.1:3200`. Server ini hanya meneruskan `/hris-api` ke Laravel (`127.0.0.1:3201`). Ini **hanya untuk laptop**;
  server utama memakai web server dan HTTPS dari tim IT.
- Untuk menyalakan database saja: jalankan `hris-toolsstart-db.ps1`.
- Semua perintah Laravel memakai `APP_ENV=hrislocal`; tes memakai `APP_ENV=hristest` dan `phpunit.hris.xml`.
- Aplikasi tidak mau berjalan kalau ada koneksi database yang bukan ke laptop ini.
- Scheduler dan tes lama yang memakai database tidak dijalankan.
- **Sebelum serah terima:** `.env` project Laravel asli tersimpan di git. Tim IT perlu mengganti password database dan rahasia lain
  di file itu, lalu menghapus file itu dari git dan riwayatnya.

## Kemajuan Tahap 2

| Bagian | Isi | Status |
|---|---|---|
| 2A-1 | 10 tabel, enkripsi nomor, API untuk 64 daftar master | **Selesai** |
| 2A-2 | API karyawan dan 5 bagian data pendukung (keluarga, pendidikan, kartu identitas, kontak darurat, pengalaman kerja), dengan cakupan data di server | **Selesai.** Rekening, PTKP/BPJS, dan bagian lain (misalnya pelatihan dan bahasa) dibuat di 2B |
| 2A-3 | API 7 jenis transaksi (PCN, termination, pelanggaran, award, Other Income & Deduction, Salary by Schedule, pinjaman) sampai Approve, dan nomor otomatis | **Selesai.** Semua 57 tes HRIS lolos. Aturan khusus setiap modul dibuat di 2B |
| 2B-1 | Aturan, Post, dan Unpost untuk pelanggaran, award, Other Income & Deduction, Salary by Schedule, dan pinjaman | **Selesai.** Semua 69 tes HRIS lolos, termasuk permintaan yang dikirim bersamaan |
| 2B-2a | Aturan, Post, dan Unpost untuk termination dan PCN | **Selesai.** Hasil 9.216 kombinasi PCN sama dengan 3100. Post dan Unpost sudah dites lewat layar 3200 |
| 2B-2b | SK gaji: gaji pokok dan item Individual berdasarkan tanggal berlaku, terenkripsi | **Selesai di server.** Semua 97 tes HRIS lolos. Layarnya dikunci di 3200 sampai salary template karyawan dan Salary by Criteria tersambung |
| 2B-2c | New Employee, serta rekening, PTKP, KPP, template PPh, dan BPJS karyawan | **Selesai di server**, di branch `feat/hris-backend-next`. Semua 112 tes HRIS lolos, tetapi belum dibandingkan langsung dengan 3100. Layar, upload, dan 3200 belum memakainya |
| 2B-3 | **PPh21 Final** untuk termination yang diproses setelah payroll. Aturannya sama dengan `37zp-pph21final.js` di 3100: hanya memakai bulan yang sudah dibayar, dan hasil payroll tidak berubah. Dikerjakan bersama mesin pajak di Tahap 4, dan kolomnya diajukan lebih dulu | Belum |
| 2C-1 | Layar HRIS di port 3200: login, 62 daftar master, data karyawan (hanya lihat), dan 7 jenis transaksi. Lima jenis bisa sampai Post dan Unpost; PCN dan termination baru sampai Approve. Upload transaksi ikut tersambung | **Selesai.** Sudah diuji di browser dengan data contoh, termasuk hak akses, data yang bertabrakan, dan upload yang terputus |
| 2C-2 | Layar lain disambungkan setelah modulnya siap di server. Menu yang belum tersambung dikunci | Belum |

- Port 3200 diisi dari salinan **backup November terbaru** (keputusan terakhir pemilik, 01-12-2026). File `hris_backup_23-11-2026.json` dibuat pada 01-12-2026
  pukul 21.03. Payroll Januari-Oktober sama persis dengan backup final. Payroll November belum dibuat. Isi 35 karyawan baru yang dicek,
  33 pinjaman, 12 termination, dan 8 pelanggaran cocok dengan file sumbernya.
- **Migrasi ditunda atas permintaan pemilik (01-12-2026) sampai backend 3200 selesai.** Pemilik tetap mengisi data di 3100, jadi backup yang
  diimpor harus dibuat lagi dan dicek ulang saat migrasi. Selama pengerjaan, backend diuji dengan data contoh di `hris_test`.
- **Usulan impor (menunggu persetujuan):** isi data tidak diubah, termasuk kode yang tidak ada di master. Kode itu dicatat dalam laporan dan
  tidak bisa dipilih untuk data baru. Dari data organization-job title yang ganda, 3 baris berlebih yang isinya sama tidak diimpor.
- Pemilik meminta backend diselesaikan dulu dan **semua nominal gaji dienkripsi**. Rancangannya di [BACKEND-ENKRIPSI-GAJI.md](BACKEND-ENKRIPSI-GAJI.md)
  sudah disetujui dan dipasang (76 tes HRIS lolos). Kunci disimpan pemilik lewat `Simpan Kunci Gaji.cmd`.
- `PayrollLock` (backend) belum punya data payroll untuk dibaca. Begitu tabel payroll dibuat di Tahap 4, Post dan Unpost yang memakainya
  berhenti dengan error sampai kelas itu dihubungkan ke tabel tersebut.
- Batas cicilan dan tenor umum di Loan Policy **dihapus** atas permintaan pemilik. Kalau nanti diperlukan, batas tenor diatur per jenis pinjaman.
- Pilihan dari master bisa diisi kode atau nama, dan yang disimpan adalah namanya. Tipe PCN khusus sistem (`r_system` = Yes) ditolak. Aturan ini
  sama di 3100 dan backend (77 tes HRIS lolos).
- Aturan upload PCN di 3100 yang harus ikut dibuat di 2B-2: nilai usulan yang sama dengan nilai sekarang berarti tidak berubah, tanggal kontrak
  yang berbeda dari hitungan HRIS ditolak, dan kolom kontrak hanya boleh diisi untuk perpanjangan kontrak.
- Surat peringatan (keputusan terakhir pemilik, 01-12-2026, sama dengan Blue): Issue Date pada atau setelah tanggal cut-off dipotong mulai bulan
  berikutnya. Tingkat P3 saat ini memotong 2 bulan. Aturan ini bisa diubah lewat `sp_start` dan `cutoff` di Payroll Policy, dan sama di 3100 dan server.
- Jaminan Pensiun: usia pensiun 59 tahun untuk 2025-2027 dan 60 tahun mulai 2028 (PP 45/2015 Pasal 15). Iuran dipotong sampai bulan usia itu
  tercapai. Pasal yang dibaca tidak menyebut bulan iuran terakhir. Pilihan ini mengikuti Pasal 19 ayat (3) (manfaat dihitung mulai tanggal 1 bulan
  berikutnya) dan payroll Blue. Di 3100 sudah diterapkan; di server dibuat di Tahap 4. Sebelum payroll Januari 2028, ubah usia di master BPJS TK.
- Layar 3200: kode penghubungnya `prototype/server/39-hris-server.js`. Build dilakukan oleh `scripts/build-hris-server.mjs` ke `dist-server/` (tidak masuk
  git) dan **tidak mengubah file 3100**. Data dan draf form tidak disimpan di browser; hanya waktu aktivitas terakhir yang disimpan. Nama tenaga
  kerja asing tidak ikut di build ini. Kode master dari 3100 masih ikut dan diperiksa sebelum serah terima.
- Kalau ada fungsi yang mengubah data tetapi belum tersambung, perubahannya dikembalikan dan muncul pesan `Not saved`.
- PTK Rule dan PPh 21 Template hanya bisa dilihat karena formnya belum punya kolom kode. Salary Template, Salary by Criteria, dan daftar
  pelanggaran per tingkat belum tersambung.
- SK gaji (keputusan pemilik 01-12-2026): payroll memakai gaji yang berlaku di bulannya. SK boleh diinput atau di-upload lebih awal, tetapi tidak bisa
  di-Approve atau di-Post sebelum Effective Date. 3100 memakai tanggal laptop, sedangkan server memakai tanggal Jakarta. SK yang berlaku di tengah
  bulan dihitung untuk bulan penuh; gaji pokok dan item sama.
- `base_salary` di server adalah gaji pokok sebelum SK pertama dan tidak berubah saat SK di-post. Saat migrasi, kalau karyawan sudah punya SK gaji
  pokok yang di-post, isi kolom ini dengan gaji sebelum SK tersebut (`upah_lama` dari SK yang pertama kali di-post), bukan gaji terbaru.
- PCN mengikuti aturan yang sama (keputusan pemilik 01-12-2026). Server menolak Approve dan Post sebelum Effective Date. Payroll dan THR di 3100 juga
  memakai data kerja pada akhir bulannya (`37zr-pcndate.js`). Mesin payroll di server (Tahap 4) harus melakukan hal yang sama dengan `undo_data` PCN.
- Mode UAT sementara di 3200 sudah dibuat dan diisi (`BACKEND-UAT-3200-KOLOM.md`, `PANDUAN-UAT-3200.md`). Data disimpan terenkripsi di
  `uat_records`, tetapi perhitungannya masih di browser. Modul server ditutup selama mode ini aktif. Semua 105 tes HRIS lolos. Tahap 2B-2c sampai
  Tahap 7 belum selesai.
- Selama UAT, modul baru dikerjakan di branch backend `feat/hris-backend-next` dalam folder kerja sementara. Folder `hris-backend` yang dipakai
  3200 tidak diubah. Branch ini hanya digabungkan kalau diminta pemilik.
- Unpost New Employee di server tidak menghapus data: karyawannya disembunyikan dan NIK-nya tetap dipesan sampai transaksinya dibatalkan. Post lagi
  membuat data karyawan baru. Perubahan langsung setelah Post tidak ikut terbawa, sama seperti di 3100. Unpost ditolak kalau ada transaksi lain
  atau payroll yang sudah di-Post.
- Pemilik menyetujui `BACKEND-KOLOM-SISA.md` (02-12-2026), lalu meminta semua modul diselesaikan tanpa persetujuan per tahap. Kalau ada aturan
  yang belum jelas, ikuti 3100 dan catat di laporan akhir.
- **Sudah ada di server (branch `feat/hris-backend-next`, belum dipakai 3200):** New Employee dan data karyawan, payroll, THR, PPh21 Final, Transfer dan
  Payment, pelunasan pinjaman, TP Rate tahunan, setoran BPJS dan pajak, cuti, absensi, lampiran, 41 master tambahan, 21 modul umum, data laporan, dan
  impor backup 3100.
- **Hasil pencocokan dengan 3100:** payroll Oktober 531/531 karyawan dan 1.162/1.162 item. Dari 7 data uji (Oktober-Februari), 16.807 dari 16.809
  hasil sama; dua lainnya selisih Rp1. THR yang ada di kedua sisi sama 837/837. Di satu jenis THR, server menghitung 2 karyawan lebih banyak,
  kemungkinan karena data uji hanya mengubah kode jenis karyawan, bukan namanya. PPh21 Final sama 95/95, dan data laporan Januari-Oktober
  sama 5.535/5.535.
- **Belum:** layar 3200 untuk modul baru, file bank dan e-Bupot lewat layar 3200, perbandingan isi setiap laporan, uji paralel, dan pemeriksaan keamanan
  akhir.
- Transaksi database memakai REPEATABLE READ (bawaan MariaDB). Proses yang membaca banyak data setelah menunggu giliran, misalnya payroll, wajib
  memakai `HrisController::fresh()` supaya membaca data terbaru.
- Generate payroll di server hanya mengganti hasil perusahaan yang dipilih dan sesuai akses pengguna. Di 3100, hasil perusahaan lain yang belum
  di-Post ikut terhapus.
- Ikuti 3100, tetapi perlu dicek pemilik: pinjaman yang dilunasi di bulan cicilan pertama masih dipotong satu cicilan, dan termination yang masih Open
  sudah membuat pajak bulan itu dihitung sebagai bulan terakhir.
- Data master belum diisi. Datanya masuk saat impor Tahap 3.
- `resources/hris/schema.json` (backend) dibuat dari field di 3100. Kalau field di 3100 berubah, file ini juga harus diperbarui.
- **`HRIS_DATA_KEY`, `HRIS_HASH_KEY`, `HRIS_AUDIT_KEY`, `HRIS_SALARY_KEY`, dan `HRIS_SALARY_OLD_KEYS` (kalau ada) wajib dibackup terpisah dari database.** Tanpa `HRIS_DATA_KEY`, nomor
  yang sudah dienkripsi tidak bisa dibuka lagi.

## Data master yang perlu diputuskan sebelum impor (Tahap 3)

Dicek dari salinan backup final Oktober, lalu dicek lagi dari backup terbaru (01-12-2026). Datanya belum diubah. Masalah kode, kolom wajib
yang kosong, dan data ganda di tabel ini masih ada. Selain itu, tanggal akhir 5 data Salary by Schedule kosong, padahal wajib untuk data baru.

| Daftar | Jumlah | Masalah |
|---|---|---|
| Hubungan organization-job title | 87 | Kode job title tidak ada di master |
| Hubungan organization-job title | 93 | Kode lokasi tidak ada di master |
| Hubungan organization-job title | 19 | Kode organization tidak ada di master |
| Hubungan organization-job title | 3 | Data ganda |
| Hubungan organization-lokasi | 21 lokasi, 15 organization | Kode tidak ada di master |
| Organization | 16 | Jenis organization kosong, padahal wajib |
| Job title (pendidikan minimum) | 330 | Isinya `D3`, sedangkan pilihan di master misalnya `DIPLOMA` |
| Komponen gaji | 14 | Metode `System` diatur oleh sistem, bukan pilihan di form |
| Aturan tingkat pelanggaran | 13 | Kode grup bisnis dan kode pelanggaran tidak ada di master |
| Komponen gaji pinjaman | 6 | Kode jenis pinjaman tidak ada di master |
| Jenis pinjaman | 1 | Grup jenis pinjaman kosong, padahal wajib |

## Keputusan pemilik (29-11-2026)

| Hal | Keputusan |
|---|---|
| Backend | Laravel 11 yang sudah ada (`api-new-hris-ai`) |
| Database | Database MariaDB **baru** khusus HRIS; database lama tidak dipakai dan tidak diubah |
| Login | Akun dan password khusus HRIS, dijaga di server |
| Data | Data di port 3100 sudah final untuk Oktober 2026. Patch dan backend tidak boleh mengubahnya |

## Alur utama

1. Halaman login mengirim akun dan password ke Laravel. Kalau benar, server membuat sesi.
2. Setiap permintaan diperiksa: sesi, hak akses menu dan tombol, lalu cakupan data (perusahaan, lokasi, golongan).
3. Layar membaca dan menyimpan data lewat API. Setiap data punya nomor versi, jadi dua orang tidak bisa saling menimpa.
4. Payroll dihitung **di server**. Browser hanya menampilkan hasilnya.
5. Setiap perubahan dicatat di audit: siapa, kapan, serta nilai sebelum dan sesudahnya.

## Yang sudah ada dan dipakai

- `routes/api.php`: route WebHris dimuat di dalam grup yang diperiksa `ValidateBearerToken` (login tim). Grup ini tidak diubah.
- `config/database.php`: beberapa koneksi MariaDB. Satu koneksi baru ditambahkan; yang lama tetap.
- `app/Services`, `tests/`: tempat dan gaya kode yang diikuti.
- `new-hris-ai/prototype/src`: aturan hitung yang dipakai sebagai acuan (port 3100).

## Hasil pemeriksaan laptop (01-12-2026)

- PHP, Composer, MariaDB, dan Docker belum ada. Ruang disk cukup, dan port 3200 serta 3307 kosong.
- **`DB_HOST` di `.env` project Laravel mengarah ke server lain.** Project itu juga punya tugas terjadwal. Jangan menjalankan
  Laravel, tes, migrasi, atau scheduler dengan `.env` tersebut.
- Disetujui 01-12-2026: salinan git lokal `C:\Users\santr\Downloads\hris-backend` dengan branch baru, tanpa `.env` lama,
  dan hanya terhubung ke database di `127.0.0.1`.
- Folder `vendor` belum lengkap dibandingkan `composer.lock`. Download program dan paket sudah disetujui dan selesai.
- Daftar kolom Tahap 1 ada di [BACKEND-TAHAP1-KOLOM.md](BACKEND-TAHAP1-KOLOM.md) dan sudah disetujui.

## UAT di 3100 selama backend dibuat

| | UAT | Backend |
|---|---|---|
| Alamat | Port 3100 | Port 3200 |
| Data | Di browser yang dipakai UAT | Database lokal baru, diisi dari **salinan** backup |
| Dipakai untuk | Proses dan temuan sehari-hari | Pembuatan dan pengujian |

1. Pengerjaan backend tidak mengubah data 3100. Data baru di 3100 juga tidak otomatis masuk ke backend.
2. Temuan UAT diperbaiki dulu di 3100. Perubahan aturan dicatat, dibuat kasus ujinya, lalu ditambahkan ke PHP.
3. Oktober 529/529 tetap menjadi acuan. November ditambahkan sebagai acuan kedua setelah hasilnya final.
4. Sebelum pindah, ada waktu mulai pindah yang disepakati. UAT di 3100 dihentikan sementara, backup terakhir diimpor, lalu
   jumlah data dan nilainya dicocokkan. Setelah itu data hanya diisi di satu tempat, supaya tidak ada dua versi.

## File baru yang diusulkan (nama masih usulan)

| File | Isi |
|---|---|
| `config/database.php` | Koneksi baru `hris` |
| `database/migrations/hris/*` | Tabel database baru |
| `routes/hris.php` | Semua alamat API HRIS, terpisah dari route tim |
| `app/Http/Middleware/Hris/HrisSession.php`, `HrisAccess.php` | Pemeriksaan sesi, lalu hak akses dan cakupan data |
| `app/Http/Controllers/Hris/AuthController.php` | Login, logout, ganti password |
| `app/Http/Controllers/Hris/RecordController.php` | Baca dan simpan data, dengan validasi dan nomor versi |
| `app/Http/Controllers/Hris/WorkflowController.php` | Approve, Post, Unpost, Unapprove |
| `app/Http/Controllers/Hris/PayrollController.php` | Generate, Post, Unpost, Ungenerate, Transfer, Payment |
| `app/Services/Hris/Payroll/*` | Mesin hitung: gaji dan prorata, item gaji, TP, BPJS, PPh 21 (TER, gross-up, dan final), pinjaman |
| `app/Console/Commands/HrisImport.php`, `HrisCompare.php` | Memasukkan backup 3100, lalu mencocokkannya |
| `tests/Unit/Hris/*`, `tests/Feature/Hris/*` | Tes otomatis |

Frontend: `prototype/src/39-hris-server.js` (penghubung ke API baru) dan halaman login berpassword. Versi yang tersambung
dijalankan di **port 3200**. Port 3100 tetap terpisah dan datanya tidak disentuh.

## Tabel database baru

- **Tabel khusus** untuk data yang penting atau banyak dihitung: akun, sesi, grup dan hak akses, audit, karyawan,
  transaksi berstatus (PCN, SK, pelanggaran, pendapatan dan potongan lain, pinjaman), proses payroll, serta hasil per karyawan
  dan per item.
- **Satu tabel umum berversi** untuk master dan setting yang sederhana. Bentuk datanya divalidasi di server.
- Nilai uang disimpan sebagai angka desimal. Hasil payroll yang sudah di-post dikunci.
- Daftar kolom lengkap diserahkan untuk disetujui sebelum Tahap 1 membuat tabel.

## Login dan keamanan

- Password di-hash (Argon2id atau bcrypt) dan tidak pernah disimpan atau ditampilkan sebagai teks biasa.
- Password awal acak, hanya sekali pakai, dan wajib diganti saat login pertama. Claude tidak membuat atau mengetik password pengguna.
- Panjang minimum dan masa berlaku mengikuti Security Policy. Akun dikunci sementara setelah beberapa kali salah.
- Sesi memakai cookie `HttpOnly`, `Secure`, dan `SameSite`, dengan perlindungan CSRF. Logout, reset password, dan akun nonaktif mengakhiri semua sesi.
- Hak akses diperiksa **di server**, bukan hanya dengan menyembunyikan tombol. Akun pengguna tidak punya akses langsung ke database.
- Server wajib memakai HTTPS. Secret hanya disimpan di konfigurasi server, tidak di git.

## Tahapan dan syarat lulus

| Tahap | Pekerjaan | Syarat lulus |
|---|---|---|
| 0 | Pasang PHP, Composer, dan MariaDB lokal; jalankan tes yang aman (tanpa database bersama atau server) | Laravel jalan di laptop, hanya bisa diakses dari laptop |
| 1 | Database baru, login, hak akses, audit | Login salah, akun terkunci, akun nonaktif, dan akses di luar hak semuanya ditolak server |
| 2 | API data untuk semua menu yang dipakai, approval, dan port 3200 | Data tetap ada saat dibuka dari dua browser; perubahan yang bertabrakan ditolak dengan pesan jelas |
| 3 | Migrasi backup final Oktober 2026 | Jumlah baris dan isi setiap tabel cocok; backup asli tidak berubah |
| 4 | Mesin payroll PHP | **Oktober 529/529** per item, PPh 21 Rp2.679.394.594; riwayat Januari-September tidak berubah; THR, karyawan resign, dan pajak Desember ikut diuji |
| 5 | Posting, Transfer, Payment, file bank, laporan, upload | Hasil laporan dan file sama dengan 3100 |
| 6 | Satu bulan paralel, beberapa pengguna bersamaan, uji keamanan, backup dan restore | Selisih 0, atau setiap selisih dijelaskan dan disetujui; restore berhasil |
| 7 | Persiapan GitHub dan server | Data pribadi dihapus dari kode **dan riwayat commit**; panduan instalasi lolos uji di server uji |

Tahap berikutnya dimulai setelah tahap sebelumnya lulus. Server utama baru disambungkan setelah Tahap 7 dan persetujuan tertulis.

## Risiko

- Aturan payroll tersebar di banyak file JavaScript yang saling melapisi. Versi PHP ditulis per aturan dan dibandingkan per karyawan dan per item.
- Pembulatan JavaScript dan PHP bisa berbeda (termasuk untuk angka negatif), jadi aturannya dibuat satu fungsi bersama dan diuji.
- Aturan baru di 3100 setelah pekerjaan ini dimulai harus ikut ditambahkan ke versi PHP. Kasus uji bersama mencegah ada yang terlewat.
- Versi PHP, MariaDB, ekstensi, cron, HTTPS, dan backup di server utama perlu dikonfirmasi tim IT.
- Nama karyawan asing ada di kode frontend dan riwayat commit. Project tidak boleh di-push sebelum Tahap 7.

## Yang disiapkan tim IT

1. Server uji: versi PHP (minimal 8.2) dan MariaDB, ekstensi PHP, serta batas memori dan waktu proses.
2. Satu database baru dan akunnya, dengan hak hanya untuk database itu.
3. Domain dan HTTPS untuk frontend dan API, akses cron, serta email untuk reset password.
4. Jadwal backup, lokasi penyimpanan di luar server, dan uji restore.
