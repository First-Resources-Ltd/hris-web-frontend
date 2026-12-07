/* Local UAT: reads uploaded Excel files (Point of Hire, employee loans) and writes prototype/uat/update.json (not in git).
 * build.mjs puts it only in dist-review/index-uat.html; prototype/src/37zf-upload.js adds it once to the data in the browser (no reset).
 * Usage: node scripts/uat-upload.mjs <id> <poh.xlsx> <loan.xlsx> <payroll month of the loan amounts, yyyy-mm> */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readXlsx } from './lib/xlsx-read.mjs';
const [id, fPoh, fLoan, upTo] = process.argv.slice(2);
if (!/^\d{4}-\d\d$/.test(upTo || '')) throw new Error('Usage: node scripts/uat-upload.mjs <id> <poh.xlsx> <loan.xlsx> <yyyy-mm>');
const iso = v => {
  const m = String(v ?? '').match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
  const r = m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : String(v ?? '').slice(0, 10);
  if (r && !/^\d{4}-\d\d-\d\d$/.test(r)) throw new Error('Date not recognised: ' + v);
  return r;
};
const sheet = (f, name, head) => {
  const R = readXlsx(readFileSync(f))[name];
  if (!R) throw new Error('Sheet ' + name + ' not found in ' + f);
  const H = R[0].map(h => String(h ?? '').replace('*', '').trim());
  const at = head.map(h => { const i = H.indexOf(h); if (i < 0) throw new Error('Column ' + h + ' not found in ' + name + ': ' + H.join(', ')); return i; });
  return R.slice(1).filter(r => r && r[at[0]] != null && r[at[0]] !== '').map(r => at.map(i => r[i]));
};
const poh = sheet(fPoh, 'PoH', ['Employee ID', 'Other Status Name', 'Other Status Start', 'Other Status End'])
  .map(([nik, v, s, e]) => ({ nik: String(nik), v: String(v ?? '').trim(), start: iso(s), end: iso(e) }));
const loans = sheet(fLoan, 'Upload', ['Employee (Employee ID)', 'Loan Type (Code)', 'Handover Date (dd-mm-yyyy)', 'Effective Date (dd-mm-yyyy)', 'Loan Amount (number)', 'Tenor (months) (number)', 'Amount (per month) (number)'])
  .map(([nik, t, h, ef, total, tenor, amt]) => ({ nik: String(nik), t: String(t).trim(), hand: iso(h), ef: iso(ef), total: +total, tenor: +tenor, amt: +amt }));
// "policy" ({ id, note, set: { pay: { key: value } } }) and "levels" (codes of the violation levels) are written by hand in update.json and are kept here
const out = new URL('../prototype/uat/update.json', import.meta.url);
const { policy, levels, loanRef, loanTypes, clearLoans, loanFile, ind } = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
writeFileSync(out, JSON.stringify({ id, upTo, poh, loans, policy, levels, loanRef, loanTypes, clearLoans, loanFile, ind }));
console.log('prototype/uat/update.json', id, poh.length + ' PoH,', loans.length + ' loans');
