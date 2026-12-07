// Minimal .xlsx reader without dependencies: unzip with zlib, then workbook, shared strings and sheets.
// readXlsx(buffer) -> { sheetName: [[cell, ...], ...] } with rows at their Excel index (row 1 = [0]).
// Date cells become 'yyyy-mm-dd' (or 'yyyy-mm-dd hh:mm'), numbers stay numbers, booleans stay booleans.
import zlib from 'node:zlib';

function unzip(b) {
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Not an .xlsx file (no zip directory).');
  const n = b.readUInt16LE(e + 10), files = {};
  let p = b.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const method = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), lo = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nl), ds = lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28), data = b.subarray(ds, ds + csize);
    files[name] = method === 0 ? data : zlib.inflateRawSync(data);
    p += 46 + nl + xl + cl;
  }
  return files;
}
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
const colIdx = (ref) => { let n = 0; for (const ch of ref.match(/^[A-Z]+/)[0]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const xlDate = (v) => { const d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, d.getUTCHours() || d.getUTCMinutes() ? 16 : 10).replace('T', ' '); };

export function readXlsx(buf) {
  const F = unzip(buf), txt = (k) => (F[k] ? F[k].toString('utf8') : '');
  const ss = [...txt('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => dec([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('')));
  const rels = {}, relsX = txt('xl/_rels/workbook.xml.rels');
  for (const m of relsX.matchAll(/<Relationship\b[^>]*>/g)) { const id = (m[0].match(/\bId="([^"]+)"/) || [])[1], t = (m[0].match(/\bTarget="([^"]+)"/) || [])[1]; if (id && t) rels[id] = t; }
  const styles = txt('xl/styles.xml'), custom = {};
  for (const m of styles.matchAll(/<numFmt numFmtId="(\d+)" formatCode="([^"]*)"/g)) custom[m[1]] = m[2];
  const xfs = ((styles.match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/) || [])[1] || '').match(/<xf [^>]*>/g) || [];
  const isDate = xfs.map((x) => { const id = +((x.match(/numFmtId="(\d+)"/) || [])[1] || 0); return (id >= 14 && id <= 22) || (custom[id] && /[dy]/i.test(custom[id].replace(/\[[^\]]*\]|"[^"]*"/g, ''))); });
  const out = {};
  for (const m of txt('xl/workbook.xml').matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)) {
    const t = rels[m[2]]; if (!t) continue;
    const path = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''), x = txt(path), rows = [];
    for (const r of x.matchAll(/<row [^>]*?r="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const row = [];
      for (const c of (r[2] || '').matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const a = c[2], body = c[3] || '', ty = (a.match(/ t="(\w+)"/) || [])[1], s = +((a.match(/ s="(\d+)"/) || [])[1] || 0);
        let v = (body.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (ty === 's') v = ss[+v];
        else if (ty === 'inlineStr') v = dec([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((y) => y[1]).join(''));
        else if (ty === 'str' || ty === 'e') v = v == null ? '' : dec(v);
        else if (ty === 'b') v = v === '1';
        else if (v != null) { v = +v; if (isDate[s]) v = xlDate(v); }
        if (v != null && v !== '') row[colIdx(c[1])] = v;
      }
      rows[+r[1] - 1] = row;
    }
    out[dec(m[1])] = rows;
  }
  return out;
}
