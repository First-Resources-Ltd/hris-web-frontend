/* Generic list screen logic: ports of prototype 38-api.js (apiLoad / apiWrite / apiDefBody) and
 * 04-engine.js (validate / applyVals / status key). No UI here. */
import { AK, apiAll, apiCall, apiDefRow, type Json } from '@/lib/api';
import type { ApiSpec, Field, Row, ScreenCfg } from './types';

/** status field of a screen: 'status' or 'aktif' (prototype: c.stc || C has status ? 'status' : 'aktif') */
export const statusKey = (c: ScreenCfg) => (c.stc || c.cols.some((x) => x.k === 'status') ? 'status' : 'aktif');
/** status shown in the strip / filter (prototype 12-ext sk and rowsOf) */
export const stripKey = (c: ScreenCfg) => c.stk || (c.cols.some((x) => x.k === 'status') || c.tabs || c.stv ? 'status' : (c.st ? 'aktif' : null));
export const filterKey = (c: ScreenCfg) => c.stk || (c.cols.some((x) => x.k === 'status') || c.tabs || c.stv ? 'status' : 'aktif');
/** the drawer shows an Active/Inactive select */
export const hasStatusSelect = (c: ScreenCfg) => !!((c.st && !c.stk && !c.tabs && !c.stv) || c.stc);
/** master list (book icon, "master record(s)") */
export const isMaster = (c: ScreenCfg) => !!(c.st && !c.tabs && !c.acts);

/** Reads every row of a connected screen (prototype apiLoad). */
export async function loadRows(spec: ApiSpec): Promise<Row[]> {
  let raw: Json[];
  if (typeof spec.list === 'function') raw = await spec.list();
  else { const L = typeof spec.list === 'string' ? { path: spec.list } : spec.list; raw = await apiAll(L.path, L.q, L.method, L.pageSize); }
  let rows: Row[] = (raw || []).map((x, i) => {
    const r = (spec.row ? spec.row(x, i) : apiDefRow(x)) as Row;
    if (r.id == null || r.id === '') r.id = i + 1;
    r.__api = x;
    return r;
  });
  if (spec.after) rows = spec.after(rows) || rows;
  return rows;
}

/** Default payload: every form field (and the target key of reference fields) + aktif (prototype apiDefBody). */
export function defBody(c: ScreenCfg, r: Row): Json {
  const o: Json = {};
  c.fields.forEach((f) => {
    const plain = (f.map || []).filter((m) => m[0] !== '+');
    if ((f.type === 'ref' || f.type === 'emp') && plain.length) o[plain[0]] = r[plain[0]]; else o[f.k] = r[f.k];
  });
  const sk = c.stc || c.cols.some((x) => x.k === 'status') ? 'status' : 'aktif';
  if ('aktif' in r && sk === 'aktif') o.aktif = AK.toN(r.aktif);
  return o;
}

/** One write (prototype apiWrite). */
export async function writeRow(kind: 'create' | 'update' | 'del', c: ScreenCfg, spec: ApiSpec, r: Row, vals: Json = {}, old: Row | null = null) {
  if (kind === 'del') {
    const op = spec.del;
    if (!op) throw new Error('Delete is not available for this screen.');
    if (typeof op === 'function') return op(r);
    const k = spec.key || 'kode';
    return apiCall(op, spec.delBody ? spec.delBody(r) : { [k]: r.__api && r.__api[k] !== undefined ? r.__api[k] : r[k] });
  }
  const op = spec[kind];
  if (!op) throw new Error((kind === 'create' ? 'Add' : 'Edit') + ' is not available for this screen.');
  if (typeof op === 'function') return op(r, vals, old);
  return apiCall(op, spec.body ? spec.body(r, kind === 'create', old) : defBody(c, r));
}

/* ----- form ----- */
export type Vals = Record<string, string | number>;
const label = (f: Field) => f.l.replace(/\s*\(.*\)/, '');

/** Form values of a row (prototype fieldVal). */
export function fieldVal(f: Field, r: Row | null): string | number {
  if (!r) return '';
  if (f.type === 'ref' || f.type === 'emp') {
    const k0 = f.map && f.map[0] && f.map[0][0] !== '+' ? f.map[0] : f.k;
    const v = r[k0] !== undefined ? r[k0] : r[f.k];
    return v == null ? '' : v;
  }
  return r[f.k] == null ? '' : r[f.k];
}

/** prototype validate(): required, e-mail, number, code format, name length, unique key */
export function validate(c: ScreenCfg, vals: Vals, id: Row['id'] | null, rows: Row[]): Record<string, string> {
  const E: Record<string, string> = {};
  c.fields.forEach((f) => {
    const v = vals[f.k];
    if (f.req && (v === '' || v == null)) E[f.k] = label(f) + ' is required';
    else if (f.type === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v))) E[f.k] = 'Invalid email';
    else if (['num', 'money', 'pct'].includes(f.type) && v !== '' && isNaN(v as number)) E[f.k] = 'Must be a number';
    else if (f.k === 'kode' && v) {
      if (String(v).length > 20) E[f.k] = 'Code must be at most 20 characters';
      else if (!/^[A-Za-z0-9._-]+$/.test(String(v))) E[f.k] = 'Code may only contain letters, numbers, dot, underscore and dash';
    } else if (f.k === 'nama' && v && String(v).length > 100) E[f.k] = 'Name must be at most 100 characters';
  });
  const uk = c.key || (c.fields.some((f) => f.k === 'kode') ? 'kode' : c.fields.some((f) => f.k === 'code') ? 'code' : null);
  if (uk && vals[uk] && rows.some((r) => String(r[uk]) === String(vals[uk]) && String(r.id) !== String(id))) {
    const f = c.fields.find((x) => x.k === uk);
    E[uk] = (f ? f.l : uk) + ' already exists';
  }
  return E;
}

/** Form values -> row fields (prototype applyVals). lookup(route, code) finds a reference row. */
export function applyVals(c: ScreenCfg, r: Row, vals: Vals, lookup: (route: string, code: unknown) => Json | undefined = () => undefined) {
  c.fields.forEach((f) => {
    const v = vals[f.k];
    if (f.type === 'ref' || f.type === 'emp') {
      const src = f.type === 'emp' ? lookup('/personal_data_center', v) : lookup(f.arg || '', v);
      const map = f.map || [], plain = map.filter((m) => m[0] !== '+');
      if (!plain.length) r[f.k] = v;
      /* NOTE: the prototype uses CFG[arg].rn / .rl for the name; every screen migrated so far has rn = 'nama'.
       * Check this when a screen with reference fields is migrated (parity test). */
      plain.forEach((m, i) => { r[m] = i === 0 ? (c.refName && plain.length === 1 && f.type === 'ref' && src ? src.nama : v) : (src ? src.nama : ''); });
      map.filter((m) => m[0] === '+').forEach((m) => { const [s, d] = m.slice(1).split('='); r[d || s] = src ? src[s] : ''; });
      if (f.k !== plain[0]) r[f.k] = v;
    } else r[f.k] = v;
  });
  if (vals.__status) r[statusKey(c)] = vals.__status;
}
