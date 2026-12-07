// Local UAT migration: migration workbook (+ optional salary history workbook) -> prototype/uat/package.json (+ report.txt).
// The package is loaded by the UAT environment (prototype/src/37e-uatpkg.js, `npm run uat`) and stays on this
// computer: prototype/uat/ is in .gitignore because the workbooks hold personal data.
//
// Usage: node scripts/uat-import.mjs "<migration workbook.xlsx>" ["<salary history workbook.xlsx>" [last history month, default 2026-09]]
//
// Masters M01–M47: every column is matched to the form field of the screen by its label (the workbook was made from
// the forms), so a row is stored exactly as if it were saved on the screen. A reference may be a code or a name: a name
// (or a code in other letter case) is changed into the code of that master and reported. Rows with neither code nor
// name are left out. E01–E18 are mapped below by column. The salary history workbook (sheets Salary, THR, BNS: one row
// per employee and month, as the old payroll's Salary Analysis) becomes posted payroll runs up to the last history month;
// the month after it is prepared for processing (its monthly inputs become Salary Adjustments).
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readXlsx } from './lib/xlsx-read.mjs';
import { sandbox } from '../prototype/next-export.mjs';
import { writeXlsx } from './lib/xlsx-write.mjs';
import { order } from '../prototype/order.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ARGS = process.argv.slice(2), si = ARGS.indexOf('--setup'), setupFile = si >= 0 ? ARGS.splice(si, 2)[1] : '';
const [file, salFile, lastHist = '2026-09'] = ARGS;
if (!file) { console.error('Usage: node scripts/uat-import.mjs "<workbook.xlsx>" ["<salary history.xlsx>" [yyyy-mm]]'); process.exit(1); }

/* sheet -> screen, in the order the masters refer to each other */
const SHEETS = [['M09', '/negara'], ['M08', '/provinsi'], ['M07', '/kota'], ['M03', '/unit_bisnis'], ['M02', '/group_bisnis'], ['M01', '/perusahaan'],
  ['M04', '/lokasi_group'], ['M05', '/tipe_lokasi'], ['M06', '/lokasi'], ['M10', '/tipe_organisasi'], ['M44', '/org_level'], ['M11', '/department'], ['M45', '/jl_group'], ['M12', '/tingkat_jabatan'],
  ['M20', '/jurusan_pendidikan'], ['M13', '/posisi'], ['M14', '/tipe_karyawan'], ['M15', '/agama'], ['M16', '/status_pernikahan'], ['M17', '/etnis'], ['M18', '/bank'],
  ['M19', '/jenjang_pendidikan'], ['M21', '/institusi_pendidikan'], ['M22', '/id_card_type'], ['M23', '/__terminasi'], ['M24', '/pcn_type'], ['M25', '/pelanggaran'],
  ['M26', '/tingkat_peringatan'], ['M27', '/award_type'], ['M28', '/trn_hari_libur'], ['M29', '/group_komponen_gaji'], ['M30', '/komponen_gaji'], ['M31', '/umr'],
  ['M32', '/bpjs_kesehatan'], ['M33', '/bpjs_tk'], ['M34', '/npp_bpjs_kes'], ['M35', '/npp_bpjs_tk'], ['M36', '/kpp'], ['M37', '/npwp_perusahaan'], ['M38', '/pph_template'],
  ['M39', '/tipe_pinjaman'], ['M40', '/other_status_type'], ['M41', '/other_attribute_type'], ['M42', '/bpc_rate']];
/* codes written differently in the workbook (old code -> code or name in the master) */
const ALIAS = { '/kota': { JAKA: 'JAKARTA' }, '/provinsi': { PASEL: 'PAPUASEL' } };

/* form fields of the screens, read from the prototype itself */
const ctx = sandbox();
const js = order(root).filter((f) => f !== '38-api.js' && !f.startsWith('api-')).map((f) => readFileSync(path.join(root, 'prototype/src', f), 'utf8')).join('\n');
vm.runInContext(js + '\n;globalThis.__U={CFG,en,DB};', ctx);
const { CFG, en, DB: SEED } = ctx.__U;

const book = readXlsx(readFileSync(file));
const sheetOf = (id) => Object.keys(book).find((k) => k.startsWith(id + ' ') || k === id);
const hasVal = (r) => r && r.some((v) => v != null && String(v).trim() !== '');
const report = [], skipped = [], fixed = [];
const note = (list, sheet, row, col, msg) => list.push([sheet, row, col, msg]);

/* rows of a sheet as { row: excel row number, cells } */
function rowsOf(id) {
  const name = sheetOf(id); if (!name) return { name: id, head: [], rows: [] };
  const R = book[name], hi = R.findIndex(hasVal), head = (R[hi] || []).map((h) => String(h == null ? '' : h).trim());
  const rows = [];
  for (let i = hi + 1; i < R.length; i++) if (hasVal(R[i])) rows.push({ row: i + 1, cells: head.map((_, j) => (R[i][j] == null ? '' : R[i][j])) });
  return { name, head, rows };
}
const toIso = (v) => {
  if (v === '' || v == null) return '';
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null;
};
const toNum = (v) => { if (v === '' || v == null) return ''; if (typeof v === 'number') return v; const m = String(v).replace(/,/g, '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
const bare = (h) => h.replace(/\s*\*\s*$/, '').replace(/\s*\([^()]*\)\s*$/, '').replace(/\s*\([^()]*\)\s*$/, '').trim();
/* header label -> form field: exact label, then without trailing "(...)" groups */
function fieldFor(c, head) {
  let h = head.replace(/\s*\*\s*$/, '').trim();
  for (;;) {
    const f = (c.F || []).find((x) => en(x.l).trim() === h);
    if (f) return f;
    const n = h.replace(/\s*\([^()]*\)\s*$/, '');
    if (n === h) return null;
    h = n;
  }
}

/* ----- references: a code, a code in other letter case, a name or an alias -> the code ----- */
const masters = [];
const keyOf = (route) => (CFG[route] && CFG[route].rk) || 'kode';
const IDX = {};
function idx(route) {
  if (IDX[route]) return IDX[route];
  const m = masters.find((x) => x.route === route), rows = m ? m.rows : SEED[route] || [], k = keyOf(route), code = new Map(), name = new Map();
  rows.forEach((r) => { const c = String(r[k] != null && r[k] !== '' ? r[k] : r.nama != null ? r.nama : ''); if (!c) return; code.set(c.toUpperCase(), c); if (r.nama != null && r.nama !== '') { const n = String(r.nama).trim().toUpperCase(); if (!name.has(n)) name.set(n, c); } });
  return (IDX[route] = { code, name, any: rows.length > 0 });
}
const resolved = {}; // "sheet|col|from|to" -> count (reported once per value)
function resolve(route, v, sheet, row, col) {
  v = String(v).trim(); if (!v) return '';
  const I = idx(route), u = v.toUpperCase();
  if (!I.any) return v;
  let c = I.code.get(u), how = c && c !== v ? 'letter case' : '';
  if (!c && I.name.has(u)) { c = I.name.get(u); how = 'name'; }
  if (!c && ALIAS[route] && ALIAS[route][u]) { const a = ALIAS[route][u].toUpperCase(); c = I.code.get(a) || I.name.get(a); how = 'old code'; }
  if (!c) { note(fixed, sheet, row, col, 'code "' + v + '" not in ' + route + ' (kept as is, fix it in the screen)'); return v; }
  if (how) { const k = sheet + '|' + col + '|' + v + '|' + c + '|' + how; resolved[k] = (resolved[k] || 0) + 1; }
  return c;
}

/* ----- masters ----- */
const codes = {}; // route -> Set of codes in the package
function addMaster(sheet, route, out) {
  const k = keyOf(route);
  codes[route] = new Set(out.map((v) => String(v[k] != null ? v[k] : v.nama)));
  masters.push({ sheet, route, rows: out }); delete IDX[route];
}
const noKey = {};
for (const [id, route] of SHEETS) {
  const c = CFG[route], S = rowsOf(id);
  if (!c || !S.rows.length) { if (!c) report.push(id + ': no screen ' + route); continue; }
  const cols = S.head.map((h) => (/^Status\b/.test(h) ? { status: true } : { f: fieldFor(c, h), h }));
  cols.forEach((x) => { if (!x.status && !x.f && x.h) report.push(S.name + ': column "' + x.h + '" has no field on ' + route + ' (not imported)'); });
  const out = [];
  for (const r of S.rows) {
    const vals = {};
    cols.forEach((x, j) => {
      let v = r.cells[j];
      if (x.status) { v = String(v || 'Active').trim(); vals.__status = v === 'Inactive' ? 'Inactive' : 'Active'; return; }
      const f = x.f; if (!f) return;
      if (typeof v === 'string') v = v.trim();
      if (f.req && (v === '' || v == null)) { vals[f.k] = ''; vals.__empty = (vals.__empty || []).concat(x.h); return; }
      if (f.type === 'date') { const d = toIso(v); if (d === null) { note(fixed, S.name, r.row, x.h, '"' + v + '" is not a date: cleared'); v = ''; } else v = d; }
      else if (['num', 'money', 'pct'].includes(f.type)) { const n = toNum(v); if (n === null) { note(fixed, S.name, r.row, x.h, '"' + v + '" is not a number: cleared'); v = ''; } else v = n; }
      else if ((f.type === 'ref' || f.type === 'emp') && v !== '' && v != null && f.arg !== route) v = resolve(f.arg, v, S.name, r.row, x.h);
      else if (v !== '' && v != null) v = String(v);
      vals[f.k] = v;
    });
    const hasKey = (c.F || []).some((f) => f.k === 'kode') ? (vals.kode !== '' && vals.kode != null) || (vals.nama !== '' && vals.nama != null) : Object.entries(vals).some(([k, v]) => !k.startsWith('__') && v !== '' && v != null);
    if (!hasKey) { noKey[S.name] = (noKey[S.name] || 0) + 1; continue; }
    (vals.__empty || []).forEach((h) => note(fixed, S.name, r.row, h, 'required value empty (imported empty, fix it in the screen)')); delete vals.__empty;
    out.push(vals);
  }
  if (route === '/tipe_organisasi' || route === '/department') out.forEach((v) => { if (v.kode_tipe_organisasi) v.kode_tipe_organisasi = resolve('/tipe_organisasi', v.kode_tipe_organisasi, S.name, '', 'Organization Type'); });
  /* job level "J" (Advisor) is used by job titles and employees but is not in M12: added */
  if (route === '/tingkat_jabatan' && !out.some((v) => v.kode === 'J') && rowsOf('M13').rows.some((r) => String(r.cells[2]).trim() === 'J')) {
    out.push({ kode: 'J', nama: 'ADVISOR', __status: 'Active' }); note(fixed, S.name, '', 'Code', 'job level "J" is used by job title JD000001 Advisor and its employees but is not in M12: added as J ADVISOR (please confirm)');
  }
  /* BPJS Kesehatan: the maximum is a wage (12.000.000), 1.200.000.000 is read as that */
  if (route === '/bpjs_kesehatan') out.forEach((v) => { if (+v.premi_maks >= 1e9) { note(fixed, S.name, '', 'Max Premium', v.premi_maks + ' read as 12.000.000 (maximum wage for BPJS Kesehatan, as in the payroll data)'); v.premi_maks = 12000000; } });
  addMaster(S.name, route, out);
  /* the top of the organization tree has no parent: a parent that is not in the sheet is cleared */
  if (route === '/department') out.forEach((v) => { if (v.parent_code && !codes[route].has(String(v.parent_code))) { note(fixed, S.name, '', 'Organization Parent', 'parent "' + v.parent_code + '" of ' + v.kode + ' not in the sheet: cleared (top of the tree)'); v.parent_code = ''; } });
}
const known = (route) => codes[route] || new Set((SEED[route] || []).map((x) => String(x[keyOf(route)])));

/* ----- M46 Salary Template, M47 / "Salary By Criteria" ----- */
const T46 = rowsOf('M46'), tpls = T46.rows.map((r) => ({ kode: String(r.cells[0]).trim(), nama: String(r.cells[1] || r.cells[0]).trim(),
  kode_perusahaan: String(r.cells[2] || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => resolve('/perusahaan', s, T46.name, r.row, 'Company')).join(','),
  tpl_items: String(r.cells[3] || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => resolve('/komponen_gaji', s, T46.name, r.row, 'Salary Items')).join(','),
  __status: /inactive/i.test(r.cells[4]) ? 'Inactive' : 'Active' })).filter((t) => t.kode);
if (tpls.length) addMaster(T46.name, '/template_gaji', tpls);
const JL = (masters.find((m) => m.route === '/tingkat_jabatan') || { rows: [] }).rows.map((r) => String(r.kode));
const LBL = { 'Job Level': '/tingkat_jabatan', Location: '/lokasi', 'Employee Type': '/tipe_karyawan', Department: '/department', Company: '/perusahaan', Position: '/posisi', 'Location Group': '/lokasi_group' };
const crit = {}; // component -> { kode, kriteria, start_date, prorate, amounts: [{v,upah}] }
const critAdd = (kode, kriteria, start, prorate, v, upah) => { const k = kode + '|' + kriteria; const c = crit[k] || (crit[k] = { kode, kriteria, start_date: start, prorate, amounts: [] }); if (!c.amounts.some((a) => a.v.join(';') === v.join(';'))) c.amounts.push({ v, upah }); };
const T47 = rowsOf('M47');
T47.rows.forEach((r) => { const k = resolve('/komponen_gaji', r.cells[0], T47.name, r.row, 'Salary Component'), crs = String(r.cells[2] || '').split('+').map((s) => s.trim()).filter(Boolean);
  const v = crs.map((c, i) => resolve(LBL[c] || '/lokasi', r.cells[3 + i], T47.name, r.row, 'Value ' + (i + 1)));
  if (k && crs.length && +r.cells[6] >= 0) critAdd(k, crs.join(' + '), toIso(r.cells[1]) || '2026-01-01', /^no$/i.test(r.cells[7]) ? 'No' : 'Yes', v, +r.cells[6]); });
/* matrix "Salary By Criteria": row 1 component per column block, row 2 job level ranges ("C1 - C3") or letters ("A"), then one row per location */
const MX = book[sheetOf('Salary By Criteria')];
if (MX) {
  const R = MX.filter(hasVal), top = R[0] || [], lv = R[1] || [];
  let comp = ''; const colComp = lv.map((_, j) => { if (top[j] != null && String(top[j]).trim()) comp = String(top[j]).trim(); return j >= 2 ? comp : ''; });
  const levelsOf = (s) => { s = String(s || '').trim(); const m = s.match(/^([A-Z]\d+)\s*-\s*([A-Z]\d+)$/); if (m) { const a = JL.indexOf(m[1]), b = JL.indexOf(m[2]); return a >= 0 && b >= a ? JL.slice(a, b + 1) : []; } if (/^[A-Z]$/.test(s)) return JL.filter((x) => x[0] === s); return JL.includes(s) ? [s] : []; };
  R.slice(2).forEach((r, i) => { const loc = resolve('/lokasi', r[0], 'Salary By Criteria', i + 3, 'Lokasi');
    r.forEach((v, j) => { if (j < 2 || !colComp[j] || !(+v > 0)) return; const k = resolve('/komponen_gaji', colComp[j], 'Salary By Criteria', 1, 'Component');
      levelsOf(lv[j]).forEach((l) => critAdd(k, 'Location + Job Level', '2026-01-01', 'Yes', [loc, l], +v)); }); });
  note(fixed, 'Salary By Criteria', '', '', 'matrix read as Salary by Criteria "Location + Job Level": ' + Object.values(crit).map((c) => c.kode + ' ' + c.amounts.length + ' amount(s)').join(', '));
}

/* ----- M43 user groups ----- */
const G = rowsOf('M43');
const groups = G.rows.map((r) => ({ kode: String(r.cells[0]).trim(), nama: String(r.cells[1] || r.cells[0]).trim(), keterangan: String(r.cells[2] || '').trim() })).filter((g) => g.kode);

/* ----- E01 employees ----- */
const E = rowsOf('E01'), H = (name) => E.head.findIndex((h) => bare(h) === name);
const EMPMAP = [ // [header, employee field, kind, master]
  ['Employee ID', 'nik'], ['Full Name', 'nama'], ['Gender', 'jenis_kelamin'], ['Place of Birth', 'kode_kota_lahir', 'ref', '/kota'], ['Birth Date', 'tanggal_lahir', 'date'],
  ['Marital Status', 'kode_status_pernikahan', 'ref', '/status_pernikahan'], ['Religion', 'kode_agama', 'ref', '/agama'], ['Ethnicity', 'kode_etnis', 'ref', '/etnis'],
  ['Nationality', 'kode_negara', 'ref', '/negara'], ['Blood Type', 'golongan_darah'], ['Foreign Labour', 'tenaga_asing'], ['Old Employee ID', 'nik_lama'],
  ['Personal Email', 'email_pribadi'], ['Work Email', 'email_kantor'], ['Mobile Phone', 'no_telp_1'], ['Home Phone', 'no_telp_rumah'], ['KTP Address', 'alamat_ktp'],
  ['Domicile Address', 'alamat_domisili'], ['Postal Code', 'kode_pos'], ['Join Date', 'tanggal_bergabung', 'date'], ['First Start Date', 'tanggal_awal', 'date'],
  ['Company', 'kode_perusahaan', 'ref', '/perusahaan'], ['Organization', 'kode_department', 'ref', '/department'], ['Job Title', 'kode_posisi', 'ref', '/posisi'],
  ['Job Level', 'kode_tingkat_jabatan', 'ref', '/tingkat_jabatan'], ['Employee Type', 'kode_tipe_karyawan', 'ref', '/tipe_karyawan'],
  ['Payroll Location', 'kode_lokasi_payroll', 'ref', '/lokasi'], ['Work Location', 'kode_lokasi_fisik', 'ref', '/lokasi'], ['Homebase Location', 'kode_homebase', 'ref', '/lokasi'],
  ['Cost Center', 'cost_center'], ['Contract Start', 'kontrak_awal', 'date'], ['Contract End', 'kontrak_akhir', 'date'], ['Point of Hire', 'poh', 'ref', '/kota'],
  ['Direct Superior', 'atasan'], ['Status', 'status'], ['Termination Date', 'tanggal_resign', 'date'], ['Termination Reason', 'kode_terminasi', 'ref', '/__terminasi']];
const employees = [];
for (const r of E.rows) {
  const o = {}; let bad = null;
  for (const [h, k, kind, ref] of EMPMAP) {
    const j = H(h); if (j < 0) continue;
    let v = r.cells[j]; if (typeof v === 'string') v = v.trim();
    if (v === '' || v == null) { o[k] = ''; if (/\*\s*$/.test(E.head[j])) bad = bad || h; continue; }
    if (kind === 'date') { const d = toIso(v); if (d === null) { note(fixed, E.name, r.row, h, '"' + v + '" is not a date: cleared'); v = ''; } else v = d; }
    else if (kind === 'ref') v = resolve(ref, v, E.name, r.row, h);
    else v = String(v);
    o[k] = v;
  }
  if (bad) { note(skipped, E.name, r.row, bad, 'required field empty: employee not imported'); continue; }
  if (employees.some((x) => x.nik === o.nik)) { note(skipped, E.name, r.row, 'Employee ID', 'duplicate ' + o.nik + ': not imported'); continue; }
  employees.push(o);
}
const EMP = new Map(employees.map((e) => [e.nik, e]));

/* ----- E02–E15: employee profile, payroll and tax settings (by Employee ID) ----- */
const prof = {}; // nik -> { family:[], education:[], idcard:[], jobh:[], ostat:[], oattr:[], jobexp:[] }
const P_ = (nik) => prof[nik] || (prof[nik] = {});
const push = (nik, k, o) => { const p = P_(nik); (p[k] = p[k] || []).push(o); };
function eRows(id, fn) {
  const S = rowsOf(id); if (!S.rows.length) return 0; const col = (name) => S.head.findIndex((h) => bare(h) === name); let n = 0;
  for (const r of S.rows) {
    const nik = String(r.cells[0]).trim();
    if (!/^\d{6,}$/.test(nik)) { if (n === 0 && r === S.rows[0]) note(fixed, S.name, r.row, 'Employee ID', 'note row "' + String(r.cells[0]).slice(0, 60) + '": sheet not imported'); continue; }
    if (!EMP.has(nik)) { note(skipped, S.name, r.row, 'Employee ID', nik + ' not in E01: row not imported'); continue; }
    const g = (name) => { const j = col(name); const v = j < 0 ? '' : r.cells[j]; return typeof v === 'string' ? v.trim() : v; };
    if (fn(nik, g, r, S) !== false) n++;
  }
  return n;
}
const yn = (v, d = 'No') => (/^(y|yes|ya)$/i.test(String(v || '')) ? 'Yes' : /^(n|no|tidak)$/i.test(String(v || '')) ? 'No' : d);
const REL = [[/^(suami|istri|isteri|spouse)/i, 'Spouse'], [/^(anak|child)/i, 'Child'], [/^(ayah|bapak|father)/i, 'Father'], [/^(ibu|mother)/i, 'Mother'], [/^(adik|kakak|saudara|sibling)/i, 'Sibling']];
const MAR = [[/^(nikah|kawin|married)/i, 'Married'], [/^(belum|single|lajang)/i, 'Single'], [/^(janda|duda|cerai|widow)/i, 'Widowed']];
const pick = (L, v, d = '') => { const m = L.find(([re]) => re.test(String(v || '').trim())); return m ? m[1] : d; };
const counts = {};
counts.E02 = eRows('E02', (nik, g, r, S) => { const rel = pick(REL, g('Relation')); if (!rel) note(fixed, S.name, r.row, 'Relation', '"' + g('Relation') + '" not a family relation: read as Other');
  const ord = (String(g('Relation')).match(/(\d+)/) || [])[1];
  push(nik, 'family', { rel: rel || 'Other', nama: String(g('Name') || ''), jk: g('Gender') || '', tmp: String(g('Birth Place') || ''), tgl: toIso(g('Birth Date')) || '', hidup: yn(g('Alive'), 'Yes'), kawin: pick(MAR, g('Marital Status')), kerja: g('Occupation') ? 'Working' : '', pek: String(g('Occupation') || ''),
    tanggungan: yn(g('Tax Dependent')), siswa: yn(g('Student')), kes: yn(g('BPJS Kesehatan Covered')), urut: ord ? +ord : '' }); });
counts.E03 = eRows('E03', (nik, g, r, S) => push(nik, 'education', { tipe: g('Type') || 'Formal', jenjang: resolve('/jenjang_pendidikan', g('Education Level'), S.name, r.row, 'Education Level'), jurusan: g('Major') ? resolve('/jurusan_pendidikan', g('Major'), S.name, r.row, 'Major') : '',
  inst: g('Institution') ? resolve('/institusi_pendidikan', g('Institution'), S.name, r.row, 'Institution') : '', kota: String(g('City') || ''), mulai: g('Start Year') || '', lulus: g('Graduation Year') || '', ipk: g('GPA') || '', no: String(g('Certificate No.') || ''), hasil: g('Result') || 'Graduated', terakhir: yn(g('Highest Education'), 'Yes') }));
counts.E04 = eRows('E04', (nik, g, r, S) => push(nik, 'idcard', { tipe: resolve('/id_card_type', g('Card Type'), S.name, r.row, 'Card Type'), no: String(g('Card Number') || ''), terbit: toIso(g('Issued Date')) || '', seumur: yn(g('Valid for Life'), 'Yes'), exp: toIso(g('Expiry Date')) || '' }));
counts.E05 = eRows('E05', (nik, g) => push(nik, 'jobexp', { pers: String(g('Company') || ''), kota: String(g('City') || ''), jab: String(g('Job Title') || ''), mulai: toIso(g('Start Date')) || '', akhir: toIso(g('End Date')) || '', gaji_akhir: toNum(g('Last Salary')) || '', alasan: String(g('Reason for Leaving') || '') }));
counts.E06 = eRows('E06', (nik, g, r, S) => push(nik, 'jobh', { pcn: String(g('PCN No.') || ''), tipe: resolve('/pcn_type', g('PCN Type'), S.name, r.row, 'PCN Type'), efektif: toIso(g('Effective Date')) || '', co: resolve('/perusahaan', g('Company'), S.name, r.row, 'Company'),
  org: resolve('/department', g('Organization'), S.name, r.row, 'Organization'), jab: resolve('/posisi', g('Job Title'), S.name, r.row, 'Job Title'), lvl: resolve('/tingkat_jabatan', g('Job Level'), S.name, r.row, 'Job Level'), etype: resolve('/tipe_karyawan', g('Employee Type'), S.name, r.row, 'Employee Type'), lok: resolve('/lokasi', g('Work Location'), S.name, r.row, 'Work Location'), ket: String(g('Description') || '') }));
counts.E07 = eRows('E07', (nik, g, r, S) => push(nik, 'ostat', { st: resolve('/other_status_type', g('Status Type'), S.name, r.row, 'Status Type'), val: String(g('Value') || ''), mulai: toIso(g('Start Date')) || '', akhir: toIso(g('End Date')) || '', ket: String(g('Description') || '') }));
counts.E08 = eRows('E08', (nik, g, r, S) => push(nik, 'oattr', { kat: resolve('/other_attribute_type', g('Category'), S.name, r.row, 'Category'), attr: String(g('Attribute') || ''), qty: toNum(g('Qty')) || '', uom: String(g('UOM') || ''), ket: String(g('Remark') || '') }));
const lochist = []; counts.E09 = eRows('E09', (nik, g, r, S) => { lochist.push({ nik, kode_lokasi_fisik: resolve('/lokasi', g('Work Location'), S.name, r.row, 'Work Location'), tanggal_mulai: toIso(g('Start Date')) || '' }); });
/* E10 salary: basic salary per effective date; the newest is the employee's salary. Extra amount columns (e.g. "Tunjangan Prestasi") are recurring income of the component with that name */
const salary = {}, sched = [], tplMap = {};
{ const S = rowsOf('E10'), extra = S.head.map((h, j) => ({ h: bare(h), j })).filter((x) => x.j > 1 && !['Employee ID', 'Effective Date', 'Basic Salary', 'Salary Template', 'Reason'].includes(x.h));
  const ex = extra.map((x) => ({ ...x, k: resolve('/komponen_gaji', x.h, S.name, 1, x.h) }));
  counts.E10 = eRows('E10', (nik, g, r) => { const eff = toIso(g('Effective Date')) || EMP.get(nik).tanggal_bergabung, b = toNum(g('Basic Salary'));
    (salary[nik] = salary[nik] || []).push({ eff, basic: +b || 0, tpl: g('Salary Template') ? resolve('/template_gaji', g('Salary Template'), 'E10 Salary History', r.row, 'Salary Template') : '', ket: String(g('Reason') || '') });
    if (g('Salary Template')) tplMap[nik] = { template_code: String(g('Salary Template')).trim(), effective_date: eff };
    ex.forEach((x) => { const a = toNum(r.cells[x.j]); if (+a > 0) sched.push({ nik, kode: x.k, amt: +a, start: eff, src: 'E10' }); }); });
  if (ex.length) note(fixed, S.name, 1, ex.map((x) => x.h).join(', '), 'extra column(s) imported as Recurring Income (Salary by Schedule) of component ' + ex.map((x) => x.k).join(', '));
}
counts.E11 = eRows('E11', (nik, g, r, S) => { sched.push({ nik, kode: resolve('/komponen_gaji', g('Salary Component'), S.name, r.row, 'Salary Component'), amt: +toNum(g('Amount per Period')) || 0, start: toIso(g('Start Date')) || '', end: toIso(g('End Date')) || '', interval: +toNum(g('Interval')) || 1, src: 'E11' }); });
const tax = {}; counts.E12 = eRows('E12', (nik, g, r, S) => { tax[nik] = { ptkp: String(g('PTKP') || '').trim(), tpl: resolve('/pph_template', g('PPh Template'), S.name, r.row, 'PPh Template'), kpp: g('KPP') ? resolve('/kpp', g('KPP'), S.name, r.row, 'KPP') : '', npwp: String(g('NPWP') || ''), eff: toIso(g('Effective Date')) || '' }; });
/* E13: the BU / NPP is taken from the company and payroll location when it is empty */
const NPP = (masters.find((m) => m.route === '/npp_bpjs_tk') || { rows: [] }).rows;
const nppFor = (e) => { const L = NPP.filter((n) => n.kode_perusahaan === e.kode_perusahaan); if (L.length < 2) return L[0] ? String(L[0].kode) : ''; const site = /^KP|^PR/.test(e.kode_lokasi_payroll); return String((L.find((n) => site ? /merauke|site|estate/i.test(n.nama) : /jakarta|office|ho/i.test(n.nama)) || L[0]).kode); };
const bpjs = {}, nppGuess = {};
counts.E13 = eRows('E13', (nik, g, r, S) => { const e = EMP.get(nik); let npp = g('BU BPJS TK / NPP') ? resolve('/npp_bpjs_tk', g('BU BPJS TK / NPP'), S.name, r.row, 'BU BPJS TK') : '';
  if (!npp) { npp = nppFor(e); const k = (e.kode_perusahaan || '?') + ' ' + (e.kode_lokasi_payroll || '?') + ' -> ' + (npp || '(none: company has no BU BPJS TK in M35)'); nppGuess[k] = (nppGuess[k] || 0) + 1; }
  bpjs[nik] = { tk_tpl: g('BPJS TK Template') ? resolve('/bpjs_tk', g('BPJS TK Template'), S.name, r.row, 'BPJS TK Template') : '', npp, tk_no: String(g('BPJS TK Member No.') || ''), tk_date: toIso(g('BPJS TK Membership Date')) || e.tanggal_bergabung,
    kes_tpl: g('BPJS Kesehatan Template') ? resolve('/bpjs_kesehatan', g('BPJS Kesehatan Template'), S.name, r.row, 'BPJS Kesehatan Template') : '', bu: g('BU BPJS Kesehatan') ? resolve('/npp_bpjs_kes', g('BU BPJS Kesehatan'), S.name, r.row, 'BU BPJS Kesehatan') : '',
    kes_no: String(g('BPJS Kesehatan Member No.') || ''), kes_date: toIso(g('BPJS Kesehatan Membership Date')) || e.tanggal_bergabung }; });
Object.entries(nppGuess).forEach(([k, n]) => note(fixed, 'E13 BPJS', '', 'BU BPJS TK / NPP', 'empty for ' + n + ' employee(s): taken from company + payroll location, ' + k));
const bank = {}; counts.E14 = eRows('E14', (nik, g, r, S) => { bank[nik] = { bank: resolve('/bank', g('Bank'), S.name, r.row, 'Bank'), acc: String(g('Account No.') || ''), holder: String(g('Account Holder') || '') }; });
const leave = []; counts.E15 = eRows('E15', (nik, g) => { leave.push({ nik, tahun: +toNum(g('Leave Year')) || 2026, ent: +toNum(g('Entitlement')) || 0, taken: +toNum(g('Taken')) || 0, carry: +toNum(g('Carry Forward')) || 0, exp: toIso(g('Expiry Date')) || '' }); });
const loans = []; counts.E16 = eRows('E16', (nik, g, r, S) => { loans.push({ nik, kode: resolve('/tipe_pinjaman', g('Loan Type'), S.name, r.row, 'Loan Type'), no: String(g('Loan No.') || ''), start: toIso(g('Start Date')) || '', total: +toNum(g('Principal')) || 0, tenor: +toNum(g('Tenor')) || 1, inst: +toNum(g('Installment per Month')) || 0, rest: +toNum(g('Remaining Balance')) || 0 }); });

/* ----- E18 users ----- */
const U = rowsOf('E18'), UH = (name) => U.head.findIndex((h) => bare(h) === name);
const users = U.rows.map((r) => ({ uid: String(r.cells[UH('User ID')] || '').trim(), nik: String(r.cells[UH('Employee ID')] || '').trim(), nama: String(r.cells[UH('Name')] || '').trim(),
  group: String(r.cells[UH('User Group')] || '').trim(), email: String(r.cells[UH('Email')] || '').trim(), adminView: String(r.cells[UH('Administrator View')] || 'Own Group').trim(), row: r.row }))
  .filter((u) => { if (!u.uid || !u.group) { note(skipped, U.name, u.row, 'User ID / User Group', 'required field empty: user not imported'); return false; } return true; });

/* ----- salary history workbook: posted payroll runs, THR / bonus, and the inputs of the month after ----- */
const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const hist = { runs: [], thr: [], adj: [], next: '', months: {} };
const compAdd = []; // salary components the history uses that are not in M30
if (salFile) {
  const SB = readXlsx(readFileSync(salFile));
  const KOMP = (masters.find((m) => m.route === '/komponen_gaji') || { rows: [] }).rows, kByCode = new Map(KOMP.map((k) => [String(k.kode), k]));
  const SAME = { I1101: 'I11', I1102: 'I12', I1701: 'I17', I76: 'I21' }; // history code -> component of M30 (same name)
  const codeOf = (h) => { const m = String(h).match(/^([A-Z]\d+)\s*[-_]\s*(.+?)\s*$/); if (!m) return null; let c = m[1]; const name = m[2].replace(/\s+Current$/i, '').trim(); if (!kByCode.has(c) && SAME[c] && kByCode.has(SAME[c])) c = SAME[c];
    if (!kByCode.has(c) && !compAdd.some((x) => x.kode === c)) compAdd.push({ kode: c, nama: name.replace(/\(Nett\)/i, '(Nett)'), iod: c[0] === 'D' ? 'Deduction' : 'Income' }); return { c, name, cur: /Current\s*$/i.test(String(h).trim()) }; };
  const ytd = (y) => y.slice(0, 4) + '-' + y.slice(5, 7);
  const nextOf = (p) => { const [y, m] = p.split('-').map(Number); return m === 12 ? y + 1 + '-01' : y + '-' + String(m + 1).padStart(2, '0'); };
  hist.next = nextOf(lastHist);
  const yr = lastHist.slice(0, 4);
  /* Salary sheet */
  const R = SB.Salary || [], hi = R.findIndex((x) => x && x.includes('Bulan')), Hh = (R[hi] || []).map((h) => String(h == null ? '' : h).trim());
  const ci = (re) => Hh.findIndex((h) => re.test(h));
  const C = { mon: ci(/^Bulan$/), nik: ci(/^Employee ID$/), nama: ci(/^Employee Name$/), ptkp: ci(/^PTKP$/), co: ci(/^Company Code$/), loc: ci(/^Location Code$/), lvl: ci(/^Job Level Code$/), jt: ci(/^Job Title Code$/), org: ci(/^Organization Code$/),
    jhtc: ci(/^JHTC$/), kesC: ci(/^Kes Coy$/), tkC: ci(/^TK Coy$/) };
  const tot = Hh.map((h, j) => (h === 'Total' ? j : -1)).filter((j) => j >= 0), incEnd = tot[0], dedEnd = tot[1];
  const cols = Hh.map((h, j) => ({ j, ...(codeOf(h) || {}) })).filter((x) => x.c && x.j < dedEnd);
  const incCols = cols.filter((x) => x.j < incEnd && !x.cur), incCur = cols.filter((x) => x.j < incEnd && x.cur), dedCols = cols.filter((x) => x.j > incEnd && !x.cur);
  const AUTO = new Set(['I01', 'I52', 'I56', 'I59']), AUTOD = new Set(['D03', 'D04', 'D05', 'D06', 'D07', 'D08']);
  const byMonth = {};
  R.slice(hi + 1).forEach((r, i) => { if (!r || !r[C.nik]) return; const p = yr + '-' + (MON[String(r[C.mon]).trim()] || '00'); (byMonth[p] = byMonth[p] || []).push({ r, row: hi + i + 2 }); });
  hist.months = Object.fromEntries(Object.entries(byMonth).map(([p, L]) => [p, L.length]));
  const num = (v) => +v || 0;
  /* employees paid in the history but without a salary in E10: the newest current basic salary (and Tunjangan Prestasi) */
  { const iCur = (code) => (incCur.find((x) => x.c === code) || {}).j, late = {};
    Object.entries(byMonth).sort().forEach(([p, L]) => { if (p <= hist.next) L.forEach(({ r }) => { late[String(r[C.nik])] = { p, r }; }); });
    const got = [];
    Object.entries(late).forEach(([nik, { p, r }]) => { if (!EMP.has(nik) || salary[nik]) return; const b = num(r[iCur('I01')]); if (!b) return;
      salary[nik] = [{ eff: EMP.get(nik).tanggal_bergabung, basic: b, tpl: '', ket: 'From Salary History ' + p + ' (not in E10)' }];
      const tp = iCur('I31') != null ? num(r[iCur('I31')]) : 0; if (tp && !sched.some((s) => s.nik === nik && s.kode === 'I31')) sched.push({ nik, kode: 'I31', amt: tp, start: EMP.get(nik).tanggal_bergabung, src: 'Salary History ' + p });
      got.push(nik + ' ' + EMP.get(nik).nama + ' ' + b); });
    if (got.length) note(fixed, 'E10 Salary History', '', 'Basic Salary', got.length + ' employee(s) paid in the salary history are not in E10: basic salary taken from the newest "I01 Current": ' + got.join('; '));
  }
  const critCodes = new Set(Object.values(crit).map((c) => c.kode));
  for (const [p, L] of Object.entries(byMonth).sort()) {
    if (p > hist.next) continue;
    if (p === hist.next) {
      /* the month to process: monthly inputs (components that are not basic, not BPJS/PPh, not by criteria and not recurring) become Salary Adjustments */
      L.forEach(({ r }) => { const nik = String(r[C.nik]); if (!EMP.has(nik)) return;
        incCols.forEach((x) => { const k = kByCode.get(x.c) || {}, a = num(r[x.j]); if (!a || AUTO.has(x.c) || /criteria|individual|schedule/i.test(k.metode || '') || sched.some((s) => s.nik === nik && s.kode === x.c)) return; hist.adj.push({ nik, periode: p + '-01', kode: x.c, upah: a, src: 'Salary History ' + p }); });
        dedCols.forEach((x) => { const a = num(r[x.j]); if (!a || AUTOD.has(x.c)) return; hist.adj.push({ nik, periode: p + '-01', kode: x.c, upah: a, src: 'Salary History ' + p }); });
        /* recurring individual components at their current monthly amount */
        incCur.forEach((x) => { const k = kByCode.get(x.c) || {}, a = num(r[x.j]); if (!a || x.c === 'I01' || !(/individual|schedule/i.test(k.metode || '') || (/criteria/i.test(k.metode || '') && !critCodes.has(x.c)))) return; if (sched.some((s) => s.nik === nik && s.kode === x.c)) return; sched.push({ nik, kode: x.c, amt: a, start: p + '-01', src: 'Salary History ' + p + ' (current amount)' }); }); });
      continue;
    }
    const rows = [];
    L.forEach(({ r, row }) => { const nik = String(r[C.nik]); if (!EMP.has(nik)) { note(skipped, 'Salary ' + p, row, 'Employee ID', nik + ' not in E01: not imported'); return; }
      const comp = [];
      incCols.forEach((x) => { const a = num(r[x.j]); if (!a || x.c === 'I01' || x.c === 'I56' || x.c === 'I59') return; comp.push([(kByCode.get(x.c) || {}).nama || x.name, a, x.c]); });
      const dedComp = dedCols.filter((x) => !AUTOD.has(x.c) && !['D01', 'D02'].includes(x.c)).map((x) => [(kByCode.get(x.c) || {}).nama || x.name, -num(r[x.j]), x.c]).filter((c) => c[1]);
      const basic = num(r[incCols.find((x) => x.c === 'I01').j]), allow = comp.reduce((a, c) => a + c[1], 0), ded = -dedComp.reduce((a, c) => a + c[1], 0), gross = basic + allow;
      const get = (code) => { const x = cols.find((c) => c.c === code && !c.cur); return x ? num(r[x.j]) : 0; };
      const jkk = get('I56'), kesC = get('I59'), kesE = get('D06'), jhtE = get('D03'), jpE = get('D08'), pph = get('D04'), loan = get('D01') + get('D02');
      const tkC = num(r[C.tkC]), jhtC = num(r[C.jhtc]), jpC = Math.max(0, tkC - jhtC - jkk);
      rows.push({ nik, p, basic, comp: comp.concat(dedComp), allow, ded, gross, kesE, kesC, tkE: jhtE + jpE, tkC, pph, loan, ptkp: String(r[C.ptkp] || ''), jkk, jhtC, jhtE, jpC, jpE,
        cur: Object.fromEntries(cols.filter((c) => c.cur && num(r[c.j])).map((c) => [c.c, num(r[c.j])])), thp: gross - kesE - jhtE - jpE - pph - loan - ded, co: String(r[C.co] || ''), loc: String(r[C.loc] || ''), lvl: String(r[C.lvl] || ''), jt: String(r[C.jt] || ''), org: String(r[C.org] || '') }); });
    hist.runs.push({ period: p, rows });
  }
  /* THR and bonus sheets: one run per month */
  for (const sh of ['THR', 'BNS']) {
    const T = SB[sh] || [], th = T.findIndex((x) => x && x.includes('Bulan')); if (th < 0) continue; const TH = T[th].map((h) => String(h == null ? '' : h).trim()), tc = (re) => TH.findIndex((h) => re.test(h));
    const amtCols = TH.map((h, j) => ({ j, x: codeOf(h) })).filter((o) => o.x && !['D04', 'I52'].includes(o.x.c)), iI52 = TH.findIndex((h) => /^I52/.test(h)), iD04 = TH.findIndex((h) => /^D04/.test(h)), grpI = tc(/^(THR Name|THR Type)$/);
    T.slice(th + 1).forEach((r, i) => { if (!r || !r[tc(/^Employee ID$/)]) return; const nik = String(r[tc(/^Employee ID$/)]), p = yr + '-' + (MON[String(r[tc(/^Bulan$/)]).trim()] || '00'); if (p > lastHist) return;
      if (!EMP.has(nik)) { note(skipped, sh + ' ' + p, th + i + 2, 'Employee ID', nik + ' not in E01: not imported'); return; }
      const parts = amtCols.map((o) => [o.x.c, num(r[o.j])]).filter((a) => a[1]), gu = iI52 >= 0 ? num(r[iI52]) : 0;
      let run = hist.thr.find((x) => x.period === p); if (!run) hist.thr.push((run = { period: p, rows: [] }));
      run.rows.push({ nik, grup: sh === 'THR' ? 'THR' : String(r[grpI] || 'Bonus').replace('_', ' '), parts, gu, upah: parts.reduce((a, b) => a + b[1], 0) + gu, pph: iD04 >= 0 ? num(r[iD04]) : 0, ptkp: String(r[tc(/^PTKP$/)] || '') }); });
  }
  if (compAdd.length) note(fixed, 'M30 Salary Component', '', 'Code', 'used in the salary history but not in M30, added: ' + compAdd.map((c) => c.kode + ' ' + c.nama).join('; '));
}

/* PPh 21 treatment and BPJS base of salary components, read from the real payroll (Jan–Oct 2026, see report) */
const A1 = { I01: '01', I02: '04', I52: '02', I56: '05', I59: '05', B01: '07', B04: '07', T01: '07', T04: '07', D03: '10', D08: '10', D98: '01' };
const NOTAX = ['I11', 'I12', 'I13', 'I14', 'I15', 'I17', 'I61', 'I95'], LESS = ['D98'];
const komp = masters.find((m) => m.route === '/komponen_gaji');
if (komp) { compAdd.forEach((c) => komp.rows.push({ kode: c.kode, nama: c.nama, iod: c.iod, type: 'Upah', metode: c.kode === 'I52' ? 'Individual' : c.iod === 'Deduction' ? 'Editable' : 'Editable', kode_grup_komponen_gaji: c.iod === 'Deduction' ? 'ODE' : 'OIN', __status: 'Active', __added: 1 }));
  komp.rows.forEach((k) => { k.pph21 = NOTAX.includes(String(k.kode)) ? 'Not taxable' : LESS.includes(String(k.kode)) ? 'Reduces taxable income' : k.iod === 'Deduction' ? 'Not taxable' : 'Taxable'; k.bpjs_base = 'No'; const a1 = A1[String(k.kode)] || (k.iod !== 'Deduction' && k.pph21 === 'Taxable' ? '03' : ''); if (a1 && !k.kode_komponen_pph) k.kode_komponen_pph = a1; }); delete IDX['/komponen_gaji']; }
/* employees paid a Tunjangan PPh (I52) in the history are on PPh Gross Up */
const grossUp = new Set();
hist.runs.forEach((run) => run.rows.forEach((x) => { if (x.comp.some((c) => c[2] === 'I52' && c[1] > 0)) grossUp.add(x.nik); }));
hist.thr.forEach((run) => run.rows.forEach((x) => { if (x.gu > 0) grossUp.add(x.nik); }));
const pphT = masters.find((m) => m.route === '/pph_template');
if (grossUp.size && pphT) {
  let gt = pphT.rows.find((t) => t.metode === 'PPh Gross Up' && /gross\s*up|nett|net/i.test(t.nama));
  if (!gt) { gt = { nama: 'GROSS UP', start_date: '2026-01-01', metode: 'PPh Gross Up', __status: 'Active' }; pphT.rows.push(gt); }
  grossUp.forEach((nik) => { if (tax[nik]) tax[nik].tpl = gt.nama; else tax[nik] = { ptkp: '', tpl: gt.nama, kpp: '', npwp: '', eff: '' }; });
  note(fixed, 'E12 Tax Profile', '', 'PPh Template', grossUp.size + ' employee(s) received Tunjangan PPh (I52) in the salary history: PPh Template set to ' + gt.nama + ' (PPh Gross Up): ' + [...grossUp].join(', '));
}

/* ----- payroll setup workbook (--setup): S01–S10 override what the migration workbook gave ----- */
const setup = { policy: {}, excp: [] };
if (setupFile) {
  const SB = readXlsx(readFileSync(setupFile)), sh = (id) => Object.keys(SB).find((k) => k.startsWith(id + ' '));
  const rowsS = (id) => { const n = sh(id); if (!n) return { name: id, rows: [] }; const R = SB[n], hi = R.findIndex(hasVal), H0 = (R[hi] || []).map((h) => bare(String(h == null ? '' : h).trim()));
    const rows = []; for (let i = hi + 1; i < R.length; i++) if (hasVal(R[i])) { const o = { __row: i + 1 }; H0.forEach((h, j) => { o[h] = R[i][j] == null ? '' : typeof R[i][j] === 'string' ? R[i][j].trim() : R[i][j]; }); rows.push(o); } return { name: n, rows }; };
  const S = { name: 'setup' }, master = (route) => masters.find((m) => m.route === route);
  /* S01 policy: Key | Value */
  rowsS('S01').rows.forEach((o) => { if (o.Key && o.Value !== '') setup.policy[o.Key] = typeof o.Value === 'number' ? o.Value : String(o.Value); });
  /* S02 salary components */
  const K = master('/komponen_gaji');
  rowsS('S02').rows.forEach((o) => { const code = String(o.Code || '').trim(); if (!code || !K) return; let k = K.rows.find((x) => String(x.kode) === code);
    if (!k) { k = { kode: code, __status: 'Active' }; K.rows.push(k); note(fixed, 'S02 Salary Component', o.__row, 'Code', code + ' added'); }
    if (o.Name) k.nama = o.Name; if (o['Income / Deduction']) k.iod = o['Income / Deduction']; if (o.Method) k.metode = o.Method; if (o['PPh 21']) k.pph21 = o['PPh 21'];
    if (o['PPh Component 1721-A1'] !== undefined) k.kode_komponen_pph = String(o['PPh Component 1721-A1'] || '').slice(0, 2).trim(); if (o['BPJS base']) k.bpjs_base = o['BPJS base']; if (o.Status) k.__status = /inactive/i.test(o.Status) ? 'Inactive' : 'Active'; });
  delete IDX['/komponen_gaji'];
  /* S03 salary templates (replace) */
  const T3 = rowsS('S03').rows.filter((o) => o.Code);
  if (T3.length) { const out = T3.map((o) => ({ kode: String(o.Code), nama: String(o.Name || o.Code), kode_perusahaan: String(o.Company || '').split(',').map((s) => s.trim()).filter(Boolean).join(','), tpl_items: String(o['Salary Items'] || '').split(',').map((s) => s.trim()).filter(Boolean).join(','), __status: 'Active' }));
    const m = master('/template_gaji'); if (m) m.rows = out; else addMaster('S03 Salary Template', '/template_gaji', out); delete IDX['/template_gaji']; }
  /* S04 employee salary template */
  rowsS('S04').rows.forEach((o) => { const nik = String(o['Employee ID'] || ''); if (EMP.has(nik) && o['Salary Template']) tplMap[nik] = { template_code: String(o['Salary Template']), effective_date: toIso(o['Effective Date']) || EMP.get(nik).tanggal_bergabung }; });
  /* S05 salary by criteria settings */
  rowsS('S05').rows.forEach((o) => { const c = Object.values(crit).find((x) => x.kode === String(o['Salary Component'] || '').trim()); if (!c) return; if (o.Prorate) c.prorate = /^n/i.test(o.Prorate) ? 'No' : 'Yes'; if (o['Start Date']) c.start_date = toIso(o['Start Date']) || c.start_date; });
  /* S06 / S07 BPJS templates */
  const TK = master('/bpjs_tk');
  rowsS('S06').rows.forEach((o) => { if (!TK || !o.Code) return; let t = TK.rows.find((x) => String(x.kode) === String(o.Code)); if (!t) { t = { kode: String(o.Code), start_date: '2026-01-01', __status: 'Active' }; TK.rows.push(t); }
    const n = (h) => (o[h] === '' || o[h] == null ? undefined : +o[h]); [['JKK (%)', 'jkk'], ['JKM (%)', 'jk'], ['JHT Company (%)', 'jht_p'], ['JHT Employee (%)', 'jht_tk'], ['JP Company (%)', 'jp_p'], ['JP Employee (%)', 'jp_tk'], ['JP Wage Cap', 'maks_gaji_jp'], ['JP Max Age', 'maks_umur_jp'], ['Minimum Wage Base', 'min_gaji']].forEach(([h, k]) => { const v = n(bare(h)) ?? n(h); if (v !== undefined) t[k] = v; }); });
  const KS = master('/bpjs_kesehatan');
  rowsS('S07').rows.forEach((o) => { if (!KS || !o.Code) return; let t = KS.rows.find((x) => String(x.kode) === String(o.Code)); if (!t) { t = { kode: String(o.Code), nama: String(o.Name || o.Code), start_date: '2026-01-01', __status: 'Active' }; KS.rows.push(t); }
    if (o.Basis) t.tipe_bpjs = o.Basis; if (o['Max Wage'] !== '') t.premi_maks = +o['Max Wage']; if (o['Company'] !== '' && o['Company'] != null) t.perusahaan = +o['Company']; if (o['Employee'] !== '' && o['Employee'] != null) t.karyawan = +o['Employee']; });
  /* S08 C&B Diary exceptions */
  const S8 = rowsS('S08');
  S8.rows.forEach((o) => { const nik = String(o['Employee ID'] || ''); if (!EMP.has(nik)) { if (nik) note(skipped, S8.name, o.__row, 'Employee ID', nik + ' not in E01'); return; }
    const kode = resolve('/komponen_gaji', o['Salary Component'], S8.name, o.__row, 'Salary Component'), tipe = /fixed|tetap/i.test(o.Exception) ? 'Fixed amount' : 'Not paid';
    setup.excp.push({ nik, kode, tipe, nominal: tipe === 'Fixed amount' ? +o.Amount || 0 : '', tanggal_awal: toIso(o['Start Date']) || '2026-01-01', tanggal_akhir: toIso(o['End Date']) || '', alasan: String(o.Reason || '') }); });
  /* S09 BPJS membership */
  rowsS('S09').rows.forEach((o) => { const nik = String(o['Employee ID'] || ''); if (!EMP.has(nik)) return; const b = bpjs[nik] || (bpjs[nik] = {}), v = (h) => (o[h] === '' || o[h] == null ? null : String(o[h]).trim());
    if (v('BPJS TK Template')) b.tk_tpl = v('BPJS TK Template'); if (v('NPP')) b.npp = v('NPP'); if (v('KPJ No.')) b.tk_no = v('KPJ No.'); if (v('BPJS TK Start Date')) b.tk_date = toIso(v('BPJS TK Start Date')) || b.tk_date;
    if (v('BPJS Kes Template')) b.kes_tpl = v('BPJS Kes Template'); if (v('BU BPJS Kes')) b.bu = v('BU BPJS Kes'); if (v('BPJS Kes No.')) b.kes_no = v('BPJS Kes No.'); if (v('BPJS Kes Start Date')) b.kes_date = toIso(v('BPJS Kes Start Date')) || b.kes_date;
    if (/^n/i.test(v('BPJS TK Member') || '')) b.tk_off = 1; if (/^n/i.test(v('BPJS Kes Member') || '')) b.kes_off = 1; });
  /* S10 PPh per employee */
  rowsS('S10').rows.forEach((o) => { const nik = String(o['Employee ID'] || ''); if (!EMP.has(nik)) return; const t = tax[nik] || (tax[nik] = { ptkp: '', tpl: '', kpp: '', npwp: '', eff: '' });
    if (o.PTKP) t.ptkp = String(o.PTKP); if (o['PPh Template']) t.tpl = String(o['PPh Template']); if (o.KPP) t.kpp = String(o.KPP); if (o.NPWP) t.npwp = String(o.NPWP); if (o['Foreign Labour']) EMP.get(nik).tenaga_asing = /^y/i.test(o['Foreign Labour']) ? 'Yes' : 'No'; });
  note(fixed, 'Setup', '', '', 'payroll setup from ' + path.basename(setupFile) + ': ' + Object.keys(setup.policy).length + ' policy value(s), ' + setup.excp.length + ' C&B Diary exception(s)');
}

/* sheets still empty */
const empty =Object.keys(book).filter((k) => /^E\d\d /.test(k) && !counts[k.slice(0, 3)] && k.slice(0, 3) !== 'E01' && k.slice(0, 3) !== 'E18');

const st = statSync(file), ver = createHash('sha1').update(readFileSync(file)).update(salFile ? readFileSync(salFile) : '').update(lastHist).update(setupFile ? readFileSync(setupFile) : '').update(readFileSync(fileURLToPath(import.meta.url))).digest('hex').slice(0, 10);
/* UAT1 (27 Nov 2026): the database holds the history up to the last closed month only. The inputs of the month to process
 * (Other Income & Deduction) are written to an upload file in the folder of the salary history; the user uploads it in
 * Payroll Management › Other Income & Deduction (Salary Adjustment). */
let adjFile = '';
if (hist.adj.length) {
  const kn = (c) => (((masters.find((m) => m.route === '/komponen_gaji') || { rows: [] }).rows).find((k) => String(k.kode) === c) || {}).nama || '';
  adjFile = path.join(path.dirname(salFile), 'Upload_' + hist.next + '_Other_Income_Deduction.xlsx');
  const dmy = (iso) => iso.split('-').reverse().join('-');
  writeXlsx(adjFile, [{ name: 'Upload', head: ['Employee (Employee ID) *', 'Period Date (dd-mm-yyyy) *', 'Salary Component (Code) *', 'Wage (number) *', 'Description'], widths: [24, 26, 26, 18, 40],
    rows: hist.adj.map((a) => [a.nik, dmy(a.periode), a.kode, a.upah, a.src + (kn(a.kode) ? ' · ' + kn(a.kode) : '')]) }]);
  hist.adjCount = hist.adj.length; hist.adjFile = path.basename(adjFile); hist.adj = [];
}
const pkg = { ver, source: path.basename(file) + (salFile ? ' + ' + path.basename(salFile) : '') + (setupFile ? ' + ' + path.basename(setupFile) : ''), modified: st.mtime.toISOString(), created: new Date().toISOString(),
  masters, groups, employees, users, tpls, crit: Object.values(crit), prof, lochist, salary, sched, tplMap, tax, bpjs, bank, leave, loans, hist, setup, skipped, fixed, empty };
const outDir = path.join(root, 'prototype/uat');
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, 'package.json'), JSON.stringify(pkg));
/* report: the same message for many rows is shown once with its count and the first rows */
const groupBy = (L) => { const m = new Map(); L.forEach(([s, r, c, msg]) => { const k = s + ' | ' + c + ' | ' + msg; const g = m.get(k) || { n: 0, rows: [] }; g.n++; if (r !== '' && g.rows.length < 8) g.rows.push(r); m.set(k, g); }); return [...m].map(([k, g]) => '  ' + k + (g.n > 1 ? '  [' + g.n + ' rows' + (g.rows.length ? ': ' + g.rows.join(', ') + (g.n > g.rows.length ? ', …' : '') : '') + ']' : g.rows.length ? '  [row ' + g.rows[0] + ']' : '')); };
const lines = ['UAT migration package ' + ver + ' from ' + pkg.source + ' (' + pkg.modified + ')', '',
  'Imported:', ...masters.map((m) => '  ' + m.sheet.padEnd(30) + String(m.rows.length).padStart(6) + ' row(s) -> ' + m.route),
  '  M43 User Group'.padEnd(32) + String(groups.length).padStart(6), '  M46 Salary Template'.padEnd(32) + String(tpls.length).padStart(6), '  M47 + Salary By Criteria'.padEnd(32) + String(Object.keys(crit).length).padStart(6) + ' component(s)',
  '  E01 Employee'.padEnd(32) + String(employees.length).padStart(6), ...Object.entries(counts).map(([k, n]) => ('  ' + (sheetOf(k) || k)).padEnd(32) + String(n).padStart(6)), '  E18 User'.padEnd(32) + String(users.length).padStart(6),
  ...(salFile ? ['  Salary history runs'.padEnd(32) + String(hist.runs.length).padStart(6) + ' month(s): ' + hist.runs.map((r) => r.period + ' (' + r.rows.length + ')').join(', '),
    '  THR / bonus runs'.padEnd(32) + String(hist.thr.length).padStart(6) + ': ' + hist.thr.map((r) => r.period + ' (' + r.rows.length + ')').join(', '),
    '  ' + hist.next + ' inputs'.padEnd(24) + String(hist.adjCount || 0).padStart(6) + ' Other Income & Deduction row(s) -> upload file ' + (hist.adjFile || '-') + ' (not in the database), ' + sched.filter((s) => /Salary History/.test(s.src)).length + ' recurring income(s) from the current amounts'] : []), '',
  'Still empty (not migrated): ' + (empty.join(', ') || '-'), '',
  'Names or other spellings changed into codes (' + Object.keys(resolved).length + '):', ...Object.entries(resolved).map(([k, n]) => { const [s, c, f, t, how] = k.split('|'); return '  ' + s + ' | ' + c + ' | "' + f + '" -> ' + t + ' (' + how + ')' + (n > 1 ? '  [' + n + ' rows]' : ''); }), '',
  'Rows not imported:', ...Object.entries(noKey).map(([s, n]) => '  ' + s + ' | ' + n + ' row(s) without code and name (left out)'), ...groupBy(skipped), '',
  'Values cleared, converted or added:', ...groupBy(fixed), '', ...report];
writeFileSync(path.join(outDir, 'report.txt'), lines.join('\n'));
console.log(lines.join('\n').slice(0, 20000));
