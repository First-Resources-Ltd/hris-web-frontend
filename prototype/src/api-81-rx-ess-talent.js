/* ===== API · ESS talent request, screening review and send-email (api-81).
 * Endpoints under api/hris-ess (routes/ess.php): talent_request/* (PTK requested from ESS), screening_review/*, send-email.
 * They need the ESS app token (api-users-new, app ess_mobile) and HRIS_BRIDGE=on. The NIK in the token decides whose data is
 * read. Each endpoint is a card: fill the path values and the query or body, then Send. Writes ask for a confirm first.
 * Field names come from CreateTalentRequestRequest, the MSSController and ScreeningReviewController of hris-backend. ===== */
if (API_ON) {
 const ESX = { defs: {}, keys: [], vals: {}, res: {} };
 const ESX_SCREENS = {
  '/rx_ess_talent_request': { ti: 'API · ESS Talent Request (PTK)', su: 'PTK requested from ESS: access, options, list, create, approve, cancel. Writes need a confirm.', cards: [
   ['access', 'Access and my waiting count', 'GET', 'talent_request/access', {}],
   ['vacant', 'Vacant positions', 'GET', 'talent_request/vacant_positions', { def: '{"search":""}' }],
   ['formopts', 'Form options (kinds of hire, categories, reasons)', 'GET', 'talent_request/form_options', {}],
   ['prefill', 'Prefill from my structure node', 'GET', 'talent_request/prefill', { def: '{"id_struktur_organisasi_detail":""}' }],
   ['iunits', 'Intern units', 'GET', 'talent_request/intern_units', {}],
   ['ipos', 'Intern positions', 'GET', 'talent_request/intern_positions', {}],
   ['list', 'My PTK list', 'GET', 'talent_request', { def: '{"state":""}' }],
   ['create', 'Create PTK', 'POST', 'talent_request', { confirm: 1, def: '{"tanggal_dibutuhkan":"YYYY-MM-DD","kategori_kebutuhan":"","alasan_kebutuhan":"","alasan_permohonan":"","kode_tipe_karyawan":"","is_rahasia":false,"is_diiklankan":false,"is_dianggarkan":true,"pengalaman_minimum_tahun":0}' }],
   ['show', 'PTK detail', 'GET', 'talent_request/{kode}', { body: false }],
   ['approve', 'Approve PTK (one of its approvers)', 'PUT', 'talent_request/{kode}/approve', { confirm: 1, body: false }],
   ['cancel', 'Cancel PTK (one of its approvers)', 'PUT', 'talent_request/{kode}/cancel', { confirm: 1, body: false }],
  ] },
  '/rx_ess_screening_review': { ti: 'API · ESS Screening Review', su: 'Screening reviews waiting for me, with the CV download, approve and reject.', cards: [
   ['sr_list', 'Reviews (pending or decided)', 'GET', 'screening_review', { def: '{"status":"pending","limit":20,"page":1}' }],
   ['sr_show', 'Review detail', 'GET', 'screening_review/{id}', { body: false }],
   ['sr_cv', 'Candidate CV (file)', 'GET', 'screening_review/{id}/cv', { body: false, blob: 1 }],
   ['sr_approve', 'Approve review', 'PUT', 'screening_review/{id}/approve', { confirm: 1, body: false }],
   ['sr_reject', 'Reject review (reason required)', 'PUT', 'screening_review/{id}/reject', { confirm: 1, def: '{"alasan":""}' }],
  ] },
  '/rx_ess_send_email': { ti: 'API · ESS Send Email', su: 'Send an email through HRIS (the same mail the server sends for approvals).', cards: [
   ['mail_get', 'Send email (GET form)', 'GET', 'send-email', { def: '{"to":"a@example.com","body":""}' }],
   ['mail_post', 'Send email (POST)', 'POST', 'send-email', { confirm: 1, def: '{"to":["a@example.com"],"subject":"","body":"","name":"","action_url":"","action_text":""}' }],
  ] },
 };

 /* the values of every card's inputs, read before a re-render (the page is re-drawn after each action) */
 const esxSnap = () => { ESX.keys.forEach(k => { const e = document.getElementById('esx-' + k); if (e) ESX.vals[k] = e.value }); const t = document.getElementById('esx-tok'); if (t) ESX.vals.tok = t.value.trim() };
 const esxParams = path => (path.match(/\{(\w+)\}/g) || []).map(s => s.slice(1, -1));

 /* one endpoint: fill path values and the body/query, then run. Returns the response text. */
 async function esxExec(key) {
  const d = ESX.defs[key], v = ESX.vals;
  const path = 'hris-ess/' + d.path.replace(/\{(\w+)\}/g, (_, p) => encodeURIComponent(v[key + '-p-' + p] || ''));
  const tok = rxEssTok();
  if (!tok) { ESX.res[key] = 'Save the ESS token first.'; render(); return }
  let payload = null;
  if (d.body !== false) { try { payload = JSON.parse((v[key + '-b'] || '').trim() || '{}') } catch (e) { ESX.res[key] = 'The body is not valid JSON: ' + e.message; render(); return } }
  setBusy(key, true);
  try {
   if (d.blob) { await esxBlob(path, tok); ESX.res[key] = 'File opened in a new tab.' }
   else { const j = await rxApi(d.method, path, payload, tok); ESX.res[key] = JSON.stringify(j, null, 2).slice(0, 30000) }
  } catch (e) { ESX.res[key] = 'The request did not complete: ' + e.message }
  setBusy(key, false);
  render();
 }
 const setBusy = (k, on) => { ESX.defs[k].busy = !!on };
 /* a file (CV) needs the bearer header, so it is fetched and opened as a blob */
 async function esxBlob(path, tok) {
  const res = await fetch(apiBase() + '/' + path, { headers: { Authorization: 'Bearer ' + tok } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank');
 }

 ACT.esxRun = (key) => {
  esxSnap();
  const d = ESX.defs[key];
  if (!d) return;
  if (d.confirm) return rxConfirm('Send ' + d.method + ' ' + d.path + '?', 'This sends a real ' + d.method + ' request to the server and changes data. Continue?', 'Send', () => esxExec(key));
  esxExec(key);
 };
 ACT.esxTok = () => { esxSnap(); if (ESX.vals.tok) rxEssTokSet(ESX.vals.tok); else rxEssTokSet(''); render(); toast(ESX.vals.tok ? 'ESS token saved for this tab.' : 'ESS token cleared.') };

 const esxCard = (key, label, d, def) => {
  const ps = esxParams(d.path);
  const v = k => (ESX.vals[k] !== undefined ? ESX.vals[k] : '');
  ps.forEach(p => { if (!ESX.keys.includes(key + '-p-' + p)) ESX.keys.push(key + '-p-' + p) });
  if (d.body !== false && !d.blob && !ESX.keys.includes(key + '-b')) ESX.keys.push(key + '-b');
  const fields = ps.map(p => '<label class="small mut" style="display:grid;gap:4px;max-width:420px">' + esc(p) + '<input id="esx-' + key + '-p-' + p + '" value="' + esc(v(key + '-p-' + p)) + '"></label>').join('');
  const body = d.body !== false && !d.blob ? '<label class="small mut" style="display:grid;gap:4px">' + (d.method === 'GET' ? 'Query (JSON object)' : 'Body (JSON)') +
   '<textarea id="esx-' + key + '-b" rows="3" style="width:100%;font-family:monospace">' + esc(ESX.vals[key + '-b'] !== undefined ? ESX.vals[key + '-b'] : (def.def || '{}')) + '</textarea></label>' : '';
  const r = ESX.res[key];
  return '<section class="card" style="padding:12px 14px;margin-bottom:12px"><div class="row jb" style="flex-wrap:wrap;gap:8px"><div><b>' + esc(label) + '</b><div class="mut small">' + esc(d.method + ' /' + d.path) + '</div></div>' +
   B(d.method === 'GET' ? 'Send' : 'Send ' + d.method, 'esxRun', { p: 1, sm: 1, id: key, dis: !!d.busy }) + '</div>' +
   '<div style="display:grid;gap:10px;margin-top:10px">' + fields + body + '</div>' +
   (r ? '<pre style="white-space:pre-wrap;word-break:break-word;max-height:300px;overflow:auto;margin:10px 0 0;font-size:12px">' + esc(r) + '</pre>' : '') + '</section>';
 };

 Object.keys(ESX_SCREENS).forEach(route => {
  const sc = ESX_SCREENS[route];
  sc.cards.forEach(([key, label, method, path, o]) => {
   const k = 'x_' + key;
   ESX.defs[k] = { method, path, body: o.body, confirm: o.confirm, blob: o.blob, def: o.def, busy: false };
  });
  L(route, { t: 'esx', ti: sc.ti });
  LIVE.add(route);
  navAdd30('rec', I(sc.ti, route, 'R'));
 });

 /* one renderer for all three screens: the route decides which cards show */
 const esxRender = (route) => {
  const sc = ESX_SCREENS[route];
  const tok = rxEssTok();
  const tokBox = '<section class="card" style="padding:12px 14px;margin-bottom:12px"><div class="row jb" style="flex-wrap:wrap;gap:8px"><div><b>ESS app token</b><div class="mut small">The ESS login (api-users-new, app ess_mobile). The NIK in it decides whose data is read. Kept for this tab only. Needs HRIS_BRIDGE=on.</div></div></div>' +
   '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><input id="esx-tok" type="password" value="' + esc(ESX.vals.tok !== undefined ? ESX.vals.tok : tok) + '" style="min-width:320px">' + B('Save token', 'esxTok', { sm: 1 }) + '</div></section>';
  return ph(sc.ti, sc.su) + tokBox + sc.cards.map(([key, label, method, path, o]) => esxCard('x_' + key, label, ESX.defs['x_' + key], { def: o.def })).join('');
 };
 /* page() calls V[c.t](route): one renderer for all three screens, the route decides the cards */
 V.esx = route => { esxSnap(); return esxRender(route) };
}
