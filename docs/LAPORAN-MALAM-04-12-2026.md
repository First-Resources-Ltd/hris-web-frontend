# Laporan malam 04-12-2026 (untuk dibaca pagi)

## Selesai malam ini (tes server hijau, build 3200 OK, commit lokal; belum push)
| # | Item | Hasil |
|---|---|---|
| 1 | Menu "Performance Allowance, Prorate & Leave Travel Check" | Disembunyikan dari menu; tetap ada di Report Center › Checks dan checklist closing payroll |
| 2 | Salary Item Category | Master baru (Payroll › Setup). Salary Item dapat kolom **Category** dan **Show on Salary Slip** |
| 3 | Rekap Upah / Non Upah | Item satu kategori digabung menjadi satu kolom bernama kategori |
| 4 | Salary Slip | Pilih jenis slip **Upah / Non Upah / THR**; filter Company, Location, Organization, nama; isi slip dari baris slip yang disimpan payroll di server; item "Show on Salary Slip = No" dan iuran BPJS bagian perusahaan tidak dicetak; cetak tercatat di audit |
| 5 | Delete transaksi | Transaksi **Open yang belum pernah di-approve** (mis. PTKP Changes) sekarang bisa di-Delete; yang pernah di-approve tetap pakai Cancel. Record modul juga (endpoint baru) |
| 6 | Setup locking | Sudah berlaku di server: master tidak bisa dihapus (pakai Inactive), kode tidak bisa diubah, master Inactive tidak bisa dipilih di data baru |
| 7 | Reminder Setup | Menu baru: jenis pengingat + jumlah hari sebelum. Tambahan jenis **Birthday** dan **Work Anniversary** (muncul hanya jika di-setup). Jenis yang Inactive tidak tampil |
| 8 | Tunjangan Tidak Tetap Rate | Alur **Save → Approve → Post**; yang sudah Approved hanya bisa diubah setelah Unapprove; bulan yang sudah dibayar tetap terkunci |

Catatan: layar 3200 belum saya lihat langsung (login butuh password Anda). Semua dicek lewat tes server + build.

## UAT mandiri
- Tes otomatis server: lihat hasil di bawah (seluruh modul, termasuk tarik cuti ESS dan jembatan Rekrutmen → New Employee).
- UAT lewat layar 3200 **tidak bisa** saya lakukan tanpa login. Usul: pagi ini Anda login, lalu saya pandu cek per menu (atau buat akun uji khusus, password Anda yang isi).
- Sejak 03-12 saya tidak mengubah data 3200 tanpa izin tertulis Anda. Karena itu saya juga tidak membuat akun atau data uji di 3200.

### Daftar UAT layar untuk pagi (disusun dari aturan yang Anda tetapkan selama ini)
| Modul | Yang dicek | Aturan Anda |
|---|---|---|
| Master & Setup | Pilihan di form dan upload berasal dari master (kode/nama); master Inactive tidak bisa dipilih; tidak ada Delete | Master menentukan semua pilihan |
| Upload | Template Excel polos seperti contoh Anda; error muncul di HRIS, bukan di Excel; hasil Post dibandingkan dengan isi file (NIK, nilai) | Template sederhana; bandingkan dengan sumber |
| Transaksi karyawan (11 jenis) | Save → Approve → Post, Unpost, Cancel dengan alasan, Delete hanya yang Open & belum di-approve | Gaya alur Anda |
| PTKP Changes | Delete record PTKP/2027/0001 (Open) sekarang bisa | Temuan Anda malam ini |
| Payroll bulanan | Generate → Post → Payment; Not paid (rekening nonaktif) dibayar satu per satu; slip Upah/Non Upah/THR | Payroll dijalankan Anda lewat UI |
| Pajak | TKA tetap PPh 21; pajak final Desember 12 karyawan transfer dicek sebelum payroll Desember | Keputusan Anda |
| Laporan & Excel | Semua unduhan Aptos Narrow 10, header wrap; rekap per kategori | Standar Anda |
| Facecard | Judul = Business Group, isi pendidikan/riwayat terisi | Temuan 04-12 |
| Offboarding | Termination Post → Clearance + Exit Interview otomatis | Temuan 04-12 |
| Reminders | Reminder Setup per jenis & hari | Malam ini |
| Skala | Daftar besar memakai paging server (3.000–5.000 karyawan) | Syarat skala |

## ESS: status koneksi
| Bagian | Status |
|---|---|
| Cuti dari ESS → HRIS | Selesai, dites (mati sampai `HRIS_ESS=on`) |
| Izin, medical, perjalanan dinas, absensi | **Tertahan**: struktur database `ess_transaction` belum ada dari IT (zip kemarin hanya `payroll_2026` dan `ess_master`) |
| API ESS / APK mobile | **Tertahan**: alamat API / APK uji dari IT |
| Data atasan (superior) | **Tertahan**: dari IT |

## Rekrutmen: status merge
| Bagian | Status |
|---|---|
| Kandidat dari aplikasi rekrutmen rekan → New Employee HRIS | Selesai, dites (mati sampai `HRIS_BRIDGE=on`) |
| Menu rekrutmen lama milik HRIS | Masih ada. Keputusan 04-12: diganti aplikasi rekan. Perlu konfirmasi: **sembunyikan menu rekrutmen HRIS sekarang**, atau tunggu aplikasi rekan terpasang? |
| Struktur `talent_recruitment` | **Tertahan**: dari IT |

## Pengecekan alur dibanding gaya Anda (Save → Approve → Post, Cancel dengan alasan, Inactive bukan Delete)
Sudah sesuai: semua transaksi karyawan (11 jenis), PTKP Changes, Variable Allowance Rate, Payroll (Generate → Post → Payment), Offboarding.
Training Record, Performance Appraisal, PDR Result: list biasa (data historis), dibiarkan.

## Dikerjakan setelah jawaban Anda (malam 04-12, lanjutan)
| Jawaban Anda | Hasil |
|---|---|
| 1. PPh 21 Bonus seperti THR | **Bonus** dibuat: THR Setup dengan Type **Bonus** dan basis **Amount per employee (Bonus Amounts)**. Menu baru **Bonus Amounts** (Payroll › Salary Process): isi atau **Upload Excel** (template tersedia), lalu Approve → Post. Lalu **THR & Bonus** › Generate → Post → Payment. Pajak dihitung persis seperti THR. Slip jenis "THR / Bonus" |
| 3. Judul bahasa Inggris, item dari tipe Individual | Menu menjadi **Variable Allowance Rate** dan **Variable Allowance Rate (Exceptions)**. Form memilih **Salary Item** dari item metode Individual (tanpa Basic Salary). Payroll memakai rate item yang di Payroll Policy diset sebagai item TP/IK; rate lama (TP+IK) tetap berlaku |
| 5. Save Approve Post, bisa diatur jadi Save & Approve | Payroll Policy › Approval & Posting: pilihan **Approve then Post** / **Post on approval** untuk C&B Diary, Variable Allowance Rate (Exceptions), THR Setup dan Bonus Amounts. Payroll hanya memakai yang sudah Post (Active). Data lama yang sudah Active tidak berubah |
| Bahasa Inggris | Semua nama menu, judul, kolom dan label form yang masih bahasa Indonesia sudah diganti (mis. Rekap Upah → Wage Recap & Detail, PPh Pesangon → PPh 21 Severance, Golongan → Job Level Group, Tgl Dokumen → Document Date). Slip: Wage / Non-Wage / THR / Bonus. Nama resmi tetap (PPh 21, BPJS Kesehatan, PTKP) |
| Delete PTKP Changes | Transaksi Open yang belum pernah di-approve bisa di-Delete |

### Contoh Anda nomor 2 (sudah tertampung)
- **Salary by Schedule** (Subsidi tempat tinggal tiap Mei): Start Date 1 Mei, Interval 12 bulan → masuk payroll Mei setiap tahun.
- **Salary by Criteria** (Biaya Lokasi, Transport & Meal): Salary Item + kombinasi kriteria (mis. lokasi, level) + jumlah per kombinasi.
- **C&B Diary** (Biaya Phone Santri): per karyawan, item, Fixed amount atau Not paid, tanggal mulai dan akhir.

## Pertanyaan untuk pagi
1. **"Payment 01 Jul"** pada Subsidi tempat tinggal: dihitung di payroll Mei tapi **ditransfer 1 Juli** (ditahan dulu), atau dibayar di **payroll Juli**? Jawaban ini menentukan apakah perlu fitur tanggal bayar terpisah.
2. **Panduan (Guide)**: 19 halaman panduan masih bahasa Indonesia. Diterjemahkan ke bahasa Inggris juga?
3. **Judul di file Excel laporan** (mis. "Rekap PPh21 … Periode …") sengaja masih bahasa Indonesia agar sama dengan Blue untuk perbandingan. Diganti bahasa Inggris juga?
4. **Menu Rekrutmen bawaan HRIS**: aplikasi rekrutmen rekan Anda akan menggantikannya. Menu rekrutmen di HRIS **disembunyikan sekarang**, atau **dibiarkan dulu** sampai aplikasi rekan terpasang di server?

## Hasil tes server
**OK: 179 tes, 4.465 pengecekan, semua lulus** (termasuk tarik cuti ESS, jembatan Rekrutmen, payroll, pajak, akses, audit).
Tes setelah perubahan lanjutan: **OK: 181 tes, 4.500 pengecekan, semua lulus**. Build 3200 OK. Semua commit lokal, belum push.
