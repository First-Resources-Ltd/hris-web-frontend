// Runs the built screens (public/hris/app.js) in Node with the API connection on, against a running api-hris.
// Usage: node prototype/test/api-harness.cjs [NIK] [route ...]
//   - signs in with POST dev_login (localhost backend only), loads the core data like the browser does,
//   - then for every given route (default: every connected route) loads it and renders its page,
//   - prints rows per route and any load or render error. Exit code 1 when something failed.
// Env: API (default http://localhost:8000/api).
//      APPJS=<file> tests a built file; otherwise the script is joined from prototype/src like build.mjs does.
//      HARNESS_SCRIPT=<file.cjs> runs module.exports = async (X) => {...} after sign-in (write tests: X.write('create', route, row)).
//      API_FILES=api-00-core.js,api-20-x.js joins only those api-*.js files (to test one group while others are being written).
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const API = process.env.API || 'http://localhost:8000/api';
function mk() {
  const el = () => ({ innerHTML: '', value: '', elements: {}, appendChild() {}, setAttribute() {}, focus() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML() {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, dataset: {} });
  const store = {}, nodes = {};
  const doc = { addEventListener() {}, querySelector: (s) => (nodes[s] = nodes[s] || el()), querySelectorAll: () => [], getElementById: (s) => (nodes['#' + s] = nodes['#' + s] || el()), createElement: el, body: el(), activeElement: null, documentElement: { style: {}, setAttribute() {}, classList: { add() {}, remove() {} } } };
  const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, JSON, Math, Date, URLSearchParams, FormData, fetch, TextEncoder, Blob,
    document: doc, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: { clipboard: {} }, location: { hash: '', search: '' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, addEventListener() {}, scrollTo() {}, innerWidth: 1400, HRIS_API: { base: API } };
  ctx.window = ctx; vm.createContext(ctx); return { ctx, nodes, store };
}
async function main() {
  const nik = process.argv[2] || '2026010901', only = process.argv.slice(3);
  const { ctx, nodes } = mk();
  const { order } = await import(path.join(ROOT, 'prototype/order.mjs'));
  const want = process.env.API_FILES ? process.env.API_FILES.split(',').map((s) => s.trim()) : null;
  const js = process.env.APPJS ? fs.readFileSync(process.env.APPJS, 'utf8') : order(ROOT, (f) => !want || want.includes(f)).map((f) => fs.readFileSync(path.join(ROOT, 'prototype/src', f), 'utf8')).join('\n');
  const src = js + `\n;globalThis.__X={CFG,DB,S,APIMAP,API_LOADED,API_ERR,apiLoad,apiEnsure,apiBoot,api,go,render,page,rowsOf,SUB,ACT,setV:v=>{S.v=v},write:(...a)=>window.__apiWrite(...a)};`;
  vm.runInContext(src, ctx);
  const X = ctx.__X;
  const j = await X.api('POST', 'dev_login', { nik });
  ctx.localStorage.setItem('hris-api-token', j.data.token);
  ctx.localStorage.setItem('hris-api-me', JSON.stringify({ nik: j.data.nik, nama: j.data.nama }));
  X.S.auth = true;
  await X.apiBoot();
  if (process.env.HARNESS_SCRIPT) { await require(path.resolve(process.env.HARNESS_SCRIPT))(X); }
  const routes = only.length ? only : Object.keys(X.APIMAP);
  let bad = 0;
  for (const r of routes) {
    const t = Date.now();
    if (!X.APIMAP[r]) { console.log('NOT MAPPED   ' + r); bad++; continue; }
    await X.apiEnsure(r);
    let err = X.API_ERR[r] || '', html = '';
    try { X.setV(r); html = X.page(); } catch (e) { err = err || 'render: ' + e.message; }
    const n = (X.DB[(X.CFG[r] && X.CFG[r].ds) || r] || []).length;
    if (err) bad++;
    console.log((err ? 'FAIL ' : 'ok   ') + r.padEnd(40) + String(n).padStart(6) + ' rows ' + String(Date.now() - t).padStart(6) + 'ms' + (err ? '  ' + err : ''));
  }
  console.log(bad ? bad + ' problem(s)' : 'all ok');
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
