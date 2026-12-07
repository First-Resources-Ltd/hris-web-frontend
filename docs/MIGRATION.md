# Migrasi prototype → Next.js (App Router + TypeScript + React)

Status: **rencana disetujui; fondasi + percontohan `/agama` selesai (sesi 0).** Lihat §7 untuk status terkini,
sisa pekerjaan, dan masalah yang ditemukan.
Branch: `feat/nextjs-migration` (dari `main` @ `6643202`).

## 1. Kondisi sekarang (hasil pembacaan kode)

- `prototype/src/*.js` (±1,3 MB) digabung oleh `prototype/build.mjs` menurut `prototype/order.mjs` menjadi
  `public/hris/app.js` + `app.css`. `src/app/page.tsx` memuat skrip itu di `/` dan mengisi `#root` dan `#ov`
  lewat `innerHTML`.
- **Tidak ada routing URL.** Layar aktif disimpan di `S.v`, dan `go(route)` hanya me-render ulang. Refresh selalu
  kembali ke layar awal. Sebuah layar tidak bisa dibuka lewat link.
- **State**: `S` (UI: route, drawer, modal, filter per route `S.P[route]`), `DB` (data per route, disimpan di
  localStorage `informance-hris-proto` untuk layar yang masih memakai data contoh), `CFG[route]` (definisi layar:
  `t` = jenis view, `C` = kolom, `F` = field form, ditambah flag seperti `st`, `tabs`, `acts`, `flt`, `ro`, dll.).
- **Render berlapis.** Fungsi inti (`vList`, `side`, `topBar`, `ph`, `render`, `page`, `inp`, `modalHtml`) dibungkus
  ulang oleh file-file berikutnya (`12-ext`, `13-crystal`, `14-rail`, `18-sidebar`, `19…35-compile*`, `38-api`).
  Tampilan akhir adalah hasil semua lapisan itu, bukan isi `04-engine.js` saja. Karena itu HTML akhir dari bundle
  dipakai sebagai acuan, bukan file sumber satu per satu (lihat §5).
- **API** (`38-api.js`): `api(method, path, q, opt)` dengan Bearer token (`localStorage['hris-api-token']`), retry
  3× untuk GET, timeout 90 detik, `401`/`expired_token` → keluar, dan `success:false` → `Error(message)`.
  `apiMap(route, spec)` dengan `list/key/create/update/del/body/row/after/deps/reload/bulk`. Login lewat
  `POST dev_login {nik}`. Alamat: `NEXT_PUBLIC_API_URL + '/api'` → `https://users-api.example.invalid/api-new-hris-ai/public/api`.
- Setiap modul punya file `api-NN-*.js` yang hanya memanggil `apiMap()` dan membungkus fungsi layar untuk route-nya
  sendiri. Contoh `/agama` (`api-10-system-org.js`): `master('/agama','agama')` →
  `GET agama`, `POST agama`, `PUT agama`, `DELETE agama {kode}`, dan body `{kode, nama, aktif: AK.toN(aktif)}`.

### Ringkasan inventaris (dari `NAV` akhir setelah semua lapisan, 213 layar)

| Modul | Layar | Generik (`t:'list'`) | Custom | Tersambung API | Data contoh |
|---|---|---|---|---|---|
| Dashboard | 1 | 0 | 1 | 1 | 0 |
| Core HR › Personnel Management | 22 | 12 | 10 | 13 | 9 |
| Core HR › Organization Design | 30 | 21 | 9 | 22 | 8 |
| Core HR › Termination | 7 | 1 | 6 | 4 | 3 |
| Payroll › Payroll Management | 15 | 8 | 7 | 12 | 3 |
| Payroll › PPh 21 (Income Tax) | 18 | 14 | 4 | 15 | 3 |
| Payroll › BPJS (Social Security) | 12 | 9 | 3 | 8 | 4 |
| Payroll › Loan Administration | 4 | 2 | 2 | 3 | 1 |
| Time & Benefits › Leave Administration | 4 | 0 | 4 | 2 | 2 |
| Time & Benefits › Time Management | 6 | 5 | 1 | 6 | 0 |
| Time & Benefits › Medical | 9 | 8 | 1 | 9 | 0 |
| Time & Benefits › Business Trip | 18 | 16 | 2 | 18 | 0 |
| Talent › Recruitment | 22 | 19 | 3 | 22 | 0 |
| Talent › Development | 5 | 5 | 0 | 3 | 2 |
| System › Reports | 25 | 3 | 22 | 19 | 6 |
| System › System Manager | 15 | 9 | 6 | 9 | 6 |
| **Total** | **213** | **132** | **81** | **166** | **47** |

Tabel lengkap per route (file asal, file API, endpoint) ada di **Lampiran A**. Tabel itu dibuat otomatis dengan
menjalankan bundle di Node, jadi mencerminkan `NAV`/`CFG`/`APIMAP` yang benar-benar aktif.

**Layar yang masih memakai data contoh** (tidak ada `apiMap`, menampilkan banner "Sample data"):
`/personal_data_change`, `/award_entry`, `/policy_personnel`, `/award_type`, `/id_card_type`, `/jenjang_pendidikan`,
`/other_status_type`, `/other_attribute_type`, `/family_relation`, `/so_setup`, `/building`, `/room`, `/org_level`,
`/org_group`, `/org_add_group`, `/org_room`, `/indirect_command`, `/severance`, `/policy_termination`,
`/severance_setup`, `/policy_payroll`, `/tp_ik_rate`, `/bpc_rate`, `/pph_21`, `/tax_simulation`, `/policy_pph`,
`/bpjs_premium`, `/bpjs_tk_report`, `/policy_bpjs`, `/bpjs_kes_reason`, `/policy_loan`, `/leave_adjust`,
`/policy_leave`, `/performance_appraisal`, `/pa_rating`, `/report_center`, `/tax_check`, `/report_builder`,
`/report_settings`, `/report_category`, `/report_signatory`, `/policy_security`, `/user_manager`, `/user_access`,
`/access_role`, `/audit_trail`, `/uat_data`.
Layar-layar ini dimigrasi paling akhir. Di Next.js layar seperti ini tetap memakai data contoh dengan banner yang
sama, dan tidak boleh ada tabel baru (aturan 4 di `API-CONNECT.md`).

## 2. Pola layar

**A. Generik `t:'list'` (132 layar).** Semua dibangun dari `CFG[route]`:
judul (`ph`) + strip ringkasan (`12-ext`: path modul, jumlah record, chip status, last update) + card berisi
tab opsional (`tabs/ttabs/stabs/ptabs`) + toolbar (cari, filter status `st`, filter `flt/fltm`, periode, tombol
`btn`: Template/Upload/Export, Advance Filter, tombol Add) + aksi massal (`acts`: Approve/Reject/Cancel/Delete/…) +
tabel (kolom `C`, `via` untuk lookup, format otomatis money/date/chip) + pager 10 baris.
Add/Edit memakai **drawer kanan** dengan form dari `F` (`text/area/num/money/pct/date/month/time/email/sel/bool/ref/emp`,
`req`, `sec` untuk judul bagian, `map` untuk field ref yang menyalin kode/nama), validasi `validate()` (wajib, email,
angka, kode ≤ 20 karakter `[A-Za-z0-9._-]`, nama ≤ 100, kode unik), dan select Status Active/Inactive.
Delete memakai modal konfirmasi. Import CSV dan Export CSV memakai modal.
Subset paling sederhana: master kode/nama/aktif (`MS()` di `02-spec.js` + `master()` di `api-10`), contohnya
`/agama`, `/etnis`, `/negara`, `/status_pernikahan`, `/jurusan_pendidikan`, `/unit_bisnis`, `/tipe_lokasi`,
`/tipe_organisasi`, `/komponen_pph`, banyak master `ess_*` dan `recruitment_config/*`.

**B. Custom (81 layar, 60 jenis view di `V[...]`).** Contoh: `pdc` (Personal Data Center), `trx` (11 layar transaksi
dengan workflow), `policy` (9 halaman kebijakan), `bws` (5 workspace bisnis), `org`/`so`/`costruct`/`locset`
(struktur), `payrun`/`thr`/`pph21`/`bpjsprem` (proses), `kanban`/`cnb`/`rdash` (recruitment), `um`/`uacc`/`roles`
(user access), sekitar 20 report (`rter`, `rfinal`, `slip`, …), dan `dash`. Masing-masing perlu komponen sendiri
yang memakai ulang potongan generik (PageHeader, DataTable, Drawer, Modal).

## 3. Arsitektur target

```
src/
  app/
    layout.tsx                 root: font + globals.css
    page.tsx                   "/" = prototype lama (sementara), deep link lewat hash "/#/route"
    (hris)/
      layout.tsx               'use client' shell: AuthGate + Sidebar + TopBar + <main class="wrap">
      agama/page.tsx           satu route Next.js per layar (folder = route; "/__terminasi" → "%5F%5Fterminasi")
      recruitment_config/document/page.tsx  …
    login/page.tsx             halaman login (NIK → dev_login)
  lib/
    api.ts                     port 38-api.js: api(), apiCall(), apiAll(), apiRows(), AK, token/me storage, ApiError
    nav.ts                     tipe + data NAV/SECTS (dibuat otomatis dari bundle, lihat di bawah) + migrated set
    format.ts                  chipFor, rp, dfmt, fmtN, esc → React (ganti string HTML dengan JSX)
    validate.ts                port validate()/applyVals() untuk form generik
  screens/
    types.ts                   ScreenConfig (C, F, flag) + ApiSpec (list/key/create/update/del/row/body/…)
    system/general.ts          config + mapping per layar: salinan persis row/body dari api-*.js
  components/
    shell/Sidebar.tsx, TopBar.tsx, AuthGate.tsx
    PageHeader.tsx, ListStrip.tsx, DataTable.tsx, Pager.tsx, Toolbar.tsx, FormDrawer.tsx (FormDialog),
    Field.tsx, ConfirmModal.tsx, Toast.tsx, Banner.tsx, Icon.tsx (SVG path dari IC)
    MasterListScreen.tsx       layar generik: rakit semua komponen di atas dari ScreenConfig + ApiSpec
  hooks/
    useApiList.ts              load, reload setelah tulis, error + "Try again", deps
```

Aturan yang diikuti:
- `next.config.ts`: `output: 'export'`, `trailingSlash: true`, `images.unoptimized`. Tidak ada API routes,
  server actions, middleware, atau ISR. Semua halaman `'use client'` untuk bagian yang memuat data. Semua fetch
  terjadi di browser.
- **API**: `src/lib/api.ts` menyalin perilaku `38-api.js` 1:1 (retry, timeout, pesan error, 401 → logout, format
  query `k[]`, FormData). Base URL = `NEXT_PUBLIC_API_URL` + `/api`, sama seperti `page.tsx` sekarang.
- **Mapping field**: fungsi `row`/`body` dan endpoint setiap layar disalin persis dari `api-*.js` ke
  `src/screens/**`. Payload hanya berisi kolom tabel. Untuk menjaga ini, saya menambahkan skrip uji paritas
  `scripts/parity.mjs`: skrip itu menjalankan `body()`/`row()` lama (dari bundle) dan yang baru pada baris yang sama
  lalu membandingkan hasilnya. Backend dan tabel tidak diubah.
- **CSS**: satu sumber. `build:hris` sudah menggabungkan `head.html <style>` + `extra.css` → `public/hris/app.css`.
  Saya tambahkan output kedua `src/app/globals.css` (dibuat otomatis, ikut `.gitignore`) yang di-import oleh
  `layout.tsx`. Kelas CSS di React sama persis dengan HTML prototype (`.snav .sbx`, `.ph`, `.lstat`, `.card`,
  `.tbar`, `.tw table`, `.pg`, `.drw`, `.md`, `.btn.p`, `.chip`, …), jadi warna, font, dan spacing identik.
  Setelah prototype dihapus, isi file itu dipindah permanen ke `globals.css`.
- **NAV/SECTS**: tidak diketik ulang. Skrip `scripts/gen-nav.mjs` (dijalankan oleh `build:hris`) mengevaluasi bundle
  seperti `test/api-harness.cjs` dan menulis `src/lib/nav.generated.json`. Satu sumber selama migrasi.
- **Acuan visual**: skrip yang sama bisa menulis HTML akhir sebuah layar dari bundle (misalnya `/agama` dengan
  sidebar, toolbar, drawer terbuka). Komponen React ditulis mengikuti HTML itu elemen demi elemen.

### Hidup berdampingan dengan prototype lama
- Prototype tetap di `/`. Saya tambahkan satu file kecil `prototype/src/39-nextbridge.js` (bukan file design; ikut
  `order.mjs` sesudah `38-api.js`) yang:
  1. membaca `location.hash` saat boot (`/#/kota` → `go('/kota')`) dan menulis hash saat `go()`, sehingga layar lama
     bisa dibuka lewat link dan tahan refresh;
  2. membungkus `go(r)`: kalau `r` ada di daftar route yang sudah dimigrasi (`MIGRATED`, dibuat dari folder
     `app/(hris)`), browser pindah ke `/<route>/` (Next.js).
- Sidebar React: route yang sudah dimigrasi memakai `<Link href="/agama/">`, dan sisanya memakai
  `<a href="/#/kota">` (muat penuh ke prototype).
- Login dipakai bersama karena origin-nya sama: kunci localStorage `hris-api-token` / `hris-api-me` sama dengan
  yang dipakai prototype. Login di salah satu sisi berlaku di sisi lain. Logout menghapus keduanya.
- Setiap commit tetap bisa dipakai: `npm run build` → `out/` berisi `/index.html` (prototype) + `/<route>/index.html`
  (layar Next.js).

## 4. Urutan migrasi (dari yang paling sederhana)

| # | Sesi | Isi | Catatan |
|---|---|---|---|
| 0 | **sesi ini** | Fondasi + **percontohan `/agama`** | shell, login, api.ts, CSS, komponen generik, bridge |
| 1 | berikutnya | System Manager › General Master File sisanya (`/negara`, `/provinsi`, `/kota`, `/etnis`, `/status_pernikahan`) + Education & Bank (`/institusi_pendidikan`, `/jurusan_pendidikan`, `/bank`) | `/kota` 32 ribu baris, perlu cek performa DataTable |
| 2 | | Time Management setup + Business Trip setup (16 master `ess_*`) | semua generik dan tersambung |
| 3 | | Medical setup + Recruitment Setup · Master / Templates | generik, ada field `ref` |
| 4 | | Organization Design master (`perusahaan`, `lokasi*`, `department`, `posisi`, `tingkat_jabatan`, …) | mapping lebih rumit (detail posisi, grup JL) |
| 5 | | Payroll / PPh 21 / BPJS / Loan setup (generik) | |
| 6 | | Personnel Management: setup + transaksi `trx` (workflow, aksi massal) | komponen workflow |
| 7 | | Custom besar: PDC, Search Employee, Organization/Company Structure, workspace `bws`, Termination | satu modul per sesi |
| 8 | | Proses payroll (payrun, THR, PPh 21, BPJS premium, cuti, medical) + Recruitment (kanban, C&B, dashboard) | |
| 9 | | Report (±22 view custom) + Dashboard | |
| 10 | | Layar data contoh (policy, user access, audit, UAT, dll.) → tetap data contoh dengan banner yang sama | |
| 11 | | Hapus prototype, bridge, dan `public/hris`. `globals.css` permanen. `/` → dashboard | |

## 5. Rencana sesi ini (setelah disetujui)

1. **Fondasi**: `next.config.ts` (+`trailingSlash`), `globals.css` dibuat otomatis, `scripts/gen-nav.mjs`,
   `src/lib/api.ts`, `src/lib/nav.ts`, shell `(hris)/layout.tsx` (Sidebar + TopBar sesuai `18-sidebar`/`14-rail`),
   halaman login (NIK → `dev_login`), `AuthGate`, Toast, Icon, dan komponen generik
   (PageHeader, ListStrip, DataTable, Pager, Toolbar, FormDrawer, Field, ConfirmModal, Banner, MasterListScreen).
   Fitur generik yang tidak dipakai `/agama` (tabs, aksi massal, import) dibuat seperlunya dan dilengkapi di sesi
   modul yang membutuhkannya.
2. **Percontohan `/agama`**: config dari `CFG['/agama']` (kolom `kode, nama, created_at, updated_at`, form
   `kode*, nama*` + Status) dan mapping persis dari `api-10-system-org.js`.
3. **Bridge** `39-nextbridge.js` di prototype, dengan `/agama` dialihkan ke Next.js.
4. **Verifikasi**: `npm run build` → `out/`. Login dengan NIK, lalu screenshot `/agama` lama vs baru berdampingan.
   Uji CRUD lewat API dev dengan data `TEST-AGM-01`: list, tambah, ubah nama, hapus, lalu pastikan bersih.
   Uji paritas body/row.
5. **Commit** di `feat/nextjs-migration` (tanpa push dan tanpa merge), lalu perbarui dokumen ini.

## 6. Hal yang perlu diputuskan / diketahui

1. **NIK untuk login**: saya butuh satu NIK karyawan di database dev. Harness memakai `2026010901` sebagai default.
2. **`dev_login` di `the first web`**: menurut `API-CONNECT.md`, endpoint ini hanya aktif di backend lokal dengan
   `DEV_LOGIN=true`. `.env.local` menunjuk ke server remote. Kalau di sana `dev_login` tidak aktif, login dan uji CRUD
   tidak bisa dijalankan, dan saya akan berhenti lalu bertanya.
3. **Uji CRUD menulis ke database dev bersama.** Data uji diberi awalan `TEST-` dan dihapus lagi. Kalau ada aturan
   lain (misalnya jam tertentu), mohon diberi tahu.
4. `npm audit` melaporkan 2 kerentanan (1 moderate, 1 high) di dependensi yang ada. Tidak saya sentuh di sesi ini.
5. Route `/__terminasi`: folder yang diawali `_` adalah folder privat di App Router, jadi foldernya akan bernama
   `%5F%5Fterminasi`. URL-nya tetap `/__terminasi/`.

## 7. Status (diperbarui di akhir setiap sesi)

### Selesai

| Modul / layar | Sesi | Verifikasi |
|---|---|---|
| Fondasi: shell (sidebar, top bar, favourites, zoom, Ctrl K), login NIK, `src/lib/api.ts`, CSS, komponen generik, bridge ke prototype | 0 | build, screenshot, CRUD |
| System Manager › General Master File › **Religion `/agama`** | 0 | build, screenshot, CRUD, paritas |

**Yang dibuat di sesi 0**
- `next.config.ts`: `output: 'export'`, `trailingSlash: true`. `npm run build` menghasilkan `out/index.html`
  (prototype), `out/agama/index.html`, dan `out/login/index.html`.
- `prototype/next-export.mjs` (dipanggil `build:hris`) mengevaluasi bundle dan menulis `src/generated/nav.json`
  (menu, ikon, label), `src/generated/screens.json` (132 layar generik dari `CFG`, dengan label hasil `en()`/`dcols()`,
  field yang dikunci, dan field referensi untuk cek "in use"), serta `src/app/globals.css`. Ketiganya ikut
  `.gitignore`, sehingga sumbernya tetap satu.
- `prototype/src/39-nextbridge.js` (hanya di `public/hris/app.js`, tidak di link review): deep link `/#/<route>`,
  hash ikut layar yang aktif, route yang sudah dimigrasi dialihkan ke Next.js. `localStorage['hris-next-off']='1'`
  mematikan pengalihan. Ini hanya untuk membandingkan layar lama dan baru.
- `src/lib/api.ts`: port 1:1 `api()/apiCall()/apiAll()/AK/apiDefRow`, token bersama (`hris-api-token`), dan
  `dev_login`.
- Komponen: `AppShell` (Sidebar, TopBar, CommandPalette, sesi, zoom), `PageHeader`, `ListStrip`, `DataTable`
  + `Pager`, `FormDrawer`, `Drawer`/`Modal` (dengan zoom form, ×, dan aturan Cancel/Close dari `20-compile3`),
  `MasterListScreen`.
- Perilaku layar generik yang ikut dipindah, termasuk yang ditambahkan prototype lewat DOM setelah `render()`:
  kode dikunci saat edit (`22-compile5`), tombol History dari audit trail browser (`29-audit`), cek "This data
  is in use" + Set Inactive sebelum hapus master (`22-compile5`), "Leave this form?" dan draf otomatis form tambah
  (`19-compile2`), serta zoom form (`22-compile5`/`27-compile8`).
- `scripts/parity.mjs` (`npm run test:parity`): untuk setiap route yang sudah dimigrasi, mapping lama (bundle) dan
  mapping baru (TypeScript) dijalankan pada baris yang sama. Request list/create/update/delete (method, path,
  payload) dan baris layar harus identik. Skrip ini juga gagal kalau route yang dimigrasi belum terdaftar di
  `src/screens/registry.ts`. Uji negatif sudah dicoba: field tambahan di payload langsung terdeteksi.

**Verifikasi sesi 0 (`/agama`)**
- `npm run build` berhasil, dan `out/` dilayani server statis sederhana (seperti shared hosting). Refresh di
  `/agama/` jalan.
- Screenshot berdampingan 1440×900 (Edge headless, NIK `2026010901`): login, list, edit, History, "in use", konfirmasi
  hapus, form tambah, dan "Leave this form?". Semuanya identik kecuali dua perbedaan di bawah (sengaja).
- CRUD lewat UI ke API dev: `POST agama {kode,nama,aktif:1}` → `PUT agama {kode,nama,aktif:0}` →
  `DELETE agama {kode}`, semuanya `success:true`. Setelah selesai API kembali ke 11 baris, tanpa data `TEST`.
- Navigasi dua arah: sidebar baru → `/#/etnis` (prototype), dan sidebar prototype → `/agama/` (Next.js). Login
  dipakai bersama.

### Masalah yang ditemukan
1. **Kolom `kode` di tabel agama hanya 5 karakter, dan backend memotongnya tanpa error.** `TEST-AGM-01` tersimpan
   sebagai `TEST-`. Validasi layar (sama di prototype dan di Next.js) mengizinkan sampai 20 karakter. Tabel dan
   backend tidak diubah (aturan). Usulan: validasi panjang di backend, atau batas panjang per layar di form. Perlu
   keputusan. Data uji di sesi berikutnya memakai kode ≤ 5 karakter (`TEST1`).
2. **Banyak perilaku prototype ditambahkan lewat DOM setelah `render()`** (History, kunci kode, zoom form,
   × di dialog, Cancel dihapus). Perilaku ini tidak terlihat di HTML string, dan baru ketahuan lewat perbandingan
   screenshot. Untuk setiap modul berikutnya, screenshot berdampingan setiap state (list, edit, tambah, dialog)
   wajib dibuat. Daftar hook DOM yang aktif: `14-rail`, `19-compile2`, `20-compile3`, `22-compile5`, `23-compile6`,
   `27-compile8`, `29-audit`, `35-compile9`.
3. **Perbedaan yang disengaja** (perilaku prototype yang keliru dengan API aktif):
   - Cek "in use" hanya menghitung data sungguhan (karyawan dari API) dan layar yang memang masih data contoh.
     Prototype juga menghitung baris contoh dari layar yang sudah tersambung tetapi belum dimuat, misalnya
     "New Employee (1 record)", padahal itu bukan data sungguhan.
   - **Set Inactive** disimpan ke server (`PUT` dengan `aktif:0`). Di prototype perubahan ini hanya mengubah
     salinan di browser dan hilang saat reload.
   - Draf otomatis form tambah dihapus setelah berhasil disimpan. Di prototype draf itu tetap ada untuk layar
     yang tersambung ke API dan ditawarkan lagi di Add berikutnya.
   - Di "Leave this form?", isian tetap ada di belakang dialog. Di prototype isian terhapus oleh re-render, dan
     "Keep editing" kembali ke form kosong.
4. Belum ada di Next.js (dikerjakan saat modul yang membutuhkannya dimigrasi): tabs, aksi massal, Template/Upload/
   Export, Advance Filter, filter `flt`, kolom `via` (lookup), field `ref`/`emp` (picker), dan pencarian karyawan di
   Ctrl K. `MasterListScreen` **menolak** layar yang memakai fitur yang belum ada (error saat dibuka), supaya tidak
   ada layar yang kehilangan fitur tanpa ketahuan.
5. Halaman `/agama` mengimpor `screens.json` utuh (132 layar, ±26 kB). Ini perlu dipecah per layar kalau ukurannya
   jadi masalah.
6. `npm audit`: 2 kerentanan (1 moderate, 1 high) di dependensi yang sudah ada. Belum disentuh.
7. Lingkungan: Git dan Node.js 26 LTS dipasang lewat winget di mesin ini (sebelumnya belum ada).

### Perubahan design: hapus massal (permintaan pengguna, 25 Nov 2026)
Berlaku untuk **semua layar list generik yang barisnya bisa dihapus satu per satu**: 110 dari 132 layar. Tidak
berlaku untuk 22 layar read-only, layar tanpa Add, layar dengan tabs/workflow, atau layar yang sudah punya aksi
massal sendiri.
- Prototype: `prototype/src/37b-bulkdelete.js` (layer baru, file design lama tidak diubah). Polanya sama dengan
  layar yang sudah punya `acts:'Delete'`: kolom checkbox (pilih semua di halaman) dan tombol **Delete (n)** di
  toolbar, lalu konfirmasi "Delete n selected record(s)?". Ikon edit/hapus per baris tetap ada. Layar yang
  tersambung ke API menghapus satu per satu lewat API (`38-api` doBulk), lalu membaca ulang list.
- Master data mengikuti aturan "in use": record yang masih dipakai tidak ikut dihapus. Dialog "Some data is in
  use" menyebut record tersebut dan menawarkan hapus sisanya. Kalau semua yang dipilih masih dipakai, muncul
  "This data is in use" dengan tombol OK.
- Next.js: `DataTable` (kolom pilih) dan `MasterListScreen` (tombol, dialog, hapus berurutan, toast
  "n record(s) deleted.") dengan markup dan teks yang sama.
- Diuji di layar lama dan baru (`/agama`, API dev): dua record TEST dihapus sekaligus, dan pilihan campuran dengan
  AG001 (dipakai 114 karyawan) memunculkan "Some data is in use". Screenshot keduanya identik. Juga diuji di
  Education Level (`/jenjang_pendidikan`, data contoh): 10 baris menjadi 8.

**Temuan: server dev hanya mau menghapus agama yang sudah Inactive.** Kalau masih aktif, jawabannya "Agama is
still active, inactivate it first before deleting". Aturan ini berlaku di layar lama dan baru, untuk hapus satu
maupun hapus massal. Di hapus massal, proses berhenti di record aktif pertama dan pesan server ditampilkan.
Kemungkinan endpoint master lain punya aturan yang sama. Belum diputuskan apakah layar perlu menawarkan
"Set Inactive" untuk banyak record sekaligus.

### Perbaikan: data contoh hilang setiap refresh (API aktif)
Dilaporkan pengguna: data yang dihapus di Education Level muncul lagi setelah refresh. Penyebabnya bug prototype yang
sudah ada sebelumnya, bukan akibat hapus massal, dan mengenai **semua perubahan di semua layar data contoh**:
`save()` (`38-api`) sengaja tidak menyimpan layar yang tersambung ke API. Saat refresh, `load()` (`15-policy`) mengisi
ulang setiap layar yang tidak ada di salinan browser, termasuk layar API. Pengisian itu butuh data karyawan yang belum
dimuat sehingga error. Akibatnya `load()` gagal, dan boot mengganti semua data contoh dengan seed baru.
Perbaikan di `38-api.js`: sebelum `load()`, layar yang tersambung ditandai sebagai list kosong di salinan browser
(datanya tetap dibaca dari server). Sudah diverifikasi: hapus lalu refresh, data tetap terhapus. Layar API (misalnya
Ethnicity, 31 baris dari server) tetap jalan, dan tidak ada error di console.
Efek samping yang diinginkan: cek "in use" di prototype tidak lagi menghitung baris contoh dari layar API yang belum
dimuat. Perbedaan "New Employee (1 record)" antara layar lama dan baru (lihat "Perbedaan yang disengaja") hilang.

### Keputusan tertunda: aturan kode / primary key (semua tabel)
Diminta pengguna: setiap kode/primary key harus punya aturan yang ditetapkan. Pengaturannya menyusul. Sampai saat
itu layar baru memakai aturan prototype (wajib, ≤ 20 karakter, `A-Z a-z 0-9 . _ -`, unik, terkunci setelah dibuat,
tidak bisa dihapus kalau dipakai). Usulan yang menunggu keputusan:
1. Panjang maksimal mengikuti ukuran kolom di database per tabel. Perlu data ukuran kolom dari repo backend/DBA.
2. Karakter tetap `A-Z 0-9 . _ -`, tanpa spasi.
3. Otomatis huruf besar untuk kode baru. Kode lama yang huruf kecil tetap ada.
4. Unik (form + backend). 5. Terkunci setelah dibuat (sudah). 6. Tidak bisa dihapus kalau dipakai (sudah).
7. Backend menolak kode yang terlalu panjang, tidak memotongnya. Ini perubahan backend dan perlu persetujuan.

Selama belum diputuskan, data uji memakai kode ≤ 5 karakter. Kalau ditetapkan, aturan dipasang di validasi form
generik (`src/screens/engine.ts`) dan di prototype lewat file tambahan, lalu dicek oleh `test:parity`.

### Berikutnya
- **Sesi 1**: sisa System Manager › General Master File (`/negara`, `/provinsi`, `/kota`, `/etnis`,
  `/status_pernikahan`) + Education & Bank. `/provinsi` dan `/institusi_pendidikan` butuh field `ref` (picker
  `19-compile2` untuk > 25 opsi), `/kota` berisi 32 ribu baris, dan kolom `via` dibutuhkan untuk lookup nama.
- Cara memigrasi satu layar generik: tambahkan `ApiSpec` di `src/screens/<grup>.ts` (salin persis dari `api-*.js`),
  daftarkan di `src/screens/registry.ts`, lalu buat `src/app/(hris)/<route>/page.tsx` dengan `MasterListScreen`.
  Setelah itu jalankan `npm run build`, `npm run test:parity`, screenshot berdampingan, dan uji CRUD dengan data
  `TEST`.

---

## Lampiran A — Inventaris route (dibuat otomatis dari bundle)

Kolom "File asal" = file yang mendefinisikan `CFG[route]` (`?` = hanya disebut di file itu). "Tulis" =
create / update / delete. "fungsi" = penulisan custom di file API (beberapa endpoint, lihat file-nya).

### Dashboard

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/dashboard` | Dashboard | custom `dash` | 03-spec2.js | api-20-personnel.js | (fungsi) | baca saja |

### Core HR › Personnel Management

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/personal_data_center` | Personal Data Center | custom `pdc` | 03-spec2.js | api-00-core.js, api-10-system-org.js, api-20-personnel.js, api-30-payroll.js | personal_data_center | baca saja |
| `/search_employee` | Search Employee | custom `semp` | 09-pm.js | api-20-personnel.js | (fungsi) | baca saja |
| `/new_employee` | New Employee | custom `trx` | 03-spec2.js, 10-trx.js | api-20-personnel.js | new_employee | fungsi / fungsi / fungsi |
| `/employee_movement` | Personnel Change (PCN) | custom `trx` | 03-spec2.js, 10-trx.js, 16-master.js | api-20-personnel.js, api-30-payroll.js | (fungsi) | fungsi / fungsi / fungsi |
| `/temporary_employee` | Temporary Employee | custom `temp` | 09-pm.js | api-20-personnel.js | (fungsi) | baca saja |
| `/personal_data_change` | Personal Data Change | custom `pdreq` | 23-compile6.js | api-20-personnel.js | **data contoh** |  |
| `/award_entry` | Award | custom `trx` | 09-pm.js, 10-trx.js | – | **data contoh** |  |
| `/trn_pelanggaran` | Violation | custom `trx` | 03-spec2.js, 10-trx.js | api-20-personnel.js | violation | fungsi / fungsi / fungsi |
| `/policy_personnel` | Personnel Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |
| `/pcn_type` | PCN Type | generik | 10-trx.js | api-20-personnel.js | personnel/pcn_type | fungsi / fungsi / fungsi |
| `/tipe_karyawan` | Employee Type | generik | 02-spec.js, 08-rest.js, 09-pm.js, 16-master.js | api-20-personnel.js | tipe_karyawan | `POST tipe_karyawan` / `PUT tipe_karyawan` / `DELETE tipe_karyawan` |
| `/award_type` | Award Type | generik | 09-pm.js | – | **data contoh** |  |
| `/discipline_setup` | Disciplinary Setup | custom `disset` | 17-compile.js | api-20-personnel.js | (fungsi) | baca saja |
| `/pelanggaran` (hid) | Violation Type | generik | 02-spec.js, 16-master.js | api-20-personnel.js | pelanggaran | `POST pelanggaran` / `PUT pelanggaran` / `DELETE pelanggaran` |
| `/tingkat_pelanggaran` (hid) | Sanction Matrix | generik | 02-spec.js | api-20-personnel.js | tingkat_pelanggaran | fungsi / fungsi / `DELETE tingkat_pelanggaran` |
| `/tingkat_peringatan` (hid) | Warning Letter | generik | 02-spec.js, 16-master.js | api-20-personnel.js | (fungsi) | fungsi / fungsi / `DELETE tingkat_peringatan` |
| `/id_card_type` | Identity Card Type | generik | 23-compile6.js | – | **data contoh** |  |
| `/jenjang_pendidikan` | Education Level | generik | 23-compile6.js | – | **data contoh** |  |
| `/other_status_type` | Other Status Type | generik | 35-compile9.js | – | **data contoh** |  |
| `/other_attribute_type` | Other Attribute Category | generik | 35-compile9.js | – | **data contoh** |  |
| `/family_relation` | Family Relation | generik | 36-uat.js | – | **data contoh** |  |
| `/employee_location_history` | Work Location History (migration) | generik | 30-payrule.js? | api-20-personnel.js | personnel/location_history | fungsi / fungsi / fungsi |

### Core HR › Organization Design

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/organization_structure` | Organization Structure | custom `org` | 03-spec2.js | api-10-system-org.js | (fungsi) | baca saja |
| `/so_setup` | SO Setup | custom `so` | 03-spec2.js | – | **data contoh** |  |
| `/company_design` | Company Design | custom `bws` | 22-compile5.js | – | (fungsi) | baca saja |
| `/location_master` | Location Master | custom `bws` | 22-compile5.js | – | (fungsi) | baca saja |
| `/company_structure` (hid) | Company Structure | custom `costruct` | 17-compile.js | api-10-system-org.js | (fungsi) | baca saja |
| `/location_setup` (hid) | Location Setup | custom `locset` | 17-compile.js | api-10-system-org.js | (fungsi) | baca saja |
| `/perusahaan` (hid) | Company | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-30-payroll.js | system_org/perusahaan | sama dg list / `PUT perusahaan` / sama dg list |
| `/detail_perusahaan` (hid) | Company Location | generik | 02-spec.js | api-10-system-org.js | trn_detail_perusahaan | `POST trn_detail_perusahaan_form` / – / `DELETE trn_detail_perusahaan` |
| `/group_bisnis` (hid) | Business Group | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js | grup_bisnis | POST · PUT · DELETE `grup_bisnis` |
| `/unit_bisnis` (hid) | Business Unit | generik | 02-spec.js, 16-master.js | api-10-system-org.js | unit_bisnis | POST · PUT · DELETE `unit_bisnis` |
| `/lokasi` (hid) | Location | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js, api-30-payroll.js | (fungsi) | POST · PUT · DELETE `lokasi` |
| `/lokasi_group` (hid) | Location Group | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-30-payroll.js | lokasi_grup | POST · PUT · DELETE `lokasi_grup` |
| `/tipe_lokasi` (hid) | Location Type | generik | 02-spec.js, 16-master.js | api-10-system-org.js | tipe_lokasi | POST · PUT · DELETE `tipe_lokasi` |
| `/building` (hid) | Building | generik | 22-compile5.js | – | **data contoh** |  |
| `/room` (hid) | Room | generik | 22-compile5.js | – | **data contoh** |  |
| `/organization_design` | Organization Design | custom `bws` | 22-compile5.js | – | (fungsi) | baca saja |
| `/job_level_design` | Job Level | custom `bws` | 22-compile5.js | – | (fungsi) | baca saja |
| `/job_title_design` | Job Title Design | custom `bws` | 22-compile5.js | – | (fungsi) | baca saja |
| `/department` (hid) | Organization (Department) | generik | 02-spec.js, 08-rest.js, 16-master.js | api-10-system-org.js, api-20-personnel.js, api-30-payroll.js, api-60-recruit-dev-sys.js | system_org/department | `POST department_form` / `PUT department_form` / `DELETE department_form` |
| `/trn_department` (hid) | Organization by Location | generik | 02-spec.js | api-10-system-org.js | trn_department | `POST trn_department` / `PUT trn_department` / `DELETE trn_department` |
| `/tipe_organisasi` (hid) | Organization Type | generik | 02-spec.js, 16-master.js | api-10-system-org.js | tipe_organisasi | POST · PUT · DELETE `tipe_organisasi` |
| `/posisi` (hid) | Job Title | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-60-recruit-dev-sys.js | system_org/posisi | `POST posisi` / `PUT posisi` / `DELETE posisi + DELETE posisi_detail + DELETE posisi + POST posisi_detail` |
| `/trn_posisi` (hid) | Job Title by Department | generik | 02-spec.js | api-10-system-org.js | system_org/trn_posisi | `POST trn_posisi_form` / `PUT trn_posisi_form` / `DELETE trn_posisi_form` |
| `/tingkat_jabatan` (hid) | Job Level | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-30-payroll.js | system_org/tingkat_jabatan | `POST tingkat_jabatan` / `PUT tingkat_jabatan` / sama dg list |
| `/org_level` (hid) | Organization Level | generik | 22-compile5.js | – | **data contoh** |  |
| `/org_group` (hid) | Organization Group | generik | 22-compile5.js | – | **data contoh** |  |
| `/org_add_group` (hid) | Organization Additional Group | generik | 22-compile5.js | – | **data contoh** |  |
| `/org_room` (hid) | Organization Room / Building | generik | 22-compile5.js | – | **data contoh** |  |
| `/jl_group` (hid) | Job Level Group | generik | 22-compile5.js | api-10-system-org.js | system_org/jl_group | `POST system_org/jl_group` / `PUT system_org/jl_group` / `DELETE system_org/jl_group` |
| `/indirect_command` (hid) | Indirect Command | generik | 22-compile5.js | – | **data contoh** |  |

### Core HR › Termination

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/employee_termination` | Regular Termination | custom `trx` | 03-spec2.js, 10-trx.js | api-20-personnel.js, api-30-payroll.js | (fungsi) | fungsi / fungsi / fungsi |
| `/mass_termination` | Mass Termination | custom `massterm` | 13-crystal.js | api-20-personnel.js | (fungsi) | baca saja |
| `/severance` | Severance Pay Process | custom `sev` | 13-crystal.js | – | **data contoh** |  |
| `/terminated_employee` | Terminated Employee | custom `termemp` | 13-crystal.js | api-20-personnel.js | (fungsi) | baca saja |
| `/policy_termination` | Termination Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |
| `/severance_setup` | Severance Setup | custom `sevset` | 17-compile.js | – | **data contoh** |  |
| `/__terminasi` | Termination Reason | generik | 03-spec2.js | api-20-personnel.js | terminasi | `POST terminasi` / `PUT terminasi` / `DELETE terminasi` |

### Payroll › Payroll Management

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/payroll_process` | Monthly Salary | custom `payrun` | 03-spec2.js | api-30-payroll.js | (fungsi) | baca saja |
| `/bonus_thr` | THR & Bonus | custom `thr` | 03-spec2.js | api-30-payroll.js | (fungsi) | baca saja |
| `/current_salary` | Current Salary | custom `cursal` | 11-pay.js | api-30-payroll.js | (fungsi) | baca saja |
| `/trn_personal_salary` | Individual Salary Changes | custom `trx` | 03-spec2.js, 11-pay.js | api-30-payroll.js | personal_current_salary | fungsi / fungsi / fungsi |
| `/salary_by_schedule` | Recurring Income | custom `trx` | 02-spec.js, 11-pay.js | api-30-payroll.js | web_hris/payroll/jadwal_gaji | fungsi / fungsi / fungsi |
| `/ScreenSalaryAdjustment` | Other Income & Deduction | custom `trx` | 03-spec2.js, 11-pay.js | api-30-payroll.js | penyesuaian_gaji | fungsi / fungsi / fungsi |
| `/policy_payroll` | Payroll Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |
| `/group_komponen_gaji` | Salary Item Group | generik | 02-spec.js, 16-master.js | api-30-payroll.js | grup_komponen_gaji | `POST grup_komponen_gaji` / `PUT grup_komponen_gaji` / `DELETE grup_komponen_gaji` |
| `/komponen_gaji` | Salary Item | generik | 02-spec.js, 16-master.js | api-30-payroll.js | komponen_gaji | `POST komponen_gaji` / `PUT komponen_gaji` / `DELETE komponen_gaji` |
| `/template_gaji` | Salary Template Designer | generik | 02-spec.js, 16-master.js | api-30-payroll.js | (fungsi) | fungsi / fungsi / fungsi |
| `/employee_template_gaji` | Employee Salary Template | generik | 03-spec2.js | api-30-payroll.js | employee_template_gaji | – / fungsi / – |
| `/kriteria_gaji` | Salary by Criteria | generik | 02-spec.js | api-30-payroll.js | kriteria_gaji | fungsi / fungsi / fungsi |
| `/umr` | Minimum Wage (UMR) | generik | 02-spec.js | api-30-payroll.js | web_hris/payroll/umr | fungsi / fungsi / fungsi |
| `/tp_ik_rate` | TP & IK Monthly Rate | generik | 30-payrule.js | – | **data contoh** |  |
| `/bpc_rate` | BPC Rate | generik | 30-payrule.js | – | **data contoh** |  |

### Payroll › PPh 21 (Income Tax)

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/pph_21` | PPh 21 Process | custom `pph21` | 03-spec2.js | api-40-tax-bpjs.js | **data contoh** |  |
| `/pph_income_master` | Previous Employer Income | generik | 03-spec2.js | api-40-tax-bpjs.js | (fungsi) | fungsi / – / – |
| `/pph_correction` | PPh Correction (Late Termination) | custom `pphfix` | 31-reports2.js | api-40-tax-bpjs.js | pph_21_final | baca saja |
| `/employee_ptkp` | Employee PTKP | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_ptkp | – / fungsi / – |
| `/employee_template_pph` | Employee PPh Method | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_template_pph | – / fungsi / – |
| `/employee_kpp` | Employee KPP | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_kpp | – / fungsi / – |
| `/employee_last_spt` | Last SPT | generik | 03-spec2.js | api-40-tax-bpjs.js | last_spt | `POST last_spt` / fungsi / `DELETE last_spt` |
| `/tax_simulation` | Tax Simulation | custom `taxsim` | 28-tax.js | api-40-tax-bpjs.js | **data contoh** |  |
| `/policy_pph` | PPh 21 Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |
| `/ptkp` | PTKP Master | generik | 02-spec.js | api-40-tax-bpjs.js | ptkp | `POST ptkp` / `PUT ptkp` / – |
| `/pph_pajak` | Tax Bracket | generik | 02-spec.js | api-40-tax-bpjs.js | pph_pajak | `POST pph_pajak` / `PUT pph_pajak` / – |
| `/pph_ter` | PPh TER | generik | 02-spec.js | api-40-tax-bpjs.js | pph_ter | `POST pph_ter` / `PUT pph_ter` / – |
| `/pph_template` | PPh Template | generik | 02-spec.js, 16-master.js | api-40-tax-bpjs.js | (fungsi) | `POST pph_template` / `PUT pph_template` / – |
| `/komponen_pph` | PPh Component | generik | 02-spec.js | api-40-tax-bpjs.js | komponen_pph | `POST komponen_pph` / `PUT komponen_pph` / fungsi |
| `/biaya_jabatan` | Occupational Expense | generik | 02-spec.js | api-40-tax-bpjs.js | biaya_jabatan | `POST biaya_jabatan` / `PUT biaya_jabatan` / – |
| `/pph_pesangon` | PPh Pesangon | generik | 02-spec.js | api-40-tax-bpjs.js | pph_pesangon | `POST pph_pesangon` / `PUT pph_pesangon` / – |
| `/kpp` | KPP Master | generik | 02-spec.js, 16-master.js | api-30-payroll.js, api-40-tax-bpjs.js | kpp | `POST kpp` / `PUT kpp` / fungsi |
| `/npwp_perusahaan` | Company NPWP | generik | 02-spec.js | api-30-payroll.js, api-40-tax-bpjs.js | npwp_perusahaan | `POST npwp_perusahaan` / `PUT npwp_perusahaan` / – |

### Payroll › BPJS (Social Security)

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/bpjs_premium` | BPJS Premium | custom `bpjsprem` | 12-ext.js | api-40-tax-bpjs.js | **data contoh** |  |
| `/bpjs_tk_report` | BPJS TK Upload Files | custom `bpjstk` | 31-reports2.js | api-40-tax-bpjs.js | **data contoh** |  |
| `/employee_bpjs_kesehatan` | BPJS Kesehatan Member | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_bpjs_kes | – / fungsi / – |
| `/employee_bpjs_tk` | BPJS TK Member | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_bpjs_tk | – / fungsi / – |
| `/employee_npp_bpjs_kesehatan` | BU BPJS Kesehatan | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_bpjs_kes | – / fungsi / – |
| `/employee_npp_bpjs_tk` | BU BPJS TK | generik | 03-spec2.js | api-30-payroll.js, api-40-tax-bpjs.js | employee_bpjs_tk | – / fungsi / – |
| `/policy_bpjs` | BPJS Policy | custom `policy` | 36-uat.js | – | **data contoh** |  |
| `/bpjs_kesehatan` | BPJS Kesehatan Template | generik | 02-spec.js, 16-master.js | api-30-payroll.js, api-40-tax-bpjs.js | bpjs_kesehatan | fungsi / fungsi / – |
| `/npp_bpjs_kes` | BU BPJS Kesehatan Master | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-40-tax-bpjs.js | npp_bpjs_kesehatan | `POST npp_bpjs_kes` / `PUT npp_bpjs_kes` / – |
| `/bpjs_tk` | BPJS TK Template | generik | 02-spec.js, 16-master.js | api-30-payroll.js, api-40-tax-bpjs.js | bpjs_tk | fungsi / fungsi / – |
| `/npp_bpjs_tk` | BU BPJS TK Master | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-30-payroll.js, api-40-tax-bpjs.js | npp_bpjs_tk | `POST npp_bpjs_tk` / `PUT npp_bpjs_tk` / – |
| `/bpjs_kes_reason` | BPJS Kesehatan Exemption Reason | generik | 21-compile4.js | – | **data contoh** |  |

### Payroll › Loan Administration

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/employee_loan` | Loan Application | custom `trx` | 03-spec2.js, 11-pay.js | api-30-payroll.js | web_hris/payroll/loans | fungsi / fungsi / fungsi |
| `/policy_loan` | Loan Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |
| `/tipe_pinjaman` | Loan Master | generik | 02-spec.js, 16-master.js | api-30-payroll.js | tipe_pinjaman | `POST tipe_pinjaman` / `PUT tipe_pinjaman` / `DELETE tipe_pinjaman` |
| `/pinjaman_komponen_gaji` | Loan Salary Component | generik | 02-spec.js | api-30-payroll.js | pinjaman_komponen_gaji | fungsi / fungsi / fungsi |

### Time & Benefits › Leave Administration

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/leave_schedule` | Schedule Leave & Absence | custom `trx` | 13-crystal.js | api-50-time-medical-trip.js | (fungsi) | fungsi / fungsi / – |
| `/generate_cuti` | Annual Leave Posting | custom `genleave` | 03-spec2.js | api-50-time-medical-trip.js | (fungsi) | baca saja |
| `/leave_adjust` | Adjust Leave Entitlement | custom `trx` | 13-crystal.js | – | **data contoh** |  |
| `/policy_leave` | Leave Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |

### Time & Benefits › Time Management

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/upload_attendance` | Upload Attendance | custom `upload` | 03-spec2.js | api-50-time-medical-trip.js | (fungsi) | baca saja |
| `/trn_hari_libur` | Holiday Master | generik | 02-spec.js | api-50-time-medical-trip.js | trn_hari_libur | `POST trn_hari_libur` / `PUT trn_hari_libur` / `DELETE trn_hari_libur` |
| `/ess_shift` | Shift | generik | 02-spec.js | api-50-time-medical-trip.js | ess_shift | `POST ess_shift` / `PUT ess_shift` / `DELETE ess_shift` |
| `/ess_shift_detail` | Shift Detail | generik | 02-spec.js | api-50-time-medical-trip.js | ess_shift_detail | `POST ess_shift_detail` / `PUT ess_shift_detail` / `DELETE ess_shift_detail` |
| `/ess_activity` | Activity | generik | 02-spec.js | api-50-time-medical-trip.js | ess_activity | `POST ess_activity` / `PUT ess_activity` / `DELETE ess_activity` |
| `/ess_attendance_correction_setting` | Attendance Correction Setting | generik | 02-spec.js, 16-master.js | api-50-time-medical-trip.js | perusahaan | fungsi / fungsi / – |

### Time & Benefits › Medical

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/ess_medical_request` | Medical Request | generik | 03-spec2.js, 16-master.js | api-50-time-medical-trip.js | (fungsi) | fungsi / fungsi / – |
| `/ess_medical_claim` | Medical Claim Process | generik | 03-spec2.js | api-50-time-medical-trip.js | (fungsi) | – / fungsi / – |
| `/generate_medical` | Generate Medical Balance | custom `genmed` | 03-spec2.js | api-50-time-medical-trip.js | saldo_medical | baca saja |
| `/log_generate_medical` | Generate Medical Log | generik | 02-spec.js | api-50-time-medical-trip.js | log_generate_medical | baca saja |
| `/ess_medical_type` | Medical Type | generik | 02-spec.js | api-50-time-medical-trip.js | ess_medical_type | `POST ess_medical_type` / `PUT ess_medical_type` / `DELETE ess_medical_type` |
| `/ess_medical_plafon` | Medical Limit | generik | 02-spec.js, 16-master.js | api-50-time-medical-trip.js | (fungsi) | `POST ess_medical_plafon` / `PUT ess_medical_plafon` / `DELETE ess_medical_plafon` |
| `/ess_kelas_kamar` | Medical Room Type | generik | 02-spec.js | api-50-time-medical-trip.js | ess_kelas_kamar | `POST ess_kelas_kamar` / `PUT ess_kelas_kamar` / `DELETE ess_kelas_kamar` |
| `/ess_medical_template` | Medical Template | generik | 02-spec.js | api-50-time-medical-trip.js | ess_medical_template | fungsi / fungsi / – |
| `/ess_medical_template_assignment` | Medical Template Assignment | generik | 02-spec.js | api-50-time-medical-trip.js | ess_medical_template_assignment | fungsi / fungsi / fungsi |

### Time & Benefits › Business Trip

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/ess_dinas_reservation` | Business Trip Request | custom `trips` | 03-spec2.js | api-50-time-medical-trip.js | trn_dinas | fungsi / fungsi / – |
| `/ess_transport_accommodation` | Accommodation & Transport | custom `acco` | 03-spec2.js | api-50-time-medical-trip.js | (fungsi) | baca saja |
| `/ess_dinas_trip_type` | Trip Type | generik | 02-spec.js | api-50-time-medical-trip.js | ess_dinas_trip_type | `POST ess_dinas_trip_type` / `PUT ess_dinas_trip_type` / `DELETE ess_dinas_trip_type` |
| `/ess_dinas_route_type` | Route Type | generik | 02-spec.js | api-50-time-medical-trip.js | ess_dinas_route_type | `POST ess_dinas_route_type` / `PUT ess_dinas_route_type` / `DELETE ess_dinas_route_type` |
| `/ess_dinas_request_type` | Request Type | generik | 02-spec.js | api-50-time-medical-trip.js | ess_dinas_request_type | `POST ess_dinas_request_type` / `PUT ess_dinas_request_type` / `DELETE ess_dinas_request_type` |
| `/ess_expense` | Expense | generik | 02-spec.js | api-50-time-medical-trip.js | ess_expense | `POST ess_expense` / `PUT ess_expense` / `DELETE ess_expense` |
| `/ess_dinas_media` | Booking Media | generik | 02-spec.js | – | ess_dinas_media | `POST ess_dinas_media` / `PUT ess_dinas_media` / `DELETE ess_dinas_media` |
| `/ess_dinas_metode_pembayaran` | Payment Method | generik | 02-spec.js | – | ess_dinas_metode_pembayaran | `POST ess_dinas_metode_pembayaran` / `PUT ess_dinas_metode_pembayaran` / `DELETE ess_dinas_metode_pembayaran` |
| `/ess_dinas_kelas_maskapai` | Airline Class | generik | 02-spec.js | – | ess_dinas_kelas_maskapai | `POST ess_dinas_kelas_maskapai` / `PUT ess_dinas_kelas_maskapai` / `DELETE ess_dinas_kelas_maskapai` |
| `/dinas_target_access` | Trip Special Access | generik | 02-spec.js | api-50-time-medical-trip.js | dinas_target_access | fungsi / fungsi / fungsi |
| `/dinas_golden_ticket` | Golden Ticket | generik | 02-spec.js | api-50-time-medical-trip.js | dinas_golden_ticket | fungsi / fungsi / fungsi |
| `/ess_hotel` | Hotel | generik | 02-spec.js, 16-master.js | api-50-time-medical-trip.js | ess_hotel | `POST ess_hotel` / `PUT ess_hotel` / `DELETE ess_hotel` |
| `/ess_dinas_room_type` | Hotel Room Type | generik | 02-spec.js | – | ess_dinas_room_type | `POST ess_dinas_room_type` / `PUT ess_dinas_room_type` / `DELETE ess_dinas_room_type` |
| `/ess_hotel_stars` | Hotel Stars | generik | 02-spec.js | api-50-time-medical-trip.js | ess_hotel_stars | `POST ess_hotel_stars` / `PUT ess_hotel_stars` / `DELETE ess_hotel_stars` |
| `/ess_transport_type` | Transport Type | generik | 02-spec.js | api-50-time-medical-trip.js | ess_transport_type | `POST ess_transport_type` / `PUT ess_transport_type` / `DELETE ess_transport_type` |
| `/ess_transport_location_type` | Transport Location Type | generik | 02-spec.js | – | ess_transport_location_type | `POST ess_transport_location_type` / `PUT ess_transport_location_type` / `DELETE ess_transport_location_type` |
| `/ess_transport_location` | Transport Location | generik | 02-spec.js, 16-master.js | api-50-time-medical-trip.js | ess_transport_location | `POST ess_transport_location` / `PUT ess_transport_location` / `DELETE ess_transport_location` |
| `/ess_transport_operator` | Transport Operator | generik | 02-spec.js | api-50-time-medical-trip.js | ess_transport_operator | `POST ess_transport_operator` / `PUT ess_transport_operator` / `DELETE ess_transport_operator` |

### Talent › Recruitment

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/recruitment_dashboard` | Dashboard | custom `rdash` | 03-spec2.js | api-60-recruit-dev-sys.js | (fungsi) | baca saja |
| `/recruitment_employee_request` | Employee Request (PTK) | generik | 03-spec2.js | api-60-recruit-dev-sys.js | rds/ptk | fungsi / fungsi / – |
| `/recruitment_job_vacancy` | Job Vacancy | generik | 03-spec2.js | api-60-recruit-dev-sys.js | rds/job_vacancy | – / fungsi / – |
| `/recruitment_candidate_database` | Candidate Database | generik | 03-spec2.js | api-60-recruit-dev-sys.js | rds/candidate | fungsi / fungsi / fungsi |
| `/recruitment_candidate_personal_data_center` | Candidate Personal Data Center | generik | 03-spec2.js | api-60-recruit-dev-sys.js | rds/candidate | – / fungsi / – |
| `/recruitment_process` | Recruitment Process | custom `kanban` | 03-spec2.js | api-60-recruit-dev-sys.js | (fungsi) | baca saja |
| `/recruitment_cnb_approval` | C&B Approval | custom `cnb` | 03-spec2.js | api-60-recruit-dev-sys.js | rds/cnb | baca saja |
| `/recruitment_onboarding` | Onboarding | generik | 03-spec2.js | api-60-recruit-dev-sys.js | rds/onboarding | baca saja |
| `/ptk_rule` | PTK Approval Rule | generik | 02-spec.js | api-10-system-org.js, api-60-recruit-dev-sys.js | talent_request_rule | fungsi / fungsi / – |
| `/recruitment_config/interview_competency` | Interview Competency | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/interview_competency | fungsi / fungsi / fungsi |
| `/recruitment_config/rejection_reason` | Rejection Reason | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/rejection_reason | fungsi / fungsi / fungsi |
| `/recruitment_config/mcu_lab` | MCU Laboratory | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/mcu_lab | fungsi / fungsi / fungsi |
| `/recruitment_config/document` | Document | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/document | fungsi / fungsi / fungsi |
| `/recruitment_config/relationship` | Relationship | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/relationship | fungsi / fungsi / fungsi |
| `/recruitment_config/candidate_source` | Candidate Source | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/candidate_source | fungsi / fungsi / fungsi |
| `/recruitment_config/company_letter` | Company Letter | generik | 02-spec.js, 16-master.js | api-60-recruit-dev-sys.js | rds/master/company_letter | – / fungsi / – |
| `/recruitment_config/recruitment_template` | Recruitment Template | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/recruitment_template | fungsi / fungsi / fungsi |
| `/recruitment_form_template` | Form Template | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/form_template | fungsi / fungsi / fungsi |
| `/recruitment_config/process_template` | Interview Template | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/interview_template | fungsi / fungsi / fungsi |
| `/recruitment_config/mcu_template` | MCU Template | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/mcu_template | fungsi / fungsi / fungsi |
| `/recruitment_config/recruitment_cost` | Recruitment Cost | generik | 02-spec.js | api-60-recruit-dev-sys.js | rds/master/recruitment_cost | fungsi / fungsi / fungsi |
| `/recruitment_config/recruitment_sla` | Recruitment SLA | generik | 02-spec.js, 16-master.js | api-60-recruit-dev-sys.js | rds/master/recruitment_sla | fungsi / fungsi / – |

### Talent › Development

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/idp` | IDP | generik | 03-spec2.js | api-60-recruit-dev-sys.js | (fungsi) | fungsi / fungsi / – |
| `/talent_development` | Talent Development | generik | 03-spec2.js | api-60-recruit-dev-sys.js | talent_development | fungsi / fungsi / – |
| `/performance_appraisal` | Performance Appraisal Result | generik | 37-reports3.js | api-30-payroll.js | **data contoh** |  |
| `/pdr_result` | People Development Review (PDR) | generik | 37-reports3.js | api-30-payroll.js, api-60-recruit-dev-sys.js | rds/pdr | fungsi / fungsi / – |
| `/pa_rating` | Appraisal Rating | generik | 37-reports3.js | – | **data contoh** |  |

### System › Reports

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/report_center` | Report Center | custom `rcenter` | 37-reports3.js | api-30-payroll.js | **data contoh** |  |
| `/rpt_facecard` | Facecard | custom `rface` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/salary_slip` | Salary Slip | custom `slip` | 26-reports.js | api-30-payroll.js | (fungsi) | baca saja |
| `/salary_analysis` | Salary Analysis | custom `salan` | 11-pay.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_upah` | Rekap & Detail Upah | custom `rupah` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_nonupah` | Rekap & Detail Non Upah | custom `rnu` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/report_ter` | Payroll Report TER | custom `rter` | 03-spec2.js | api-30-payroll.js | (fungsi) | baca saja |
| `/report_final` | Payroll Report Final | custom `rfinal` | 03-spec2.js | api-30-payroll.js | (fungsi) | baca saja |
| `/thr_analysis` | THR Analysis | custom `thran` | 26-reports.js | api-30-payroll.js | (fungsi) | baca saja |
| `/trn_cnb_diary` | C&B Diary | generik | 02-spec.js | api-30-payroll.js | trn_cnb_diary | baca saja |
| `/rpt_pph_rekap` | Rekap PPh 21 | custom `rpph` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/bupot_bulanan` | e-Bupot 21 Monthly (BPMP) | custom `bpmp` | 26-reports.js | api-30-payroll.js | (fungsi) | baca saja |
| `/bupot_a1` | e-Bupot A1 Resign / KPP Move | custom `bpa1` | 26-reports.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_jamsostek` | Rekap Jamsostek (BPJS TK) | custom `rjam` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_astek` | Rekap Astek (BPJS TK Programmes) | custom `rast` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_bpjs_kes` | Rekap BPJS Kesehatan | custom `rkes` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_loan_monthly` | Loan Monthly | custom `rloan` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/rpt_loan_memo` | Employee Receivable Memo | custom `rmemo` | 37-reports3.js | api-30-payroll.js | (fungsi) | baca saja |
| `/payroll_rule_check` | TP, IK, Prorate & BPC Check | custom `prchk` | 30-payrule.js | api-30-payroll.js | (fungsi) | baca saja |
| `/tax_check` | Tax Calculation Check | custom `taxchk` | 32-taxcheck.js | api-30-payroll.js | **data contoh** |  |
| `/pdc_report_builder` | Report Builder | custom `builder` | 03-spec2.js | api-30-payroll.js | (fungsi) | baca saja |
| `/report_builder` | Advanced Report Builder | custom `adv` | 03-spec2.js | – | **data contoh** |  |
| `/report_settings` | Report Settings | custom `policy` | 37-reports3.js | – | **data contoh** |  |
| `/report_category` | Report Category | generik | 37-reports3.js | – | **data contoh** |  |
| `/report_signatory` | Report Signatory | generik | 37-reports3.js | – | **data contoh** |  |

### System › System Manager

| Route | Layar | Jenis | File asal | File API | Endpoint list | Tulis (create / update / delete) |
|---|---|---|---|---|---|---|
| `/negara` | Country | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js, api-60-recruit-dev-sys.js | negara | POST · PUT · DELETE `negara` |
| `/provinsi` | Province | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-60-recruit-dev-sys.js | provinsi | POST · PUT · DELETE `provinsi` |
| `/kota` | City | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js, api-50-time-medical-trip.js | (fungsi) | POST · PUT · DELETE `kota` |
| `/agama` | Religion | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-60-recruit-dev-sys.js | agama | POST · PUT · DELETE `agama` |
| `/etnis` | Ethnicity | generik | 02-spec.js, 16-master.js | api-10-system-org.js | etnis | POST · PUT · DELETE `etnis` |
| `/status_pernikahan` | Marital Status | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js, api-60-recruit-dev-sys.js | status_pernikahan | POST · PUT · DELETE `status_pernikahan` |
| `/institusi_pendidikan` | Educational Institution | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js, api-60-recruit-dev-sys.js | institusi_pendidikan | POST · PUT · DELETE `institusi_pendidikan` |
| `/jurusan_pendidikan` | Major | generik | 02-spec.js, 16-master.js | api-10-system-org.js, api-20-personnel.js | jurusan_pendidikan | POST · PUT · DELETE `jurusan_pendidikan` |
| `/bank` | Bank | generik | 02-spec.js, 16-master.js | api-10-system-org.js | bank | POST · PUT · DELETE `bank` |
| `/policy_security` | Security Policy | custom `policy` | 15-policy.js? | – | **data contoh** |  |
| `/user_manager` | User Manager | custom `um` | 24-useraccess.js | – | **data contoh** |  |
| `/user_access` (hid) | User Access | custom `uacc` | 03-spec2.js | – | **data contoh** |  |
| `/access_role` (hid) | Roles | custom `roles` | 03-spec2.js | – | **data contoh** |  |
| `/audit_trail` | Audit Trail | custom `audit` | 29-audit.js | – | **data contoh** |  |
| `/uat_data` | UAT & Data Migration | custom `uat` | 36-uat.js | – | **data contoh** |  |

