# HRIS di server (untuk tim IT)

Di laptop, HRIS dijalankan `scripts/serve-hris.mjs`: program Node kecil + server PHP bawaan (sekarang 8 proses).
Itu **hanya untuk satu komputer**. Di server, gantinya **Nginx + PHP-FPM** dengan file di folder ini.

| File | Isi |
|---|---|
| `nginx-hris.conf` | HTTPS, header keamanan yang sama dengan port 3200, hanya `/hris-api` diteruskan ke PHP |
| `php-fpm-hris.conf` | Pool PHP-FPM: 32 proses, memori 768 MB, batas 120 detik |

## Langkah (Ubuntu LTS, PHP 8.3, MariaDB 10.11 / MySQL 8)

1. Paket: `nginx`, `php8.3-fpm` dengan ekstensi `mysql mbstring intl zip gd xml bcmath`, OPcache aktif, `composer`, `mariadb-client` (untuk backup).
2. Layar (dibangun di komputer build dengan Node.js): `node scripts/build-hris-server.mjs`, lalu salin `server-ui/` dan `dist-server/hris.js`, `dist-server/hris.css` ke `/srv/hris/app/`.
3. Backend: salin `hris-backend` ke `/srv/hris/backend`, lalu `composer install --no-dev --optimize-autoloader`.
4. `.env` di backend (hanya bisa dibaca `www-data`). Nilai rahasia **dibuat oleh IT**, tidak disalin dari laptop, kecuali kunci data yang dipindahkan:
   - `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`
   - `DB_*`: user database khusus HRIS, bukan root
   - `HRIS_ORIGIN=https://hris.example.co.id` (alamat persis yang dibuka user)
   - `HRIS_COOKIE_SECURE=true`, `HRIS_LOCAL_ONLY=false`, `HRIS_UAT_MODE=false`, `HRIS_LEGACY_API=false`
   - `HRIS_SALARY_KEY`, `HRIS_DATA_KEY`, `HRIS_HASH_KEY`, `HRIS_AUDIT_KEY` (simpan salinannya di vault; kunci hilang = data terenkripsi tidak terbaca)
   - `HRIS_BACKUP_DIR` (folder backup, di luar folder program) dan `HRIS_DUMP_BIN` (lokasi `mariadb-dump`/`mysqldump`)
   - `CACHE_STORE=database` (batas login dan kunci dibagi oleh semua proses PHP)
5. `php artisan hris:migrate`, lalu `php artisan hris:first-admin <user_id> "<nama>" --file=<file baru>` untuk Administrator pertama (password sekali pakai ditulis ke file itu, lalu wajib diganti saat login pertama), lalu `php artisan config:cache`.
6. Pasang `php-fpm-hris.conf` dan `nginx-hris.conf` (ganti nama domain, sertifikat, dan folder), `nginx -t`, restart `php8.3-fpm` dan `nginx`.
7. Cek: `https://hris.example.co.id/hris` terbuka; `/api/...`, `/.env`, `/storage/...` menjawab 404; header `Content-Security-Policy` dan `Strict-Transport-Security` ada.

## Catatan
- Backup di server dibuat oleh IT secara terjadwal, misalnya cron harian: `0 2 * * * cd /srv/hris/backend && php artisan hris:backup --keep=30` (file `.sql.gz` di `HRIS_BACKUP_DIR`, backup lebih dari 30 hari dihapus). Salin juga ke lokasi lain. Tombol backup di program hanya untuk instalasi UAT lokal.
- Jumlah proses: mulai 32 untuk 5.000–10.000 karyawan (16 vCPU / 32 GB); turunkan untuk server kecil (±60–100 MB per proses sibuk).
- Windows Server juga bisa: Nginx for Windows atau IIS + `php-cgi.exe` (FastCGI) dengan beberapa proses. Header dan aturan alamat sama dengan `nginx-hris.conf`. Belum diuji.
- File ini belum diuji di server Linux sungguhan: coba dulu di server Test sebelum produksi.
