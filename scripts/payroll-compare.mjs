// Compare a payroll month processed in the HRIS (local UAT) with the old payroll (Salary Analysis export).
// Usage: node scripts/payroll-compare.mjs "<hris_backup_dd-mm-yyyy.json>" "<Salary History.xlsx>" 2026-10 ["<report.xlsx>"]
// The backup comes from UAT & Data Migration › Backup in the app (it holds the processed run). The report shows, per
// employee and per salary component, where the HRIS and the old payroll differ, and the setting that usually causes it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readXlsx } from './lib/xlsx-read.mjs';
import { writeXlsx } from './lib/xlsx-write.mjs';

const [bakFile, salFile, per, outArg] = process.argv.slice(2);
if (!bakFile || !salFile || !/^\d{4}-\d{2}$/.test(per || '')) { console.error('Usage: node scripts/payroll-compare.mjs <backup.json> <salary history.xlsx> yyyy-mm [report.xlsx]'); process.exit(1); }
const out = outArg || path.join(path.dirname(salFile), 'Perbandingan_Payroll_' + per + '.xlsx');
const bak = JSON.parse(readFileSync(bakFile, 'utf8')), DB = bak.db || bak;
const run = (DB.payruns || []).find((r) => r.period === per);
if (!run) { console.error('No payroll run for ' + per + ' in the backup. Process the month first (Payroll Management › Monthly Salary), then make the backup again.'); process.exit(2); }
const KOMP = new Map((DB['/komponen_gaji'] || []).map((k) => [String(k.kode), k]));
const SAME = { I1101: 'I11', I1102: 'I12', I1701: 'I17', I76: 'I21' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+per.slice(5) - 1];

/* old payroll: one row per employee of the month */
const SB = readXlsx(readFileSync(salFile)), R = SB.Salary || [], hi = R.findIndex((x) => x && x.includes('Bulan')), H = R[hi].map((h) => String(h == null ? '' : h).trim());
const tot = H.map((h, j) => (h === 'Total' ? j : -1)).filter((j) => j >= 0), ci = (re) => H.findIndex((h) => re.test(h));
const C = { mon: ci(/^Bulan$/), nik: ci(/^Employee ID$/), nama: ci(/^Employee Name$/), ptkp: ci(/^PTKP$/) };
const real = new Map();
R.slice(hi + 1).forEach((r) => { if (!r || !r[C.nik] || String(r[C.mon]).trim() !== MON) return; const inc = {}, ded = {};
  H.forEach((h, j) => { const m = h.match(/^([A-Z]\d+)\s*-\s*(.+)$/); if (!m || /Current\s*$/.test(h) || !+r[j]) return; const c = SAME[m[1]] || m[1]; (j < tot[0] ? inc : ded)[c] = ((j < tot[0] ? inc : ded)[c] || 0) + +r[j]; });
  real.set(String(r[C.nik]), { nama: String(r[C.nama] || ''), ptkp: String(r[C.ptkp] || ''), inc, ded, totInc: +r[tot[0]] || 0, totDed: +r[tot[1]] || 0 }); });

/* HRIS: the processed run */
const app = new Map(run.rows.map((x) => { const c = x.calc || {}, t = c.tk || {}, inc = { I01: +c.basic || 0 }, ded = {};
  (c.comp || []).forEach((z) => { const k = z[2] || ''; if (+z[1] > 0) inc[k] = (inc[k] || 0) + +z[1]; else if (+z[1] < 0) ded[k] = (ded[k] || 0) - +z[1]; });
  inc.I56 = (t.jkk || 0) + (t.jkm || 0); inc.I59 = +c.kesC || 0; ded.D03 = t.jhtE != null ? t.jhtE : 0; ded.D08 = t.jpE || 0; ded.D06 = +c.kesE || 0; ded.D04 = c.dt ? 0 : +c.pph || 0; ded.D05 = inc.I56; ded.D07 = inc.I59;
  if (+c.loan) ded.D01 = (ded.D01 || 0) + +c.loan;
  return [String(x.nik), { nama: x.nama, ptkp: c.ptkp, inc, ded, thp: +c.thp || 0, gross: +c.gross || 0, bruto: +c.bruto || 0 }]; }));

const NAME = (k) => (KOMP.get(k) || {}).nama || { I01: 'Basic Salary', I56: 'JKK JKM', I59: 'BPJS Company', D03: 'Jamsostek 2% (JHT)', D04: 'PPh-21', D06: 'BPJS Kes Employee', D08: 'Jaminan Pensiun Emp', D01: 'Pinjaman', D05: 'Pot. JKK JKM', D07: 'BPJS Company (Ded)' }[k] || k;
const CAUSE = (k) => { const m = (KOMP.get(k) || {}).metode || '';
  if (k === 'I01') return 'Gaji pokok (E10 / Individual Salary Changes) atau prorata karyawan masuk/keluar (Payroll Policy: cut-off & prorata)';
  if (k === 'D04' || k === 'I52') return 'PPh 21: cek komponen kena pajak (Salary Component › PPh 21), PPh Template karyawan (Gross / Gross Up), PTKP — atau akibat selisih komponen lain di baris yang sama';
  if (['D06', 'I59'].includes(k)) return 'BPJS Kesehatan: tanggal mulai kepesertaan (Employee BPJS Kesehatan) atau C&B Diary D06';
  if (k === 'D08') return 'JP: C&B Diary D08 (tidak ikut JP), usia maksimal JP, batas upah JP (BPJS TK Template)';
  if (['D03', 'I56', 'D05'].includes(k)) return 'BPJS TK: template karyawan, dasar upah minimal, kepesertaan';
  if (/criteria/i.test(m)) return 'Salary by Criteria (Lokasi + Job Level) atau pengecualian di C&B Diary';
  if (/individual|schedule/i.test(m)) return 'Recurring Income (Salary by Schedule) karyawan, atau prorata';
  if (/editable/i.test(m)) return 'Input bulan ini (Other Income & Deduction)';
  return 'Cek setting komponen';
};
const near = (a, b) => Math.abs((a || 0) - (b || 0)) <= 2;
const detail = [], emp = [], byComp = new Map();
const niks = [...new Set([...real.keys(), ...app.keys()])].sort();
for (const nik of niks) {
  const r = real.get(nik), a = app.get(nik), nama = (r || a).nama;
  if (!a) { emp.push([nik, nama, 'Tidak diproses di HRIS', '', '', '', '', '', 'Cek status karyawan, tanggal masuk / resign, atau company dalam proses']); detail.push([nik, nama, '-', 'Tidak diproses di HRIS', '', '', '', 'Cek status karyawan, tanggal masuk / resign']); continue; }
  if (!r) { emp.push([nik, nama, 'Tidak ada di payroll lama', '', '', '', '', '', 'Karyawan diproses di HRIS tetapi tidak dibayar di payroll lama']); detail.push([nik, nama, '-', 'Tidak ada di payroll lama', '', '', '', 'Apakah dibayar di payroll lain / sudah resign?']); continue; }
  const diffs = [];
  for (const side of ['inc', 'ded']) {
    const keys = new Set([...Object.keys(r[side]), ...Object.keys(a[side])]);
    for (const k of keys) { const av = a[side][k] || 0, rv = r[side][k] || 0, g = byComp.get(k) || { app: 0, real: 0, n: 0, side }; g.app += av; g.real += rv;
      if (!near(av, rv)) { g.n++; diffs.push(k); detail.push([nik, nama, k + ' ' + NAME(k), side === 'inc' ? 'Pendapatan' : 'Potongan', av, rv, av - rv, CAUSE(k)]); } byComp.set(k, g); }
  }
  const thpR = r.totInc - r.totDed;
  emp.push([nik, nama, diffs.length ? 'Beda' : 'Sama', a.inc.I01 || 0, r.inc.I01 || 0, a.ded.D04 || 0, r.ded.D04 || 0, a.thp - thpR, diffs.map((k) => k).join(', ')]);
}
const same = emp.filter((e) => e[2] === 'Sama').length, both = emp.filter((e) => e[2] === 'Sama' || e[2] === 'Beda').length;
const sum = (side, k) => { const g = byComp.get(k); return g ? [g.app, g.real] : [0, 0]; };
const pph = sum('ded', 'D04'), kesE = sum('ded', 'D06'), jht = sum('ded', 'D03'), jp = sum('ded', 'D08');
const comps = [...byComp].sort((x, y) => (x[1].side === y[1].side ? x[0].localeCompare(y[0]) : x[1].side === 'inc' ? -1 : 1)).map(([k, g]) => [k, NAME(k), g.side === 'inc' ? 'Pendapatan' : 'Potongan', g.app, g.real, g.app - g.real, g.n, g.n ? CAUSE(k) : '']);
writeXlsx(out, [
  { name: 'Ringkasan', head: null, widths: [60, 22, 22, 22], style: (i) => (i === 0 ? 4 : i === 2 ? 5 : 0), rows: [
    ['Perbandingan payroll ' + per + ': HRIS vs payroll lama'], [''],
    ['', 'HRIS', 'Payroll lama', 'Selisih'],
    ['Karyawan diproses', run.rows.length, real.size, run.rows.length - real.size],
    ['Karyawan dengan hasil SAMA persis', same + ' dari ' + both, '', ''],
    ['Total PPh 21', pph[0], pph[1], pph[0] - pph[1]],
    ['Total BPJS Kesehatan (karyawan)', kesE[0], kesE[1], kesE[0] - kesE[1]],
    ['Total JHT (karyawan)', jht[0], jht[1], jht[0] - jht[1]],
    ['Total JP (karyawan)', jp[0], jp[1], jp[0] - jp[1]], [''],
    ['Sheet "Per Komponen": total per salary component dan berapa karyawan yang beda.'],
    ['Sheet "Per Karyawan": status Sama / Beda dan komponen yang beda.'],
    ['Sheet "Detail Selisih": setiap selisih dengan kemungkinan penyebab dan setting yang perlu dicek.'],
    ['Catatan: selisih PPh 21 sering hanya akibat komponen lain yang beda di baris karyawan yang sama — perbaiki komponen itu dulu.']] },
  { name: 'Per Komponen', head: ['Kode', 'Nama', 'Jenis', 'Total HRIS', 'Total payroll lama', 'Selisih', 'Karyawan beda', 'Kemungkinan penyebab'], rows: comps, widths: [8, 28, 12, 18, 18, 16, 12, 80], style: (i, c) => (c === 7 ? 3 : 0) },
  { name: 'Per Karyawan', head: ['Employee ID', 'Nama', 'Status', 'Gaji pokok HRIS', 'Gaji pokok lama', 'PPh 21 HRIS', 'PPh 21 lama', 'Selisih THP', 'Komponen beda'], rows: emp, widths: [14, 34, 22, 16, 16, 14, 14, 14, 50], style: (i, c) => (emp[i][2] !== 'Sama' && c === 2 ? 6 : 0) },
  { name: 'Detail Selisih', head: ['Employee ID', 'Nama', 'Komponen', 'Jenis', 'HRIS', 'Payroll lama', 'Selisih', 'Kemungkinan penyebab / yang dicek'], rows: detail, widths: [14, 34, 30, 12, 16, 16, 16, 90], style: (i, c) => (c === 7 ? 3 : 0) }]);
console.log('Report: ' + out); console.log('Same ' + same + ' of ' + both + ' · PPh HRIS ' + pph[0] + ' vs old ' + pph[1] + ' · differences ' + detail.length);
