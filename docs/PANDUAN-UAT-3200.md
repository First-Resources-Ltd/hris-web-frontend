# Panduan UAT di port 3200 (backend aktif)

Sejak 2 Desember 2026, 3200 memakai backend: setiap simpan, approve, post, upload dan generate langsung diproses dan dicek
oleh server, dan payroll dihitung di server. Data awal: data Oktober 2026 (payroll Oktober 531 karyawan sama dengan 3100;
529/529 tanpa dua karyawan yang masih menunggu konfirmasi), dengan master dan setting dari backup `hris_backup_01-12-2026.json`.
Transaksi dan payroll November belum ada. Data di 3100 terpisah dan tidak berubah; input baru hanya di 3200.

Menu yang masih terkunci atau berbeda dari 3100 tertulis di `docs/BACKEND-STATUS.md`.

## 1. Buka pertama kali

1. Buka folder `new-hris-ai`, lalu klik dua kali **Mulai HRIS Server Lokal.cmd**. Jendela hitam harus **tetap terbuka** selama HRIS dipakai.
2. Di jendela itu, isi **User ID** (disarankan sama dengan User ID di 3100) dan **Full name**. Ini membuat akun Administrator.
3. Notepad menampilkan password sementara. Login di `http://127.0.0.1:3200`, lalu buat password sendiri.
4. Klik **Open HRIS**. Setelah bisa masuk, hapus file password sementara. Lokasinya tertulis di jendela hitam.

Untuk membukanya lagi, klik dua kali file yang sama, lalu login. User ID tidak perlu dibuat lagi.

## 2. Sebelum upload transaksi November

1. **Payroll Oktober masih berstatus Posted.** Buka Monthly Salary, pilih Oktober 2026, klik **Prepare Transfer**, lalu konfirmasi pembayaran.
   Setelah itu, bulan aktifnya November.
2. Di Other Income & Deduction ada satu data November **I61 (satu karyawan)** berstatus Open. Data ini sudah ada di backup
   Oktober. Cek dan batalkan kalau tidak diperlukan, supaya tidak dobel.
3. Tambahkan dulu master yang masih kurang, misalnya organisasi dan job title baru, supaya upload PCN tidak ditolak.

## 3. Urutan upload

1. New Employee: upload, Approve, lalu Post.
2. PCN, mulai dari Effective Date yang paling lama. Setelah itu Termination.
3. SK gaji, Salary by Schedule, pinjaman, pelanggaran, dan award.
4. Other Income & Deduction, termasuk TP.
5. Payroll November: Generate, cek hasilnya, lalu Post.

SK dan PCN boleh di-upload lebih awal, tetapi baru bisa di-Approve dan Post mulai Effective Date.

## 4. Yang perlu diperhatikan

- Pakai **satu tab HRIS saja**. Kalau data diubah dari tab lain, halaman lama berhenti menyimpan dan meminta F5. Data dari tab lain
  tidak tertimpa. Setelah F5, cek lagi perubahan terakhir.
- Kalau muncul pesan merah **NOT SAVED**, jangan tutup atau muat ulang halaman. Cek dulu jendela hitamnya. HRIS akan mencoba menyimpan lagi.
- Kalau tidak ada aktivitas selama 30 menit, HRIS otomatis keluar. Simpan form yang sedang diisi sebelum meninggalkan laptop.
- Setelah selesai, unduh satu backup dari **UAT & Data Migration › Download backup**. File ini **tidak terenkripsi**, jadi simpan di
  tempat yang aman.
- Restore backup dimatikan di 3200, supaya data tidak tertimpa tanpa sengaja.
- Hanya Administrator yang bisa login. Pengguna yang dibuat di User Manager belum bisa login ke 3200.

## 5. Yang belum ada

Backend belum selesai. Perhitungan dan aturan transaksi masih berjalan di browser dengan kode yang sama dengan 3100. Server menangani
login, akses Administrator, penyimpanan terenkripsi, dan catatan setiap penyimpanan. Mode ini hanya untuk UAT di laptop, bukan untuk
produksi. Jangan bagikan folder `hris-backend` dan `hris-tools`.
