/* ===== Recruitment API screens: shared helpers (api-70). Loaded before every api-7N-rx-*.js group file.
 * Each copied recruitment endpoint group (routes/web-hris/recruitment.php in hris-backend, feat/ess-notifications) gets
 * a screen in its own file. Use rxScreen() for a plain resource (list + add/edit/delete) and rxAct() for row actions
 * (approve, cancel, send...). The helpers are top level; each group file wraps its screens in `if (API_ON)`, so the review build is not changed.
 * Route names: '/rx_<group>' (for example '/rx_candidates'). Menu: Recruitment, the group "API ·".
 * Response shapes: the backend returns {success, message, data}. A paginated list has data.data (rows) and last_page.
 * apiRows() in 38-api.js reads both. ===== */
const RXNAV = 'rec';
/* Every row of a list endpoint, page by page. The backend reads per_page (not limit), so pages are asked with per_page=100
 * until last_page. A non-paginated endpoint returns all rows in one page. */
const rxPageRows = j => { let d = j.data; if (d && !Array.isArray(d) && Array.isArray(d.data)) d = d.data; return Array.isArray(d) ? d : (d ? [d] : []) };
const rxLastPage = j => +((j.data && j.data.last_page) || j.last_page || 1);
async function rxRows(path, q, tok) {
 const first = await rxApi('GET', path, Object.assign({}, q || {}, { per_page: 100, page: 1 }), tok);
 let out = rxPageRows(first);
 for (let p = 2; p <= rxLastPage(first); p++) out = out.concat(rxPageRows(await rxApi('GET', path, Object.assign({}, q || {}, { per_page: 100, page: p }), tok)));
 return out;
}
/* A plain resource screen.
  * o: ti (title), add (add button), c ("Label|Label#key" columns), f (form, same syntax as L), path (GET/POST base path,
  *    e.g. 'candidates'), key (raw field that identifies a row, e.g. 'id'), row(x) => screenRow, body(r, isNew, old) => payload,
  *    nav (menu label), q (search placeholder), list (query object for GET), noAdd/noEdit/noDel, acts ('Label|Label' = row buttons, see rxAct),
  *    reload ([routes]) */
 function rxScreen(route, o) {
  L(route, { ti: o.ti, su: o.su || '', add: o.noAdd ? undefined : (o.add || 'Add'), q: o.q || ('Search ' + o.ti.toLowerCase() + '...'),
   c: o.c, f: o.noAdd && o.noEdit ? '' : (o.f || ''), rowx: o.acts || '', hideCols: o.hideCols || [] });
  LIVE.add(route);
  if (o.nav) navAdd30(RXNAV, I(o.nav, route, 'R'));
  const base = o.path, T = o.ess ? () => rxEssTok() : () => '';
  const spec = {
   list: async () => rxRows(base, o.list || {}, T()),
   key: o.key || 'id',
   row: o.row || (x => x),
   body: o.body,
   reload: o.reload || [],
  };
  if (!o.noAdd) spec.create = async (r, v) => rxApi('POST', base, o.body ? o.body(v, true) : v, T());
  if (!o.noEdit) spec.update = async (r, v, old) => rxApi('PUT', base + '/' + old.__api[spec.key], o.body ? o.body(v, false, old) : v, T());
  if (!o.noDel) spec.del = async r => rxApi('DELETE', base + '/' + r.__api[spec.key], null, T());
  apiMap(route, spec);
 }

 /* A server call with its own token (o.tok). The HRIS login (apiTok) is used when o.tok is empty. Throws Error(message)
  * like api(). For the ESS endpoints (api/hris-ess/...) pass the ESS app token, see rxEssTok(). */
 async function rxApi(method, path, payload, tok) {
  method = (method || 'GET').toUpperCase();
  let url = apiBase() + '/' + String(path).replace(/^\//, '');
  const h = { Accept: 'application/json' }, t = tok || apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  const opt = { method, headers: h };
  if (method === 'GET') { const s = new URLSearchParams(payload || {}).toString(); if (s) url += (url.includes('?') ? '&' : '?') + s }
  else { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload || {}) }
  const res = await fetch(url, opt);
  const txt = await res.text();
  let j; try { j = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status + ' on ' + method + ' ' + path) }
  if (res.status === 401 || j.expired_token) { if (!tok) apiExpired(); throw new Error(j.message || 'Session expired, please sign in again.') }
  if (j.success === false || res.status >= 400) { const m = j.message || (j.errors ? Object.values(j.errors).flat().join(', ') : '') || ('Server error ' + res.status); const e = new Error(typeof m === 'string' ? m : JSON.stringify(m)); e.status = res.status; e.body = j; throw e }
  return j;
 }
 /* The ESS app token ("ess_mobile" login of api-users-new) for the api/hris-ess endpoints. Kept for this browser tab only. */
 const rxEssTok = () => { try { return sessionStorage.getItem('rx-ess-token') || '' } catch (e) { return '' } };
 const rxEssTokSet = t => { try { t ? sessionStorage.setItem('rx-ess-token', t) : sessionStorage.removeItem('rx-ess-token') } catch (e) { /* storage blocked */ } };

 /* Run a server call from a row action, then reload the screens it changed. msg shows as the toast on success. */
 function rxRun(p, reload, msg) {
  return Promise.resolve(p).then(async res => { S.modal = null; for (const r of reload || []) await apiLoad(r, true); render(); toast((res && res.message) || msg) })
   .catch(e => { S.modal = null; render(); toast(esc(e.message), 'err') });
 }

 /* A row action named `label` on the screen `route`. fn(row) must return the promise of the server call (use rxRun for the
  * reload and toast). The screen lists it in its `acts` ('Label|Label'). Chains with any earlier handler of the same label. */
 function rxAct(route, label, fn) {
  const prev = ROWX[label];
  ROWX[label] = function (r, row) { return r === route && APIMAP[r] ? fn(row) : (prev ? prev.apply(this, arguments) : toast(label + '.')) };
 }

 /* A confirm dialog before a server call. ok = button text. */
 function rxConfirm(title, text, ok, fn) { openModal({ k: 'confirm', t: esc(title), b: esc(text), ok: ok || 'Confirm', act: 'rxok', id: '' }); ACT.rxok = () => { S.modal = null; render(); fn() } }
