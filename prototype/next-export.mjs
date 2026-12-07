// Exports what the Next.js screens reuse from the approved design, so it is not typed twice during the migration:
//   src/generated/nav.json      menu (SECTS/NAV after every design layer), icons (IC), default favourites
//   src/generated/screens.json  generic list screens (CFG[route] with t:'list'): titles, columns, form fields, flags,
//                               with the labels exactly as the prototype shows them (en(), dcols())
//   src/app/globals.css         the prototype CSS (head.html <style> + extra.css), same rules as public/hris/app.css
// The bundle is evaluated in a VM the same way prototype/test/api-harness.cjs does (no network).
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export function sandbox() {
  const el = () => ({ innerHTML: '', value: '', elements: {}, appendChild() {}, setAttribute() {}, focus() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML() {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, dataset: {}, scrollIntoView() {}, getBoundingClientRect: () => ({}) });
  const store = {}, nodes = {};
  const doc = { addEventListener() {}, querySelector: (s) => (nodes[s] = nodes[s] || el()), querySelectorAll: () => [], getElementById: (s) => (nodes['#' + s] = nodes['#' + s] || el()), createElement: el, body: el(), activeElement: null, documentElement: { style: { setProperty() {} }, setAttribute() {}, classList: { add() {}, remove() {} } } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, Promise, JSON, Math, Date, URLSearchParams,
    fetch: () => Promise.reject(new Error('no network')), document: doc,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, navigator: { clipboard: {} }, location: { hash: '', search: '' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, addEventListener() {}, scrollTo() {}, innerWidth: 1400,
    HRIS_API: { base: 'http://localhost/api' } };
  ctx.window = ctx; vm.createContext(ctx);
  return ctx;
}

const plain = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

export function exportNext(root, js, css, nextRoutes) {
  const ctx = sandbox();
  vm.runInContext(js + '\n;globalThis.__X={SECTS,CFG,IC,FAV,MODDESC,en,dcols,fltDefs,ftype,LOCKF,ONLYF,isMaster,refIndex,dsOf,USEDNAME,TODAY};', ctx);
  const X = ctx.__X;

  const node = (n) => (n.k ? { g: n.g, l: n.l, i: n.i, k: n.k.map(node) } : { l: n.l, r: n.r, ...(n.hid ? { hid: 1 } : {}) });
  const nav = { sects: X.SECTS.map((s) => ({ l: s.l, k: s.k.map(node) })), icons: plain(X.IC), defaultFav: [...X.FAV], moddesc: plain(X.MODDESC), migrated: nextRoutes || [] };

  const screens = {};
  for (const [r, c] of Object.entries(X.CFG)) {
    if (c.t !== 'list') continue;
    const cols = X.dcols(c).map((x) => ({ k: x.k, l: x.l, ...(x.via ? { via: x.via } : {}), type: X.ftype(c, x.k) }));
    const fields = (c.F || []).map((f) => ({ k: f.k, l: X.en(f.l), type: f.type || 'text', ...(f.req ? { req: true } : {}), ...(f.arg ? { arg: f.arg } : {}),
      ...(f.map ? { map: [...f.map] } : {}), ...(f.opts ? { opts: [...f.opts] } : {}) }));
    const flags = {};
    ['st', 'stv', 'stc', 'stk', 'tabs', 'ttabs', 'stabs', 'ptabs', 'acts', 'ro', 'pdc', 'noadd', 'btn', 'advf', 'rowx', 'key', 'rk', 'rn', 'ds', 'addLabel', 'refName', 'approx']
      .forEach((k) => { if (c[k] !== undefined && typeof c[k] !== 'function') flags[k] = plain(c[k]); });
    /* 22-compile5: masters lock their code (LOCKF: more fields, ONLYF: every field but these) on edit and refuse a
     * delete while the code is used; useKeys = the fields other data refers to this master with (refIndex) */
    const master = !!X.isMaster(c), only = X.ONLYF[r];
    const lock = only ? (c.F || []).map((f) => f.k).filter((k) => !only.includes(k)).concat('__status') : master ? ['kode'].concat(X.LOCKF[r] === '*' ? [] : (X.LOCKF[r] || [])) : [];
    const useKeys = master ? [...(X.refIndex()[r] || [])].concat(['kode_' + r.slice(1)]) : [];
    screens[r] = { ti: X.en(c.ti), su: X.en(c.su) || '', add: c.add ? X.en(c.add) : '', q: X.en(c.q) || '', ck: (c.C || []).map((x) => x.k), cols, fields,
      sec: plain(c.sec) || {}, flt: plain(X.fltDefs(c)), lock, useKeys, ...flags };
  }
  /* label of every data set for the "in use" message (22-compile5 usageOf) */
  const dsLabels = {};
  Object.keys(X.CFG).forEach((r) => { const ds = X.dsOf(r); if (!(ds in dsLabels)) dsLabels[ds] = X.USEDNAME[ds] || X.en(X.CFG[r].ti); });
  nav.dsLabels = dsLabels; nav.today = X.TODAY;

  const gen = path.join(root, 'src/generated');
  mkdirSync(gen, { recursive: true });
  writeFileSync(path.join(gen, 'nav.json'), JSON.stringify(nav));
  writeFileSync(path.join(gen, 'screens.json'), JSON.stringify(screens));
  writeFileSync(path.join(root, 'src/app/globals.css'), '/* Generated by prototype/build.mjs from prototype/src/head.html + extra.css. Do not edit. */\n' + css);
  return { sects: nav.sects.length, screens: Object.keys(screens).length };
}
