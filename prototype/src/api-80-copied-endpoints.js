/* ===== Copied API endpoints: a screen that lists every endpoint copied into hris-backend (branch feat/ess-notifications)
 * and lets you call one. The list is COPIED_EP in api-79-copied-endpoints-data.js.
 * - GET runs at once. Any other method changes data on the server, so the box "I understand" must be ticked first.
 * - Recruitment (api/...) uses the HRIS login token, the same as the rest of the screens.
 * - ESS (api/hris-ess/...) needs the ESS app token of api-users-new (app ess_mobile), not the HRIS login. It is kept
 *   in sessionStorage for this tab only.
 * Only shown when the page is connected to the API (API_ON). ===== */
if (API_ON) {
 const EPR = '/copied_endpoints';
 const EPM = { ALL: 'All', REC: 'Recruitment', ESS: 'ESS (hris-ess)' };
 const EPS = { mod: 'ALL', sel: -1, last: null, res: '', busy: false };
 L(EPR, { t: 'endpoints', ti: 'Copied API Endpoints', c: '', f: '' });
 LIVE.add(EPR);
 navAdd30('sys-u', N('Copied API Endpoints', EPR));

 const epSsGet = k => { try { return sessionStorage.getItem(k) || '' } catch (e) { return '' } };
 const epSsSet = (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k) } catch (e) { /* storage blocked: the token is asked again */ } };
 /* the {names} of a path, in order */
 const epParams = p => (p.match(/\{(\w+)\}/g) || []).map(s => s.slice(1, -1));
 const epShort = p => '/' + p.replace(/^api\//, '');
 const epTokFor = mod => (mod === 'ESS' ? epSsGet('hris-ess-token') : (apiTok.get() || ''));

 /* One request. GET puts the payload in the query string, the other methods send it as JSON. Returns status, url, body. */
 async function epCall(row, vals, payload, tok) {
  let rel = row[2].replace(/^api\//, '').replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(vals[k] || ''));
  let url = apiBase() + '/' + rel;
  const h = { Accept: 'application/json' };
  if (tok) h.Authorization = 'Bearer ' + tok;
  const opt = { method: row[1], headers: h };
  if (row[1] === 'GET') {
   const s = new URLSearchParams(payload || {}).toString();
   if (s) url += (url.includes('?') ? '&' : '?') + s;
  } else {
   h['Content-Type'] = 'application/json';
   opt.body = JSON.stringify(payload || {});
  }
  const res = await fetch(url, opt);
  const txt = await res.text();
  let body;
  try { body = txt ? JSON.parse(txt) : null } catch (e) { body = txt }
  return { status: res.status, url, body };
 }

 ACT.epMod = id => { EPS.mod = id; EPS.sel = -1; EPS.last = null; EPS.res = ''; render() };
 ACT.epPick = id => { EPS.sel = +id; EPS.last = null; EPS.res = ''; render() };
 ACT.epSend = async () => {
  const sel = COPIED_EP[EPS.sel];
  if (!sel) return;
  const el = id => document.getElementById(id);
  const vals = {};
  epParams(sel[2]).forEach(p => { vals[p] = (el('ep-p-' + p) || { value: '' }).value.trim() });
  const tok = (el('ep-tok') || { value: '' }).value.trim();
  const text = (el('ep-body') || { value: '' }).value;
  const write = sel[1] !== 'GET';
  const ack = !!(el('ep-ack') && el('ep-ack').checked);
  EPS.last = { vals, tok, text, ack };
  if (write && !ack) { toast('Tick "I understand" first: this request changes data on the server.', 'err'); render(); return }
  let payload;
  try { payload = JSON.parse(text.trim() || '{}') } catch (e) { EPS.res = 'The body is not valid JSON: ' + e.message; render(); return }
  if (sel[0] === 'ESS') epSsSet('hris-ess-token', tok);
  EPS.busy = true; EPS.res = ''; render();
  try {
   const out = await epCall(sel, vals, payload, tok);
   const s = JSON.stringify(out.body, null, 2) || '';
   EPS.res = out.status + '  ' + out.url + '\n\n' + (s.length > 30000 ? s.slice(0, 30000) + '\n… (cut)' : s);
  } catch (e) {
   EPS.res = 'The request did not complete: ' + e.message;
  }
  EPS.busy = false;
  render();
 };

 V.endpoints = route => {
  const rows = COPIED_EP.map((r, i) => ({ r, i })).filter(x => EPS.mod === 'ALL' || x.r[0] === EPS.mod);
  const count = k => (k === 'ALL' ? COPIED_EP.length : COPIED_EP.filter(r => r[0] === k).length);
  const tabs = Object.keys(EPM).map(k => B(EPM[k] + ' (' + count(k) + ')', 'epMod', { sm: 1, id: k, p: EPS.mod === k })).join(' ');
  const tr = rows.map(({ r, i }) => '<tr><td class="mut small">' + esc(EPM[r[0]]) + '</td><td><b>' + esc(r[1]) + '</b></td>' +
   '<td><button type="button" data-act="epPick" data-id="' + i + '" style="background:none;border:0;padding:0;font:inherit;text-align:left;cursor:pointer;text-decoration:underline;word-break:break-all">' +
   (EPS.sel === i ? '<b>' + esc(epShort(r[2])) + '</b>' : esc(epShort(r[2]))) + '</button></td>' +
   '<td class="mut small">' + esc(r[3] || '—') + '</td></tr>').join('');
  const sel = COPIED_EP[EPS.sel];
  let panel = '';
  if (sel) {
   const last = EPS.last || { vals: {}, tok: epTokFor(sel[0]), text: sel[1] === 'GET' ? '{}' : '{}', ack: false };
   const write = sel[1] !== 'GET';
   const field = (label, inner) => '<label style="display:grid;gap:4px;max-width:640px"><span class="small mut">' + label + '</span>' + inner + '</label>';
   const inputStyle = 'style="width:100%;font-family:monospace"';
   panel = '<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><div><b>' + esc(sel[1] + ' ' + epShort(sel[2])) + '</b>' +
    '<div class="mut small">' + esc(EPM[sel[0]]) + ' · ' + (sel[3] ? 'access key: ' + esc(sel[3]) : 'no access key listed') + '</div></div>' +
    B('Close', 'epPick', { sm: 1, id: -1 }) + '</div><div style="padding:14px 16px;display:grid;gap:12px">' +
    epParams(sel[2]).map(p => field('Path value: ' + esc(p), '<input id="ep-p-' + p + '" value="' + esc(last.vals[p] || '') + '" ' + inputStyle + '>')).join('') +
    field(sel[0] === 'ESS' ? 'ESS app token (api-users-new, app ess_mobile)' : 'HRIS login token (from the sign-in)', '<input id="ep-tok" type="password" value="' + esc(last.tok || '') + '" ' + inputStyle + '>') +
    field(write ? 'Body (JSON)' : 'Query (JSON object)', '<textarea id="ep-body" rows="6" ' + inputStyle + '>' + esc(last.text || '{}') + '</textarea>') +
    (write ? '<label class="small"><input type="checkbox" id="ep-ack"' + (last.ack ? ' checked' : '') + '> I understand: this sends a real ' + esc(sel[1]) + ' and changes data on the server.</label>' : '') +
    '<div class="row">' + B(write ? 'Send ' + sel[1] : 'Send GET', 'epSend', { p: 1, dis: EPS.busy }) + (EPS.busy ? '<span class="mut small">Sending…</span>' : '') + '</div>' +
    (EPS.res ? '<pre style="white-space:pre-wrap;word-break:break-word;max-height:380px;overflow:auto;margin:0;font-size:12px">' + esc(EPS.res) + '</pre>' : '') +
    '</div></section>';
  }
  return ph('Copied API Endpoints', COPIED_EP.length + ' endpoints copied into hris-backend (feat/ess-notifications). Pick one to call it. Writes need the tick box.') +
   '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + tabs + '</div>' +
   '<section class="card" style="overflow:hidden"><div class="tw"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:16%"><col style="width:10%"><col style="width:50%"><col style="width:24%"></colgroup>' +
   '<thead><tr><th>Module</th><th>Method</th><th>Path</th><th>Access key</th></tr></thead><tbody>' + tr + '</tbody></table></div></section>' + panel;
 };
}
