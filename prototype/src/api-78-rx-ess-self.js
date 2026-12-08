/* ===== ESS self-service API screens (api-78): api/hris-ess/* routes of hris-backend (branch feat/ess-notifications).
 * Seven screens, one per group: leave and attendance, payslip, team, profile and performance, IDP and talent
 * development, SOP, and the ESS mobile sync calls. Each screen is a list of operations (one card per endpoint): the
 * fields, a Load or Send button and the answer. Routes are mounted with BridgeToken (mode ess, routes/ess.php under
 * hris-ess) and need HRIS_BRIDGE=on on the backend. Every call uses the ESS app token (sessionStorage 'rx-ess-token'),
 * and the NIK inside that token decides whose data is read. Writes ask for a confirm first.
 * Own helpers (not rxApi): rxApi signs the HRIS session out on a 401, and a wrong ESS token must not do that. ===== */
if (API_ON) {
 const ESS_SCREENS = {};
 const ESS_ST = { out: {}, draft: {}, busy: '' };
 let ESS_PEND = null;

 const essTok = () => { try { return sessionStorage.getItem('rx-ess-token') || '' } catch (e) { return '' } };
 const essTokSave = t => { try { t ? sessionStorage.setItem('rx-ess-token', t) : sessionStorage.removeItem('rx-ess-token') } catch (e) { /* storage blocked: the token is asked again */ } };
 /* the token typed in the box (if the box is on the page) is saved, then returned */
 const essTokNow = () => { const el = document.getElementById('ess-tok'); if (el) essTokSave(String(el.value).trim()); return essTok() };

 /* field and operation builders */
 const F = (k, l, t, o) => Object.assign({ k, l, t }, o || {});
 const OP = (k, m, p, ti, f, o) => Object.assign({ k, m, p, ti, f: f || [], w: m !== 'GET' }, o || {});
 const essFid = (op, f) => 'essf-' + op.k + '-' + f.k;

 const essQuery = o => Object.keys(o).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(typeof o[k] === 'object' ? JSON.stringify(o[k]) : o[k])).join('&');
 const essErr = (j, res, m, url) => (j && j.message) || (j && j.errors ? Object.values(j.errors).flat().join(', ') : '') || ('Server error ' + res.status + ' on ' + m + ' ' + url);

 /* a JSON call. url is relative to api/ (for example 'hris-ess/leave_type') */
 const essJson = async (m, url, payload) => {
  const h = { Accept: 'application/json', Authorization: 'Bearer ' + essTok() };
  let full = apiBase() + '/' + url;
  const opt = { method: m, headers: h };
  if (m === 'GET') { const qs = essQuery(payload || {}); if (qs) full += '?' + qs }
  else { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload || {}) }
  const res = await fetch(full, opt);
  const txt = await res.text();
  let body; try { body = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status + ' on ' + m + ' ' + url) }
  if (body.success === false || res.status >= 400) { const e = new Error(essErr(body, res, m, url)); e.status = res.status; throw e }
  return { status: res.status, body };
 };
 /* a file answer (payslip PDF, IDP and talent development photos): the controller returns the bytes, so fetch with the header and show a blob */
 const essBin = async (url, query) => {
  const qs = essQuery(query || {});
  const res = await fetch(apiBase() + '/' + url + (qs ? '?' + qs : ''), { headers: { Accept: '*/*', Authorization: 'Bearer ' + essTok() } });
  if (!res.ok) { const txt = await res.text(); let j = {}; try { j = JSON.parse(txt) } catch (e) { /* not JSON */ } throw new Error(essErr(j, res, 'GET', url)) }
  const blob = await res.blob();
  return { status: res.status, mime: blob.type || '', blobUrl: URL.createObjectURL(blob) };
 };
 const essReq = async (op, c) => {
  const path = op.p.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(c.path[k]));
  const url = 'hris-ess/' + path;
  return op.bin ? essBin(url, c.out) : essJson(op.m, url, c.out);
 };

 /* the files of a file input, as base64 data URLs (the controllers accept data URLs) */
 const essFiles = el => Promise.all(Array.from(el.files).map(f => new Promise((ok, no) => {
  const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('Could not read ' + f.name)); r.readAsDataURL(f);
 })));

 /* reads the fields of one operation: path values, query or body. Throws Error(message) on a missing or bad value */
 const essCollect = async op => {
  const names = (op.p.match(/\{(\w+)\}/g) || []).map(s => s.slice(1, -1));
  const draft = ESS_ST.draft[op.k] = ESS_ST.draft[op.k] || {};
  const path = {}, out = {};
  for (const f of op.f) {
   const el = document.getElementById(essFid(op, f));
   let v;
   if (f.t === 'files') v = el && el.files && el.files.length ? await essFiles(el) : [];
   else { v = el ? String(el.value).trim() : (draft[f.k] == null ? '' : String(draft[f.k])); draft[f.k] = v }
   if (names.includes(f.k)) { if (!v) throw new Error(f.l + ' is required'); path[f.k] = v; continue }
   if (f.t === 'files') { if (v.length) out[f.k] = v; else if (f.req) throw new Error(f.l + ' is required'); continue }
   if (f.t === 'json' || f.t === 'raw') {
    if (v === '') { if (f.req) throw new Error(f.l + ' is required'); continue }
    let j; try { j = JSON.parse(v) } catch (e) { throw new Error(f.l + ' is not valid JSON (' + e.message + ')') }
    if (f.t === 'raw') Object.assign(out, j); else out[f.k] = j;
    continue;
   }
   if (v === '') { if (f.req) throw new Error(f.l + ' is required'); if (f.always) out[f.k] = ''; continue }
   if (f.t === 'num') { const n = Number(v); if (!isFinite(n)) throw new Error(f.l + ' must be a number'); out[f.k] = n; continue }
   out[f.k] = v;
  }
  return { path, out };
 };

 /* one call, with the answer kept for the card */
 const essRun = async (op, c) => {
  ESS_ST.busy = op.k; render();
  try {
   const out = await essReq(op, c);
   ESS_ST.out[op.k] = out;
   toast(esc((out.body && out.body.message) || (op.m + ' done')));
  } catch (e) {
   ESS_ST.out[op.k] = { err: e.message };
   toast(esc(e.message), 'err');
  }
  ESS_ST.busy = ''; render();
 };

 /* ---------- page parts ---------- */
 const fieldHtml = (op, f, v) => {
  const id = essFid(op, f), lab = esc(f.l) + (f.req ? ' *' : '');
  let inner;
  if (f.t === 'files') inner = '<input id="' + id + '" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf">';
  else if (f.t === 'sel') inner = '<select id="' + id + '">' + [''].concat(f.o).map(o => '<option value="' + esc(o) + '"' + (String(v) === o ? ' selected' : '') + '>' + (o === '' ? '(not set)' : esc(o)) + '</option>').join('') + '</select>';
  else if (f.t === 'area' || f.t === 'json' || f.t === 'raw') inner = '<textarea id="' + id + '" rows="' + (f.t === 'area' ? 3 : 6) + '" style="width:100%;font-family:monospace">' + esc(v) + '</textarea>';
  else inner = '<input id="' + id + '" type="' + (f.t === 'date' ? 'date' : f.t === 'num' ? 'number' : 'text') + '" value="' + esc(v) + '" style="width:100%;font-family:monospace">';
  return '<label style="display:grid;gap:4px;max-width:640px"><span class="small mut">' + lab + '</span>' + inner +
   (f.h ? '<span class="small mut">' + esc(f.h) + '</span>' : '') + '</label>';
 };

 const essOutHtml = out => {
  if (!out) return '';
  if (out.err) return '<div class="small"><b>Error:</b> ' + esc(out.err) + '</div>';
  const head = '<div class="mut small">HTTP ' + out.status + (out.body && out.body.message ? ' · ' + esc(out.body.message) : '') + '</div>';
  if (out.blobUrl) return head + (/^image\//.test(out.mime) ? '<img src="' + esc(out.blobUrl) + '" alt="" style="max-width:100%;border:1px solid #ddd;border-radius:6px">' :
   '<a href="' + esc(out.blobUrl) + '" target="_blank" rel="noopener">Open the file in a new tab</a>');
  let d = out.body && out.body.data;
  if (d && !Array.isArray(d) && Array.isArray(d.data)) d = d.data;
  if (Array.isArray(d) && d.length && d.every(x => x && typeof x === 'object' && !Array.isArray(x))) {
   const cols = Object.keys(d[0]).filter(k => d.every(r => r[k] === null || typeof r[k] !== 'object')).slice(0, 8);
   if (cols.length) return head + '<div class="tw" style="max-height:420px;overflow:auto"><table><thead><tr>' + cols.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
    d.slice(0, 200).map(r => '<tr>' + cols.map(c => '<td>' + esc(r[c] == null ? '' : r[c]) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
    (d.length > 200 ? '<div class="mut small">Showing 200 of ' + d.length + ' rows.</div>' : '');
  }
  return head + '<pre style="white-space:pre-wrap;word-break:break-word;max-height:380px;overflow:auto;margin:0;font-size:12px">' + esc(JSON.stringify(out.body, null, 2).slice(0, 30000)) + '</pre>';
 };

 const opCard = op => {
  const d = ESS_ST.draft[op.k] || {};
  const fields = op.f.map(f => fieldHtml(op, f, d[f.k] !== undefined ? d[f.k] : (f.def !== undefined ? f.def : ''))).join('');
  const busy = ESS_ST.busy === op.k;
  return '<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><div><b>' + esc(op.m + ' /api/hris-ess/' + op.p) + '</b>' +
   '<div class="mut small">' + esc(op.ti) + (op.w ? ' · changes data, asks first' : ' · read') + '</div></div></div>' +
   '<div style="padding:14px 16px;display:grid;gap:12px">' + (op.note ? '<div class="mut small">' + esc(op.note) + '</div>' : '') + fields +
   '<div class="row">' + B(op.m === 'GET' ? 'Load' : 'Send ' + op.m, 'essSend', { p: 1, id: op.k, dis: busy }) + (busy ? '<span class="mut small">Sending…</span>' : '') + '</div>' +
   essOutHtml(ESS_ST.out[op.k]) + '</div></section>';
 };

 const tokCard = who => '<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><div><b>ESS app token</b>' +
  '<div class="mut small">' + esc(who) + '</div></div></div><div style="padding:14px 16px;display:grid;gap:10px">' +
  '<label style="display:grid;gap:4px;max-width:640px"><span class="small mut">Token of api-users-new, app ess_mobile. Kept for this browser tab only.</span>' +
  '<input id="ess-tok" type="password" value="' + esc(essTok()) + '" style="width:100%;font-family:monospace"></label>' +
  '<div class="row">' + B('Save token', 'essTok', { sm: 1 }) + '</div></div></section>';

 const who = 'The NIK in this token decides whose data is read (the employee who signed in to ESS). Needs HRIS_BRIDGE=on on the backend, or every call answers 404.';

 const essScreen = (route, ti, su, nav, ops) => {
  ESS_SCREENS[route] = { ti, su, who, ops };
  L(route, { t: 'essops', ti, su, c: '', f: '' });
  LIVE.add(route);
  navAdd30('rec', I('API · ' + nav, route, 'R'));
 };

 V.essops = route => {
  const scr = ESS_SCREENS[route];
  if (!scr) return ph('Not found', '');
  return ph(scr.ti, scr.su) + tokCard(scr.who) + scr.ops.map(opCard).join('');
 };

 ACT.essTok = () => { essTokSave(String((document.getElementById('ess-tok') || { value: '' }).value).trim()); toast('Token saved for this tab.'); render() };

 /* a card's button: read the fields (token first), then send; writes ask for a confirm first */
 ACT.essSend = async k => {
  const scr = ESS_SCREENS[S.v], op = scr && scr.ops.find(o => o.k === k);
  if (!op) return;
  if (!essTokNow()) { toast('Paste the ESS app token first.', 'err'); render(); return }
  let c;
  try { c = await essCollect(op) } catch (e) { toast(esc(e.message), 'err'); render(); return }
  if (!op.w) { essRun(op, c); return }
  ESS_PEND = () => essRun(op, c);
  openModal({ k: 'confirm', t: esc(op.m + ' /api/hris-ess/' + op.p), b: esc('This sends a real ' + op.m + ' request to HRIS' + (op.m === 'DELETE' ? ' and changes the record' : '') + '.'),
   ok: 'Send', act: 'essok', d: op.m === 'DELETE' ? 1 : 0, i: 'send' });
  ACT.essok = () => { S.modal = null; render(); const f = ESS_PEND; ESS_PEND = null; if (f) f() };
 };

 /* ---------- 1. Leave and attendance ---------- */
 essScreen('/rx_ess_leave', 'ESS · Leave and attendance', 'Leave types, leave and permission requests, attendance correction. Routes: api/hris-ess/*.',
  'ESS · Leave and attendance', [
  OP('leave_type', 'GET', 'leave_type', 'Leave types', [], { note: 'Activities of kategori cuti or izin for this employee. Use the kode field as kode_activity. max_day is the quota left, max_cuti_pinjam the borrow left.' }),
  OP('create_leave', 'POST', 'create_leave', 'Create leave or permission', [
   F('kode_activity', 'Activity code (kode_activity)', 'text', { req: 1, h: 'The kode of a row in Leave types.' }),
   F('date', 'Dates (date)', 'json', { req: 1, def: '["2026-12-10"]', h: 'JSON array of YYYY-MM-DD. The dates must be free: no leave, permission or attendance on them.' }),
   F('reason', 'Reason', 'area', { req: 1 }),
   F('start_time', 'Start time (permission only)', 'text', { h: 'HH:MM, optional' }),
   F('end_time', 'End time (permission only)', 'text', { h: 'HH:MM, optional' }),
   F('image', 'Attachments (image)', 'files', { h: 'Required when the activity has is_attachment = 1. png, jpg, webp or pdf, 5 MB each.' })],
   { note: 'Creates a request for the approval flow. Quota (is_plafon_cuti) is checked by the server.' }),
  OP('attendance_correction_setting', 'GET', 'attendance_correction_setting', 'Attendance correction setting', [],
   { note: 'Which dates and times the employee may correct (the server summary).' }),
  OP('create_attendance', 'POST', 'create_attendance', 'Request attendance correction', [
   F('date', 'Date (date)', 'date', { req: 1 }),
   F('time_in', 'Time in (time_in)', 'text', { req: 1, h: 'HH:MM' }),
   F('time_out', 'Time out (time_out)', 'text', { req: 1, h: 'HH:MM, after time in' }),
   F('deskripsi', 'Description (deskripsi)', 'area', { req: 1, h: 'The controller reads it directly, so it is required here.' })]),
  OP('cancel_attendance', 'POST', 'cancel_attendance', 'Cancel an attendance request', [
   F('id', 'Attendance id (id)', 'text', { req: 1 }),
   F('reason', 'Reason (reason)', 'area', { h: 'Optional' })],
   { note: 'Only the employee own attendance. Refused once payroll is posted or it was already rejected or cancelled.' }),
 ]);

 /* ---------- 2. Payslip ---------- */
 const PAY = [F('month', 'Month (month)', 'num', { req: 1, h: '1 to 12' }), F('year', 'Year (year)', 'num', { req: 1, def: '2026' })];
 essScreen('/rx_ess_payslip', 'ESS · Payslip', 'The payslip of the employee in the token, by month and year. Route: api/hris-ess/payslip_gaji*.',
  'ESS · Payslip', [
  OP('payslip_gaji', 'GET', 'payslip_gaji', 'Payslip (JSON)', PAY, { note: 'The slip as JSON. 404 when there is no slip for that month.' }),
  OP('payslip_gaji_pdf', 'GET', 'payslip_gaji_pdf', 'Payslip (PDF)', PAY, { bin: 1, note: 'The same slip as a PDF. The file is fetched with the token and opened as a link.' }),
 ]);

 /* ---------- 3. Team and activity ---------- */
 essScreen('/rx_ess_team', 'ESS · Team and activity', 'Team activity and attendance of the subordinates, and the daily and monthly activity of the employee in the token.',
  'ESS · Team and activity', [
  OP('team_activity', 'GET', 'team_activity', 'Team activity (summary)', [F('date', 'Date (date)', 'date', { h: 'Optional, default today' })],
   { note: 'Team status and counts for the week of the date, for the subordinates of the token NIK.' }),
  OP('team_member_attendance', 'GET', 'team_member_attendance', 'Team member attendance', [
   F('nik', 'NIK of the team member (nik)', 'text', { req: 1, h: 'Must be in the team of the token NIK, else 403.' }),
   F('month', 'Month (month)', 'text', { req: 1, def: '2026-12', h: 'YYYY-MM' }),
   F('date', 'Date (date)', 'date', { h: 'Optional, YYYY-MM-DD' })]),
  OP('team_member_summary', 'GET', 'team_member_summary', 'Team member summary', [
   F('nik', 'NIK of the team member (nik)', 'text', { req: 1, h: 'Must be in the team of the token NIK, else 403.' }),
   F('year', 'Year (year)', 'text', { req: 1, def: '2026', h: 'YYYY' })]),
  OP('daily_activity', 'GET', 'daily_activity', 'Daily activity of the employee', [F('date', 'Date (date)', 'date', { req: 1 })],
   { note: 'Attendance, leave and other items of the day, for the employee in the token.' }),
  OP('monthly_activity', 'GET', 'monthly_activity', 'Monthly activity of the employee', [F('month', 'Month (month)', 'text', { req: 1, def: '2026-12', h: 'YYYY-MM' })],
   { note: 'The dates of the month with their activity types.' }),
  OP('dashboard_personal', 'GET', 'dashboard_personal', 'Dashboard: KPI result of a person', [
   F('nik', 'NIK (nik)', 'text', { req: 1, h: 'The token NIK or a team member, else 403.' }),
   F('tahun', 'Year (tahun)', 'num', { h: 'Optional, send with bulan' }),
   F('bulan', 'Month (bulan)', 'num', { h: 'Optional, 1 to 12' })],
   { note: 'Without tahun and bulan, the latest months are returned.' }),
 ]);

 /* ---------- 4. Profile and performance ---------- */
 essScreen('/rx_ess_profile', 'ESS · Profile and performance', 'Basic info (job history, experience, education), PDR, PA points and assessment of one person.',
  'ESS · Profile and performance', [
  OP('basic_info', 'GET', 'basic_info', 'Basic info', [F('nik', 'NIK (nik)', 'text', { req: 1, h: 'Own NIK or a team member, else 403.' })]),
  OP('pdr', 'GET', 'pdr/{nik}', 'PDR of one person', [F('nik', 'NIK (path)', 'text', { req: 1, h: 'Own NIK or a team member, else 403.' })]),
  OP('pa_point_by_nik', 'GET', 'pa_point_by_nik/{nik}', 'PA points of one person', [F('nik', 'NIK (path)', 'text', { req: 1, h: 'Own NIK or a team member, else 403.' })]),
  OP('assessment', 'GET', 'assessment/{nik}', 'Assessment of one person', [F('nik', 'NIK (path)', 'text', { req: 1, h: 'Own NIK or a team member, else 403.' })]),
 ]);

 /* ---------- 5. IDP and talent development ---------- */
 const PAGE = [F('page', 'Page (page)', 'num', { def: '1' }), F('limit', 'Rows per page (limit)', 'num', { def: '10', h: 'At most 500' })];
 const TDID = [F('id', 'Target id (id)', 'text', { req: 1 })];
 const PHOTO = [F('id', 'Entry id (path id)', 'text', { req: 1 }), F('index', 'Photo number, from 1 (path index)', 'num', { req: 1, def: '1' })];
 const REVIEW = [F('client_id', 'Client id (client_id)', 'text', { h: 'Optional, for retries' }),
  F('review', 'Quality (review)', 'sel', { o: ['Sangat Memuaskan', 'Memuaskan', 'Kurang Memuaskan', 'Sangat Tidak Memuaskan'], h: 'Leave empty to send a comment only. Only the writer of the entry may send a comment without a quality.' }),
  F('people_comment', 'Comment (people_comment)', 'area')];
 essScreen('/rx_ess_idp', 'ESS · IDP and talent development', 'IDP and talent development: targets, actual entries, reviews, photos and mentor ratings.',
  'ESS · IDP and talent development', [
  OP('idp_target_by_nik', 'GET', 'idp_target_by_nik', 'IDP targets', [F('nik', 'NIK (nik)', 'text', { h: 'Optional, blank = the token NIK. Team members only.' })]),
  OP('idp_actual_new', 'GET', 'idp_actual_new', 'IDP actual entries (paged)', PAGE),
  OP('idp_actual_by_target_id', 'GET', 'idp_actual_by_target_id', 'IDP actual of one target', [F('id', 'Target id (id)', 'text', { req: 1 })]),
  OP('idp_actual_photo', 'GET', 'idp_actual_photo/{id}/{index}', 'IDP actual photo', PHOTO, { bin: 1, note: 'Shown as an image.' }),
  OP('idp_actual', 'POST', 'idp_actual', 'Record IDP progress', [
   F('client_id', 'Client id (client_id)', 'text', { h: 'Optional' }),
   F('id', 'Entry id (id)', 'text', { h: 'Optional, to update an entry' }),
   F('idp_target_id', 'IDP target id (idp_target_id)', 'text', { req: 1 }),
   F('actual_date', 'Actual date (actual_date)', 'date', { req: 1 }),
   F('keterangan_actual', 'Progress note (keterangan_actual)', 'area', { always: 1 }),
   F('file_actual_base64', 'Photos (file_actual_base64)', 'files', { req: 1, h: 'At least one photo.' })]),
  OP('idp_actual_review', 'POST', 'idp_actual_review', 'Review an IDP entry', [F('idp_actual_id', 'IDP actual id (idp_actual_id)', 'text', { req: 1 })].concat(REVIEW)),
  OP('idp_actual_review_put', 'PUT', 'idp_actual_review/{id}', 'Change an IDP review (own comment)', [F('id', 'Review id (path id)', 'text', { req: 1 })].concat(REVIEW),
   { note: 'Only the person who wrote the comment may change it.' }),
  OP('talent_development_target_by_nik', 'GET', 'talent_development_target_by_nik', 'Talent development targets', [F('nik', 'NIK (nik)', 'text', { h: 'Optional, blank = the token NIK. Team members only.' })]),
  OP('talent_development_actual_new', 'GET', 'talent_development_actual_new', 'Talent development actual entries (paged)', PAGE),
  OP('talent_development_actual_by_target_id', 'GET', 'talent_development_actual_by_target_id', 'Talent development actual of one target', TDID),
  OP('talent_development_actual_photo', 'GET', 'talent_development_actual_photo/{id}/{index}', 'Talent development actual photo', PHOTO, { bin: 1, note: 'Shown as an image.' }),
  OP('talent_development_actual', 'POST', 'talent_development_actual', 'Record talent development progress', [
   F('client_id', 'Client id (client_id)', 'text', { h: 'Optional' }),
   F('id', 'Entry id (id)', 'text', { h: 'Optional, to update an entry' }),
   F('talent_development_target_id', 'Target id (talent_development_target_id)', 'text', { req: 1 }),
   F('actual_date', 'Actual date (actual_date)', 'date', { req: 1 }),
   F('deskripsi', 'Description (deskripsi)', 'area', { always: 1 }),
   F('file_actual_base64', 'Photos (file_actual_base64)', 'files', { req: 1, h: 'At least one photo.' })]),
  OP('talent_development_actual_review', 'POST', 'talent_development_actual_review', 'Review a talent development entry', [F('talent_development_actual_id', 'Entry id (talent_development_actual_id)', 'text', { req: 1 })].concat(REVIEW)),
  OP('talent_development_actual_review_put', 'PUT', 'talent_development_actual_review/{id}', 'Change a talent development review (own comment)', [F('id', 'Review id (path id)', 'text', { req: 1 })].concat(REVIEW),
   { note: 'Only the person who wrote the comment may change it.' }),
  OP('penilaian_get', 'GET', 'penilaian/{id}', 'Mentor ratings of a talent development program', [F('id', 'Program id (path id)', 'text', { req: 1 })]),
  OP('penilaian_post', 'POST', 'penilaian/{id}', 'Give a mentor rating', [
   F('id', 'Program id (path id)', 'text', { req: 1 }),
   F('client_id', 'Client id (client_id)', 'text', { h: 'Optional' }),
   F('nilai', 'Rating (nilai)', 'num', { req: 1, h: '1 to 5' }),
   F('deskripsi', 'Description (deskripsi)', 'area'),
   F('actual_date', 'Date (actual_date)', 'date', { h: 'Optional, default today' })],
   { note: 'Only the mentor (nik_leader) of the program may rate it.' }),
 ]);

 /* ---------- 6. SOP ---------- */
 essScreen('/rx_ess_sop', 'ESS · SOP', 'Standard operating procedures: list, detail and (for those allowed) create, change and deactivate.',
  'ESS · SOP', [
  OP('sop_hr', 'GET', 'sop_hr', 'SOP list (active)', [], { note: 'Same controller as sop. Lists the active SOPs.' }),
  OP('sop', 'GET', 'sop', 'SOP list (active)', [], { note: 'Same controller as sop_hr.' }),
  OP('sop_manage', 'GET', 'sop_manage', 'SOP list (all, including inactive)', [], { note: 'Lists every SOP, not only the active ones.' }),
  OP('sop_get', 'GET', 'sop/{kode}', 'One SOP', [F('kode', 'SOP code (path kode)', 'text', { req: 1 })]),
  OP('sop_create', 'POST', 'sop', 'Create a SOP', [
   F('kode', 'Code (kode)', 'text', { req: 1, h: 'Up to 10 characters: letters, digits, _ or -' }),
   F('nama', 'Name (nama)', 'text', { req: 1 }),
   F('file_url', 'File URL (file_url)', 'text', { req: 1, h: 'http or https' })],
   { note: 'The token must have the SOP management right (the server checks it).' }),
  OP('sop_update', 'PUT', 'sop/{kode}', 'Change a SOP', [
   F('kode', 'SOP code (path kode)', 'text', { req: 1 }),
   F('nama', 'Name (nama)', 'text'),
   F('file_url', 'File URL (file_url)', 'text', { h: 'http or https' }),
   F('aktif', 'Active (aktif)', 'sel', { o: ['1', '0'] })]),
  OP('sop_delete', 'DELETE', 'sop/{kode}', 'Deactivate a SOP', [F('kode', 'SOP code (path kode)', 'text', { req: 1 })],
   { note: 'Not a real delete: the SOP gets aktif = 0 and stays in the table.' }),
 ]);

 /* ---------- 7. Sync (ESS mobile app) ---------- */
 const SYNCS = [
  ['getSyncDataSize_new', 'sync/getSyncDataSize_new', '{"id_employee":[],"id_education":[],"id_job_history":[],"id_experience":[],"id_pdr":[],"id_assessment":[],"id_notes":[],"id_knowledge":[],"id_idp":[],"id_talent_development":[]}',
   'The ids the app already holds per table (the *_id arrays are required, the rest optional). Answers the size of the data to sync.'],
  ['employee_new', 'sync/employee_new', '{"niks":[]}', 'niks (optional array). Returns the employee rows for those niks, or the team when empty.'],
  ['employeePhoto', 'sync/employeePhoto', '{"nik":[]}', 'nik (required array). Returns the photos of those employees.'],
  ['education_new', 'sync/education_new', '{"id":[]}', 'id (required array): the education ids the app holds. Returns the rows since then.'],
  ['jobExperience_new', 'sync/jobExperience_new', '{"id":[]}', 'id (required array). Returns the job experience rows.'],
  ['jobHistory_new', 'sync/jobHistory_new', '{"id":[]}', 'The request is validated as a transaction (id required), but the controller returns the job history of the token NIK.'],
  ['assessment_new', 'sync/assessment_new', '{}', 'The request has no rules. The controller passes the body to getDataNew (read that before sending real data).'],
  ['inspection', 'sync/inspection', '{"kode_group_perusahaan":"","kode_wilayah_perusahaan":"","kode_tingkat_jabatan":"","group_organisasi":"","kode_organisasi":"","kode_lokasi":"","locations":[],"id":[]}',
   'The kode_* fields are required by the rules, but the controller does not read them. locations and id are required arrays.'],
  ['inspectionPhoto', 'sync/inspectionPhoto', '{"inspection_id_01":[]}', 'inspection_id_01 (required array): the inspection ids. Returns their photos.'],
  ['pdr_new', 'sync/pdr_new', '{"id":[]}', 'id (required array), with optional id_target, id_actual, id_actual_review. Returns the PDR rows.'],
  ['notes', 'sync/notes', '{"id":[]}', 'id (required array): the note ids the app holds. Returns the notes of the token NIK not in that list, with their images.'],
  ['pa_point', 'sync/pa_point', '{"id":[]}', 'id (required array). Returns the PA points.'],
  ['talent_development_new', 'sync/talent_development_new', '{"id":[],"id_penilaian":[]}', 'id (required array), id_penilaian (optional array). Returns talent development rows.'],
  ['talentDevelopmentPhoto', 'sync/talentDevelopmentPhoto', '{"id":[]}', 'id (required array). Returns the talent development photos.'],
  ['knowledge', 'sync/knowledge', '{"id":[]}', 'id (required array). Returns the knowledge rows.'],
  ['idp_new', 'sync/idp_new', '{"id":[]}', 'id (required array), with optional id_target, id_actual, id_actual_review. Returns the IDP rows.'],
  ['idpPhoto', 'sync/idpPhoto', '{"id":[]}', 'id (required array). Returns the IDP photos.'],
 ];
 essScreen('/rx_ess_sync', 'ESS · Sync (mobile app)', 'The sync calls of the ESS mobile app. Each POST takes the ids the app already holds and answers the rows; they are not uploads.',
  'ESS · Sync (mobile app)', SYNCS.map(s => OP(s[0], 'POST', s[1], 'ESS mobile app sync', [F('body', 'JSON body', 'raw', { def: s[2], h: s[3] })],
   { note: 'Called by the ESS mobile app for its sync. The server answers rows for the ids sent; it does not store an upload.' })));
}
