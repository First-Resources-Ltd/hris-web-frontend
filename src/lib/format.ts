/* Value formatting of the prototype (02-spec.js rp/fmtN/dfmt/pfmt, 04-engine.js chipFor/cell). */

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const pad = (n: unknown, l?: number) => String(n).padStart(l || 4, '0');
export const rp = (n: unknown) => (n === '' || n == null ? '' : 'Rp ' + Math.round(+(n as number) || 0).toLocaleString('id-ID'));
export const fmtN = (n: unknown) => (Math.round((+(n as number) || 0) * 100) / 100).toLocaleString('id-ID');
export const dfmt = (d: unknown) => {
  if (!d) return '';
  const s = String(d), p = s.slice(0, 10).split('-');
  if (p.length < 3 || isNaN(+p[0])) return s;
  return pad(p[2], 2) + ' ' + MON[+p[1] - 1] + ' ' + p[0] + (s.length > 10 ? ' ' + s.slice(11, 16) : '');
};
export const pfmt = (p: unknown) => {
  if (!p) return '';
  const x = String(p).split('-');
  return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+x[1] - 1] + ' ' + x[0];
};

const OKV = ['Active', 'Approved', 'Open', 'Yes', 'Posted', 'Disetujui', 'accept', 'Issued', 'Paid', 'Sesuai', 'Matched', 'Approved by Manager', 'Completed', 'Processed'];
const WAV = ['Waiting Approval', 'Submitted', 'Menunggu', 'draft', 'Waiting Leader', 'Revised', 'To Process', 'Not booked'];
const BAV = ['Rejected', 'Inactive', 'No', 'Canceled', 'Cancelled', 'Dikembalikan', 'failed', 'Closed', 'Tidak sesuai', 'Not matched', 'Canceled by Employee'];
/** css class of a status chip ('' = no chip) */
export const chipClass = (v: string) => (OKV.includes(v) ? 'c-ok' : WAV.includes(v) ? 'c-wa' : BAV.includes(v) ? 'c-ba' : 'c-pr');

export const isNumType = (t: string) => ['money', 'num', 'pct'].includes(t);
