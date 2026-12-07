// Makes the first data of the temporary UAT mode (port 3200): everything from the final October backup, but the masters and
// settings from the newest backup. It only reads the two backups and writes no file; the result goes to the program that
// saves it encrypted:
//   node scripts/uat3200-data.mjs "<October backup>" "<newest backup>" | php artisan hris:uat-import
// The messages only have names of lists and counts. A list that differs and is not in one of the two groups stops it.
import { readFileSync } from 'node:fs';

const [octFile, newFile] = process.argv.slice(2);
const stop = (t) => { console.error('Nothing was made: ' + t); process.exit(1); };
const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')).db || stop('not an HRIS backup'); } catch { return stop('a backup cannot be read'); } };
if (!octFile || !newFile) stop('give the October backup and the newest backup.');
const oct = read(octFile), now = read(newFile);

// lists that exist in both and differ: which backup is used
const NEWEST = new Set(['/department', '/posisi', '/trn_posisi', '/kota', '/provinsi', '/tipe_pinjaman', 'policy', 'policyLog', 'um', '__upd', '__approved']);
const OCTOBER = new Set(['/personal_data_center', '/new_employee', '/employee_movement', '/employee_termination', '/trn_pelanggaran', '/employee_loan', '/ScreenSalaryAdjustment',
  '/trn_personal_salary', '/trn_cnb_diary', '/employee_ptkp', '/employee_template_gaji', '/employee_bpjs_kesehatan', '/employee_bpjs_tk', '/employee_template_pph', '/employee_bank_account',
  'payruns', '__x', 'audit', '__build', '__updraft']);
const db = {}, used = [];
for (const k of new Set([...Object.keys(oct), ...Object.keys(now)])) {
  const same = JSON.stringify(oct[k]) === JSON.stringify(now[k]);
  if (!same && !NEWEST.has(k) && !OCTOBER.has(k)) stop(`${k} differs, and it is not known which backup to use.`);
  if (!same && NEWEST.has(k)) used.push(k);
  const v = !same && NEWEST.has(k) ? now[k] : oct[k];
  if (v !== undefined) db[k] = v;
}

// the codes that the October data uses must exist in the masters
const codes = (r, f = 'kode') => new Set((db[r] || []).map((x) => String(x[f])));
const bad = [];
const need = (what, rows, field, master, key) => { const C = codes(master, key), m = rows.filter((r) => r[field] && !C.has(String(r[field]))).length; if (m) bad.push(`${what}: ${m}`); };
const E = db['/personal_data_center'];
need('organization', E, 'kode_department', '/department'); need('job title', E, 'kode_posisi', '/posisi'); need('job level', E, 'kode_tingkat_jabatan', '/tingkat_jabatan');
need('location', E, 'kode_lokasi_fisik', '/lokasi'); need('company', E, 'kode_perusahaan', '/perusahaan'); need('employment type', E, 'kode_tipe_karyawan', '/tipe_karyawan');
need('salary item', db['/ScreenSalaryAdjustment'], 'kode_komponen_gaji', '/komponen_gaji');
if (new Set(E.map((e) => e.nik)).size !== E.length) bad.push('an employee ID is used twice');
const P = db.payruns, last = P[P.length - 1];
if (P.some((r) => r.period > '2026-10') || last.period !== '2026-10') stop('the October backup is not of October.');

// the same parts as the page (40-hris-uat.js): every list is one record, and every payroll month is one record
const parts = [], put = (collection, part, v) => parts.push({ collection, part, data: JSON.stringify({ v }) });
for (const [k, v] of Object.entries(db)) {
  if (!/^[A-Za-z0-9_/.-]{1,120}$/.test(k)) stop('the name of a list is not allowed: ' + k);
  if (k !== 'payruns') { put(k, '', v); continue; }
  put(k, 'months', v.map((r) => r.period)); v.forEach((r) => put(k, r.period, r));
}
console.error(`Lists ${Object.keys(db).length}, records ${parts.length}, employees ${E.length}, payroll ${P[0].period} to ${last.period}, October ${last.rows.length} employees.`);
console.error('From the newest backup: ' + used.join(', '));
console.error('Codes that are not in the masters: ' + (bad.join('; ') || 'none'));
for (const p of parts) process.stdout.write(JSON.stringify(p) + '\n');
process.stdout.write(JSON.stringify({ end: parts.length }) + '\n');
