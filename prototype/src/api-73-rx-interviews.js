/* ===== Recruitment API screens: interviews, interview criteria and templates, technical tests, psikotes, shortlist (api-73) =====
 * Endpoints: routes/web-hris/recruitment.php (hris-backend, feat/ess-notifications), REC group only.
 * Plain masters use rxScreen (api-70). The interview, technical test, psikotes and shortlist work is custom screens
 * (V['rxi-...']) with inline forms; their state lives in RXI and their reads in RXI.d (key = what was asked).
 * Destructive or mail-sending actions confirm first (rxConfirm). Inputs are read from the DOM BEFORE a confirm opens,
 * because opening the confirm redraws the page. ===== */
if (API_ON) {
 const RXI = { d: {}, busy: {}, tpl: '', kIds: [], iv: '', ivSel: '', sugKey: '', sugArgs: null, res: null,
  tt: '', ttCand: '', ttList: false, pq: '', pg: 1, pbForm: '', pbPart: '', pskMsg: '', photos: null, photoOf: '',
  slTab: 'wait', slq: '', slGroups: [], out: null };
 const RXI_TESTS = [['is_cfit', 'CFIT'], ['is_papi', 'PAPI'], ['is_kraeplin', 'Kraeplin'], ['is_ist_ra', 'IST-RA'], ['is_ist_zr', 'IST-ZR']];

 /* ---------- helpers ---------- */
 const rxiH = v => esc(v == null ? '' : String(v));
 const rxiEnc = v => encodeURIComponent(v == null ? '' : String(v));
 const rxiList = s => String(s || '').split(/[\s,;]+/).filter(Boolean);
 const rxiNum = s => (s === '' || s == null ? undefined : +s);
 const rxiMark = v => (v === true ? 'Done' : v === false ? 'Not yet' : '—');
 const rxiV = id => { const el = document.getElementById(id); return el ? String(el.value == null ? '' : el.value).trim() : '' };
 const rxiC = id => { const el = document.getElementById(id); return !!(el && el.checked) };
 const rxiRows = d => { const x = d && d.data; if (Array.isArray(x)) return x; return x && Array.isArray(x.data) ? x.data : [] };
 /* one GET, kept in RXI.d[key] (the whole reply). Renderers show "Loading" until it arrives, then redraw. */
 const rxiGet = (key, path, q) => {
  if (RXI.d[key] === undefined && !RXI.busy[key]) {
   RXI.busy[key] = true;
   rxApi('GET', path, q, '').then(j => { RXI.d[key] = j }).catch(e => { RXI.d[key] = { __err: e.message } }).then(() => { RXI.busy[key] = false; render() });
  }
  return RXI.d[key];
 };
 const rxiWait = d => (!d ? '<p class="mut">Loading…</p>' : d.__err ? '<p class="mut">Could not load: ' + rxiH(d.__err) + '</p>' : '');
 const rxiDrop = (...keys) => keys.forEach(k => { delete RXI.d[k] });
 const rxiDropPrefix = p => Object.keys(RXI.d).forEach(k => { if (k.indexOf(p) === 0) delete RXI.d[k] });
 /* a write: toast the server message (or msg), drop the cached reads it changed, redraw */
 const rxiAct = (p, msg, drop) => Promise.resolve(p).then(res => { if (drop) drop(res); toast((res && res.message) || msg) }, e => toast(esc(e.message), 'err')).then(() => render());
 /* a read for a button: fn gets the reply, errors toast */
 const rxiRead = (p, fn) => Promise.resolve(p).then(fn).catch(e => toast(esc(e.message), 'err')).then(() => render());
 /* a file download with the HRIS token (the server answers a binary file, not JSON) */
 const rxiFile = (path, name) => {
  const h = { Accept: '*/*' }, t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  return fetch(apiBase() + '/' + path, { headers: h }).then(async res => {
   if (!res.ok) { let m = ''; try { m = (await res.json()).message } catch (e) { /* not JSON */ } throw new Error(m || 'Could not download (' + res.status + ').') }
   const url = URL.createObjectURL(await res.blob()), a = document.createElement('a');
   a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
   setTimeout(() => URL.revokeObjectURL(url), 4000);
   toast('Downloaded ' + name);
  });
 };
 /* a multipart POST (file upload); the PATCH of a technical test with a brief goes this way with _method=PATCH */
 const rxiForm = (path, fd) => {
  const h = { Accept: 'application/json' }, t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  return fetch(apiBase() + '/' + path, { method: 'POST', headers: h, body: fd }).then(res => res.text().then(txt => {
   let j = {}; try { j = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status) }
   if (j.success === false || res.status >= 400) throw new Error(j.message || ('Server error ' + res.status));
   return j;
  }));
 };
 const rxiField = (id, label, value, type, attr) => '<label style="display:grid;gap:4px"><span class="small mut">' + rxiH(label) + '</span><input id="' + id + '" type="' + (type || 'text') + '" value="' + rxiH(value) + '" style="width:100%"' + (attr ? ' ' + attr : '') + '></label>';
 const rxiArea = (id, label, value) => '<label style="display:grid;gap:4px"><span class="small mut">' + rxiH(label) + '</span><textarea id="' + id + '" rows="3" style="width:100%">' + rxiH(value) + '</textarea></label>';
 const rxiSelect = (id, label, opts, cur) => '<label style="display:grid;gap:4px"><span class="small mut">' + rxiH(label) + '</span><select id="' + id + '" style="width:100%"><option value="">—</option>' +
  opts.map(o => '<option value="' + rxiH(o[0]) + '"' + (String(o[0]) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + rxiH(o[1]) + '</option>').join('') + '</select></label>';
 const rxiTable = (heads, rows) => '<div class="tw"><table><thead><tr>' + heads.map(h => '<th>' + rxiH(h) + '</th>').join('') + '</tr></thead><tbody>' +
  (rows.length ? rows.join('') : '<tr><td colspan="' + heads.length + '" class="empty">No data</td></tr>') + '</tbody></table></div>';
 const rxiTr = cells => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
 const rxiGrid = pairs => '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">' +
  pairs.map(p => '<div><span class="small mut">' + rxiH(p[0]) + '</span><div>' + rxiH(p[1] == null || p[1] === '' ? '—' : p[1]) + '</div></div>').join('') + '</div>';
 const rxiCard = (t, body, act) => '<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><div><b>' + rxiH(t) + '</b></div><div class="row" style="gap:8px;flex-wrap:wrap">' +
  (act || '') + '</div></div><div style="padding:14px 16px;display:grid;gap:12px">' + body + '</div></section>';
 const rxiPre = v => '<pre style="white-space:pre-wrap;word-break:break-word;max-height:360px;overflow:auto;margin:0;font-size:12px">' +
  rxiH(typeof v === 'string' ? v : JSON.stringify(v, null, 2)) + '</pre>';
 const rxiOutCard = () => (RXI.out ? rxiCard(RXI.out.t, rxiPre(RXI.out.v), B('Close', 'rxiOutClose', { sm: 1 })) : '');
 ACT.rxiOutClose = () => { RXI.out = null; render() };

 /* ---------- 1. Interview criteria (master) ---------- */
 rxScreen('/rx_interview_kriteria', {
  ti: 'Interview Criteria', su: 'Shared library of interview criteria. A criterion that was scored keeps its text: deactivate it and add a new one to change the wording.',
  add: 'Add criterion', q: 'Search criteria...', nav: 'API · Interview criteria', path: 'interview-kriteria', key: 'id', list: { per_page: 100 },
  c: 'Header#header|Subheader#subheader|Description#deskripsi|Active#aktif',
  f: 'Header*#header|Subheader#subheader|Description#deskripsi:area|Active#aktif:bool',
  row: x => ({ id: x.id, header: x.header, subheader: x.subheader || '', deskripsi: x.deskripsi || '', aktif: x.aktif ? 'Yes' : 'No' }),
  body: v => ({ header: v.header, subheader: v.subheader || null, deskripsi: v.deskripsi || null, aktif: v.aktif === 'Yes' ? true : v.aktif === 'No' ? false : undefined }),
 });
 CFG['/rx_interview_kriteria'].rowx = 'Show';
 rxAct('/rx_interview_kriteria', 'Show', row => rxApi('GET', 'interview-kriteria/' + rxiEnc(row.__api.id), null, '').then(j => {
  openModal({ k: 'info', w: 640, t: 'Interview criterion #' + rxiH(row.__api.id), b: rxiPre(j.data) });
 }).catch(e => toast(esc(e.message), 'err')));

 /* ---------- 2. Interview templates (master) ---------- */
 const RXI_TPL = '/rx_template_view';
 rxScreen('/rx_interview_templates', {
  ti: 'Interview Templates', su: 'Scoring scale, rules and the criteria with their weights. Use Manage to set the criteria, PTKs and recruiters.',
  add: 'Add template', q: 'Search templates...', nav: 'API · Interview templates', path: 'interview-template', key: 'id', list: { per_page: 100 },
  c: 'Name#nama|Default#is_default|Criteria#jumlah_kriteria|Min score#skor_min|Max score#skor_max|Lanjut#batas_lanjut|Pertimbangkan#batas_pertimbangkan|Min note chars#min_karakter_catatan',
  f: 'Name*#nama|Default#is_default:bool|Min score#skor_min:num|Max score#skor_max:num|Lanjut threshold#batas_lanjut:num|Pertimbangkan threshold#batas_pertimbangkan:num|Min note characters#min_karakter_catatan:num|Copy criteria from template id (add only)#copy_from:num',
  row: x => ({ id: x.id, nama: x.nama, is_default: x.is_default ? 'Yes' : 'No', jumlah_kriteria: x.jumlah_kriteria, skor_min: x.skor_min, skor_max: x.skor_max,
   batas_lanjut: x.batas_lanjut ?? '', batas_pertimbangkan: x.batas_pertimbangkan ?? '', min_karakter_catatan: x.min_karakter_catatan, copy_from: '' }),
  body: (v, isNew) => {
   const o = { nama: v.nama, skor_min: rxiNum(v.skor_min), skor_max: rxiNum(v.skor_max), min_karakter_catatan: rxiNum(v.min_karakter_catatan),
    batas_lanjut: v.batas_lanjut === '' ? null : rxiNum(v.batas_lanjut), batas_pertimbangkan: v.batas_pertimbangkan === '' ? null : rxiNum(v.batas_pertimbangkan),
    is_default: v.is_default === 'Yes' ? true : v.is_default === 'No' ? false : undefined };
   if (isNew && v.copy_from !== '' && v.copy_from != null) o.copy_from = rxiNum(v.copy_from);
   return o;
  },
 });
 CFG['/rx_interview_templates'].rowx = 'Manage';
 rxAct('/rx_interview_templates', 'Manage', row => { RXI.tpl = String(row.__api.id); go(RXI_TPL) });

 /* ---------- 3. Template criteria, PTKs, recruiters (custom) ---------- */
 L(RXI_TPL, { t: 'rxi-tpl', ti: 'Interview Template: Criteria and People', su: 'Criteria with their weights, the PTKs and recruiters that use the template. Save replaces the criteria, PTK and recruiter lists.', c: '', f: '' });
 LIVE.add(RXI_TPL);
 navAdd30('rec', I('API · Template criteria', RXI_TPL, 'R'));
 V['rxi-tpl'] = () => {
  const head = ph('Interview Template', 'Pick a template, then Open it.', '') + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
   rxiSelect('rxi-tpl-sel', 'Template', rxiRows(rxiGet('tpls', 'interview-template/dropdown')).map(t => [t.id, t.nama + (t.is_default ? ' (default)' : '')]), RXI.tpl) +
   B('Open', 'rxiTplOpen', { p: 1, sm: 1 }) + '</div>';
  if (!RXI.tpl) return head + rxiCard('Template', '<p class="mut">Pick a template to see its criteria, PTKs and recruiters.</p>', '');
  const d = rxiGet('tpl:' + RXI.tpl, 'interview-template/' + rxiEnc(RXI.tpl));
  const w = rxiWait(d);
  if (w) return head + rxiCard('Template', w, '');
  const t = d.data || {}, kr = rxiGet('kr', 'interview-kriteria/dropdown');
  const inTpl = {};
  (t.kriteria || []).forEach(k => { inTpl[String(k.id)] = k });
  const all = rxiRows(kr).slice();
  Object.keys(inTpl).forEach(id => { if (!all.some(x => String(x.id) === id)) all.push(inTpl[id]) });
  RXI.kIds = all.map(x => String(x.id));
  const rows = all.map(x => {
   const id = String(x.id), on = !!inTpl[id], b = on && inTpl[id].bobot != null ? inTpl[id].bobot : '';
   return rxiTr([
    '<input type="checkbox" id="rxi-k-' + id + '"' + (on ? ' checked' : '') + '>',
    rxiH(x.header) + (x.subheader ? ' <span class="mut small">· ' + rxiH(x.subheader) + '</span>' : '') + (x.aktif !== undefined && !x.aktif ? ' <span class="mut small">(inactive)</span>' : ''),
    '<input type="number" step="any" id="rxi-b-' + id + '" value="' + rxiH(b) + '" style="width:110px">' ]);
  });
  const body = (RXI.d.kr === undefined ? '<p class="mut">Loading criteria…</p>' : '') + rxiTable(['Use', 'Criterion', 'Weight'], rows) +
   rxiField('rxi-ptk', 'PTK codes (comma separated)', (t.ptk || []).map(p => p.kode).join(', ')) +
   rxiField('rxi-rec', 'Recruiter NIKs (comma separated)', (t.recruiters || []).map(r => r.nik).join(', ')) +
   rxiArea('rxi-pan', 'Scoring guide (JSON array of {skor, label, deskripsi})', JSON.stringify(t.panduan_skor || [], null, 2));
  return head + rxiCard((t.nama || 'Template') + (t.is_default ? ' · default' : ''), body,
   B('Save', 'rxiTplSave', { p: 1, sm: 1, id: RXI.tpl }) + B('Reload', 'rxiTplReload', { sm: 1 })) + rxiOutCard();
 };
 ACT.rxiTplOpen = () => { RXI.tpl = rxiV('rxi-tpl-sel'); if (!RXI.tpl) toast('Pick a template first.', 'err'); render() };
 ACT.rxiTplReload = () => { rxiDrop('tpl:' + RXI.tpl, 'kr', 'tpls'); render() };
 ACT.rxiTplSave = id => {
  let pan;
  try { pan = JSON.parse(rxiV('rxi-pan') || '[]') } catch (e) { return toast('The scoring guide is not valid JSON.', 'err') }
  if (!Array.isArray(pan)) return toast('The scoring guide must be a JSON array.', 'err');
  const kriteria = [];
  (RXI.kIds || []).forEach(k => { if (rxiC('rxi-k-' + k)) { const b = rxiV('rxi-b-' + k); kriteria.push(b === '' ? { id: +k } : { id: +k, bobot: +b }) } });
  rxiAct(rxApi('PUT', 'interview-template/' + rxiEnc(id), { kriteria, ptk: rxiList(rxiV('rxi-ptk')), recruiters: rxiList(rxiV('rxi-rec')), panduan_skor: pan }, ''),
   'Template saved.', () => rxiDrop('tpl:' + id));
 };

 /* ---------- 4. Interviews (list, add, edit) ---------- */
 rxScreen('/rx_interviews', {
  ti: 'Interviews', su: 'Scheduled sessions of a candidate. Open one to manage its interviewers, scores and status. An interview cannot be deleted: reschedule it instead.',
  add: 'Schedule interview', q: 'Search interviews...', nav: 'API · Interviews', path: 'interviews', key: 'id', list: { per_page: 100 },
  c: 'ID#id|Candidate#kode_candidate|PTK#kode_talent_request|Start#waktu_mulai|End#waktu_selesai|Status#status|Place#place',
  f: 'Candidate kode*#kode_candidate|PTK kode#kode_talent_request|Start (date and time)*#waktu_mulai|End (date and time)#waktu_selesai|Location (offline)#lokasi|Meeting link (online)#link|Note to candidate#catatan_kandidat:area|Users (NIK, comma separated)*#users|Form filler NIK (create only)#pengisi_form|Form approver NIK (create only)#penyetuju',
  row: x => {
   const users = (x.interviewers || []).filter(i => i.peran === 'user');
   return { id: x.id, kode_candidate: x.kode_candidate, kode_talent_request: x.kode_talent_request || '', waktu_mulai: x.waktu_mulai, waktu_selesai: x.waktu_selesai || '',
    lokasi: x.lokasi || '', link: x.link || '', catatan_kandidat: x.catatan_kandidat || '', status: x.status, place: x.lokasi || x.link || '',
    users: users.map(i => i.nik).join(', '), pengisi_form: (users.find(i => i.pengisi_form) || {}).nik || '', penyetuju: (users.find(i => i.penyetuju) || {}).nik || '' };
  },
  body: (v, isNew, old) => {
   const o = { waktu_mulai: v.waktu_mulai, waktu_selesai: v.waktu_selesai || null, lokasi: v.lokasi || null, link: v.link || null, catatan_kandidat: v.catatan_kandidat || null };
   if (isNew) {
    o.kode_candidate = v.kode_candidate;
    if (v.kode_talent_request) o.kode_talent_request = v.kode_talent_request;
    o.users = rxiList(v.users);
    if (v.pengisi_form) o.pengisi_form = v.pengisi_form;
    if (v.penyetuju) o.penyetuju = v.penyetuju;
   } else if (v.users !== (old && old.users)) {
    o.users = rxiList(v.users);
   }
   return o;
  },
 });
 CFG['/rx_interviews'].rowx = 'View';
 rxAct('/rx_interviews', 'View', row => { RXI.iv = String(row.__api.id); RXI.ivSel = ''; RXI.sugKey = ''; RXI.res = null; go('/rx_interview_view') });

 /* ---------- 5. One interview: header, reschedule, interviewers, scores, result (custom) ---------- */
 const RXI_IV = '/rx_interview_view';
 L(RXI_IV, { t: 'rxi-iv', ti: 'Interview', su: 'Interviewers, scores, status and the user form of one interview.', c: '', f: '' });
 LIVE.add(RXI_IV);
 V['rxi-iv'] = () => {
  const id = RXI.iv, back = B('Back to interviews', 'rxiBack', { sm: 1 });
  if (!id) return ph('Interview', 'Open an interview from the Interviews screen, or type its id.', back) +
   rxiCard('Open an interview', rxiField('rxi-iv-id', 'Interview id', '', 'number'), B('Open', 'rxiIvOpen', { p: 1, sm: 1 })) + rxiOutCard();
  const top = back + B('Reload', 'rxiIvReload', { sm: 1 });
  const d = rxiGet('iv:' + id, 'interviews/' + rxiEnc(id));
  const w = rxiWait(d);
  if (w) return ph('Interview #' + id, '', top) + rxiCard('Interview', w, '');
  const iv = d.data || {}, ints = rxiGet('ivi:' + id, 'interviews/' + rxiEnc(id) + '/interviewers'), kr = rxiGet('kr', 'interview-kriteria/dropdown');
  return ph('Interview #' + id, (iv.kode_candidate || '') + ' · ' + (iv.kode_talent_request || '') + ' · ' + (iv.status || ''), top) +
   ivHeadCard(iv) + ivReschedCard(iv) + ivIntCard(iv, ints) + ivScoreCard(iv, kr) + ivResultCard() + rxiOutCard();
 };
 const ivHeadCard = iv => {
  const open = iv.status === 'scheduled';
  const act = (open ? B('Mark done', 'rxiStatus', { p: 1, sm: 1, id: 'done' }) + B('No show', 'rxiStatus', { d: 1, sm: 1, id: 'no_show' }) : '') +
   B('Reopen user form (after a rejection)', 'rxiReopen', { sm: 1 });
  return rxiCard('Status: ' + (iv.status || '—'), rxiGrid([['Candidate', iv.kode_candidate], ['PTK', iv.kode_talent_request], ['Start', iv.waktu_mulai], ['End', iv.waktu_selesai],
   ['Place', iv.lokasi || iv.link], ['Note to candidate', iv.catatan_kandidat], ['Replaces', iv.previous ? '#' + iv.previous.id : '']]), act);
 };
 const ivReschedCard = iv => (iv.status !== 'scheduled' ? '' : rxiCard('Reschedule (creates a new session)',
  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">' + rxiField('rxi-rs-start', 'New start (Y-m-d H:i:s)', '') +
  rxiField('rxi-rs-end', 'New end (Y-m-d H:i:s, optional)', '') + rxiField('rxi-rs-lokasi', 'Location (offline), or empty', iv.lokasi || '') +
  rxiField('rxi-rs-link', 'Meeting link (online), or empty', iv.link || '') + '</div>' + rxiArea('rxi-rs-catatan', 'Note to candidate (optional)', iv.catatan_kandidat || ''),
  B('Reschedule', 'rxiReschedule', { p: 1, sm: 1 })));
 const ivIntCard = (iv, d) => {
  const id = iv.id, st = rxiWait(d), rows = rxiRows(d), users = rows.filter(r => r.peran === 'user');
  let body = st || rxiTable(['NIK', 'Role', 'Score range', 'Recommendation', 'Form', 'Submitted', ''], rows.map(r => rxiTr([
   rxiH(r.nik), rxiH(r.peran), rxiH(r.skor_min) + ' to ' + rxiH(r.skor_max), rxiH(r.rekomendasi || '—'),
   [r.pengisi_form ? 'filler' : '', r.penyetuju ? 'approver' : ''].filter(Boolean).join(', ') || '—', r.form_submitted_at ? 'Yes' : '—',
   B('Edit', 'rxiIvrEdit', { sm: 1, id: r.nik }) + B('Show', 'rxiIvrShow', { sm: 1, id: r.nik }) + (r.peran === 'user' ? B('Remove', 'rxiIvrDel', { sm: 1, d: 1, id: r.nik }) : '') ])));
  body += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-ai-nik', 'NIK of a user to invite', '') + B('Add as user', 'rxiIvrAdd', { p: 1, sm: 1 }) + '</div>';
  body += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-sg-level', 'Level above the requester (1 or more)', '2', 'number', 'min="1"') +
   B('Suggest from the PTK', 'rxiIvrSuggest', { sm: 1 }) + '</div>';
  if (RXI.sugKey) {
   const sd = rxiGet(RXI.sugKey, 'interviewer/dropdown', RXI.sugArgs);
   body += rxiWait(sd) || rxiTable(['Level', 'NIK', 'Name', 'Position', 'Suggested', ''], rxiRows(sd).map(p => rxiTr([rxiH(p.level), rxiH(p.nik), rxiH(p.nama), rxiH(p.jabatan),
    p.suggested ? 'Yes' : '', B('Use', 'rxiIvrUse', { sm: 1, id: p.nik })])));
  }
  if (users.length) body += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' +
   rxiSelect('rxi-fr-filler', 'Form filler (fills the user report)', users.map(u => [u.nik, u.nik]), (users.find(u => u.pengisi_form) || {}).nik) +
   rxiSelect('rxi-fr-approver', 'Form approver (another user)', users.map(u => [u.nik, u.nik]), (users.find(u => u.penyetuju) || {}).nik) +
   B('Save form roles', 'rxiFormRoles', { p: 1, sm: 1 }) + '</div>';
  if (RXI.ivSel) {
   const r = rows.find(x => String(x.nik) === String(RXI.ivSel)) || {};
   body += '<div style="border-top:1px solid #ddd;padding-top:12px;display:grid;gap:10px"><b>Edit ' + rxiH(RXI.ivSel) + '</b>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">' + rxiField('rxi-ie-skor', 'Max score (3 to 10)', r.skor_max, 'number', 'min="3" max="10"') +
    rxiSelect('rxi-ie-rek', 'Recommendation', [['lanjut', 'Lanjut'], ['tidak_lanjut', 'Tidak lanjut'], ['pertimbangkan', 'Pertimbangkan']], r.rekomendasi) + '</div>' +
    rxiArea('rxi-ie-cr', 'Recommendation note (needed when it differs from the rule)', r.catatan_rekomendasi) + rxiArea('rxi-ie-kp', 'Conclusion', r.kesimpulan_penilaian) +
    rxiArea('rxi-ie-ia', 'Additional information', r.informasi_tambahan) + rxiArea('rxi-ie-rm', 'Remarks', r.remarks) + rxiArea('rxi-ie-ct', 'Additional notes', r.catatan_tambahan) +
    '<div class="row" style="gap:8px">' + B('Save interviewer', 'rxiIvrSave', { p: 1, sm: 1 }) + B('Close', 'rxiIvrClose', { sm: 1 }) + '</div></div>';
  }
  return rxiCard(d && d.data ? 'Interviewers (' + rows.length + ')' : 'Interviewers', body, B('Reload', 'rxiIvReload', { sm: 1 }));
 };
 const ivScoreCard = (iv, kr) => {
  const id = iv.id, nik = RXI.ivSel;
  if (!nik) return rxiCard('Scores', '<p class="mut">Pick an interviewer (Edit) to see and score the criteria they picked.</p>', '');
  const d = rxiGet('ivs:' + id + ':' + nik, 'interviews/' + rxiEnc(id) + '/scores', { nik }), st = rxiWait(d), rows = rxiRows(d);
  const picked = rows.map(s => String(s.kode_kriteria));
  let body = st || rxiTable(['Criterion', 'Score', 'Note', ''], rows.map(s => {
   const k = s.kriteria || {};
   return rxiTr([rxiH((k.header || '') + (k.subheader ? ' · ' + k.subheader : '')),
    '<input type="number" step="1" id="rxi-sc-' + s.id + '" value="' + rxiH(s.skor) + '" style="width:90px">',
    '<input id="rxi-sn-' + s.id + '" value="' + rxiH(s.catatan) + '" style="width:100%" placeholder="Note (30+ characters once scored)">',
    B('Save', 'rxiScoreSave', { sm: 1, p: 1, id: s.id }) + B('Show', 'rxiScoreShow', { sm: 1, id: s.id }) + B('Remove', 'rxiScoreDel', { sm: 1, d: 1, id: s.id })]);
  }));
  const opts = rxiRows(kr).filter(k => picked.indexOf(String(k.id)) < 0).map(k => [k.id, k.header + (k.subheader ? ' · ' + k.subheader : '')]);
  body += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' + rxiSelect('rxi-ns-k', 'Criterion to pick', opts, '') +
   rxiField('rxi-ns-s', 'Score (optional)', '', 'number') + rxiField('rxi-ns-c', 'Note (optional)', '') + B('Pick criterion', 'rxiScoreAdd', { p: 1, sm: 1 }) + '</div>';
  return rxiCard('Scores of ' + nik, body, '');
 };
 const ivResultCard = () => rxiCard('Result', RXI.res ? rxiPre(RXI.res) : '<p class="mut">HR and user scores (percentages) and each interviewer\'s recommendation.</p>',
  B('Show result', 'rxiResult', { p: 1, sm: 1 }));
 ACT.rxiBack = () => go('/rx_interviews');
 ACT.rxiIvOpen = () => { const v = rxiV('rxi-iv-id'); if (!v) return toast('Type the interview id.', 'err'); RXI.iv = v; RXI.ivSel = ''; RXI.sugKey = ''; RXI.res = null; render() };
 ACT.rxiIvReload = () => { rxiDrop('iv:' + RXI.iv, 'ivi:' + RXI.iv, 'kr'); render() };
 ACT.rxiStatus = st => {
  const id = RXI.iv;
  rxConfirm(st === 'done' ? 'Mark the interview as done?' : 'Mark the interview as no show?', 'The session is closed. The candidate step moves on as the user side decided.', 'Confirm',
   () => rxiAct(rxApi('PUT', 'interviews/' + rxiEnc(id), { status: st }), 'Interview updated.', () => rxiDrop('iv:' + id)));
 };
 ACT.rxiReopen = () => {
  const id = RXI.iv;
  rxConfirm('Reopen the user form?', 'The form filler gets a new form link and the old one stops working. Copy the new link from the reply.', 'Reopen',
   () => rxiRead(rxApi('POST', 'interviews/' + rxiEnc(id) + '/user-form/reopen', {}, ''), j => { rxiDrop('iv:' + id, 'ivi:' + id); RXI.out = { t: 'User form reopened: copy the new link', v: j.data }; toast(j.message || 'User form reopened.') }));
 };
 ACT.rxiReschedule = () => {
  const id = RXI.iv, b = { waktu_mulai: rxiV('rxi-rs-start'), waktu_selesai: rxiV('rxi-rs-end') || null, lokasi: rxiV('rxi-rs-lokasi') || null,
   link: rxiV('rxi-rs-link') || null, catatan_kandidat: rxiV('rxi-rs-catatan') || null };
  if (!b.waktu_mulai) return toast('Type the new start (date and time).', 'err');
  rxConfirm('Reschedule this interview?', 'The current session is kept as rescheduled and a new one is created with the same interviewers, who are emailed again.', 'Reschedule',
   () => rxiAct(rxApi('POST', 'interviews/' + rxiEnc(id) + '/reschedule', b), 'Interview rescheduled.', res => {
    if (res && res.data && res.data.id) { RXI.iv = String(res.data.id); RXI.ivSel = ''; RXI.sugKey = ''; RXI.res = null }
   }));
 };
 ACT.rxiIvrEdit = nik => { RXI.ivSel = String(nik); render() };
 ACT.rxiIvrClose = () => { RXI.ivSel = ''; render() };
 ACT.rxiIvrShow = nik => rxiRead(rxApi('GET', 'interviews/' + rxiEnc(RXI.iv) + '/interviewers/' + rxiEnc(nik), null, ''), j => { RXI.out = { t: 'Interviewer ' + nik, v: j.data } });
 ACT.rxiIvrSave = () => {
  const id = RXI.iv, nik = RXI.ivSel, b = { rekomendasi: rxiV('rxi-ie-rek') || null, catatan_rekomendasi: rxiV('rxi-ie-cr') || null, kesimpulan_penilaian: rxiV('rxi-ie-kp') || null,
   informasi_tambahan: rxiV('rxi-ie-ia') || null, remarks: rxiV('rxi-ie-rm') || null, catatan_tambahan: rxiV('rxi-ie-ct') || null };
  const sk = rxiV('rxi-ie-skor');
  if (sk !== '') b.skor_max = +sk;
  rxiAct(rxApi('PUT', 'interviews/' + rxiEnc(id) + '/interviewers/' + rxiEnc(nik), b), 'Interviewer saved.', () => rxiDrop('ivi:' + id));
 };
 ACT.rxiIvrDel = nik => {
  const id = RXI.iv;
  rxConfirm('Remove this user?', 'The user and their scores are removed. A user who submitted the form or approves the report cannot be removed.', 'Remove',
   () => rxiAct(rxApi('DELETE', 'interviews/' + rxiEnc(id) + '/interviewers/' + rxiEnc(nik), null, ''), 'User removed.', () => rxiDrop('ivi:' + id, 'ivs:' + id + ':' + nik)));
 };
 ACT.rxiIvrAdd = () => {
  const nik = rxiV('rxi-ai-nik');
  if (!nik) return toast('Type the NIK of the user to invite.', 'err');
  rxiAct(rxApi('POST', 'interviews/' + rxiEnc(RXI.iv) + '/interviewers', { nik, peran: 'user' }, ''), 'User added.', () => rxiDrop('ivi:' + RXI.iv));
 };
 ACT.rxiIvrSuggest = () => {
  const iv = (RXI.d['iv:' + RXI.iv] || {}).data || {}, lvl = rxiV('rxi-sg-level') || '2';
  RXI.sugKey = 'sug:' + RXI.iv + ':' + lvl;
  RXI.sugArgs = { kode_talent_request: iv.kode_talent_request || '', level: lvl };
  render();
 };
 ACT.rxiIvrUse = nik => { const el = document.getElementById('rxi-ai-nik'); if (el) el.value = String(nik) };
 ACT.rxiFormRoles = () => {
  const id = RXI.iv;
  rxiAct(rxApi('PUT', 'interviews/' + rxiEnc(id) + '/form-roles', { pengisi_form: rxiV('rxi-fr-filler'), penyetuju: rxiV('rxi-fr-approver') }, ''), 'Form roles saved.', () => rxiDrop('ivi:' + id));
 };
 ACT.rxiScoreSave = sid => {
  const sk = rxiV('rxi-sc-' + sid), cn = rxiV('rxi-sn-' + sid);
  rxiAct(rxApi('PUT', 'interviews/' + rxiEnc(RXI.iv) + '/scores/' + rxiEnc(sid), { skor: sk === '' ? null : +sk, catatan: cn || null }, ''), 'Score saved.',
   () => rxiDrop('ivs:' + RXI.iv + ':' + RXI.ivSel, 'ivi:' + RXI.iv));
 };
 ACT.rxiScoreAdd = () => {
  const k = rxiV('rxi-ns-k');
  if (!k) return toast('Pick a criterion.', 'err');
  const sk = rxiV('rxi-ns-s'), cn = rxiV('rxi-ns-c'), b = { nik: RXI.ivSel, kode_kriteria: +k };
  if (sk !== '') b.skor = +sk;
  if (cn) b.catatan = cn;
  rxiAct(rxApi('POST', 'interviews/' + rxiEnc(RXI.iv) + '/scores', b, ''), 'Criterion picked.', () => rxiDrop('ivs:' + RXI.iv + ':' + RXI.ivSel));
 };
 ACT.rxiScoreDel = sid => {
  const id = RXI.iv, nik = RXI.ivSel;
  rxConfirm('Remove this criterion?', 'The interviewer un-picks it and the score is deleted.', 'Remove',
   () => rxiAct(rxApi('DELETE', 'interviews/' + rxiEnc(id) + '/scores/' + rxiEnc(sid), null, ''), 'Criterion removed.', () => rxiDrop('ivs:' + id + ':' + nik)));
 };
 ACT.rxiScoreShow = sid => rxiRead(rxApi('GET', 'interviews/' + rxiEnc(RXI.iv) + '/scores/' + rxiEnc(sid), null, ''), j => { RXI.out = { t: 'Score #' + sid, v: j.data } });
 ACT.rxiResult = () => rxiRead(rxApi('GET', 'interviews/' + rxiEnc(RXI.iv) + '/result', null, ''), j => { RXI.res = j.data });

 /* ---------- 6. Technical tests (custom) ---------- */
 L('/rx_technical_tests', { t: 'rxi-tt', ti: 'Technical Tests', su: 'Find a test by its id, or list a candidate\'s tests. Edit while open, cancel, assess, and download the brief and the answer.', c: '', f: '' });
 LIVE.add('/rx_technical_tests');
 navAdd30('rec', I('API · Technical tests', '/rx_technical_tests', 'R'));
 V['rxi-tt'] = () => {
  let html = ph('Technical Tests', 'A test is assigned from the candidate screen. Here you find one and act on it.', '');
  html += rxiCard('Find a test', '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-tt-cand', 'Candidate kode (lists its tests)', RXI.ttCand) +
   B('List tests', 'rxiTtList', { sm: 1 }) + rxiField('rxi-tt-id', 'Test id', RXI.tt, 'number') + B('Open test', 'rxiTtOpen', { p: 1, sm: 1 }) + '</div>', '');
  if (RXI.ttList) {
   const d = rxiGet('ttl:' + RXI.ttCand, 'candidates/' + rxiEnc(RXI.ttCand) + '/technical-tests'), st = rxiWait(d);
   html += rxiCard('Tests of ' + RXI.ttCand, st || rxiTable(['ID', 'Status', 'Deadline', 'Assessor', 'Score', ''], rxiRows(d).map(t => rxiTr([rxiH(t.id), rxiH(t.status), rxiH(t.deadline),
    rxiH(t.nik_assessor), rxiH(t.skor), B('Open', 'rxiTtOpenId', { sm: 1, id: t.id })]))), '');
  }
  if (RXI.tt) {
   const id = RXI.tt, d = rxiGet('tt:' + id, 'technical-tests/' + rxiEnc(id)), st = rxiWait(d);
   if (st) return html + rxiCard('Test #' + id, st, '') + rxiOutCard();
   const t = d.data || {}, open = t.status === 'assigned' || t.status === 'submitted';
   html += rxiCard('Test #' + id + ' · ' + (t.status || '—'), rxiGrid([['Candidate', t.kode_candidate], ['Deadline', t.deadline], ['Assessor', t.nik_assessor], ['Score', t.skor],
    ['Result note', t.catatan], ['Assessed at', t.assessed_at], ['Description', t.deskripsi]]),
    (t.brief_url ? B('Download brief', 'rxiTtFile', { sm: 1, id: 'brief' }) : '') + (t.jawaban_url ? B('Download answer', 'rxiTtFile', { sm: 1, id: 'answer' }) : '') +
    (open ? B('Cancel test', 'rxiTtCancel', { d: 1, sm: 1 }) : ''));
   if (open) {
    html += rxiCard('Edit (while open)', rxiArea('rxi-tt-desc', 'Description', t.deskripsi) + '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">' +
     rxiField('rxi-tt-dl', 'Deadline (Y-m-d H:i:s)', t.deadline) + rxiField('rxi-tt-nik', 'Assessor NIK', t.nik_assessor) + '</div>' +
     '<label style="display:grid;gap:4px"><span class="small mut">New brief (PDF or ZIP, optional, max 20 MB)</span><input type="file" id="rxi-tt-brief" accept=".pdf,.zip"></label>',
     B('Save changes', 'rxiTtSave', { p: 1, sm: 1 }));
    html += rxiCard('Assess (the assessor only)', '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-ta-skor', 'Score (0 to 100)', '', 'number', 'min="0" max="100"') +
     rxiSelect('rxi-ta-hasil', 'Result', [['passed', 'Passed'], ['failed', 'Failed']], '') + '</div>' + rxiArea('rxi-ta-cat', 'Note', ''),
     B('Submit assessment', 'rxiTtAssess', { p: 1, sm: 1 }));
   }
  }
  return html + rxiOutCard();
 };
 ACT.rxiTtList = () => { RXI.ttCand = rxiV('rxi-tt-cand'); if (!RXI.ttCand) return toast('Type a candidate kode.', 'err'); RXI.ttList = true; render() };
 ACT.rxiTtOpen = () => { const v = rxiV('rxi-tt-id'); if (!v) return toast('Type the test id.', 'err'); RXI.tt = v; rxiDrop('tt:' + v); render() };
 ACT.rxiTtOpenId = id => { RXI.tt = String(id); rxiDrop('tt:' + id); render() };
 ACT.rxiTtSave = () => {
  const id = RXI.tt, body = {}, desc = rxiV('rxi-tt-desc'), dl = rxiV('rxi-tt-dl'), nik = rxiV('rxi-tt-nik');
  if (desc) body.deskripsi = desc;
  if (dl) body.deadline = dl;
  if (nik) body.nik_assessor = nik;
  const f = document.getElementById('rxi-tt-brief'), file = f && f.files && f.files[0];
  let p;
  if (file) {
   const fd = new FormData();
   Object.keys(body).forEach(k => fd.append(k, body[k]));
   fd.append('brief', file);
   fd.append('_method', 'PATCH');
   p = rxiForm('technical-tests/' + rxiEnc(id), fd);
  } else {
   p = rxApi('PATCH', 'technical-tests/' + rxiEnc(id), body, '');
  }
  rxiAct(p, 'Technical test updated.', () => rxiDrop('tt:' + id));
 };
 ACT.rxiTtCancel = () => {
  const id = RXI.tt;
  rxConfirm('Cancel this technical test?', 'A cancelled test counts as not started. The candidate can then get a new one.', 'Cancel test',
   () => rxiAct(rxApi('POST', 'technical-tests/' + rxiEnc(id) + '/cancel', {}, ''), 'Technical test cancelled.', () => rxiDrop('tt:' + id)));
 };
 ACT.rxiTtAssess = () => {
  const id = RXI.tt, body = { hasil: rxiV('rxi-ta-hasil') }, sk = rxiV('rxi-ta-skor'), cn = rxiV('rxi-ta-cat');
  if (!body.hasil) return toast('Pick passed or failed.', 'err');
  if (sk !== '') body.skor = +sk;
  if (cn) body.catatan = cn;
  rxConfirm('Submit the assessment?', 'Only the named assessor can do this. A failed test fails the candidate.', 'Submit',
   () => rxiAct(rxApi('POST', 'technical-tests/' + rxiEnc(id) + '/assess', body, ''), 'Assessment saved.', () => rxiDrop('tt:' + id)));
 };
 ACT.rxiTtFile = which => {
  const id = RXI.tt, t = (RXI.d['tt:' + id] || {}).data || {}, url = String(which === 'brief' ? t.brief_url : t.jawaban_url || '');
  const ext = /\.(\w+)$/.exec(url), name = 'technical-test-' + id + '-' + which + '.' + (ext ? ext[1] : 'bin');
  rxiFile('technical-tests/' + rxiEnc(id) + '/' + which, name).catch(e => toast(esc(e.message), 'err'));
 };

 /* ---------- 7. Psikotes: batches, participants, accounts, invitations, scores (custom) ---------- */
 L('/rx_psikotes', { t: 'rxi-psk', ti: 'Psikotes', su: 'Psikotes batches and their participants, accounts, invitations and scores.', c: '', f: '' });
 LIVE.add('/rx_psikotes');
 navAdd30('rec', I('API · Psikotes', '/rx_psikotes', 'R'));
 V['rxi-psk'] = () => {
  const pg = RXI.pg, q = RXI.pq;
  const d = rxiGet('pb:' + q + ':' + pg, 'psikotes/batches', { text: q, limit: 20, page: pg }), st = rxiWait(d);
  const batches = d && Array.isArray(d.data) ? d.data : [];
  let html = ph('Psikotes', 'Psikotes batches are the test sessions. Candidate psikotes are on the candidate screens.', '');
  html += rxiCard('Batches', rxiField('rxi-pb-q', 'Search by name', q) + (st || rxiTable(['ID', 'Name', 'Start', 'End', 'Tests', ''], batches.map(b => rxiTr([
   rxiH(b.id), rxiH(b.nama), rxiH(b.tanggal_awal), rxiH(b.tanggal_akhir || '—'), rxiH(RXI_TESTS.filter(t => b[t[0]] == 1).map(t => t[1]).join(', ')),
   B('Participants', 'rxiPskPart', { sm: 1, id: b.id }) + B('Edit', 'rxiPskEdit', { sm: 1, id: b.id })])))) +
   '<div class="row" style="gap:8px;justify-content:flex-end">' + B('Prev', 'rxiPskPage', { sm: 1, id: -1, dis: pg <= 1 }) + '<span class="small mut">Page ' + pg +
   (d && d.total_page ? ' of ' + d.total_page : '') + '</span>' + B('Next', 'rxiPskPage', { sm: 1, id: 1, dis: !!(d && d.total_page && pg >= d.total_page) }) + '</div>',
   B('Search', 'rxiPskSearch', { p: 1, sm: 1 }) + B('New batch', 'rxiPskNew', { sm: 1 }));
  if (RXI.pbForm) {
   const nb = RXI.pbForm === 'new' ? {} : (batches.find(x => String(x.id) === String(RXI.pbForm)) || {});
   html += rxiCard(RXI.pbForm === 'new' ? 'New batch' : 'Edit batch #' + RXI.pbForm,
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">' + rxiField('rxi-pb-nama', 'Name', nb.nama) + rxiField('rxi-pb-awal', 'Start date', nb.tanggal_awal, 'date') +
    rxiField('rxi-pb-akhir', 'End date (optional)', nb.tanggal_akhir, 'date') + '</div>' + rxiField('rxi-pb-desc', 'Description', nb.deskripsi) +
    '<div class="row" style="gap:14px;flex-wrap:wrap">' + RXI_TESTS.map(t => '<label class="small"><input type="checkbox" id="rxi-pt-' + t[0] + '"' + (nb[t[0]] == 1 ? ' checked' : '') + '> ' + rxiH(t[1]) + '</label>').join('') + '</div>' +
    rxiArea('rxi-pb-mail', RXI.pbForm === 'new' ? 'Participant emails (comma separated)' : 'Add participant emails (comma separated, accounts that exist are skipped)', ''),
    B('Save batch', 'rxiPskSave', { p: 1, sm: 1 }) + B('Close', 'rxiPskClose', { sm: 1 }));
  }
  if (RXI.pbPart) {
   const pd = rxiGet('pbp:' + RXI.pbPart, 'psikotes/batches/' + rxiEnc(RXI.pbPart)), pst = rxiWait(pd);
   const peserta = (pd && pd.data && pd.data.peserta) || [];
   html += rxiCard('Participants of batch #' + RXI.pbPart, pst || rxiTable(['Email', 'CFIT', 'PAPI', 'Kraeplin', 'IST-RA', 'IST-ZR', 'Status'], peserta.map(p => rxiTr([rxiH(p.email),
    rxiMark(p.cfit), rxiMark(p.papi), rxiMark(p.kraeplin), rxiMark(p.ist_ra), rxiMark(p.ist_zr), rxiH(p.status)]))), B('Close', 'rxiPskPartClose', { sm: 1 }));
  }
  html += rxiCard('Register a psikotes account', '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-rg-mail', 'Email', '', 'email') +
   rxiField('rxi-rg-name', 'Full name', '') + '</div>' + (RXI.pskMsg ? '<p class="small">' + rxiH(RXI.pskMsg) + '</p>' : ''), B('Register', 'rxiPskReg', { p: 1, sm: 1 }));
  html += rxiCard('Accounts, invitations and scores',
   '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-ac-mail', 'Email (one, for the actions below)', '', 'email') +
   rxiSelect('rxi-ac-test', 'Score by test', [['PAPI', 'PAPI'], ['CFIT', 'CFIT'], ['KPL', 'KPL'], ['IST', 'IST'], ['REPORT', 'REPORT']], 'REPORT') + '</div>' +
   rxiArea('rxi-ac-invmail', 'Invitation emails (comma separated)', ''),
   B('Reset login', 'rxiPskReset', { d: 1, sm: 1 }) + B('Send invitations', 'rxiPskInvite', { p: 1, sm: 1 }) + B('Test scores', 'rxiPskScores', { sm: 1 }) +
   B('KPL scores', 'rxiPskKpl', { sm: 1 }) + B('Score by test', 'rxiPskOne', { sm: 1 }) + B('Photos', 'rxiPskPhotos', { sm: 1 }));
  if (RXI.photos) {
   const shots = Object.keys(RXI.photos).map(code => {
    const p = RXI.photos[code] || {}, imgs = p.image_base64 || [];
    return '<div><b>' + rxiH(code) + '</b> <span class="mut small">' + imgs.length + ' photo(s)' + (p.time ? ', first ' + rxiH(p.time) : '') + '</span><div class="row" style="gap:6px;flex-wrap:wrap">' +
     imgs.slice(0, 8).map(b64 => (b64 ? '<img alt="" style="width:96px;height:96px;object-fit:cover;border-radius:6px" src="data:image/jpeg;base64,' + String(b64).replace(/[^A-Za-z0-9+/=]/g, '') + '">' : '')).join('') + '</div></div>';
   }).join('');
   html += rxiCard('Photos of ' + RXI.photoOf, shots || '<p class="mut">No photos.</p>', B('Close', 'rxiPskPhotosClose', { sm: 1 }));
  }
  return html + rxiOutCard();
 };
 ACT.rxiPskSearch = () => { RXI.pq = rxiV('rxi-pb-q'); RXI.pg = 1; render() };
 ACT.rxiPskPage = n => { RXI.pg = Math.max(1, RXI.pg + Number(n)); render() };
 ACT.rxiPskNew = () => { RXI.pbForm = 'new'; render() };
 ACT.rxiPskEdit = id => { RXI.pbForm = String(id); render() };
 ACT.rxiPskClose = () => { RXI.pbForm = ''; render() };
 ACT.rxiPskPart = id => { RXI.pbPart = String(id); render() };
 ACT.rxiPskPartClose = () => { RXI.pbPart = ''; render() };
 ACT.rxiPskSave = () => {
  const nama = rxiV('rxi-pb-nama');
  if (!nama) return toast('Type the batch name.', 'err');
  const flags = {};
  RXI_TESTS.forEach(t => { flags[t[0]] = rxiC('rxi-pt-' + t[0]) });
  const body = Object.assign({ nama, deskripsi: rxiV('rxi-pb-desc') || null, tanggal_awal: rxiV('rxi-pb-awal'), tanggal_akhir: rxiV('rxi-pb-akhir') || null }, flags);
  const mails = rxiList(rxiV('rxi-pb-mail'));
  let p;
  if (RXI.pbForm === 'new') { body.email = mails; p = rxApi('POST', 'psikotes/batches', body, '') }
  else { if (mails.length) body.email = mails; p = rxApi('PATCH', 'psikotes/batches/' + rxiEnc(RXI.pbForm), body, '') }
  rxiAct(p, 'Batch saved.', () => { RXI.pbForm = ''; rxiDropPrefix('pb:'); rxiDropPrefix('pbp:') });
 };
 ACT.rxiPskReg = () => {
  const email = rxiV('rxi-rg-mail'), nama = rxiV('rxi-rg-name');
  if (!email || !nama) return toast('Type the email and the full name.', 'err');
  rxiAct(rxApi('POST', 'psikotes/candidates', { email, nama_lengkap: nama }, ''), 'Account registered.', res => { RXI.pskMsg = (res && res.message) || '' });
 };
 ACT.rxiPskReset = () => {
  const email = rxiV('rxi-ac-mail');
  if (!email) return toast('Type the email first.', 'err');
  rxConfirm('Reset the psikotes login?', 'The candidate gets 3 new login chances and a new login.', 'Reset',
   () => rxiAct(rxApi('POST', 'psikotes/candidates/' + rxiEnc(email) + '/reset-login', {}, ''), 'Login reset.'));
 };
 ACT.rxiPskInvite = () => {
  const mails = rxiList(rxiV('rxi-ac-invmail'));
  if (!mails.length) return toast('Type at least one email.', 'err');
  rxConfirm('Send the psikotes invitations?', mails.length + ' invitation email(s) will be sent.', 'Send',
   () => rxiAct(rxApi('POST', 'psikotes/invitations', { email: mails }, ''), 'Invitations are being sent.'));
 };
 ACT.rxiPskScores = () => {
  const mails = rxiList(rxiV('rxi-ac-mail'));
  if (!mails.length) return toast('Type the email first.', 'err');
  rxiRead(rxApi('POST', 'psikotes/scores/search', { email: mails }, ''), j => { RXI.out = { t: 'Test scores', v: j.data } });
 };
 ACT.rxiPskKpl = () => {
  const mails = rxiList(rxiV('rxi-ac-mail'));
  if (!mails.length) return toast('Type the email first.', 'err');
  rxiRead(rxApi('POST', 'psikotes/scores/kpl/search', { email: mails }, ''), j => { RXI.out = { t: 'KPL scores', v: j.data } });
 };
 ACT.rxiPskOne = () => {
  const mail = rxiV('rxi-ac-mail'), test = rxiV('rxi-ac-test');
  if (!mail || !test) return toast('Type the email and pick a test.', 'err');
  rxiRead(rxApi('GET', 'psikotes/candidates/' + rxiEnc(mail) + '/scores/' + rxiEnc(test), null, ''), j => { RXI.out = { t: 'Score ' + test + ' of ' + mail, v: j.data } });
 };
 ACT.rxiPskPhotos = () => {
  const mail = rxiV('rxi-ac-mail');
  if (!mail) return toast('Type the email first.', 'err');
  rxiRead(rxApi('GET', 'psikotes/candidates/' + rxiEnc(mail) + '/images', null, ''), j => { RXI.photos = j.data || {}; RXI.photoOf = mail });
 };
 ACT.rxiPskPhotosClose = () => { RXI.photos = null; render() };

 /* ---------- 8. Shortlist: waiting for approval, sent to users (custom) ---------- */
 L('/rx_shortlist', { t: 'rxi-sl', ti: 'Shortlist', su: 'CVs the screening recruiters confirmed, waiting for the manager. Send 1 to 3 candidates of one PTK to up to 10 users at once, or send a candidate back to the recruiter with a reason.', c: '', f: '' });
 LIVE.add('/rx_shortlist');
 navAdd30('rec', I('API · Shortlist', '/rx_shortlist', 'R'));
 V['rxi-sl'] = () => {
  const tabs = B('Waiting for approval', 'rxiSlTab', { sm: 1, id: 'wait', p: RXI.slTab === 'wait' }) + B('Sent to users', 'rxiSlTab', { sm: 1, id: 'history', p: RXI.slTab === 'history' });
  let html = ph('Shortlist', '', tabs) + '<div class="row" style="gap:8px;margin-bottom:12px">' + rxiField('rxi-sl-q', 'Search', RXI.slq) + B('Search', 'rxiSlSearch', { sm: 1 }) + '</div>';
  if (RXI.slTab === 'history') {
   const d = rxiGet('slh:' + RXI.slq, 'shortlist/history', { search: RXI.slq }), st = rxiWait(d);
   if (st) return html + rxiCard('Sent to users', st, '') + rxiOutCard();
   const groups = (d && d.data) || [];
   if (!groups.length) html += rxiCard('Sent to users', '<p class="mut">Nothing sent to users yet.</p>', '');
   groups.forEach(g => {
    html += rxiCard((g.posisi || g.kode || '') + ' · ' + (g.kode || ''), rxiTable(['Candidate', 'Status', 'Sent at', 'Sent by', 'Decided by', 'Reason', ''], (g.candidates || []).map(c => rxiTr([
     rxiH(c.nama), rxiH(c.status), rxiH(c.sent_at), rxiH(c.sent_by_nama), rxiH(c.diputuskan_by_nama), rxiH(c.alasan), B('CV', 'rxiSlCv', { sm: 1, id: c.review_id })]))), '');
   });
   return html + rxiOutCard();
  }
  const d = rxiGet('sl:' + RXI.slq, 'shortlist', { search: RXI.slq }), st = rxiWait(d);
  if (st) return html + rxiCard('Waiting for approval', st, '') + rxiOutCard();
  const groups = (d && d.data) || [];
  RXI.slGroups = groups;
  if (!groups.length) html += rxiCard('Waiting for approval', '<p class="mut">No candidate is waiting in the Shortlist.</p>', '');
  groups.forEach((g, gi) => {
   const users = g.users || [], cands = g.candidates || [];
   const suggested = users.map(u => u.nik + (u.nama ? ' ' + u.nama : '') + ' (' + u.peran + ')').join(', ') || '—';
   const body = '<p class="small mut">Suggested users: ' + rxiH(suggested) + '</p>' +
    rxiTable(['Pick', 'Candidate', 'Profile form', 'CV', 'Send back (reason)', ''], cands.map(c => rxiTr([
     '<input type="checkbox" id="rxi-sl-' + c.review_id + '">',
     rxiH(c.nama) + ' <span class="mut small">' + rxiH(c.kode_candidate) + '</span>',
     c.has_profile_form ? 'Yes' : 'HR entry',
     B('CV', 'rxiSlCv', { sm: 1, id: c.review_id }),
     '<input id="rxi-sb-' + c.review_id + '" style="width:100%" placeholder="At least 5 characters">',
     B('Profile form', 'rxiSlProfile', { sm: 1, id: c.review_id }) + B('Send back', 'rxiSlBack', { sm: 1, d: 1, id: c.review_id })]))) +
    '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' + rxiField('rxi-su-' + gi, 'Users to send to (NIK, comma separated)', '') +
    B('Use suggested', 'rxiSlSug', { sm: 1, id: gi }) + rxiField('rxi-sc-' + gi, 'Note to users (optional)', '') + B('Send selected', 'rxiSlApprove', { p: 1, sm: 1, id: gi }) + '</div>';
   html += rxiCard((g.posisi || g.kode || '') + ' · ' + (g.department || '') + ' · ' + (g.lokasi || ''), body, '');
  });
  return html + rxiOutCard();
 };
 ACT.rxiSlTab = t => { RXI.slTab = t; render() };
 ACT.rxiSlSearch = () => { RXI.slq = rxiV('rxi-sl-q'); render() };
 ACT.rxiSlSug = gi => {
  const g = (RXI.slGroups || [])[gi] || {}, el = document.getElementById('rxi-su-' + gi);
  if (el) el.value = (g.users || []).map(u => u.nik).join(', ');
 };
 ACT.rxiSlApprove = gi => {
  const g = (RXI.slGroups || [])[gi] || {};
  const ids = (g.candidates || []).map(c => c.review_id).filter(rid => rxiC('rxi-sl-' + rid));
  const users = rxiList(rxiV('rxi-su-' + gi)), note = rxiV('rxi-sc-' + gi);
  if (!ids.length || ids.length > 3) return toast('Pick 1 to 3 candidates of this PTK.', 'err');
  if (!users.length || users.length > 10) return toast('Pick 1 to 10 users.', 'err');
  rxConfirm('Send to users?', ids.length + ' CV(s) go to ' + users.length + ' user(s), one email each with every CV. The first user to decide in MSS decides.', 'Send',
   () => rxiAct(rxApi('POST', 'shortlist/approve', { review_ids: ids, users, catatan: note || undefined }, ''), 'CVs sent to the users.', () => rxiDrop('sl:' + RXI.slq)));
 };
 ACT.rxiSlBack = rid => {
  const alasan = rxiV('rxi-sb-' + rid);
  if (alasan.length < 5) return toast('Type the reason (at least 5 characters).', 'err');
  rxConfirm('Send back to the recruiter?', 'The candidate returns to the recruiter at screening with this reason.', 'Send back',
   () => rxiAct(rxApi('POST', 'shortlist/' + rxiEnc(rid) + '/send-back', { alasan }, ''), 'Candidate sent back.', () => rxiDrop('sl:' + RXI.slq)));
 };
 ACT.rxiSlCv = rid => { rxiFile('shortlist/' + rxiEnc(rid) + '/cv', 'cv-' + rid + '.pdf').catch(e => toast(esc(e.message), 'err')) };
 ACT.rxiSlProfile = rid => rxiRead(rxApi('GET', 'shortlist/' + rxiEnc(rid) + '/profile-form', null, ''), j => { RXI.out = { t: 'Profile form of review #' + rid, v: j.data } });
}
