// Renders every screen of the copied-API groups (routes starting with /rx_) in Node, with the API connection on
// and fetch stubbed (no server needed). Reports screens that throw while building their page, and the API calls each made.
// Usage: node prototype/test/rx-render.cjs [route-prefix ...]    (default: rx_; no leading slash)
// Env: API_FILES=api-70-rx-core.js,api-71-rx-candidates.js   joins only those api-*.js files (default: all of them)
// Stubbed responses: GET returns {success:true,data:[]} unless the route is listed in STUB_JSON (a JSON file: {"<path>": body}).
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '../..');
// prefixes without the leading slash (Git Bash rewrites arguments that start with a slash)
const prefixes = (process.argv.slice(2).length ? process.argv.slice(2) : ['rx_']).map(p => '/' + p.replace(/^\//, ''));
const stubs = process.env.STUB_JSON ? JSON.parse(fs.readFileSync(process.env.STUB_JSON, 'utf8')) : {};
(async () => {
  const { order } = await import(require('url').pathToFileURL(path.join(ROOT, 'prototype/order.mjs')).href);
  const want = process.env.API_FILES ? process.env.API_FILES.split(',').map(s => s.trim()) : null;
  const js = order(ROOT, f => !want || want.includes(f) || !/^api-/.test(f)).map(f => fs.readFileSync(path.join(ROOT, 'prototype/src', f), 'utf8')).join('\n');
  const el = () => ({ innerHTML: '', value: '', checked: false, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, setAttribute() {}, focus() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML() {} });
  const calls = [], store = {};
  const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, JSON, Math, Date, URLSearchParams, FormData, TextEncoder, Blob,
    fetch: async (url, opt) => {
      const u = new URL(url), key = u.pathname.replace(/^\/api\//, '');
      calls.push(opt.method + ' ' + key + (u.search ? '?' + u.search.slice(1) : ''));
      const body = stubs[key] !== undefined ? stubs[key] : { success: true, message: 'ok', data: [] };
      return { status: 200, text: async () => JSON.stringify(body) };
    },
    document: { addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [], getElementById: () => el(), createElement: el, body: el(), activeElement: null, documentElement: { style: {}, setAttribute() {}, classList: { add() {}, remove() {} } } },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: { clipboard: {} }, location: { hash: '', search: '' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, addEventListener() {}, scrollTo() {}, innerWidth: 1400,
    HRIS_API: { base: 'http://localhost:8000/api' } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(js + '\n;globalThis.__T={IDX,API_ON,S,CFG,APIMAP,ACT,render,page,apiEnsure,API_ERR,COPIED_EP:typeof COPIED_EP!=="undefined"?COPIED_EP:[]};', ctx);
  const T = ctx.__T;
  const routes = Object.keys(T.CFG).filter(r => prefixes.some(p => r.startsWith(p)));
  let bad = 0;
  for (const r of routes) {
    const before = calls.length;
    try {
      T.S.v = r;
      if (T.APIMAP[r]) { await T.apiEnsure(r); if (T.API_ERR[r]) throw new Error("load: " + T.API_ERR[r]); }
      const html = T.page();
      if (typeof html !== 'string') throw new Error('page() did not return HTML');
      console.log('ok   ' + r.padEnd(34) + ' html ' + String(html.length).padStart(7) + '  calls ' + calls.length);
    } catch (e) {
      bad++; console.log('FAIL ' + r + ': ' + e.message);
    }
  }
  console.log(routes.length + ' screen(s), ' + bad + ' problem(s)');
  if (process.env.SHOW_CALLS) console.log(calls.join('\n'));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e); process.exit(1) });
