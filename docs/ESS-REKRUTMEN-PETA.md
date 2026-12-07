# Peta ESS dan Rekrutmen ke HRIS (04-12-2026)

Sumber: kode GitHub rekan (ESS cd08da5, Rekrutmen 548f8ec), dibaca saja. Kolom di bawah ditebak dari kode; **struktur pasti tetap perlu dari IT**.

## Cara kerja kedua aplikasi
- Keduanya membaca database lama HRIS **langsung** (nama database + tabel, misalnya `hr_master_2026.mst_biodata`), di server MySQL yang sama dengan database mereka sendiri.
- HRIS baru punya database sendiri (`hris_local`), dengan bentuk tabel yang lain.
- **Rencana:** di server yang sama dibuat database `hr_master_2026`, `hr_transaksi_2026` dan `payroll` yang isinya **view** (tampilan baca saja) dari data HRIS, dengan nama tabel dan kolom lama. Aplikasi rekan tidak perlu diubah. Fitur HRIS yang sedang UAT tidak disentuh.
- Gaji di HRIS terenkripsi, jadi slip gaji untuk ESS (`trn_gaji_final`) tidak bisa berupa view: HRIS menyalin slip yang sudah **Posted** ke tabel itu.

## Rekrutmen
| Database lama | Tabel yang dibaca | Dari HRIS |
|---|---|---|
| hr_master | mst_biodata, mst_perusahaan, mst_lokasi, mst_posisi, mst_posisi_detail, mst_tingkat_jabatan, mst_tipe_karyawan, mst_provinsi, mst_kota, mst_institusi_pendidikan, mst_struktur_organisasi_detail (+ mst_kop_surat, mst_logo_perusahaan, users) | karyawan dan master HRIS |
| hr_transaksi | trn_posisi, trn_detail_perusahaan, trn_struktur_organisasi, trn_bank_perusahaan, trn_riwayat_detail_perusahaan, trn_riwayat_tipe_karyawan, trn_hari_libur | struktur organisasi, bank perusahaan, riwayat karyawan, hari libur |
| payroll | trn_cutoff_period | periode payroll HRIS |

- **Sudah jadi:** kirim kandidat ke New Employee HRIS (`/hris-bridge`, dites, terpasang lokal, mati sampai `HRIS_BRIDGE=on`).
- Login HR: token api-users-new (`hris_web`), NIK harus ada sebagai user HRIS.

## ESS
| Database lama | Jumlah tabel | Isi |
|---|---|---|
| hr_master | 27 | biodata, master organisasi, posisi, agama, kota, pendidikan, status nikah; juga **users, personal_access_token, notification** (milik ESS, jadi tabel biasa, bukan view) |
| hr_transaksi | 13 | keluarga, pendidikan, pengalaman kerja, kartu identitas, riwayat posisi/jabatan/tipe karyawan/perusahaan, hari libur |
| payroll | 4 | mst_komponen_gaji, trn_cutoff_period, trn_gaji_final, trn_gaji_final_detail (slip: disalin) |
| ess_transaction / ess_master | 76 | cuti, izin, dinas, medical, absensi, shift, cuti bersama: **milik ESS**, tetap di database ESS |
| bsc, informance, talent_development | 34 | KPI, talent: sistem lain, bukan HRIS |

### Keputusan (data dua arah), disetujui 04-12-2026
HRIS juga punya cuti, medical, perjalanan dinas, absensi dan cuti bersama, dan payroll HRIS memakai data itu. Pengajuan yang **sudah disetujui** di ESS masuk ke HRIS: HRIS menarik pengajuan yang approved dari ESS tiap beberapa menit (cuti, izin, medical, dinas, absensi), dan modul yang sama di HRIS untuk karyawan dibuat baca saja agar tidak dobel.

## Yang dibutuhkan dari IT
1. Struktur (tanpa data) `hr_master_2026`, `hr_transaksi_2026`, `payroll`, `ess_transaction`, `ess_master`, `talent_recruitment`: `mysqldump --no-data`.
2. Izin membuat database lokal dengan nama-nama itu untuk uji.
3. Alamat API ESS untuk aplikasi mobile (atau APK uji).

## Sudah jadi untuk ESS
- **Cuti** (`php artisan hris:ess-pull`, otomatis tiap 5 menit, mati sampai `HRIS_ESS=on`): cuti yang final di ESS menjadi Schedule Leave & Absence yang Posted di HRIS. Hari potong gaji menjadi "Absence (unpaid)", hari lainnya "Annual Leave". Dibatalkan di ESS: di HRIS di-unpost dan dibatalkan. HRIS tidak menulis apa pun ke ESS.
- Setelan: `HRIS_ESS_CONNECTION` (baca saja ke database ESS), `HRIS_ESS_PREFIX` (mis. `ess_transaction.`), `HRIS_ESS_USER` (user HRIS yang tercatat sebagai pembuat), `HRIS_ESS_FROM` (tanggal paling awal, default 2026-12-01).
- Izin, medical, dinas, absensi: menunggu struktur database ESS dari IT.

## Database lama di komputer ini (04-12-2026)
- Dibuat dari db.zip IT, tanpa awalan `u1043214_`: hr_master_2026, hr_transaksi_2026, ess_transaction, talent_recruitment, psikotes, talent_development, hr_access. Struktur saja tersimpan di `Downloads\hris-legacy-schema\structure`.
- Data bawaan dump sudah dikosongkan (karyawan, user, token, kandidat, hasil psikotes, transaksi ESS). Yang tetap ada hanya setelan aplikasi: role/hak akses, bank soal psikotes, form dan template rekrutmen.
- `php artisan hris:legacy-sync` (otomatis tiap 5 menit saat `HRIS_LEGACY=on`) mengisi hr_master dan hr_transaksi dari HRIS: 21 master, 693 karyawan, posisi organisasi, riwayat perusahaan, tipe karyawan dan tingkat jabatan.
- **Belum ada di HRIS, jadi kosong:** atasan karyawan (HRIS tidak punya data atasan), rekening bank perusahaan, NPWP (terenkripsi di HRIS), login (users/token api-users-new). 361 dari 451 posisi organisasi menunjuk ke department yang tidak ada di master Department Location HRIS.
- **Berikutnya untuk ESS:** keluarga, pendidikan, kartu identitas, pengalaman kerja.
- **payroll_2026 dan ess_master** (data-ess-untuk-ai.zip dari IT, 04-12-2026): dibuat dengan cara yang sama. 89 tabel payroll dan 38 tabel ess_master; hanya setelan (mst_*) yang dimuat. Gaji, PPh, pinjaman, BPJS per karyawan dan semua trn_* dikosongkan, juga setelan yang berisi data per karyawan (NPWP perusahaan + penandatangan, golden ticket, akses khusus dinas, pengecualian cuti bersama, template medical per karyawan, approval cuti potong gaji). Endpoint rekrutmen payroll-components sekarang jalan.
- **5 tabel yang tidak ada di dump** (mst_detail_perusahaan, mst_jabatan, mst_organisasi, mst_pengguna, trn_riwayat_pekerjaan): menurut IT kode lama yang tidak dipanggil route mana pun; tidak perlu dibuat. Jabatan dan lokasi dibaca lewat trn_riwayat_posisi → trn_posisi → trn_department.
