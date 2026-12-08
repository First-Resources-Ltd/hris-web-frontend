/* ===== API: ESS notifications, exit clearance, approvals, requests and server-only notes (api-77). =====
 * Calls go to api/hris-ess/... with the ESS app token (rxEssTok()). The token box at the top of each screen saves it for
 * this browser tab. The NIK in that token decides whose data the screen shows. The backend needs HRIS_BRIDGE=on
 * (BridgeToken middleware, config/hris_bridge.php), otherwise every call answers 404.
 * Screens: /rx_ess_inbox, /rx_ess_offboarding, /rx_ess_approvals, /rx_ess_requests, /rx_ess_server.
 * Names here use the prefix ess / ESS / ESF so they do not collide with other groups. ===== */
if (API_ON) {
 /* ---------- shared helpers ---------- */
 /* Form values survive a redraw: every action copies the inputs (ids starting with "ess-") first. */
 const ESF = {};
 const essKeep = () => document.querySelectorAll('[id^="ess-"]').forEach(el => { ESF[el.id] = el.type === 'checkbox' ? el.checked : el.value });
 const essF = (id, d) => (id in ESF ? ESF[id] : d);
 const essV = id => String(essF(id, '') == null ? '' : essF(id, '')).trim();
 const essNum = v => (/^\d+$/.test(String(v)) ? Number(v) : v);
 const essJson = (txt, what, dflt) => { if (!String(txt || '').trim()) return dflt; try { return JSON.parse(txt) } catch (e) { throw new Error(what + ' is not valid JSON: ' + e.message) } };
 const essHave = () => { if (rxEssTok()) return true; toast('Save the ESS token first (box at the top).', 'err'); return false };

 /* One call to api/hris-ess/<path> with the ESS token. Same as rxApi, except that a 401 does not sign the HRIS user out
  * (rxApi calls apiExpired() on a 401, which would drop the HRIS login when the ESS token is wrong). */
 const essApi = async (method, path, payload) => {
  method = method.toUpperCase();
  let url = apiBase() + '/hris-ess/' + path;
  const h = { Accept: 'application/json' }, t = rxEssTok();
  if (t) h.Authorization = 'Bearer ' + t;
  const opt = { method, headers: h };
  if (method === 'GET') { const s = new URLSearchParams(payload || {}).toString(); if (s) url += '?' + s }
  else { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload || {}) }
  const res = await fetch(url, opt);
  const txt = await res.text();
  let j; try { j = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status + ' on ' + method + ' ' + path) }
  if (j.success === false || res.status >= 400) {
   const m = j.message || (j.errors ? Object.values(j.errors).flat().join(', ') : '') || ('Server error ' + res.status);
   throw new Error(typeof m === 'string' ? m : JSON.stringify(m));
  }
  return j;
 };

 /* A button's call: the toast shows the server message (or the error), then the screen is drawn again. */
 const essDo = async (p, msg) => {
  try { const r = await p; toast((r && r.message) || msg); return r }
  catch (e) { toast(esc(e.message), 'err'); return null }
  finally { render() }
 };

 const essTokBox = () => '<section class="card" style="padding:14px 16px;margin-bottom:12px;display:grid;gap:8px">' +
  '<label style="display:grid;gap:4px;max-width:640px"><span class="small mut">ESS app token (api-users-new, app ess_mobile). The NIK in this token decides whose data this screen shows.</span>' +
  '<input id="ess-tok" type="password" value="' + esc(essF('ess-tok', rxEssTok())) + '" style="width:100%;font-family:monospace"></label>' +
  '<div class="row">' + B('Save token', 'essSaveTok', { sm: 1 }) + '<span class="mut small">Kept for this browser tab only.</span></div></section>';
 ACT.essSaveTok = () => { essKeep(); const v = essV('ess-tok'); rxEssTokSet(v); toast(v ? 'ESS token saved for this tab.' : 'ESS token cleared.'); render() };

 const essIn = (id, label, o) => {
  o = o || {};
  const v = essF(id, o.v == null ? '' : o.v);
  const st = 'style="width:100%' + (o.mono ? ';font-family:monospace' : '') + '"';
  let inner;
  if (o.area) inner = '<textarea id="' + id + '" rows="' + (o.rows || 3) + '" ' + st + '>' + esc(v) + '</textarea>';
  else if (o.sel) inner = '<select id="' + id + '" ' + st + '>' + o.sel.map(x => '<option value="' + esc(x[0]) + '"' + (String(v) === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>';
  else inner = '<input id="' + id + '" value="' + esc(v) + '" placeholder="' + esc(o.ph || '') + '" ' + st + '>';
  return '<label style="display:grid;gap:4px;min-width:0"><span class="small mut">' + esc(label) + '</span>' + inner + '</label>';
 };
 const essChkIn = (id, label) => '<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="' + id + '"' + (essF(id, false) ? ' checked' : '') + '> ' + esc(label) + '</label>';
 const essGrid = h => '<div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-top:12px">' + h + '</div>';
 const essTable = (heads, rows) => '<section class="card" style="overflow:hidden;margin-top:12px"><div class="tw"><table><thead><tr>' +
  heads.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + (rows || '<tr><td class="mut" colspan="' + heads.length + '">Nothing here.</td></tr>') + '</tbody></table></div></section>';
 const essTabs = (act, cur, list) => '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + list.map(t => B(t[1], act, { sm: 1, id: t[0], p: cur === t[0] })).join('') + '</div>';
 const essSec = (title, html) => '<h3 style="margin:18px 0 6px">' + esc(title) + '</h3>' + (html || '<p class="mut small">Nothing for you here.</p>');
 const essPre = txt => txt ? '<pre style="white-space:pre-wrap;word-break:break-word;max-height:320px;overflow:auto;margin:12px 0 0;font-size:12px">' + esc(txt) + '</pre>' : '';
 const essCard = h => '<section class="card" style="padding:14px 16px;margin-top:12px;display:grid;gap:8px">' + h + '</section>';

 /* ---------- 1. Notifications: /rx_ess_inbox ---------- */
 const ESI = { tab: 'inbox', rows: [], page: 1, next: false, total: 0, unread: null, auto: false, res: '' };
 /* GET notification (the inbox page) and GET notification/unread_count (the badge) */
 const essInLoad = async page => {
  ESI.page = page || 1;
  const q = { page: ESI.page, limit: 20 };
  if (essF('ess-in-unread', false)) q.unread_only = 1;
  const ctx = essV('ess-in-ctx'); if (ctx) q.context = ctx;
  const [list, cnt] = await Promise.all([essApi('GET', 'notification', q), essApi('GET', 'notification/unread_count')]);
  ESI.rows = Array.isArray(list.data) ? list.data : [];
  ESI.next = !!list.next_page_url; ESI.total = list.total_data || 0;
  ESI.unread = (cnt.data && cnt.data.unread_count) || 0;
  return { message: 'Inbox loaded: ' + ESI.rows.length + ' row(s), ' + ESI.unread + ' unread.' };
 };
 ACT.essInTab = id => { essKeep(); ESI.tab = id; render() };
 ACT.essInLoad = page => { essKeep(); if (!essHave()) return; essDo(essInLoad(+page || 1), 'Inbox loaded.') };
 /* the id of a row is the notification id (not the recipient row) */
 ACT.essInRead = id => { essKeep(); if (!essHave()) return; essDo(essApi('PATCH', 'notification/' + encodeURIComponent(id) + '/read').then(r => essInLoad(ESI.page).then(() => r)), 'Marked as read.') };
 ACT.essInReadAll = () => { essKeep(); if (!essHave()) return; essDo(essApi('PATCH', 'notification/read_all').then(r => essInLoad(1).then(() => r)), 'Done.') };
 ACT.essInDel = id => { essKeep(); if (!essHave()) return; rxConfirm('Delete notification', 'It is removed from this login inbox only. Other people who got it keep it.', 'Delete',
  () => essDo(essApi('DELETE', 'notification/' + encodeURIComponent(id)).then(r => essInLoad(ESI.page).then(() => r)), 'Deleted.')) };
 /* POST notification/device {fcm_token, platform?} */
 ACT.essDevReg = () => {
  essKeep(); if (!essHave()) return;
  const t = essV('ess-dev-fcm'); if (!t) { toast('Enter the FCM token first.', 'err'); return }
  const body = { fcm_token: t }; const p = essV('ess-dev-plat'); if (p) body.platform = p;
  essDo(essApi('POST', 'notification/device', body), 'Device saved.');
 };
 /* DELETE notification/device has no body: the server takes the device of the login in the token */
 ACT.essDevDel = () => { essKeep(); if (!essHave()) return; rxConfirm('Unregister device', 'Push notifications stop for the device of this ESS login.', 'Unregister',
  () => essDo(essApi('DELETE', 'notification/device'), 'Device removed.')) };
 /* POST notification/send. Targets are required: [{"nik": "..."}], [{"department": "A"}], or [{}] for every active employee. */
 ACT.essInSend = () => {
  essKeep(); if (!essHave()) return;
  let body;
  try {
   const targets = essJson(essV('ess-snd-targets'), 'Targets', null);
   if (!Array.isArray(targets) || !targets.length) throw new Error('Targets must be a JSON array with at least one object, e.g. [{"department": "A"}]. [{}] means every active employee.');
   body = { type: essV('ess-snd-type'), title: essV('ess-snd-title'), subtitle: essV('ess-snd-sub'), targets };
   const opt = { description: 'ess-snd-desc', image_url: 'ess-snd-img', redirect_route: 'ess-snd-route' };
   Object.keys(opt).forEach(k => { const v = essV(opt[k]); if (v) body[k] = v });
   const rp = essJson(essV('ess-snd-rparams'), 'Redirect params', null); if (rp) body.redirect_params = rp;
   const pt = essV('ess-snd-ptype'), pid = essV('ess-snd-pid');
   if (pt) body.payload = pid ? { type: pt, id: essNum(pid) } : { type: pt };
  } catch (e) { toast(esc(e.message), 'err'); return }
  const everyone = JSON.stringify(body.targets) === '[{}]';
  rxConfirm('Send notification', everyone ? 'This sends the notification to EVERY active employee. It cannot be taken back.' : 'This sends the notification to the targets you wrote. It cannot be taken back.', 'Send',
   () => essDo(essApi('POST', 'notification/send', body), 'Sent.').then(r => { if (r) { ESI.res = JSON.stringify(r.data || r, null, 2); render() } }));
 };

 V.essinbox = () => {
  /* the first visit loads the inbox at once, when a token is saved */
  if (!ESI.auto && rxEssTok()) { ESI.auto = true; essInLoad(1).then(() => render(), e => { toast(esc(e.message), 'err'); render() }) }
  const tab = ESI.tab;
  const badge = ESI.unread ? ' (' + ESI.unread + ' unread)' : '';
  let body = '';
  if (tab === 'inbox') {
   body = '<div class="row" style="gap:8px;flex-wrap:wrap">' + B('Load inbox', 'essInLoad', { p: 1, id: 1 }) +
    B('Previous page', 'essInLoad', { id: ESI.page - 1, dis: ESI.page <= 1 }) + B('Next page', 'essInLoad', { id: ESI.page + 1, dis: !ESI.next }) +
    B('Mark all read', 'essInReadAll') + '<span class="mut small">Page ' + ESI.page + ' · ' + ESI.total + ' in total</span></div>' +
    essGrid(essChkIn('ess-in-unread', 'Unread only') + essIn('ess-in-ctx', 'Context filter (comma list, e.g. cuti,dinas)', { ph: 'cuti,dinas' })) +
    essTable(['Notification', 'Type / about', 'Sent', 'State', ''], ESI.rows.map(r => '<tr><td><b>' + esc(r.title) + '</b><div class="small mut">' + esc(r.subtitle || '') + '</div></td>' +
     '<td class="small">' + esc(r.type) + '<div class="mut">' + esc(r.payload && r.payload.type ? r.payload.type + (r.payload.id ? ' #' + r.payload.id : '') : 'general') + '</div></td>' +
     '<td class="small mut">' + esc(r.created_at || '') + '<div>from ' + esc(r.sender_name || r.sender_nik || '') + '</div></td>' +
     '<td class="small">' + (r.is_read ? '<span class="mut">read ' + esc(r.read_at || '') + '</span>' : '<b>unread</b>') + '</td>' +
     '<td><div class="row" style="gap:6px">' + (r.is_read ? '' : B('Mark read', 'essInRead', { sm: 1, id: r.id })) + B('Delete', 'essInDel', { sm: 1, id: r.id, d: 1 }) + '</div></td></tr>').join(''));
  } else if (tab === 'device') {
   body = essCard(essGrid(essIn('ess-dev-fcm', 'FCM token of the phone (max 255 characters)', { mono: 1 }) +
     essIn('ess-dev-plat', 'Platform', { sel: [['', '(not given)'], ['android', 'android'], ['ios', 'ios']] })) +
     '<div class="row" style="gap:8px">' + B('Register device', 'essDevReg', { p: 1 }) + B('Unregister this login device', 'essDevDel', { d: 1 }) + '</div>' +
     '<p class="mut small">Register saves the phone token for this ESS login (a token saved for another login moves here). Unregister removes the device of this login; no id is sent, the login comes from the token.</p>');
  } else {
   body = essCard(essGrid(essIn('ess-snd-type', 'Type', { v: 'in_app', sel: [['in_app', 'in_app (inbox only)'], ['push', 'push (inbox and phone)']] }) +
     essIn('ess-snd-title', 'Title (max 100)') + essIn('ess-snd-sub', 'Subtitle (max 255)') + essIn('ess-snd-img', 'Image URL (https, optional)') +
     essIn('ess-snd-route', 'Redirect route (optional)') + essIn('ess-snd-ptype', 'Payload type (optional; general = none)', { ph: 'cuti' }) +
     essIn('ess-snd-pid', 'Payload id (needed unless the payload type is general)')) +
     '<div style="display:grid;gap:10px">' + essIn('ess-snd-desc', 'Description (optional)', { area: 1, rows: 2 }) +
     essIn('ess-snd-rparams', 'Redirect params, JSON object (optional)', { area: 1, rows: 2, mono: 1 }) +
     essIn('ess-snd-targets', 'Targets, JSON array (required). [{"nik": "..."}] one employee, [{"department": "A"}] a department, [{}] every active employee', { area: 1, rows: 4, mono: 1, v: '[{"nik": "PUT-NIK-HERE"}]' }) + '</div>' +
     '<div class="row" style="gap:8px">' + B('Send notification', 'essInSend', { p: 1 }) + '</div>');
  }
  return ph('Notifications' + badge, 'Inbox of the ESS login: the NIK in the token decides whose inbox this is. Needs HRIS_BRIDGE=on on the backend (BridgeToken).') +
   essTokBox() + essTabs('essInTab', tab, [['inbox', 'Inbox'], ['device', 'Device'], ['send', 'Send']]) + body + essPre(ESI.res);
 };

 /* ---------- 2. Exit clearance and exit interview: /rx_ess_offboarding ---------- */
 const ESO = { d: null, access: null };
 /* GET access (the ESS check that the employee is still active) and GET offboarding/tasks */
 const essOffLoad = async () => {
  const [acc, tk] = await Promise.all([essApi('GET', 'access'), essApi('GET', 'offboarding/tasks')]);
  ESO.access = !!(acc.data && acc.data.active); ESO.d = tk.data || {};
  return { message: 'Tasks loaded.' };
 };
 ACT.essOffLoad = () => { essKeep(); if (!essHave()) return; essDo(essOffLoad(), 'Tasks loaded.') };
 /* key = sheet id | version | activity no. POST offboarding/clearance/{id}/submit {version, kegiatan_no, comment} */
 ACT.essOffSubmit = key => {
  essKeep(); const [sid, ver, no] = String(key).split('|');
  const c = essV('ess-cm-' + sid + '-' + no);
  if (!c) { toast('Write the comment of this activity first.', 'err'); return }
  rxConfirm('Submit activity', 'Submit this activity with your comment. It is recorded as Done today under your name.', 'Submit',
   () => essDo(essApi('POST', 'offboarding/clearance/' + encodeURIComponent(sid) + '/submit', { version: +ver, kegiatan_no: +no, comment: c }).then(r => essOffLoad().then(() => r)), 'Submitted.'));
 };
 /* key = sheet id | version. POST offboarding/clearance/{id}/confirm {version, completion_date: Y-m-d} */
 ACT.essOffConfirm = key => {
  essKeep(); const [sid, ver] = String(key).split('|'); const date = essV('ess-cd-' + sid);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast('Pick the completion date first.', 'err'); return }
  rxConfirm('Confirm completion', 'Confirm the completion date ' + date + ' for this clearance? Every activity must be signed first.', 'Confirm',
   () => essDo(essApi('POST', 'offboarding/clearance/' + encodeURIComponent(sid) + '/confirm', { version: +ver, completion_date: date }).then(r => essOffLoad().then(() => r)), 'Confirmed.'));
 };
 /* key = interview id | version | part (employee or hrd). POST offboarding/interview/{id}/answers {version, part, answers: {kode: answer}} */
 ACT.essOffAns = key => {
  essKeep(); const [id, ver, part] = String(key).split('|');
  let answers;
  try { answers = essJson(essV('ess-ans-' + id + '-' + part), 'Answers', {}) } catch (e) { toast(esc(e.message), 'err'); return }
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) { toast('Answers must be a JSON object: {"<question code>": "answer"}.', 'err'); return }
  rxConfirm('Send answers', 'Send these answers now? The interview closes once every part is done.', 'Send',
   () => essDo(essApi('POST', 'offboarding/interview/' + encodeURIComponent(id) + '/answers', { version: +ver, part, answers }).then(r => essOffLoad().then(() => r)), 'Answers saved.'));
 };

 const essOffHead = s => '<div class="small mut">' + esc(s.part
  ? (s.full_name || '') + ' (' + (s.employee_no || '') + ') · ' + (s.judul || '') + ' · resign date ' + (s.resign_date || '-') + ' · ' + (s.jabatan || '')
  : (s.full_name || '') + ' (' + (s.employee_no || '') + ') · last working date ' + (s.last_working_date || '-') + ' · deadline ' + (s.deadline || '-') + ' · ' + (s.progress || '')) + '</div>';
 const essQuestions = i => {
  const def = {}; (i.questions || []).forEach(q => { def[q.kode] = '' });
  const qs = (i.questions || []).map(q => '<div style="margin-bottom:6px"><b>' + esc(q.kode) + '</b> ' + esc(q.pertanyaan || '') +
   '<div class="small mut">' + esc(q.jenis || '') + (q.wajib ? ' · required' : '') + (q.pilihan && q.pilihan.length ? ' · choices: ' + esc(q.pilihan.join(' | ')) : '') + '</div></div>').join('');
  const key = 'ess-ans-' + i.id + '-' + i.part;
  return essCard(essOffHead(i) + qs +
   '<label style="display:grid;gap:4px"><span class="small mut">Answers as JSON object: {"<code>": "answer"}. Checkboxes take an array of choices.</span>' +
   '<textarea id="' + key + '" rows="6" style="width:100%;font-family:monospace">' + esc(essF(key, JSON.stringify(def, null, 2))) + '</textarea></label>' +
   '<div class="row">' + B('Send answers', 'essOffAns', { p: 1, sm: 1, id: i.id + '|' + i.version + '|' + i.part }) + '</div>');
 };

 V.essoff = () => {
  const d = ESO.d;
  let body = '<div class="row" style="gap:8px;flex-wrap:wrap">' + B('Load my tasks', 'essOffLoad', { p: 1 }) +
   '<span class="mut small">' + (ESO.access === null ? 'Not loaded yet.' : ESO.access ? 'ESS access: active.' : 'ESS access: not active.') + '</span></div>';
  if (d) {
   body += essSec('My exit clearance (you are the leaver)', (d.my_clearance || []).map(s => essCard(essOffHead(s) + essTable(['No', 'Activity', 'Status', 'Comment', 'Signed by'],
    (s.activities || []).map(a => '<tr><td>' + esc(a.no) + '</td><td>' + esc(a.kegiatan) + '<div class="small mut">PIC: ' + esc(a.pic_name || a.pic_role || '') + '</div></td><td class="small">' + esc(a.status) +
     '</td><td class="small">' + esc(a.comment || '') + '</td><td class="small mut">' + esc(a.submitted_name || '') + (a.tanggal ? '<div>' + esc(a.tanggal) + '</div>' : '') + '</td></tr>').join(''))
   )).join(''));
   const pic = [];
   (d.pic || []).forEach(s => (s.activities || []).forEach(a => {
    const key = 'ess-cm-' + s.id + '-' + a.no;
    pic.push('<tr><td>' + esc(a.no) + '</td><td>' + esc(a.kegiatan) + '<div class="small mut">' + esc(s.full_name || '') + '</div></td>' +
     '<td><textarea id="' + key + '" rows="2" style="width:100%">' + esc(essF(key, '')) + '</textarea></td>' +
     '<td>' + B('Submit', 'essOffSubmit', { sm: 1, p: 1, id: s.id + '|' + s.version + '|' + a.no }) + '</td></tr>');
   }));
   body += essSec('Activities to sign as PIC', pic.length ? essTable(['No', 'Activity', 'Comment', ''], pic.join('')) : '');
   body += essSec('Completion to confirm (direct superior)', (d.confirm || []).map(s => essCard(essOffHead(s) +
    '<div class="row" style="gap:8px;align-items:end"><label style="display:grid;gap:4px"><span class="small mut">Completion date</span><input type="date" id="ess-cd-' + s.id + '" value="' + esc(essF('ess-cd-' + s.id, '')) + '"></label>' +
    B('Confirm completion', 'essOffConfirm', { sm: 1, p: 1, id: s.id + '|' + s.version }) + '</div>')).join(''));
   body += essSec('My exit interview (you are the leaver)', (d.my_interview || []).map(essQuestions).join(''));
   body += essSec('Exit interview: HRD part (you are the HRD PIC)', (d.interview || []).map(essQuestions).join(''));
  }
  return ph('Exit clearance and exit interview', 'The leaver sees the own checklist and answers the own interview. The PIC signs activities, the direct superior confirms the completion date.') +
   essTokBox() + body;
 };

 /* ---------- 3. Approvals, history, reminders, dinas cancellation: /rx_ess_approvals ---------- */
 const ESA = { approver: null, inbox: null, hist: null, dc: null, dcHist: null, bk: null };
 /* GET approver and GET get_trn_approval (the requests waiting for this login) */
 const essApprLoad = async () => {
  const [a, b] = await Promise.all([essApi('GET', 'approver'), essApi('GET', 'get_trn_approval')]);
  ESA.approver = a.data || {};
  ESA.inbox = (b.data && b.data.approval) || [];
  return { message: 'Approvals loaded: ' + ESA.inbox.length + ' waiting.' };
 };
 /* GET dinas_request/cancellation/inbox (history=1 includes the decided ones) returns a paginator: rows in data.data */
 const essDcLoad = async () => {
  const q = essF('ess-dc-hist', false) ? { history: 1 } : {};
  const r = await essApi('GET', 'dinas_request/cancellation/inbox', q);
  ESA.dc = (r.data && r.data.data) || [];
  return { message: 'Cancellation inbox loaded: ' + ESA.dc.length + ' row(s).' };
 };
 /* key = type|id. approve = trn_approved, reject = trn_rejected (reason required). The reason box is shared. */
 const essApprDo = (ok, key) => {
  essKeep(); if (!essHave()) return;
  const [type, id] = String(key).split('|');
  const reason = essV('ess-ap-reason'), act = essV('ess-ap-act');
  const body = { type, id: essNum(id) };
  if (!ok) {
   if (!reason) { toast('Write the reason for the rejection in the box above first.', 'err'); return }
   body.reason = reason;
  } else {
   if (act && type === 'izin') body.kode_activity = act;
   if (reason && type === 'dinas_cancellation') body.reason = reason;
  }
  const go = () => essDo(essApi('PATCH', ok ? 'trn_approved' : 'trn_rejected', body).then(async r => {
   await essApprLoad(); if (type === 'dinas_cancellation' && ESA.dc) await essDcLoad(); return r;
  }), ok ? 'Approved.' : 'Rejected.');
  if (ok) go(); else rxConfirm('Reject request', 'Reject this ' + type + ' request (id ' + id + ') with the reason in the box above? The requester is told.', 'Reject', go);
 };
 ACT.essApprLoad = () => { essKeep(); if (!essHave()) return; essDo(essApprLoad(), 'Loaded.') };
 ACT.essApprOk = key => essApprDo(true, key);
 ACT.essApprNo = key => essApprDo(false, key);
 ACT.essDcLoad = () => { essKeep(); if (!essHave()) return; essDo(essDcLoad(), 'Loaded.') };
 ACT.essDcDo = key => essApprDo(true, 'dinas_cancellation|' + key);
 ACT.essDcNo = key => essApprDo(false, 'dinas_cancellation|' + key);
 /* GET get_trn_approval_history {type?: "cuti,izin", page, per_page} returns data (rows) and meta */
 ACT.essHistLoad = () => { essKeep(); if (!essHave()) return;
  const q = { page: +essV('ess-hi-page') || 1, per_page: +essV('ess-hi-per') || 20 };
  const t = essV('ess-hi-type'); if (t) q.type = t;
  essDo(essApi('GET', 'get_trn_approval_history', q).then(r => { ESA.hist = Array.isArray(r.data) ? r.data : []; ESA.histMeta = r.meta || null; return { message: 'History loaded: ' + ESA.hist.length + ' row(s).' } }), 'Loaded.');
 };
 /* POST approval/remind {type: cuti|izin|medical|attendance, id}: once a day per request */
 ACT.essRemind = () => { essKeep(); if (!essHave()) return;
  const type = essV('ess-rm-type'), id = essV('ess-rm-id');
  if (!id) { toast('Enter the request id.', 'err'); return }
  essDo(essApi('POST', 'approval/remind', { type, id: essNum(id) }), 'Reminder sent.');
 };
 /* GET dinas_request/cancellation/history and booking/history need id_dinas (the trip id) */
 ACT.essDcHist = () => { essKeep(); if (!essHave()) return; const trip = essV('ess-dc-trip'); if (!trip) { toast('Enter the trip id (id_dinas).', 'err'); return }
  essDo(essApi('GET', 'dinas_request/cancellation/history', { id_dinas: trip }).then(r => { ESA.dcHist = (r.data && r.data.data) || []; return { message: 'Cancellation history loaded.' } }), 'Loaded.') };
 ACT.essBkHist = () => { essKeep(); if (!essHave()) return; const trip = essV('ess-bk-trip'); if (!trip) { toast('Enter the trip id (id_dinas).', 'err'); return }
  essDo(essApi('GET', 'dinas_request/booking/history', { id_dinas: trip }).then(r => { ESA.bk = (r.data && r.data.data) || []; return { message: 'Booking history loaded.' } }), 'Loaded.') };

 const essRowJson = rows => rows.map(r => '<tr><td class="small">' + esc(r.id) + '</td><td><pre style="white-space:pre-wrap;word-break:break-word;max-height:160px;overflow:auto;margin:0;font-size:11px">' + esc(JSON.stringify(r, null, 1)) + '</pre></td></tr>').join('');

 V.essappr = () => {
  const ap = ESA.approver;
  const who = ap ? essTable(['Who', 'Name', 'Position'], (ap.superiors || []).map(p => '<tr><td>Superior</td><td>' + esc(p.nama) + ' (' + esc(p.nik) + ')</td><td class="small">' + esc(p.jabatan || '') + '</td></tr>').join('') +
   '<tr><td>Unpaid leave final approver</td><td>' + (ap.unpaid_leave_approver ? esc(ap.unpaid_leave_approver.nama) + ' (' + esc(ap.unpaid_leave_approver.nik) + ')' : '-') + '</td><td class="small">' + esc((ap.unpaid_leave_approver && ap.unpaid_leave_approver.jabatan) || '') + '</td></tr>') : '';
  const inbox = ESA.inbox ? essCard(essGrid(essIn('ess-ap-reason', 'Reason (required to reject; optional for approve)') + essIn('ess-ap-act', 'Activity code (izin approve only, optional)')) +
   '<p class="mut small">Approve and reject use the reason box above. The buttons send trn_approved or trn_rejected with type and id from the row.</p>') +
   essTable(['Type', 'Request', 'Dates', 'Activity', 'Stage', ''], ESA.inbox.map(r => '<tr><td class="small">' + esc(r.type) + '</td><td><b>' + esc(r.nama || '') + '</b><div class="small mut">id ' + esc(r.id) + ' · ' + esc(r.deskripsi || '') + '</div></td>' +
    '<td class="small">' + esc(r.start_date || '') + (r.end_date && r.end_date !== r.start_date ? ' to ' + esc(r.end_date) : '') + '</td><td class="small">' + esc(r.activity_name || '') + '</td>' +
    '<td class="small">' + esc(r.approval_stage || r.status || '') + '</td><td><div class="row" style="gap:6px">' +
    B('Approve', 'essApprOk', { sm: 1, p: 1, id: r.type + '|' + r.id }) + B('Reject', 'essApprNo', { sm: 1, d: 1, id: r.type + '|' + r.id }) + '</div></td></tr>').join('')) : '';
  const hist = essCard(essGrid(essIn('ess-hi-type', 'Type filter (comma list, e.g. cuti,izin)', { ph: 'cuti,izin' }) + essIn('ess-hi-page', 'Page', { v: '1' }) + essIn('ess-hi-per', 'Per page', { v: '20' })) +
   '<div class="row">' + B('Load history', 'essHistLoad', { sm: 1 }) + (ESA.histMeta ? '<span class="mut small">total ' + esc(ESA.histMeta.total) + '</span>' : '') + '</div>') +
   (ESA.hist ? essTable(['Type', 'Id', 'Name', 'Status', 'Updated'], ESA.hist.map(r => '<tr><td class="small">' + esc(r.type) + '</td><td class="small">' + esc(r.id) + '</td><td>' + esc(r.nama || '') + '</td><td class="small">' + esc(r.status || '') + '</td><td class="small mut">' + esc(r.updated_at || '') + '</td></tr>').join('')) : '');
  const remind = essCard(essGrid(essIn('ess-rm-type', 'Type', { sel: [['cuti', 'cuti'], ['izin', 'izin'], ['medical', 'medical'], ['attendance', 'attendance']] }) + essIn('ess-rm-id', 'Request id (yours)')) +
   '<div class="row">' + B('Remind my superior', 'essRemind', { p: 1, sm: 1 }) + '</div>');
  const dcRows = (ESA.dc || []).filter(r => !r.status || r.status === 'pending' || essF('ess-dc-hist', false)).map(r => '<tr><td class="small">' + esc(r.id) + '<div class="mut">trip ' + esc(r.id_dinas || '') + '</div><div>' + esc(r.status || '') + '</div></td><td><pre style="white-space:pre-wrap;word-break:break-word;max-height:160px;overflow:auto;margin:0;font-size:11px">' + esc(JSON.stringify(r, null, 1)) + '</pre></td>' +
   '<td>' + (!r.status || r.status === 'pending' ? '<div class="row" style="gap:6px">' + B('Approve', 'essDcDo', { sm: 1, p: 1, id: r.id }) + B('Reject', 'essDcNo', { sm: 1, d: 1, id: r.id }) + '</div>' : '') + '</td></tr>').join('');
  const dc = essCard(essChkIn('ess-dc-hist', 'Include decided requests') + '<div class="row">' + B('Load cancellation inbox', 'essDcLoad', { sm: 1 }) + '</div>') +
   (ESA.dc ? essTable(['Request', 'Data', ''], dcRows) : '');
  const dcTrip = essCard(essIn('ess-dc-trip', 'Trip id (id_dinas)') + '<div class="row">' + B('Load cancellation history', 'essDcHist', { sm: 1 }) + '</div>') +
   (ESA.dcHist ? essTable(['Id', 'Data'], essRowJson(ESA.dcHist)) : '');
  const bk = essCard(essIn('ess-bk-trip', 'Trip id (id_dinas)') + '<div class="row">' + B('Load booking history', 'essBkHist', { sm: 1 }) + '</div>') +
   (ESA.bk ? essTable(['Id', 'Booking round (with events)'], essRowJson(ESA.bk)) : '');
  return ph('Approvals and requests', 'Requests waiting for this login, the history, reminders and dinas cancellations. The NIK in the token decides the list.') +
   essTokBox() +
   essSec('Who decides', '<div class="row" style="gap:8px">' + B('Load approvals', 'essApprLoad', { p: 1 }) + '</div>' + who) +
   essSec('Waiting for me', '<p class="mut small">Load approvals above first.</p>' + inbox) +
   essSec('History', hist) +
   essSec('Remind my superior', remind) +
   essSec('Dinas cancellation requests (inbox)', dc) +
   essSec('Dinas cancellation history of a trip', dcTrip) +
   essSec('Booking history of a trip', bk);
 };

 /* ---------- 4. My requests and booking decisions: /rx_ess_requests ---------- */
 /* PATCH cancel_medical {id, reason?}: only your own claim, not yet cancelled or rejected */
 ACT.essMedCancel = () => { essKeep(); if (!essHave()) return;
  const id = essV('ess-med-id'); if (!id) { toast('Enter the medical claim id.', 'err'); return }
  const body = { id: essNum(id) }; const reason = essV('ess-med-reason'); if (reason) body.reason = reason;
  rxConfirm('Cancel medical claim', 'If your superior already approved the claim, this only sends a cancel request for them to decide.', 'Cancel claim',
   () => essDo(essApi('PATCH', 'cancel_medical', body), 'Claim cancelled.'));
 };
 /* PATCH reject_transport / reject_akomodasi {id, reason}: the reason is required (the server reads it without a check) */
 const essRej = (path, label) => { essKeep(); if (!essHave()) return;
  const id = essV('ess-rj-id'), reason = essV('ess-rj-reason');
  if (!id || !reason) { toast('Enter the booking id and the reason.', 'err'); return }
  rxConfirm('Reject ' + label + ' booking', 'Reject this ' + label + ' booking with the reason you wrote? The requester is told.', 'Reject',
   () => essDo(essApi('PATCH', path, { id: essNum(id), reason }), 'Rejected.'));
 };
 ACT.essRejTransport = () => essRej('reject_transport', 'transport');
 ACT.essRejAkom = () => essRej('reject_akomodasi', 'accommodation');

 V.essreq = () => ph('My requests and booking decisions', 'Cancel your own medical claim, or reject a transport or accommodation booking that waits for your confirmation.') +
  essTokBox() +
  essCard('<h3 style="margin:0">Cancel my medical claim</h3>' + essGrid(essIn('ess-med-id', 'Medical claim id') + essIn('ess-med-reason', 'Reason (optional)')) +
   '<div class="row">' + B('Cancel claim', 'essMedCancel', { d: 1 }) + '</div>') +
  essCard('<h3 style="margin:0">Reject a booking (transport or accommodation)</h3>' + essGrid(essIn('ess-rj-id', 'Booking id') + essIn('ess-rj-reason', 'Reason (required)')) +
   '<div class="row" style="gap:8px">' + B('Reject transport', 'essRejTransport', { d: 1 }) + B('Reject accommodation', 'essRejAkom', { d: 1 }) + '</div>');

 /* ---------- 5. Server-to-server endpoints: /rx_ess_server (no live call button, on purpose) ---------- */
 ACT.essGoConsole = () => go('/copied_endpoints');
 V.essnotice = () => ph('Server-to-server endpoints (not for this web UI)', 'These are called by other servers, not by people, so this screen has no call button.') +
  essCard('<ul class="small" style="margin:0;padding-left:18px;display:grid;gap:8px">' +
   '<li><b>POST hris-ess/cron/door_sync</b> and <b>POST hris-ess/cron/approval_reminder</b>: the server cron calls them with the header X-Cron-Secret (CRON_SECRET). Body dry_run=1 is a dry run.</li>' +
   '<li><b>POST hris-ess/internal/notification</b>: api-portal-recruitment calls it with the header X-Internal-Key (INTERNAL_API_KEY). Body: niks (list), title, subtitle, type, payload.</li></ul>' +
   '<p class="mut small">Both are mounted under the ESS bearer middleware in routes/ess.php, so a call needs the ESS token as well; see the report for this mismatch.</p>' +
   '<div class="row">' + B('Open Copied API Endpoints (console)', 'essGoConsole', { p: 1 }) + '</div>');

 /* ---------- registration ---------- */
 L('/rx_ess_inbox', { t: 'essinbox', ti: 'ESS notifications', c: '', f: '' }); LIVE.add('/rx_ess_inbox');
 L('/rx_ess_offboarding', { t: 'essoff', ti: 'ESS exit clearance and interview', c: '', f: '' }); LIVE.add('/rx_ess_offboarding');
 L('/rx_ess_approvals', { t: 'essappr', ti: 'ESS approvals and requests', c: '', f: '' }); LIVE.add('/rx_ess_approvals');
 L('/rx_ess_requests', { t: 'essreq', ti: 'ESS my requests', c: '', f: '' }); LIVE.add('/rx_ess_requests');
 L('/rx_ess_server', { t: 'essnotice', ti: 'ESS server-to-server endpoints', c: '', f: '' }); LIVE.add('/rx_ess_server');
 navAdd30('rec', I('API · ESS notifications', '/rx_ess_inbox', 'R'));
 navAdd30('rec', I('API · ESS exit clearance', '/rx_ess_offboarding', 'R'));
 navAdd30('rec', I('API · ESS approvals', '/rx_ess_approvals', 'R'));
 navAdd30('rec', I('API · ESS my requests', '/rx_ess_requests', 'R'));
 navAdd30('rec', I('API · ESS server endpoints', '/rx_ess_server', 'R'));
}
