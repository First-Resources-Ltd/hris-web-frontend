/**
 * api-hris connection: a TypeScript port of prototype/src/38-api.js (api(), apiCall(), apiAll(), AK, token).
 * Behaviour is kept the same as the prototype so both sides of the migration talk to the server alike:
 * - Bearer token in localStorage 'hris-api-token' (shared with the prototype: one sign-in for both);
 * - GET sends the query string (arrays as k[]), other methods send JSON (FormData as is);
 * - reads (GET) are tried 3 times, every request is aborted after 90 s;
 * - 401 / expired_token signs out; success:false or HTTP >= 400 throws ApiError(message).
 * Everything runs in the browser (static export): no server-side code.
 */

const RAW_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';
/** NEXT_PUBLIC_API_URL=off: sample data only (no server). */
export const API_ON = RAW_BASE !== 'off';
/** Same rule as src/app/page.tsx: NEXT_PUBLIC_API_URL + '/api'. */
export const apiBase = () => (RAW_BASE.replace(/\/$/, '') + '/api').replace(/\/$/, '');

const TOKEN_KEY = 'hris-api-token', ME_KEY = 'hris-api-me';
export type Me = { nik: string; nama: string };

export const apiTok = {
  get(): string | null { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set(t: string | null) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
};
export const apiMe = {
  get(): Me | null { try { return JSON.parse(localStorage.getItem(ME_KEY) || 'null'); } catch { return null; } },
  set(m: Me | null) { try { if (m) localStorage.setItem(ME_KEY, JSON.stringify(m)); else localStorage.removeItem(ME_KEY); } catch { /* storage blocked */ } },
};

/* the app shell listens for this to show the sign-in page (prototype: apiExpired()) */
type ExpiredFn = (message: string) => void;
let onExpired: ExpiredFn | null = null;
export function setOnExpired(fn: ExpiredFn | null) { onExpired = fn; }
function apiExpired(message: string) { apiTok.set(null); if (onExpired) onExpired(message); }

export class ApiError extends Error {
  status?: number;
  body?: Record<string, unknown>;
  constructor(message: string, status?: number, body?: Record<string, unknown>) { super(message); this.status = status; this.body = body; }
}

export type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Query = Record<string, unknown> | FormData | null | undefined;
type Opt = { retry?: boolean; timeout?: number; raw?: boolean };

/** One request. GET sends q as query string, the other methods send it as JSON. */
export async function api(method: string, path: string, q?: Query, opt: Opt = {}): Promise<Json> {
  method = (method || 'GET').toUpperCase();
  let url = apiBase() + '/' + String(path).replace(/^\//, '');
  let body: BodyInit | undefined;
  const h: Record<string, string> = { Accept: 'application/json' };
  const t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  if (method === 'GET') {
    if (q && !(q instanceof FormData)) {
      const u = new URLSearchParams();
      Object.keys(q).forEach((k) => {
        const v = (q as Record<string, unknown>)[k];
        if (v === undefined || v === null) return;
        if (Array.isArray(v)) v.forEach((x) => u.append(k + '[]', String(x)));
        else u.append(k, String(v));
      });
      const s = u.toString();
      if (s) url += (url.includes('?') ? '&' : '?') + s;
    }
  } else if (typeof FormData !== 'undefined' && q instanceof FormData) body = q;
  else { h['Content-Type'] = 'application/json'; body = JSON.stringify(q || {}); }

  let res: Response;
  /* reads are tried 3 times: the PHP server refuses connections when all workers are busy */
  const tries = method === 'GET' || opt.retry ? 3 : 1;
  for (let i = 0; ; i++) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), opt.timeout || 90000);
    try { res = await fetch(url, { method, headers: h, body, signal: ac.signal }); clearTimeout(tm); break; }
    catch (e) {
      clearTimeout(tm);
      if (i + 1 >= tries) throw new ApiError((e as Error)?.name === 'AbortError' ? 'The server did not answer in time (' + method + ' ' + path + ').' : 'Cannot reach the server (' + apiBase() + '). Is the backend running?');
      await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
    }
  }
  if (opt.raw) return res as unknown as Json;
  const txt = await res.text();
  let j: Json;
  try { j = txt ? JSON.parse(txt) : {}; }
  catch { throw new ApiError('Server error ' + res.status + ' on ' + method + ' ' + path + (txt ? ': ' + txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160) : ''), res.status); }
  if (res.status === 401 || j.expired_token) { const m = j.message || 'Session expired, please sign in again.'; apiExpired(m); throw new ApiError(m, res.status, j); }
  if (j.success === false || res.status >= 400) {
    const m = j.message || (j.errors ? Object.values(j.errors as Record<string, string[]>).flat().join(', ') : '') || 'Server error ' + res.status;
    throw new ApiError(typeof m === 'string' ? m : JSON.stringify(m), res.status, j);
  }
  return j;
}

/** 'PUT agama' -> api('PUT', 'agama', payload); a bare path is POSTed. */
export const apiCall = (spec: string, payload?: Query) => {
  const m = String(spec).match(/^(GET|POST|PUT|PATCH|DELETE)\s+(.+)$/i);
  return m ? api(m[1], m[2], payload) : api('POST', spec, payload);
};

export const apiRows = (j: Json): Json[] => {
  let d = j.data;
  if (d && !Array.isArray(d) && Array.isArray(d.data)) d = d.data;
  if (!Array.isArray(d)) d = d ? [d] : [];
  return d;
};

/** Every row of a list endpoint: one big page, or with pageSize page by page (6 pages at a time). */
export async function apiAll(path: string, q?: Record<string, unknown>, method = 'GET', pageSize?: number): Promise<Json[]> {
  const R = { retry: true };
  if (!pageSize) return apiRows(await api(method, path, Object.assign({ limit: 100000, page: 1 }, q || {}), R));
  const first = await api(method, path, Object.assign({}, q || {}, { limit: pageSize, page: 1 }), R);
  const pages = +(first.total_page || (first.data && first.data.last_page) || 1), out: Json[][] = [apiRows(first)];
  const todo: number[] = [];
  for (let p = 2; p <= pages; p++) todo.push(p);
  const run = async () => { while (todo.length) { const p = todo.shift()!; out[p - 1] = apiRows(await api(method, path, Object.assign({}, q || {}, { limit: pageSize, page: p }), R)); } };
  await Promise.all([run(), run(), run(), run(), run(), run()]);
  return out.flat();
}

/* ----- value conversions shared by the mappings (prototype AK) ----- */
type V = unknown;
export const AK = {
  toS: (v: V): V => (v === 1 || v === '1' || v === true || v === 'Y' || v === 'A' || v === 'Active') ? 'Active'
    : (v === 0 || v === '0' || v === false || v === 'N' || v === 'I' || v === 'Inactive') ? 'Inactive' : (v == null ? 'Active' : v),
  toN: (v: V) => (v === 'Inactive' || v === 0 || v === '0' ? 0 : 1),
  sex: (v: V) => (v === 'L' ? 'Male' : v === 'P' ? 'Female' : (v || '')),
  sexApi: (v: V) => (v === 'Male' ? 'L' : v === 'Female' ? 'P' : v),
  d: (v: V) => (v && v !== '0000-00-00' && v !== '0000-00-00 00:00:00' ? String(v).slice(0, 10) : ''),
  dt: (v: V) => (v && !/^0000/.test(String(v)) ? String(v).slice(0, 16) : ''),
  n: (v: V) => (v === '' || v == null ? '' : +(v as number)),
  yn: (v: V) => (v == 1 || v === 'Y' || v === 'Yes' || v === true ? 'Yes' : 'No'), // eslint-disable-line eqeqeq
  ynApi: (v: V) => (v === 'Yes' || v === 1 || v === true ? 1 : 0),
};

/** Default api row -> screen row (prototype apiDefRow). */
export function apiDefRow(r: Json): Json {
  const o: Json = Object.assign({}, r);
  ['aktif', 'is_active'].forEach((k) => { if (k in o) o[k] = AK.toS(o[k]); });
  ['created_at', 'updated_at'].forEach((k) => { if (o[k]) o[k] = AK.dt(o[k]); });
  return o;
}

/* ----- sign-in: NIK + password, checked by the users service (api-users-new POST /api/login, app hris_web) -----
 * The password is compared with the user table there; a terminated employee or a user without HRIS Web access is
 * refused. The token it returns (remember_token "id|secret") is the hris_web token api-hris accepts.
 * NEXT_PUBLIC_USERS_API_URL is the users service base, e.g. https://users-api.example.invalid/api-users-new/public
 * (default: the api-hris address with api-new-hris-ai replaced by api-users-new). */
const RAW_USERS = process.env.NEXT_PUBLIC_USERS_API_URL || RAW_BASE.replace('api-new-hris-ai', 'api-users-new');
export const usersBase = () => RAW_USERS.replace(/\/$/, '') + '/api';
const ACCESS_KEY = 'hris-api-access';
export type Access = { keys: string[]; tree: unknown[] };
export const apiAccess = {
  get(): Access | null { try { return JSON.parse(localStorage.getItem(ACCESS_KEY) || 'null'); } catch { return null; } },
  set(a: Access | null) { try { if (a) localStorage.setItem(ACCESS_KEY, JSON.stringify(a)); else localStorage.removeItem(ACCESS_KEY); } catch { /* storage blocked */ } },
};
export type LoginResult = Me & { mustChangePassword: boolean };

export async function passwordLogin(nik: string, password: string): Promise<LoginResult> {
  let res: Response;
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 30000);
  try {
    res = await fetch(usersBase() + '/login', {
      method: 'POST', signal: ac.signal,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ nik, password, app_name: 'hris_web' }),
    });
  } catch (e) {
    throw new ApiError((e as Error)?.name === 'AbortError' ? 'The sign-in server did not answer in time.' : 'Cannot reach the sign-in server (' + usersBase() + ').');
  } finally { clearTimeout(tm); }
  let j: Json = {};
  try { j = await res.json(); } catch { throw new ApiError('Sign-in server error ' + res.status + '.', res.status); }
  if (!j.success || !j.remember_token) {
    const m = j.message === 'Validation error' && j.errors ? Object.values(j.errors as Record<string, string[]>).flat().join(', ') : j.message;
    throw new ApiError(m || 'Sign-in failed (' + res.status + ').', res.status, j);
  }
  apiTok.set(j.remember_token);
  const me = { nik: String(j.data.nik), nama: String(j.data.nama || j.data.nik) };
  apiMe.set(me);
  apiAccess.set(j.access && Array.isArray(j.access.keys) ? j.access : { keys: [], tree: [] });
  return { ...me, mustChangePassword: !!j.data.must_change_password };
}
export function logout() {
  apiTok.set(null); apiMe.set(null); apiAccess.set(null);
}
