/* Local UAT: reads an employee loan file (full loan value + application number) into prototype/uat/update.json (not in git).
 * prototype/src/37zg-loanrec.js adds the loans once to the data in the browser (no reset).
 * Usage: node scripts/uat-loans.mjs <id> <loan.xlsx> */
import { readFileSync, writeFileSync } from 'node:fs';
import { readXlsx } from './lib/xlsx-read.mjs';
const [id, file] = process.argv.slice(2);
if (!id || !file) throw new Error('Usage: node scripts/uat-loans.mjs <id> <loan.xlsx>');
const R = readXlsx(readFileSync(file)).Upload, H = R[0].map(h => String(h ?? '').replace('*', '').trim());
const at = n => { const i = H.findIndex(h => h.startsWith(n)); if (i < 0) throw new Error('Column ' + n + ' not found: ' + H.join(', ')); return i; };
const c = { nik: at('Employee'), t: at('Loan Type'), hand: at('Handover Date'), ef: at('Effective Date'), total: at('Loan Amount'), tenor: at('Tenor'), amt: at('Amount (per month)'), no: at('Application No') };
const iso = v => { const m = String(v ?? '').match(/^(\d{2})-(\d{2})-(\d{4})$/); if (!m) throw new Error('Date is not dd-mm-yyyy: ' + v); return m[3] + '-' + m[2] + '-' + m[1]; };
const rows = R.slice(1).filter(r => r && r[c.nik]).map(r => ({ nik: String(r[c.nik]), t: String(r[c.t]).trim(), hand: iso(r[c.hand]), ef: iso(r[c.ef]), total: +r[c.total], tenor: +r[c.tenor], amt: +r[c.amt], no: String(r[c.no] ?? '').trim() }));
rows.forEach(r => { if (!(r.total > 0 && r.tenor > 0 && r.amt > 0)) throw new Error('Amount, tenor or installment is missing: ' + r.no);
  if (Math.abs(r.total - r.tenor * r.amt) > 100) throw new Error('Loan Amount is not tenor x installment: ' + r.no); });
if (new Set(rows.map(r => r.no)).size !== rows.length || rows.some(r => !r.no)) throw new Error('Application No is empty or used twice');
const out = new URL('../prototype/uat/update.json', import.meta.url), o = JSON.parse(readFileSync(out, 'utf8'));
o.loanFile = [].concat(o.loanFile || []).filter(f => f.id !== id).concat({ id, rows });
writeFileSync(out, JSON.stringify(o));
console.log('loanFile', id, rows.length, 'loans');
