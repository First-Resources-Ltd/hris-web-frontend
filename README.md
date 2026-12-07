# web-hris

**Cara menjalankan HRIS dan membuat login pertama:** lihat `SETUP.md` di repo **hris-backend** (letakkan kedua repo berdampingan: `hris-backend` dan `hris-web-frontend`).

# web-hris (Next.js)

Tampilan HRIS adalah **design yang sudah di-review dan di-comment** (prototipe). Kodenya ada di `prototype/src`
dan dijalankan apa adanya di dalam Next.js, jadi yang dites sama persis dengan yang disetujui.

- `prototype/src/` semua layar (satu-satunya sumber design; comment yang di-"compile" diterapkan di sini).
- `prototype/build.mjs` menggabungkan sumber itu menjadi `public/hris/app.js` + `app.css` (untuk Next.js)
  dan `dist-review/index.html` (satu file untuk link review).
- `src/app/page.tsx` halaman Next.js yang memuat layar-layar tersebut.

Perintah: `npm run dev` (lokal), `npm run build` (hasil statis di `out/`), `npm run build:hris` (hanya membangun layar).

## Data

Saat ini layar memakai data contoh di browser (data master asli dari web pertama, nama karyawan fiktif).
Penyambungan ke api-hris (Laravel) dikerjakan per modul: setiap modul yang sudah tersambung membaca dan menyimpan
ke database lewat API, modul yang belum tetap memakai data contoh. Status per modul ada di `../BACKEND-CHANGES.md`.
