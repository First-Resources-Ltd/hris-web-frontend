// Parity test of the API mapping: prototype apiMap() (public/hris/app.js) vs the Next.js ApiSpec (src/screens).
// For every migrated route (src/app/(hris)/<route>/page.tsx) it runs list / create / update / delete on both sides
// with a fake fetch and compares every request (method, path, payload) and the screen rows built from the same API
// rows. No network, nothing is written. Usage: npm run build:hris && node scripts/parity.mjs
import { readFileSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/* '@/x' -> src/x(.ts|.tsx); Node strips the TypeScript types itself */
registerHooks({
  resolve(spec, ctx, next) {
    let base = null;
    if (spec.startsWith('@/')) base = path.join(root, 'src', spec.slice(2));
    else if (spec.startsWith('.') && ctx.parentURL && /\.tsx?$/.test(ctx.parentURL)) base = path.join(path.dirname(fileURLToPath(ctx.parentURL)), spec);
    if (base && !/\.\w+$/.test(base)) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) if (existsSync(base + ext)) return next(pathToFileURL(base + ext).href, ctx);
    }
    return next(spec, ctx);
  },
});

/* fake server: records requests, answers list calls with the given rows */
function fakeFetch(log, rowsFor) {
  return async (url, o = {}) => {
    const u = new URL(String(url)), p = u.pathname.replace(/^.*\/api\//, ''), m = (o.method || 'GET').toUpperCase();
    log.push({ m, p, q: m === 'GET' ? Object.fromEntries(u.searchParams) : undefined, b: o.body ? JSON.parse(o.body) : undefined });
    const body = m === 'GET' ? { success: true, data: rowsFor(p) } : { success: true, message: 'ok' };
    return { status: 200, text: async () => JSON.stringify(body) };
  };
}
const store = () => { const s = {}; return { getItem: (k) => (k in s ? s[k] : null), setItem: (k, v) => { s[k] = String(v); }, removeItem: (k) => { delete s[k]; } }; };

/* ----- prototype side ----- */
function prototype(rowsFor, log) {
  const el = () => ({ innerHTML: '', value: '', elements: {}, appendChild() {}, setAttribute() {}, focus() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML() {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, dataset: {}, scrollIntoView() {}, getBoundingClientRect: () => ({}) });
  const nodes = {}, doc = { addEventListener() {}, querySelector: (s) => (nodes[s] = nodes[s] || el()), querySelectorAll: () => [], getElementById: (s) => (nodes['#' + s] = nodes['#' + s] || el()), createElement: el, body: el(), activeElement: null, documentElement: { style: { setProperty() {} }, setAttribute() {}, classList: { add() {}, remove() {} } } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, Promise, JSON, Math, Date, URLSearchParams, URL, AbortController,
    fetch: fakeFetch(log, rowsFor), document: doc, localStorage: store(), sessionStorage: store(), navigator: { clipboard: {} }, location: { hash: '', search: '' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, addEventListener() {}, scrollTo() {}, innerWidth: 1400, HRIS_API: { base: 'http://x/api' } };
  ctx.window = ctx; vm.createContext(ctx);
  /* the bundle without the migration bridge (it is joined from prototype/src, like the test harness) */
  const js = readFileSync(path.join(root, 'public/hris/app.js'), 'utf8');
  vm.runInContext(js + '\n;globalThis.__X={APIMAP,DB,apiLoad,API_LOADED,write:(...a)=>window.__apiWrite(...a)};', ctx);
  return ctx.__X;
}

const strip = (r) => { const o = { ...r }; delete o.__api; return JSON.parse(JSON.stringify(o)); };

async function main() {
  const nav = JSON.parse(readFileSync(path.join(root, 'src/generated/nav.json'), 'utf8'));
  const routes = nav.migrated;
  globalThis.localStorage = store();
  const { SPECS } = await import(pathToFileURL(path.join(root, 'src/screens/registry.ts')).href);
  const { loadRows, writeRow } = await import(pathToFileURL(path.join(root, 'src/screens/engine.ts')).href);
  const screens = JSON.parse(readFileSync(path.join(root, 'src/generated/screens.json'), 'utf8'));
  let bad = 0;
  for (const r of routes) {
    const spec = SPECS[r];
    if (!spec) { console.log('FAIL ' + r + ': migrated but not in src/screens/registry.ts'); bad++; continue; }
    /* API rows for the list: the screen's sample rows as the server would send them (aktif 1/0), plus edge cases */
    const P0 = prototype(() => [], []);
    const sample = (P0.DB[r] || []).slice(0, 5).map((x) => { const o = { ...x }; delete o.id; delete o.created_by; if ('aktif' in o) o.aktif = o.aktif === 'Inactive' ? 0 : 1; return o; });
    const apiRows = sample.concat([{ kode: 'TST1', nama: 'Parity', aktif: 0, created_at: '2026-01-02 03:04:05', updated_at: '0000-00-00 00:00:00' }, { kode: 'TST2', nama: null, aktif: null }]);
    const rowsFor = () => apiRows.map((x) => ({ ...x }));

    const logA = [], logB = [];
    const A = prototype(rowsFor, logA);
    globalThis.fetch = fakeFetch(logB, rowsFor);
    await A.apiLoad(r, true);
    const rowsA = A.DB[r].map(strip), rowsBfull = await loadRows(spec), rowsB = rowsBfull.map(strip);
    const errs = [];
    if (!isDeepStrictEqual(rowsA, rowsB)) errs.push('rows differ\n  prototype ' + JSON.stringify(rowsA[0]) + '\n  next      ' + JSON.stringify(rowsB[0]));
    /* writes on every row: create, update (also with status changed), delete */
    const c = screens[r];
    for (let i = 0; i < A.DB[r].length; i++) {
      const ra = A.DB[r][i], rb = rowsBfull[i];
      for (const [kind, patch] of [['create', {}], ['update', {}], ['update', { aktif: 'Inactive', nama: 'Changed' }], ['del', {}]]) {
        logA.length = 0; logB.length = 0;
        const xa = Object.assign({}, ra, patch), xb = Object.assign({}, rb, patch);
        let ea = null, eb = null;
        try { await A.write(kind, r, xa, {}, kind === 'update' ? ra : null); } catch (e) { ea = e.message; }
        try { await writeRow(kind, c, spec, xb, {}, kind === 'update' ? rb : null); } catch (e) { eb = e.message; }
        if (ea !== eb || !isDeepStrictEqual(logA, logB)) errs.push(kind + ' ' + JSON.stringify(patch) + ' row ' + i + '\n  prototype ' + JSON.stringify(ea || logA) + '\n  next      ' + JSON.stringify(eb || logB));
      }
    }
    if (errs.length) { bad++; console.log('FAIL ' + r + '\n ' + errs.slice(0, 4).join('\n ')); }
    else console.log('ok   ' + r.padEnd(30) + rowsA.length + ' rows, ' + rowsA.length * 4 + ' writes identical');
  }
  console.log(bad ? bad + ' route(s) differ' : 'parity ok (' + routes.length + ' route(s))');
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
