# Aturan Payroll: HRIS Lama → HRIS Baru (3200 / 3300)

Dokumen kerja bersama tim. Isinya aturan hitung gaji yang ditemukan dari HRIS lama (backup DB 02-12-2026), cara HRIS baru menjalankannya, file kode yang mengatur, dan setting yang bisa diubah user lewat layar.

- Terakhir diperbarui: 07-12-2026
- Status: lokal, belum di-push.

## 1. Lingkungan

| Port | Isi | Keterangan |
|---|---|---|
| 3200 | Aplikasi HRIS (UAT) | Data UAT. Diubah hanya oleh user lewat UI. |
| 3300 | Aplikasi yang sama dengan isi backup HRIS lama | Master, karyawan dan salary dari backup; transaksi hanya 2026. Dipakai untuk uji kesamaan hitung. |

- 3200 dan 3300 memakai backend yang sama.
- Jan–Jun 2026 dianggap **data migrasi**: backup tidak memuat upload (Other Income) untuk bulan-bulan itu.
- Uji kesamaan engine dilakukan pada **Jul–Okt 2026**.
- Payroll Nov/Des dijalankan sendiri oleh user di aplikasi.

## 2. Lokasi kode

**Backend** — `C:\Users\santr\Downloads\hris-backend`, branch `feat/hris-backend`:

| File | Tugas |
|---|---|
| `app/Services/Hris/Payroll/Engine.php` | Rumus gaji per karyawan per bulan: item, kriteria, BPJS, PPh 21, THP |
| `app/Services/Hris/Payroll/PayrollData.php` | Membaca master, setting dan data karyawan untuk engine |
| `app/Services/Hris/LegacyFullImport.php` | Mengubah data HRIS lama menjadi data HRIS baru (impor 3300) |
| `app/Console/Commands/HrisFullImport.php` | Perintah `php artisan hris:full-import` (`--dry` = uji tanpa menyimpan) |
| `resources/hris/schema.json` | Daftar field setiap master/setting |

**Frontend (layar)** — `C:\Users\santr\Downloads\new-hris-ai\prototype\src`, branch `feat/nextjs-migration`. Setelah mengubah layar, jalankan `node scripts/build-hris-server.mjs`.

| File | Layar |
|---|---|
| `37n-kriteria2.js` | Payroll Setup → Kriteria Gaji |
| `37h-paysetup.js` | Payroll Setup → BPJS TK |
| `33-pphmethod.js` | PPh Template |
| `37k-uat2.js` | Salary History (semua item individual) |

## 3. Aturan

Setiap aturan ditulis dengan pola yang sama: **aturan HRIS lama → di HRIS baru → setting (bisa diubah user)**.

### 3.1 SK Gaji (Salary Decision) adalah satu paket utuh

- **HRIS lama:** `trn_komponen_gaji` per tanggal efektif berisi seluruh paket gaji. Item yang tidak ada lagi di SK terbaru berarti **sudah berhenti**. Item bernilai 0 juga berarti berhenti.
- **HRIS baru:**
  - Importer menulis SK per tanggal sebagai paket.
  - Item yang ada di SK sebelumnya tetapi hilang di SK baru ditulis bernilai **0** (= berhenti).
  - Engine membaca SK terakhir sampai akhir bulan payroll (`PayrollData::individual`).
- **Kode:** `LegacyFullImport::decisions()`, `PayrollData::individual()`.

### 3.2 Item Editable di SK dibayar setiap bulan, dan upload menggantikannya

- **HRIS lama:** item bermetode *Editable* yang ada di SK dibayar setiap bulan sebesar nilai SK. Upload bulan itu (`trn_penyesuaian_gaji` / Other Income), termasuk upload bernilai 0, menggantikan nilai SK.
- **HRIS baru:** `Engine::items()` membayar item Editable dari SK, kecuali ada upload bulan itu (`PayrollData::hasUpload`).
- **Setting:** Metode item di master Komponen Gaji (`metode` = Editable / Individual / ...).

### 3.3 Item Kriteria Gaji dibayar dari SK

- **HRIS lama:** item kriteria (contoh I03 Acting, I08, I11, I13, I14, I26, I28, I54) **hanya dibayar bila ada di SK terakhir**, sebesar nilai SK. Tabel kriteria hanya dipakai untuk mengisi nilai saat SK dibuat.
- Bukti data Okt 2026:
  - Item kriteria yang dibayar tetapi tidak ada di SK: **0**.
  - Ada di SK, bernilai ≠ 0, tetapi tidak dibayar: hampir nol.
  - Nilai bayar sama dengan nilai SK: lebih dari 98%.
- **HRIS baru:** setting baru **Paid from Salary Decision** (`dari_sk`) di Kriteria Gaji:
  - **Yes** → bayar nilai SK terakhir. Tidak ada di SK atau bernilai 0 berarti tidak dibayar. Upload bulan itu menggantikannya.
  - **No** → nilai dihitung dari tabel kriteria (level, lokasi, tipe, POH ≠ Location, dst.).
- Importer mengisi **Yes** untuk semua kriteria dari HRIS lama.
- **Kode:** `Engine::criteria()`, `PayrollData::criteriaOf()`.
- **Setting:** Payroll Setup → Kriteria Gaji → *Paid from Salary Decision*.

### 3.4 Kriteria yang dibayar lewat Salary by Schedule

- **HRIS lama:** kriteria dengan `is_schedule` yang punya jadwal (contoh I10, I17, I63) dibayar dari `trn_jadwal_gaji`.
- **HRIS baru:** setting **Paid by Salary by Schedule** (`jadwal`) = Yes. Kriteria hanya menentukan siapa yang boleh menerima; nilainya diambil dari Salary by Schedule.
- Importer mengisi Yes bila HRIS lama punya minimal 10 jadwal untuk item itu.

### 3.5 Kondisi "POH ≠ Location"

- **HRIS lama:** `table_referensi` berisi `trn_poh!=`, artinya hanya karyawan yang POH-nya berbeda dari lokasi kerja yang mendapat item ini.
- **HRIS baru:** teks kriteria diawali "POH ≠ Location + ..." (`PayrollData::criteriaOf` dan `placeOf`). Kondisi ini dipakai bila *Paid from Salary Decision* = No.

### 3.6 Potongan terjadwal

Potongan dari Salary by Schedule (contoh koperasi) mengurangi gaji; engine membuatnya bernilai negatif.

### 3.7 PPh 21: item kena pajak per PPh Template

- **HRIS lama:** daftar item kena pajak ditentukan per template (`mst_template_pph_detail_gaji`).
  - UMUM tidak mengenakan pajak pada banyak tunjangan (contoh I10, I26, I54, I77).
  - EXPAT memakai item gross-up, termasuk I01.
  - TRAINEE tidak punya daftar, sehingga tidak ada yang kena pajak.
- **HRIS baru:** field **Taxable items** (`pph_items`) di PPh Template, berisi daftar kode. `NONE` = tidak ada yang kena pajak.
- Metode template:
  - **Gross** bila I01 bukan item gross-up;
  - **Gross Up** bila semua item gross-up;
  - selain itu **Mix**.
- Bruto dan pemisahan pajak hanya menghitung item kena pajak, tanpa I52.
- **Kode:** `PayrollData::taxItems()`, `Engine` (bagian bruto/split).
- **Setting:** PPh Template → *Taxable items*.
- TKA tetap memakai PPh 21, tidak PPh 26 (keputusan user 04-12-2026).

### 3.8 BPJS: kepesertaan mengikuti tanggal

- **HRIS lama:** BPJS dipotong selama bulan payroll masih berada dalam masa kepesertaan (`trn_bpjs_tk` / `trn_bpjs_kes`, `tanggal_membership` s/d `tanggal_akhir`).
- **HRIS baru:** kepesertaan yang sudah berakhir (status Inactive dengan tanggal akhir) **tetap dihitung** untuk bulan-bulan sampai tanggal akhirnya.
- Sebelum perbaikan ini, sekitar 195 karyawan yang keluar pada Okt/Nov tidak terpotong BPJS di bulan terakhirnya.
- **Kode:** `PayrollData` (pembacaan `employee_assignments`), `PayrollData::membership()`.

### 3.9 BPJS TK: dasar upah (Wage Base Formula)

- **HRIS lama:** `mst_bpjs_tk.formula`:
  - **Salary Template** → gaji pokok ditambah item dasar BPJS.
  - **Job Level** → nilai tetap per job level (`mst_bpjs_tk_job_level`). Dipakai untuk TRAINEE / MAGANG, contoh TRAINEE B1 = 3.451.584; tarif hanya JKK + JK.
  - **Highest UMP vs Salary** → gaji, tetapi minimal UMP lokasi payroll (contoh AVIATION, MILL CARBON).
- **HRIS baru:** BPJS TK punya field **Wage Base Formula** (`formula`) dan **Wage Base per Job Level** (`level_base`, format `A1=3451584; B1=3451584`). Setelah itu tetap berlaku **Minimum Wage Base** (`min_gaji`).
- **Kode:** `Engine::bpjs()`.
- **Setting:** Payroll Setup → BPJS TK.
- Batas JP (`maks_gaji_jp`) dan umur JP (`maks_umur_jp`) mengikuti setting.
- JP untuk TKA mengikuti setting "JP for Foreign Workers".

### 3.10 BPJS Kesehatan

Dasarnya gaji penuh sebulan, dibatasi `premi_maks`. Template "by UMR" memakai UMR lokasi payroll.

### 3.11 D05 / D07

D05 dan D07 adalah pengimbang (offset) iuran perusahaan; di HRIS baru menjadi kontribusi perusahaan.

### 3.12 THR / Bonus 2026

Di HRIS lama, THR dan Bonus 2026 masuk ke bulan gaji (bukan run terpisah). Untuk HRIS baru, lihat konsep THR/Bonus (formula komponen + masa kerja; pajak dulu, lalu finalisasi bulanan).

## 4. Cara menguji kesamaan (3300)

1. Impor ulang 3300 dari backup:
   ```
   APP_ENV=hrisfull php artisan hris:full-import
   ```
2. Jalankan skrip perbandingan (hanya membaca, tidak menyimpan). Skrip ini menghitung ulang setiap bulan dengan engine dan membandingkannya dengan payroll lama, per item, BPJS, PPh dan THP.
3. Catatan:
   - Proses impor dan perbandingan memberatkan database. 3200 ikut lambat dan login 3300 gagal selama impor berjalan.
   - Data pribadi (nama, NIK) tidak ditulis ke dokumen atau ke git.

## 5. Hasil (THP sama persis dengan HRIS lama)

| Bulan | Awal | Setelah aturan 3.1–3.3 | Setelah aturan BPJS 3.8–3.9 |
|---|---|---|---|
| Jul 2026 | 2.326 / 3.065 | 2.601 | 2.850 (93%) |
| Agu 2026 | 2.481 / 3.122 | 2.751 | 2.942 (94%) |
| Sep 2026 | 2.640 / 3.143 | 2.838 | 2.979 (95%) |
| Okt 2026 | 2.779 / 3.152 | 2.990 | 3.068 (97%) |

## 6. Masih terbuka

| Topik | Perkiraan | Catatan |
|---|---|---|
| BPJS TK, dasar per Salary Template (`mst_bpjs_tk_formula`) | 7–23 / bulan | HRIS lama memakai daftar item per (template gaji, kode BPJS); baru ada untuk SILVER. HRIS baru memakai tanda *BPJS base* per item. |
| BPJS Kes untuk karyawan tanpa data kepesertaan | ±14 / bulan | HRIS baru menganggap peserta bila tidak ada data; HRIS lama tidak memotong. |
| I01 prorata karyawan baru / keluar | 35–60 / bulan | Aturan hari prorata perlu dicocokkan. |
| I30, I32, I15 (Leave Travel Allowance) | kecil | Belum dianalisis. |
| PPh 21 | 63–122 / bulan | Sebagian ikut selisih di atas; Agu–Sep ada selisih besar (±350–390 jt) yang perlu dicek. |
