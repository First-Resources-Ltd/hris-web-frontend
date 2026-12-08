/* ===== Recruitment API screens: offers, onboarding, C&B approval, document administration, contract letters, MCU (api-74).
 * Endpoints: REC api/offering-proposals, api/offerings, api/onboardings, api/cnb-approvals, api/surat-perusahaan,
 * api/contract-letters, api/document-administrations, api/mcus, api/mcu-template, api/lab (backend routes/web-hris/recruitment.php).
 * Plain masters (Labs, Company Letter Details) are rxScreen lists. The workflow screens are custom pages (L(..., {t: 'rxo_*'}))
 * with a state object per page (RXO.st), an action table per page (RXO.acts) and one click handler (ACT.rxo, key "page|action|id").
 * Forms open in the confirm dialog (rxoForm). Multipart uploads and file downloads use rxoFetch (rxApi sends JSON only).
 * Everything is inside `if (API_ON)`. ===== */
if (API_ON) {
 const RXO = { st: {}, acts: {}, reasons: {}, labs: null };

 /* ---------- page state and loading ---------- */
 const rxoSt = (key, q0) => RXO.st[key] || (RXO.st[key] = { loaded: false, loading: false, err: '', fn: null, q: q0 || {}, id: '', data: null, rows: [], meta: null, jumlah: null, summary: null });
 /* load the page data once (fn fills the state), then redraw; an error is shown on the page, not thrown */
 const rxoLoad = key => {
  const s = rxoSt(key);
  if (s.loaded || s.loading || !s.fn) return;
  s.loading = true;
  Promise.resolve().then(() => s.fn(s)).then(() => { s.err = '' }, e => { s.err = e.message })
   .then(() => { s.loaded = true; s.loading = false; render() });
 };
 const rxoReload = key => { rxoSt(key).loaded = false; rxoLoad(key) };
 const rxoDef = (key, fn, q0) => { rxoSt(key, q0).fn = fn };
 /* a custom page: list it in the menu and register its renderer */
 const rxoPage = (route, t, ti, nav, fn) => { L(route, { t, ti, c: '', f: '' }); LIVE.add(route); navAdd30('rec', I('API · ' + nav, route, 'R')); V[t] = fn };
 /* async handlers: an error becomes a toast */
 const rxoSafe = fn => (...a) => Promise.resolve().then(() => fn(...a)).catch(e => toast(esc(e.message), 'err'));

 /* ---------- helpers ---------- */
 const rxoIn = id => { const el = document.getElementById(id); return el ? String(el.value).trim() : '' };
 const rxoQs = o => { const r = {}; Object.keys(o).forEach(k => { const v = o[k]; if (v !== '' && v != null) r[k] = v }); return r };
 const rxoPick = (v, keys) => { const b = {}; keys.forEach(k => { if (v[k] !== '' && v[k] != null) b[k] = v[k] }); return b };
 const rxoTxt = x => (x && typeof x === 'object') ? (x.nama || x.kode || JSON.stringify(x)) : (x == null ? '' : x);
 const yn = v => (v === true || v === 1 || v === '1' || v === 'true') ? 'Yes' : 'No';
 const rxoBar = html => '<section class="card" style="padding:12px 16px;margin-bottom:14px"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:center">' + html + '</div></section>';
 const rxoMsg = t => '<p class="mut" style="margin:12px 0">' + esc(t) + '</p>';
 const rxoErr = t => '<div class="err" role="alert" style="margin:10px 0">' + esc(t) + '</div>';
 const rxoTable = (heads, body, cols) => '<section class="card" style="overflow:hidden;margin-bottom:14px"><div class="tw"><table><thead><tr>' +
  heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + (body || '<tr><td colspan="' + (cols || heads.length) + '" class="mut">No data.</td></tr>') + '</tbody></table></div></section>';
 const rxoKV = o => '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px 16px">' +
  Object.keys(o).filter(k => o[k] === null || typeof o[k] !== 'object').map(k => '<div><div class="small mut">' + esc(k) + '</div><div>' + esc(o[k] == null || o[k] === '' ? '—' : o[k]) + '</div></div>').join('') + '</div>';
 /* a row/page button: key is "page|action|id" and goes to RXO.acts[page][action](id) */
 const rxoB = (label, page, act, id, o) => B(label, 'rxo', Object.assign({ sm: 1, id: page + '|' + act + '|' + (id == null ? '' : id) }, o || {}));
 const rxoPager = (key, meta) => {
  if (!meta) return '';
  return '<div class="row" style="justify-content:space-between;margin:-6px 0 14px;flex-wrap:wrap;gap:8px"><span class="mut small">Page ' + esc(meta.current_page) + ' of ' + esc(meta.last_page) + ' · ' + esc(meta.total) + ' data</span><span class="row" style="gap:6px">' +
   rxoB('‹ Prev', key, 'page', -1, { dis: meta.current_page <= 1 }) + rxoB('Next ›', key, 'page', 1, { dis: meta.current_page >= meta.last_page }) + '</span></div>';
 };
 const rxoFieldHtml = f => {
  const id = 'rxof_' + f.id, cur = f.v == null ? '' : f.v;
  let inp;
  if (f.t === 'sel') inp = '<select id="' + id + '">' + f.opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  else if (f.t === 'area') inp = '<textarea id="' + id + '" rows="3">' + esc(cur) + '</textarea>';
  else if (f.t === 'file') inp = '<input id="' + id + '" type="file" accept="' + esc(f.accept || '') + '">';
  else inp = '<input id="' + id + '" type="' + (f.t === 'num' ? 'number' : 'text') + '" value="' + esc(cur) + '"' + (f.t === 'num' ? ' step="any"' : '') + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '>';
  return '<label style="display:grid;gap:4px"><span class="small mut">' + esc(f.l) + (f.req ? ' *' : '') + '</span>' + inp + '</label>';
 };
 /* the confirm dialog with fields. build(values) checks the input and returns the call to run after the dialog closes
  * (a throw from build keeps the dialog open and shows the message). */
 const rxoForm = (title, fields, ok, danger, build, note) => {
  const html = (note ? '<p class="small mut" style="margin:0 0 12px">' + esc(note) + '</p>' : '') + '<div style="display:grid;gap:10px">' + fields.map(rxoFieldHtml).join('') + '</div>';
  openModal({ k: 'confirm', t: esc(title), b: html, ok, act: 'rxoGo', d: !!danger, w: 560 });
  RXO.go = () => {
   const v = {};
   fields.forEach(f => { const el = document.getElementById('rxof_' + f.id); v[f.id] = !el ? '' : f.t === 'file' ? ((el.files && el.files[0]) || null) : String(el.value).trim() });
   const miss = fields.filter(f => f.req && (v[f.id] === '' || v[f.id] == null)).map(f => f.l);
   if (miss.length) { toast('Required: ' + miss.join(', '), 'err'); return }
   let run;
   try { run = build ? build(v) : null } catch (e) { toast(esc(e.message), 'err'); return }
   S.modal = null; render();
   if (run) run();
  };
 };
 ACT.rxoGo = () => RXO.go && RXO.go();
 /* every button of the custom pages: data-id is "page|action|id" */
 ACT.rxo = key => {
  const p = String(key).split('|'), f = RXO.acts[p[0]] && RXO.acts[p[0]][p[1]];
  if (f) f(p[2] == null ? '' : p[2]);
 };
 /* a confirm dialog that makes one server call, then reloads the page key */
 const rxoAsk = (key, title, fields, ok, danger, call, msg, note) => rxoForm(title, fields, ok, danger, v => () => rxoDo(call(v), () => rxoReload(key), msg), note);
 /* a server call from a dialog or row: the toast shows the server message, then the reload runs */
 const rxoDo = (p, again, msg) => rxRun(Promise.resolve(p).then(j => { if (again) again(); return j }), [], msg);
 /* a read-only answer in a dialog */
 const rxoInfo = (title, obj) => openModal({ k: 'info', t: esc(title), b: '<pre style="white-space:pre-wrap;word-break:break-word;max-height:60vh;overflow:auto;font-size:12px;margin:0">' + esc(typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2)) + '</pre>', w: 680 });
 const rxoView = (title, p) => Promise.resolve(p).then(j => rxoInfo(title, j && j.data !== undefined ? j.data : j), e => toast(esc(e.message), 'err'));

 /* multipart upload or file download. Same error rules as rxApi; a non-JSON answer comes back as {blob}. */
 const rxoFetch = async (method, path, body, form) => {
  const h = { Accept: 'application/json, application/pdf' }, t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  const opt = { method, headers: h };
  if (form) opt.body = body;
  else if (method !== 'GET') { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body || {}) }
  let url = apiBase() + '/' + String(path).replace(/^\//, '');
  if (method === 'GET' && body) { const q = new URLSearchParams(body).toString(); if (q) url += '?' + q }
  const res = await fetch(url, opt);
  const ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
  if (res.ok && !ct.includes('json')) return { blob: await res.blob() };
  const txt = await res.text();
  let j; try { j = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status + ' on ' + method + ' ' + path) }
  if (res.status === 401 || j.expired_token) { apiExpired(); throw new Error(j.message || 'Session expired, please sign in again.') }
  if (j.success === false || !res.ok) throw new Error(typeof j.message === 'string' ? j.message : ('Server error ' + res.status));
  return j;
 };
 const rxoSave = (blob, name) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000) };
 const rxoOpen = blob => { const u = URL.createObjectURL(blob); if (!window.open(u, '_blank')) rxoSave(blob, 'document.pdf'); setTimeout(() => URL.revokeObjectURL(u), 60000) };
 /* a file answer is saved (or opened in a tab); a JSON answer is shown in a dialog */
 const rxoFile = async (method, path, body, form, name, inline) => {
  const r = await rxoFetch(method, path, body, form);
  if (r.blob) { if (inline) rxoOpen(r.blob); else rxoSave(r.blob, name); return }
  rxoInfo(name, r.data !== undefined ? r.data : r);
 };
 const rxoRunFile = (method, path, body, form, name, inline) => rxoFile(method, path, body, form, name, inline).catch(e => toast(esc(e.message), 'err'));

 /* reason lists (mst_alasan) for the reason fields; cached per kategori */
 const rxoReasonOpts = async kat => {
  if (!RXO.reasons[kat]) { const j = await rxApi('GET', 'alasan/dropdown', { kategori: kat }); RXO.reasons[kat] = rxArr(j.data) }
  return [['', 'Choose a reason']].concat(RXO.reasons[kat].map(r => [r.kode, r.nama + (r.wajib_catatan ? ' (notes required)' : '')]));
 };
 const rxoReasonFields = opts => [
  { id: 'kode_alasan', l: 'Reason', t: 'sel', opts, req: true },
  { id: 'catatan', l: 'Notes (required for a reason that needs notes)', t: 'area' },
 ];
 const rxArr = d => (Array.isArray(d) ? d : []);
 const rxoLabOpts = async blank => {
  if (!RXO.labs) { const j = await rxApi('GET', 'lab/dropdown'); RXO.labs = rxArr(j.data) }
  return (blank ? [['', 'Keep the current lab']] : []).concat(RXO.labs.map(l => [l.kode, l.nama + (l.alamat ? ' · ' + l.alamat : '')]));
 };

 /* ================= Offerings (offerings, offering-proposals) ================= */
 const offS = rxoSt('off');
 rxoDef('off', async s => { s.data = s.id ? (await rxApi('GET', 'offerings/' + encodeURIComponent(s.id))).data : null });
 const offFind = id => (((rxoSt('off').data || {}).proposals) || []).find(p => String(p.id) === String(id));
 const offRefresh = () => rxoReload('off');
 const offPropFields = p => {
  p = p || {};
  const al = Array.isArray(p.allowances) ? JSON.stringify(p.allowances.map(a => ({ jenis: a.jenis, nama: a.nama, jumlah: Number(a.jumlah) }))) : '';
  return [
   { id: 'kode_posisi', l: 'Kode posisi', v: p.kode_posisi },
   { id: 'kode_tingkat_jabatan', l: 'Kode tingkat jabatan', v: p.kode_tingkat_jabatan },
   { id: 'kode_tipe_karyawan', l: 'Kode tipe karyawan', v: p.kode_tipe_karyawan },
   { id: 'durasi_kontrak_bulan', l: 'Durasi kontrak (bulan)', t: 'num', v: p.durasi_kontrak_bulan },
   { id: 'kode_lokasi', l: 'Kode lokasi', v: p.kode_lokasi },
   { id: 'nik_atasan', l: 'NIK atasan', v: p.nik_atasan },
   { id: 'tanggal_bergabung', l: 'Tanggal bergabung (YYYY-MM-DD)', v: p.tanggal_bergabung, ph: '2027-01-15' },
   { id: 'gaji_pokok', l: 'Gaji pokok', t: 'num', v: p.gaji_pokok },
   { id: 'tunjangan_prestasi', l: 'Tunjangan prestasi', t: 'num', v: p.tunjangan_prestasi },
   { id: 'tunjangan_transport', l: 'Tunjangan transport', t: 'num', v: p.tunjangan_transport },
   { id: 'medical_rawat_jalan', l: 'Medical rawat jalan', t: 'num', v: p.medical_rawat_jalan },
   { id: 'medical_rawat_inap', l: 'Medical rawat inap', t: 'num', v: p.medical_rawat_inap },
   { id: 'catatan', l: 'Catatan', t: 'area', v: p.catatan },
   { id: 'allowances', l: 'Allowances (JSON array: [{"jenis":"negosiasi" or "mapping","nama":"...","jumlah":0}])', t: 'area', v: al },
  ];
 };
 /* only the filled fields are sent (the server keeps the rest; a new version copies the latest one) */
 const offPropBody = v => {
  const b = {};
  ['kode_posisi', 'kode_tingkat_jabatan', 'kode_tipe_karyawan', 'kode_lokasi', 'nik_atasan', 'tanggal_bergabung', 'catatan'].forEach(k => { if (v[k]) b[k] = v[k] });
  ['durasi_kontrak_bulan', 'gaji_pokok', 'tunjangan_prestasi', 'tunjangan_transport', 'medical_rawat_jalan', 'medical_rawat_inap'].forEach(k => { if (v[k] !== '') b[k] = Number(v[k]) });
  if (v.allowances) {
   let a; try { a = JSON.parse(v.allowances) } catch (e) { throw new Error('Allowances must be valid JSON.') }
   if (!Array.isArray(a)) throw new Error('Allowances must be a JSON array.');
   b.allowances = a;
  }
  return b;
 };
 const offPropForm = (title, pre, ok, method, path, note) => rxoForm(title, offPropFields(pre), ok, false, v => { const b = offPropBody(v); return () => rxoDo(rxApi(method, path(), b), offRefresh, ok + ' done.') }, note);
 /* the reason answer of revise, reject, negotiate, decline (offering reasons) */
 const offReasonForm = rxoSafe(async (title, ok, path, extra, note, danger, msg) => {
  const opts = await rxoReasonOpts('offering');
  rxoForm(title, rxoReasonFields(opts), ok, danger, v => {
   const b = Object.assign(rxoPick(v, ['kode_alasan', 'catatan']), extra || {});
   return () => rxoDo(rxApi('POST', path, b), offRefresh, msg);
  }, note);
 });
 const offNeedOpen = o => o && o.status === 'open';

 RXO.acts.off = {
  load: () => { offS.id = rxoIn('rxo-off-id'); rxoReload('off') },
  sig: rxoSafe(() => rxoView('My signature', rxApi('GET', 'offering-proposals/tanda-tangan'))),
  sugg: rxoSafe(id => rxoView('Proposal suggestion', rxApi('GET', 'offerings/' + id + '/proposal-suggestion'))),
  cancel: rxoSafe(id => rxoAsk('off', 'Cancel this offering?', [], 'Cancel offering', true,
   () => rxApi('POST', 'offerings/' + id + '/cancel'), 'Offering cancelled.',
   'Only while the offering is open. A candidate in process with an approved or offered version cannot be cancelled; record the answer instead.')),
  add: rxoSafe(id => offPropForm('Add a version', {}, 'Add version', 'POST', () => 'offerings/' + id + '/proposals',
   'Empty fields are copied from the latest version (or the suggestion for version 1). The company is the candidate\'s.')),
  view: rxoSafe(pid => rxoView('Version ' + pid, Promise.resolve({ data: offFind(pid) }))),
  edit: rxoSafe(pid => offPropForm('Edit draft', offFind(pid), 'Save draft', 'PATCH', () => 'offering-proposals/' + pid,
   'Only the filled fields are sent. The allowance list replaces the old one when it is changed.')),
  del: rxoSafe(pid => rxoAsk('off', 'Delete this draft?', [], 'Delete', true, () => rxApi('DELETE', 'offering-proposals/' + pid), 'Draft deleted.',
   'Only a draft made by mistake.')),
  submit: rxoSafe(pid => rxoAsk('off', 'Send this version to VP HR?', [], 'Send to VP HR', false, () => rxApi('POST', 'offering-proposals/' + pid + '/submit'), 'Sent to VP HR.',
   'The C&B proposal of the candidate is attached. Missing fields are listed by the server.')),
  approve: rxoSafe(pid => rxoAsk('off', 'Approve this offer (VP HR)?', [], 'Approve', false, () => rxApi('POST', 'offering-proposals/' + pid + '/approve'), 'Offer approved.')),
  revise: pid => offReasonForm('Revise this offer', 'Revise', 'offering-proposals/' + pid + '/revise', null, 'VP HR sends it back to C&B, which drafts a new version.', true, 'Revision requested.'),
  reject: pid => offReasonForm('Reject this offer', 'Reject', 'offering-proposals/' + pid + '/reject', null, 'Fails the offering and the candidate.', true, 'Offer rejected.'),
  offer: rxoSafe(pid => rxoAsk('off', 'Record that the offer was made to the candidate?', [], 'Record offer', false, () => rxApi('POST', 'offering-proposals/' + pid + '/offer'), 'Offer confirmed.',
   'After the call. HR then uploads the letter.')),
  negotiate: pid => offReasonForm('Record a negotiation', 'Record', 'offering-proposals/' + pid + '/negotiate', null, 'The candidate wants more. C&B drafts the next version.', false, 'Negotiation recorded.'),
  decline: pid => offReasonForm('Record the candidate declined', 'Record', 'offering-proposals/' + pid + '/decline', null, 'The negotiation failed: this fails the offering.', true, 'Offer declined.'),
  letter: rxoSafe(pid => rxoRunFile('GET', 'offering-proposals/' + pid + '/letter', null, false, 'offer-letter-' + pid + '.pdf', true)),
  letterUp: rxoSafe(pid => rxoForm('Upload the offer letter (PDF)', [{ id: 'file', l: 'Offer letter file', t: 'file', accept: 'application/pdf', req: true }], 'Upload', false, v => {
   const fd = new FormData(); fd.append('file', v.file);
   return () => rxoDo(rxoFetch('POST', 'offering-proposals/' + pid + '/letter', fd, true), offRefresh, 'Offer letter uploaded.');
  }, 'PDF only. It can be replaced until the signed copy is approved.')),
  preview: rxoSafe(pid => rxoForm('Preview the offer letter', letterFields(), 'Preview', false, v => {
   const fd = letterForm(v);
   return () => rxoRunFile('POST', 'offering-proposals/' + pid + '/letter/preview', fd, true, 'offer-letter-preview.pdf', true);
  }, 'Shows the PDF in a new tab. Nothing is stored, except a new signature, which becomes your last one.')),
  send: rxoSafe(pid => rxoForm('Send the offer letter to the candidate', letterFields(), 'Send letter', true, v => {
   const fd = letterForm(v);
   return () => rxoDo(rxoFetch('POST', 'offering-proposals/' + pid + '/letter/send', fd, true), offRefresh, 'Letter sent to the candidate.');
  }, 'Emails the candidate the letter. Sending again replaces the letter and emails again.')),
  signed: rxoSafe(pid => rxoRunFile('GET', 'offering-proposals/' + pid + '/signed', null, false, 'signed-offer-' + pid + '.pdf', false)),
  signOk: rxoSafe(pid => { const p = offFind(pid); rxoAsk('off', 'Accept the signed letter?', [], 'Accept', false,
   () => rxApi('POST', 'offering-proposals/' + pid + '/signed/approve', { signed_uploaded_at: p.signed_uploaded_at }), 'Signed letter accepted. The offering has passed.',
   'The offering passes and the candidate can go on to onboarding.') }),
  signNo: pid => { const p = offFind(pid); return offReasonForm('Reject the signed letter', 'Reject', 'offering-proposals/' + pid + '/signed/reject', { signed_uploaded_at: p.signed_uploaded_at },
   'The candidate is asked to upload again.', true, 'Signed letter rejected.') },
 };
 /* letter fields are shared by preview and send (both multipart) */
 function letterFields() {
  return [
   { id: 'masa_percobaan_bulan', l: 'Probation (months, 0-24)', t: 'num' },
   { id: 'tanda_tangan', l: 'Signature image (PNG or JPG, optional)', t: 'file', accept: 'image/png,image/jpeg' },
  ];
 }
 function letterForm(v) {
  const fd = new FormData();
  if (v.masa_percobaan_bulan !== '') fd.append('masa_percobaan_bulan', v.masa_percobaan_bulan);
  if (v.tanda_tangan) fd.append('tanda_tangan', v.tanda_tangan);
  return fd;
 }
 rxoPage('/rx_offerings', 'rxo_off', 'Offerings', 'Offerings', route => {
  const s = rxoSt('off');
  rxoLoad('off');
  let h = ph('Offerings', 'Offer of one candidate: its versions, the offer letter and the signed copy. Enter the offering ID to open it. (The list of offerings is on the candidate page, not in this screen.)');
  h += rxoBar('<label class="small mut">Offering ID <input id="rxo-off-id" value="' + esc(s.id || '') + '" style="width:130px"></label>' +
   rxoB('Open', 'off', 'load', '', { p: 1 }) + rxoB('My signature', 'off', 'sig', ''));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  if (!s.id) return h + rxoMsg('Enter an offering ID and press Open.');
  if (!s.data) return h + rxoMsg('Offering not found.');
  const o = s.data, P = o.proposals || [];
  h += '<section class="card" style="padding:14px 16px;margin-bottom:14px">' + rxoKV(o) + '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' +
   rxoB('Proposal suggestion', 'off', 'sugg', o.id) + (offNeedOpen(o) ? rxoB('Add version', 'off', 'add', o.id, { p: 1 }) + rxoB('Cancel offering', 'off', 'cancel', o.id) : '') + '</div></section>';
  const rows = P.map(p => {
   const st = p.status, a = [rxoB('Details', 'off', 'view', p.id)];
   if (st === 'draft') a.push(rxoB('Edit', 'off', 'edit', p.id), rxoB('Delete', 'off', 'del', p.id), rxoB('Submit', 'off', 'submit', p.id, { p: 1 }));
   if (st === 'submitted') a.push(rxoB('Approve', 'off', 'approve', p.id, { p: 1 }), rxoB('Revise', 'off', 'revise', p.id), rxoB('Reject', 'off', 'reject', p.id));
   if (st === 'approved') a.push(rxoB('Offer', 'off', 'offer', p.id, { p: 1 }), rxoB('Negotiate', 'off', 'negotiate', p.id), rxoB('Decline', 'off', 'decline', p.id));
   if (['approved', 'offered', 'accepted'].includes(st)) a.push(rxoB('Letter', 'off', 'letter', p.id));
   if (st === 'offered') a.push(rxoB('Upload letter', 'off', 'letterUp', p.id), rxoB('Preview letter', 'off', 'preview', p.id), rxoB('Send letter', 'off', 'send', p.id, { p: 1 }),
    rxoB('Negotiate', 'off', 'negotiate', p.id), rxoB('Decline', 'off', 'decline', p.id));
   if (p.signed_url) a.push(rxoB('Signed copy', 'off', 'signed', p.id));
   if (p.signed_status === 'uploaded') a.push(rxoB('Accept signed', 'off', 'signOk', p.id, { p: 1 }), rxoB('Reject signed', 'off', 'signNo', p.id));
   return '<tr><td>' + esc(p.versi) + '</td><td>' + chipFor(st) + '</td><td>' + esc(p.signed_status || '—') + '</td><td>' + esc(p.tanggal_bergabung || '—') +
    '</td><td>' + esc(p.gaji_pokok == null ? '—' : p.gaji_pokok) + '</td><td><div class="row" style="gap:6px;flex-wrap:wrap">' + a.join('') + '</div></td></tr>';
  }).join('');
  return h + rxoTable(['Version', 'Status', 'Signed copy', 'Join date', 'Basic salary', 'Actions'], rows);
 });

 /* ================= Onboardings (onboardings, onboardings/pkwtt, contract letter, HRIS data) ================= */
 rxoDef('onb', async s => {
  const j = await rxApi('GET', 'onboardings', rxoQs({ status: s.q.status, search: s.q.search, page: s.q.page || 1, per_page: 25 }));
  s.rows = rxArr(j.data); s.meta = j.meta || null;
 }, { status: '', search: '', page: 1 });
 const onbTermFields = p => [
  { id: 'tanggal_bergabung', l: 'Tanggal bergabung (YYYY-MM-DD)', v: p.tanggal_bergabung },
  { id: 'kode_tipe_karyawan', l: 'Kode tipe karyawan', v: p.kode_tipe_karyawan },
  { id: 'durasi_kontrak_bulan', l: 'Durasi kontrak (bulan)', t: 'num', v: p.durasi_kontrak_bulan },
  { id: 'kode_posisi', l: 'Kode posisi', v: p.kode_posisi },
  { id: 'kode_tingkat_jabatan', l: 'Kode tingkat jabatan', v: p.kode_tingkat_jabatan },
  { id: 'kode_perusahaan', l: 'Kode perusahaan', v: p.kode_perusahaan },
  { id: 'kode_lokasi', l: 'Kode lokasi', v: p.kode_lokasi },
  { id: 'nik_atasan', l: 'NIK atasan', v: p.nik_atasan },
  { id: 'masa_percobaan_bulan', l: 'Masa percobaan (bulan, 0-24)', t: 'num', v: p.masa_percobaan_bulan },
  { id: 'tanggal_mulai', l: 'Tanggal mulai (YYYY-MM-DD)', v: p.tanggal_mulai },
  { id: 'spt_process', l: 'SPT last process (YYYY-MM-DD, all three SPT fields or none)', v: p.spt_process },
  { id: 'spt13', l: 'SPT 1313 income', t: 'num', v: p.spt13 },
  { id: 'spt18', l: 'SPT 1318 income', t: 'num', v: p.spt18 },
 ];
 /* only the filled fields are sent; the numbers go as numbers */
 const onbTermBody = v => {
  const b = {}, nums = ['durasi_kontrak_bulan', 'masa_percobaan_bulan', 'spt13', 'spt18'];
  Object.keys(v).forEach(k => { if (v[k] !== '' && v[k] != null) b[k] = nums.includes(k) ? Number(v[k]) : v[k] });
  return b;
 };
 const onbFormCall = (title, ok, danger, method, path, note) => rxoForm(title, onbTermFields({}), ok, danger, v => {
  const b = onbTermBody(v);
  return () => rxoDo(rxApi(method, path, b), () => rxoReload('onb'), ok + ' done.');
 }, note);
 const onbFail = rxoSafe(async id => {
  const opts = await rxoReasonOpts('umum'), pool = await rxoReasonOpts('pool');
  rxoForm('Fail onboarding ' + id, [
   { id: 'kode_alasan', l: 'Reason', t: 'sel', opts, req: true },
   { id: 'catatan', l: 'Notes (required for a reason that needs notes)', t: 'area' },
   { id: 'pool', l: 'Candidate pool', t: 'sel', opts: [['', 'Not to the pool'], ['release', 'Release to Candidate Pool'], ['blacklist', 'Blacklist']] },
   { id: 'kode_alasan_pool', l: 'Pool reason (required when released)', t: 'sel', opts: pool },
   { id: 'catatan_pool', l: 'Pool notes', t: 'area' },
  ], 'Fail', true, v => {
   const b = rxoPick(v, ['kode_alasan', 'catatan', 'pool', 'kode_alasan_pool', 'catatan_pool']);
   return () => rxoDo(rxApi('POST', 'onboardings/' + id + '/reject', b), () => rxoReload('onb'), 'Onboarding failed.');
  }, 'The candidate does not join. A posted onboarding opens the PTK again. Once sent to HRIS this is refused.');
 });
 RXO.acts.onb = {
  page: d => { const s = rxoSt('onb'); s.q.page = Math.max(1, (s.q.page || 1) + Number(d)); rxoReload('onb') },
  find: () => { const s = rxoSt('onb'); s.q.status = rxoIn('rxo-onb-status'); s.q.search = rxoIn('rxo-onb-q'); s.q.page = 1; rxoReload('onb') },
  pkwtt: rxoSafe(() => rxoForm('Generate PKWTT letters', [{ id: 'ids', l: 'Onboarding IDs, comma separated (empty = every posted onboarding)' }], 'Generate', true, v => {
   const ids = v.ids ? v.ids.split(',').map(x => parseInt(x, 10)).filter(n => Number.isInteger(n)) : [];
   const b = ids.length ? { onboarding_ids: ids } : {};
   return () => rxApi('POST', 'onboardings/pkwtt', b).then(j => { rxoReload('onb'); rxoInfo('PKWTT result', j.data) }, e => toast(esc(e.message), 'err'));
  }, 'Gives the contract letter to each accepted candidate in turn (letter, PTK close, HRIS). The result shows per onboarding; a limit applies per call.')),
  view: rxoSafe(id => rxoView('Onboarding ' + id, rxApi('GET', 'onboardings/' + id))),
  edit: rxoSafe(id => onbFormCall('Edit onboarding ' + id, 'Save', false, 'PATCH', 'onboardings/' + id, 'Only the fields you fill are sent. The terms of an onboarding from an offering cannot be typed here.')),
  post: rxoSafe(id => onbFormCall('Accept onboarding ' + id + ' (Pass)', 'Accept', false, 'POST', 'onboardings/' + id + '/post', 'Sends the new employee draft to HRIS. Only payroll can accept, and the join date must have come.')),
  fail: onbFail,
  costSubmit: rxoSafe(id => rxoAsk('onb', 'Submit the recruitment cost to payroll?', [], 'Submit cost', false, () => rxApi('POST', 'onboardings/' + id + '/cost-submit'), 'Recruitment cost submitted.',
   'Every required onboarding cost item needs an amount. The costs are locked until Reopen cost.')),
  costReopen: rxoSafe(id => rxoAsk('onb', 'Reopen the recruitment cost?', [], 'Reopen cost', false, () => rxApi('POST', 'onboardings/' + id + '/cost-reopen'), 'Recruitment cost reopened.')),
  transfer: rxoSafe(id => rxoAsk('onb', 'Send this onboarding to HRIS?', [], 'Send to HRIS', false, () => rxApi('POST', 'onboardings/' + id + '/transfer'), 'Sent to HRIS.',
   'Creates the new employee draft in HRIS. If the call times out, check in HRIS before sending again.')),
  hris: rxoSafe(id => rxoView('HRIS draft ' + id, rxApi('GET', 'onboardings/' + id + '/hris'))),
  hrisPreview: rxoSafe(id => rxoView('HRIS data preview ' + id, rxApi('GET', 'onboardings/' + id + '/hris-preview'))),
  letterView: rxoSafe(id => rxoView('Contract letter ' + id, rxApi('GET', 'onboardings/' + id + '/letter'))),
  letterIssue: rxoSafe(id => rxoForm('Issue the contract letter', [{ id: 'nomor_spk', l: 'Nomor SPK (max 30, required the first time)' }], 'Issue letter', false, v => {
   const b = rxoPick(v, ['nomor_spk']);
   return () => rxoDo(rxApi('POST', 'onboardings/' + id + '/letter', b), () => rxoReload('onb'), 'Contract letter issued.');
  }, 'Generates the letter number and date. The letter is then kept for payroll to download.')),
  letterPdf: rxoSafe(id => rxoRunFile('GET', 'onboardings/' + id + '/letter/pdf', null, false, 'contract-letter-' + id + '.pdf', false)),
 };
 rxoPage('/rx_onboardings', 'rxo_onb', 'Onboardings', 'Onboardings', () => {
  const s = rxoSt('onb');
  rxoLoad('onb');
  let h = ph('Onboardings', 'Accepted candidates: the terms, the recruitment cost, the contract letter and the HRIS draft. Payroll accepts; the recruiter fails or submits the cost.');
  const st = s.q.status || '';
  h += rxoBar('<label class="small mut">Status <select id="rxo-onb-status">' +
   [['', 'All (draft and posted)'], ['draft', 'Draft'], ['posted', 'Posted']].map(o => '<option value="' + o[0] + '"' + (o[0] === st ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>' +
   '<label class="small mut">Search <input id="rxo-onb-q" value="' + esc(s.q.search || '') + '" placeholder="candidate code or name" style="width:200px"></label>' +
   rxoB('Find', 'onb', 'find', '', { p: 1 }) + rxoB('Generate PKWTT', 'onb', 'pkwtt', ''));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  const rows = s.rows.map(r => {
   const a = [rxoB('Details', 'onb', 'view', r.id)];
   const draft = r.status === 'draft', posted = r.status === 'posted';
   if (draft || posted) a.push(rxoB('Edit', 'onb', 'edit', r.id));
   if (draft) a.push(rxoB('Accept', 'onb', 'post', r.id, { p: 1 }), rxoB('Cost submit', 'onb', 'costSubmit', r.id), rxoB('Cost reopen', 'onb', 'costReopen', r.id));
   if (draft || posted) a.push(rxoB('Fail', 'onb', 'fail', r.id));
   if (posted && !r.hris_draft_id) a.push(rxoB('Send to HRIS', 'onb', 'transfer', r.id));
   if (posted || r.hris_draft_id) a.push(rxoB('HRIS data', 'onb', 'hris', r.id), rxoB('HRIS preview', 'onb', 'hrisPreview', r.id));
   if (draft || posted) a.push(rxoB('Issue letter', 'onb', 'letterIssue', r.id));
   if (r.nomor_surat) a.push(rxoB('Letter', 'onb', 'letterView', r.id), rxoB('Letter PDF', 'onb', 'letterPdf', r.id));
   return '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.kode_candidate) + '<br><span class="small mut">' + esc(r.nama) + '</span></td><td>' + chipFor(r.status) +
    '</td><td>' + esc(r.kode_talent_request || '—') + '</td><td>' + esc(r.tanggal_bergabung || '—') + '</td><td>' + esc(r.jenis_kontrak || '—') +
    '</td><td>' + esc(r.nomor_surat || '—') + '</td><td>' + esc(r.hris_draft_id || '—') + '</td><td><div class="row" style="gap:6px;flex-wrap:wrap">' + a.join('') + '</div></td></tr>';
  }).join('');
  return h + rxoTable(['ID', 'Candidate', 'Status', 'PTK', 'Join date', 'Type', 'Letter no.', 'HRIS draft', 'Actions'], rows) + rxoPager('onb', s.meta);
 });

 /* ================= C&B approval (cnb-approvals) ================= */
 const CNB_TABS = [['submitted', 'Waiting'], ['approved', 'Approved'], ['revision_requested', 'Sent back']];
 rxoDef('cnb', async s => {
  const j = await rxApi('GET', 'cnb-approvals', rxoQs({ status: s.q.status, search: s.q.search }));
  s.rows = rxArr(j.data); s.jumlah = j.jumlah || {};
 }, { status: 'submitted', search: '' });
 RXO.acts.cnb = {
  tab: st => { const s = rxoSt('cnb'); s.q.status = st; rxoReload('cnb') },
  find: () => { const s = rxoSt('cnb'); s.q.search = rxoIn('rxo-cnb-q'); rxoReload('cnb') },
  view: rxoSafe(id => rxoView('C&B proposal ' + id, rxApi('GET', 'cnb-approvals/' + id))),
  approve: rxoSafe(id => rxoAsk('cnb', 'Approve this C&B proposal (VP HR)?', [{ id: 'catatan', l: 'Notes (optional)', t: 'area' }], 'Approve', false,
   v => rxApi('POST', 'cnb-approvals/' + id + '/approve', rxoPick(v, ['catatan'])), 'C&B proposal approved.')),
  revise: rxoSafe(id => rxoAsk('cnb', 'Send this C&B proposal back to payroll?', [{ id: 'catatan', l: 'What payroll should change (required)', t: 'area', req: true }], 'Send back', true,
   v => rxApi('POST', 'cnb-approvals/' + id + '/revise', rxoPick(v, ['catatan'])), 'Sent back to payroll.')),
 };
 rxoPage('/rx_cnb_approvals', 'rxo_cnb', 'C&B approval', 'C&B Approval', () => {
  const s = rxoSt('cnb');
  rxoLoad('cnb');
  let h = ph('C&B approval', 'C&B proposals sent by payroll, for the VP HR to approve or send back.');
  h += rxoBar(CNB_TABS.map(t => rxoB(t[1] + ' (' + ((s.jumlah || {})[t[0]] || 0) + ')', 'cnb', 'tab', t[0], { p: s.q.status === t[0] })).join(' ') +
   '<label class="small mut">Search <input id="rxo-cnb-q" value="' + esc(s.q.search || '') + '" style="width:200px"></label>' + rxoB('Find', 'cnb', 'find', ''));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  const rows = s.rows.map(r => {
   const a = [rxoB('Details', 'cnb', 'view', r.id)];
   if (s.q.status === 'submitted') a.push(rxoB('Approve', 'cnb', 'approve', r.id, { p: 1 }), rxoB('Send back', 'cnb', 'revise', r.id));
   return '<tr><td>' + esc(r.versi) + '</td><td>' + esc(r.kode_candidate) + '<br><span class="small mut">' + esc(r.nama) + '</span></td><td>' + esc(rxoTxt(r.posisi)) +
    '</td><td>' + esc(rxoTxt(r.perusahaan)) + '</td><td>' + esc(r.tanggal_berlaku || '—') + '</td><td class="num">' + esc(r.thp_proposal == null ? '—' : r.thp_proposal) +
    '</td><td><div class="row" style="gap:6px;flex-wrap:wrap">' + a.join('') + '</div></td></tr>';
  }).join('');
  return h + rxoTable(['Version', 'Candidate', 'Position', 'Company', 'Valid from', 'THP proposal', 'Actions'], rows);
 });

 /* ================= Document administration (document-administrations) ================= */
 const daItem = id => (((rxoSt('da').data || {}).items) || []).find(i => String(i.id) === String(id));
 rxoDef('da', async s => { s.data = s.id ? (await rxApi('GET', 'document-administrations/' + encodeURIComponent(s.id))).data : null });
 RXO.acts.da = {
  load: () => { const s = rxoSt('da'); s.id = rxoIn('rxo-da-id'); rxoReload('da') },
  fail: rxoSafe(async () => {
   const s = rxoSt('da'), id = s.id, pool = await rxoReasonOpts('pool');
   rxoForm('Fail the document administration', [
    { id: 'alasan', l: 'Reason (free text)', t: 'area', req: true },
    { id: 'pool', l: 'Candidate pool', t: 'sel', opts: [['', 'Not to the pool'], ['release', 'Release to Candidate Pool'], ['blacklist', 'Blacklist']] },
    { id: 'kode_alasan_pool', l: 'Pool reason (required when released)', t: 'sel', opts: pool },
    { id: 'catatan_pool', l: 'Pool notes', t: 'area' },
   ], 'Fail', true, v => {
    const b = rxoPick(v, ['alasan', 'pool', 'kode_alasan_pool', 'catatan_pool']);
    return () => rxoDo(rxApi('POST', 'document-administrations/' + id + '/fail', b), () => rxoReload('da'), 'Document administration failed.');
   }, 'Fails the step, which fails the candidate.');
  }),
  upload: rxoSafe(itemId => rxoForm('Upload a document for the candidate', [
    { id: 'file', l: 'Document (PDF, JPG or PNG)', t: 'file', accept: 'application/pdf,image/png,image/jpeg', req: true },
    { id: 'approve', l: 'Approve at once?', t: 'sel', opts: [['true', 'Yes, approve at once'], ['false', 'No, leave it for review']], v: 'true' },
   ], 'Upload', false, v => {
    const fd = new FormData(); fd.append('file', v.file); fd.append('approve', v.approve);
    return () => rxoDo(rxoFetch('POST', 'document-administrations/' + rxoSt('da').id + '/documents/' + itemId + '/upload', fd, true), () => rxoReload('da'), 'Document uploaded.');
   }, 'Max 5 MB. HR uploads for the candidate. The optional document data (data field) is not sent from this screen.')),
  approve: rxoSafe(itemId => { const it = daItem(itemId); if (!it) throw new Error('Reload the request, the document is not in it.'); rxoAsk('da', 'Approve this document?', [], 'Approve', false,
   () => rxApi('POST', 'document-administrations/' + rxoSt('da').id + '/documents/' + itemId + '/approve', { uploaded_at: it.uploaded_at }), 'Document approved.') }),
  reject: rxoSafe(itemId => { const it = daItem(itemId); if (!it) throw new Error('Reload the request, the document is not in it.'); rxoAsk('da', 'Reject this document?', [{ id: 'alasan', l: 'Reason the candidate sees (required)', t: 'area', req: true }], 'Reject', true,
   v => rxApi('POST', 'document-administrations/' + rxoSt('da').id + '/documents/' + itemId + '/reject', { alasan: v.alasan, uploaded_at: it.uploaded_at }), 'Document rejected.',
   'The candidate sees the reason and uploads again.') }),
  file: rxoSafe(itemId => rxoRunFile('GET', 'document-administrations/' + rxoSt('da').id + '/documents/' + itemId + '/file', null, false, 'document-' + itemId, false)),
 };
 rxoPage('/rx_document_administrations', 'rxo_da', 'Document administration', 'Document Administration', () => {
  const s = rxoSt('da');
  rxoLoad('da');
  let h = ph('Document administration', 'The documents of one candidate (opened from the Administration Form). Enter the request ID to open it.');
  h += rxoBar('<label class="small mut">Request ID <input id="rxo-da-id" value="' + esc(s.id || '') + '" style="width:130px"></label>' + rxoB('Open', 'da', 'load', '', { p: 1 }));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  if (!s.id) return h + rxoMsg('Enter a request ID and press Open.');
  if (!s.data) return h + rxoMsg('Request not found.');
  const d = s.data, open = d.status !== 'passed' && d.status !== 'failed';
  h += '<section class="card" style="padding:14px 16px;margin-bottom:14px">' + rxoKV(d) + (open ? '<div class="row" style="gap:8px;margin-top:12px">' + rxoB('Fail the step', 'da', 'fail', '') + '</div>' : '') + '</section>';
  const rows = rxArr(d.items).map(i => {
   const a = [];
   if (i.status !== 'approved') a.push(rxoB('Upload', 'da', 'upload', i.id, { p: 1 }));
   if (i.status === 'uploaded') a.push(rxoB('Approve', 'da', 'approve', i.id, { p: 1 }));
   if (i.status === 'uploaded' || i.status === 'approved') a.push(rxoB('Reject', 'da', 'reject', i.id));
   if (i.file_url) a.push(rxoB('File', 'da', 'file', i.id));
   return '<tr><td>' + esc((i.dokumen && i.dokumen.nama) || i.kode_dokumen || i.id) + '</td><td>' + chipFor(i.status) + '</td><td>' + esc(i.nama_file || '—') +
    '</td><td>' + esc(i.uploaded_at || '—') + '</td><td><div class="row" style="gap:6px;flex-wrap:wrap">' + a.join('') + '</div></td></tr>';
  }).join('');
  return h + rxoTable(['Document', 'Status', 'File', 'Uploaded at', 'Actions'], rows);
 });

 /* ================= Contract letters (contract-letters) ================= */
 rxoDef('cl', async s => {
  const j = await rxApi('GET', 'contract-letters', rxoQs({ search: s.q.search, jenis: s.q.jenis, kode_perusahaan: s.q.kode_perusahaan, from: s.q.from, to: s.q.to, page: s.q.page || 1, per_page: 25 }));
  s.rows = rxArr(j.data); s.meta = j.meta || null; s.summary = j.summary || null; s.perusahaan = j.perusahaan || [];
 }, { search: '', jenis: '', kode_perusahaan: '', from: '', to: '', page: 1 });
 RXO.acts.cl = {
  page: d => { const s = rxoSt('cl'); s.q.page = Math.max(1, (s.q.page || 1) + Number(d)); rxoReload('cl') },
  find: () => { const s = rxoSt('cl'); ['search', 'jenis', 'kode_perusahaan', 'from', 'to'].forEach(k => { s.q[k] = rxoIn('rxo-cl-' + k) }); s.q.page = 1; rxoReload('cl') },
  letter: rxoSafe(id => rxoView('Contract letter ' + id, rxApi('GET', 'onboardings/' + id + '/letter'))),
  pdf: rxoSafe(id => rxoRunFile('GET', 'onboardings/' + id + '/letter/pdf', null, false, 'contract-letter-' + id + '.pdf', false)),
 };
 rxoPage('/rx_contract_letters', 'rxo_cl', 'Contract letters', 'Contract Letters', () => {
  const s = rxoSt('cl');
  rxoLoad('cl');
  let h = ph('Contract letters', 'Every issued PKWT / PKWTT letter, for payroll to download again.');
  const q = s.q, sel = (id, cur, opts) => '<select id="rxo-cl-' + id + '">' + opts.map(o => '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  const co = [['', 'All companies']].concat(rxArr(s.perusahaan).map(c => [c.kode, c.nama]));
  h += rxoBar('<label class="small mut">Search <input id="rxo-cl-search" value="' + esc(q.search || '') + '" style="width:180px"></label>' +
   '<label class="small mut">Type ' + sel('jenis', q.jenis || '', [['', 'All'], ['PKWT', 'PKWT'], ['PKWTT', 'PKWTT']]) + '</label>' +
   '<label class="small mut">Company ' + sel('kode_perusahaan', q.kode_perusahaan || '', co) + '</label>' +
   '<label class="small mut">From <input id="rxo-cl-from" type="date" value="' + esc(q.from || '') + '"></label>' +
   '<label class="small mut">To <input id="rxo-cl-to" type="date" value="' + esc(q.to || '') + '"></label>' + rxoB('Find', 'cl', 'find', '', { p: 1 }));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  if (s.summary) h += '<p class="mut small" style="margin:0 0 10px">Total ' + esc(s.summary.total) + ' · PKWTT ' + esc(s.summary.pkwtt) + ' · PKWT ' + esc(s.summary.pkwt) + ' · this month ' + esc(s.summary.this_month) + '</p>';
  const rows = s.rows.map(r => '<tr><td>' + esc(r.nomor_surat || '—') + '</td><td>' + esc(r.tanggal_surat || '—') + '</td><td>' + esc(r.jenis_kontrak || '—') + '</td><td>' + esc(r.revisi_surat) +
   '</td><td>' + esc(r.kode_candidate) + '<br><span class="small mut">' + esc(r.nama) + '</span></td><td>' + esc(rxoTxt(r.posisi)) + '</td><td>' + esc(rxoTxt(r.perusahaan)) +
   '</td><td><div class="row" style="gap:6px">' + rxoB('Letter', 'cl', 'letter', r.id) + rxoB('PDF', 'cl', 'pdf', r.id, { p: 1 }) + '</div></td></tr>').join('');
  return h + rxoTable(['Letter no.', 'Letter date', 'Type', 'Rev.', 'Candidate', 'Position', 'Company', 'Actions'], rows) + rxoPager('cl', s.meta);
 });

 /* ================= MCU (mcus) ================= */
 rxoDef('mcu', async s => { s.data = s.id ? (await rxApi('GET', 'mcus/' + encodeURIComponent(s.id))).data : null });
 const mcuResultFields = () => [
  { id: 'hasil', l: 'Result', t: 'sel', opts: [['', 'Choose a result'], ['fit', 'Fit'], ['fit_with_note', 'Fit with note'], ['unfit', 'Unfit']], req: true },
  { id: 'catatan', l: 'Notes (required for fit with note)', t: 'area' },
  { id: 'report', l: 'Clinic report (PDF, optional)', t: 'file', accept: 'application/pdf' },
 ];
 const mcuResultForm = v => {
  const fd = new FormData();
  fd.append('hasil', v.hasil);
  if (v.catatan) fd.append('catatan', v.catatan);
  if (v.report) fd.append('report', v.report);
  return fd;
 };
 RXO.acts.mcu = {
  load: () => { const s = rxoSt('mcu'); s.id = rxoIn('rxo-mcu-id'); rxoReload('mcu') },
  edit: rxoSafe(async id => {
   const m = rxoSt('mcu').data || {}, opts = await rxoLabOpts(true);
   rxoForm('Edit MCU ' + id, [
    { id: 'tanggal', l: 'Tanggal (YYYY-MM-DD HH:MM:SS)', v: m.tanggal },
    { id: 'kode_lab', l: 'Lab', t: 'sel', opts, v: m.kode_lab },
    { id: 'alamat', l: 'Alamat', t: 'area', v: m.alamat },
   ], 'Save', false, v => {
    const b = rxoPick(v, ['tanggal', 'kode_lab', 'alamat']);
    return () => rxoDo(rxApi('PATCH', 'mcus/' + id, b), () => rxoReload('mcu'), 'MCU updated.');
   }, 'Only while the MCU is scheduled.');
  }),
  cancel: rxoSafe(id => rxoAsk('mcu', 'Cancel this MCU?', [], 'Cancel MCU', true, () => rxApi('POST', 'mcus/' + id + '/cancel'), 'MCU cancelled.',
   'Only while scheduled. A cancelled MCU is skipped when the step is read.')),
  record: rxoSafe(id => rxoForm('Record the MCU result', mcuResultFields(), 'Record', false, v => {
   const fd = mcuResultForm(v);
   return () => rxoDo(rxoFetch('POST', 'mcus/' + id + '/result', fd, true), () => rxoReload('mcu'), 'MCU result recorded.');
  }, 'Unfit fails the candidate. Fit with note needs notes.')),
  correct: rxoSafe(id => rxoForm('Correct the MCU result', mcuResultFields(), 'Correct', true, v => {
   const fd = mcuResultForm(v);
   fd.append('_method', 'PATCH');
   return () => rxoDo(rxoFetch('POST', 'mcus/' + id + '/result', fd, true), () => rxoReload('mcu'), 'MCU result corrected.');
  }, 'Sent as POST with _method=PATCH (a multipart PATCH cannot be read by the server). Corrects the latest MCU while the MCU step is open.')),
  second: rxoSafe(async id => {
   const opts = await rxoLabOpts(false);
   rxoForm('Schedule a second opinion', [
    { id: 'tanggal', l: 'Tanggal (YYYY-MM-DD HH:MM:SS)', req: true },
    { id: 'kode_lab', l: 'Lab', t: 'sel', opts, req: true },
    { id: 'alamat', l: 'Alamat', t: 'area' },
   ], 'Schedule', false, v => {
    const b = rxoPick(v, ['tanggal', 'kode_lab', 'alamat']);
    return () => rxoDo(rxApi('POST', 'mcus/' + id + '/second-opinion', b), () => rxoReload('mcu'), 'Second opinion scheduled.');
   }, 'Only for the latest MCU, when it is unfit. The candidate goes back in process until the new result.');
  }),
  report: rxoSafe(id => rxoRunFile('GET', 'mcus/' + id + '/report', null, false, 'mcu-report-' + id + '.pdf', true)),
  letter: rxoSafe(id => rxoRunFile('POST', 'mcus/' + id + '/letter', null, false, 'mcu-letter-' + id + '.pdf', true)),
  labs: rxoSafe(() => rxoView('Active labs (dropdown)', rxApi('GET', 'lab/dropdown'))),
 };
 rxoPage('/rx_mcus', 'rxo_mcu', 'MCU', 'MCU', () => {
  const s = rxoSt('mcu');
  rxoLoad('mcu');
  let h = ph('MCU', 'Medical check-up of one candidate. Enter the MCU ID to open it. (Scheduling a new MCU is on the candidate page.)');
  h += rxoBar('<label class="small mut">MCU ID <input id="rxo-mcu-id" value="' + esc(s.id || '') + '" style="width:130px"></label>' +
   rxoB('Open', 'mcu', 'load', '', { p: 1 }) + rxoB('Active labs', 'mcu', 'labs', ''));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  if (!s.id) return h + rxoMsg('Enter an MCU ID and press Open.');
  if (!s.data) return h + rxoMsg('MCU not found.');
  const m = s.data, id = m.id, sched = m.hasil === 'scheduled', cancelled = m.hasil === 'cancelled';
  const a = [];
  if (sched) a.push(rxoB('Edit', 'mcu', 'edit', id), rxoB('Cancel MCU', 'mcu', 'cancel', id), rxoB('Record result', 'mcu', 'record', id, { p: 1 }));
  if (!sched && !cancelled) a.push(rxoB('Correct result', 'mcu', 'correct', id));
  if (m.hasil === 'unfit') a.push(rxoB('Second opinion', 'mcu', 'second', id));
  if (!cancelled) a.push(rxoB('Letter', 'mcu', 'letter', id));
  a.push(rxoB('Report', 'mcu', 'report', id));
  h += '<section class="card" style="padding:14px 16px;margin-bottom:14px">' + rxoKV(m) + '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' + a.join('') + '</div></section>';
  return h;
 });

 /* ================= MCU templates (mcu-template) ================= */
 rxoDef('tpl', async s => {
  const j = await rxApi('GET', 'mcu-template', rxoQs({ search: s.q.search, page: s.q.page || 1, per_page: 25 }));
  s.rows = rxArr(j.data); s.meta = j.meta || null;
 }, { search: '', page: 1 });
 const tplOpts = async () => {
  const j = await rxApi('GET', 'mcu-template/dropdown');
  return [['', 'None']].concat((rxArr(j.data)).map(t => [t.id, t.nama + (t.is_default ? ' (default)' : '')]));
 };
 const tplFields = (t, isNew, copyOpts) => {
  const items = Array.isArray(t.items) ? JSON.stringify(t.items.map(i => ({ nama: i.nama, usia_di_atas: i.usia_di_atas }))) : '';
  const niks = Array.isArray(t.recruiters) ? t.recruiters.map(r => r.nik).join(',') : '';
  const ptk = Array.isArray(t.ptk) ? t.ptk.join(',') : '';
  const f = [
   { id: 'nama', l: 'Nama template', v: t.nama, req: true },
   { id: 'is_default', l: 'Default template?', t: 'sel', opts: [['No', 'No'], ['Yes', 'Yes']], v: t.is_default ? 'Yes' : 'No' },
  ];
  if (isNew) f.push({ id: 'copy_from', l: 'Copy examinations from another template', t: 'sel', opts: copyOpts });
  f.push({ id: 'items', l: 'Examinations (JSON array: [{"nama":"...","usia_di_atas":40}])', t: 'area', v: items });
  f.push({ id: 'ptk', l: 'PTK codes (comma separated)', v: ptk });
  f.push({ id: 'recruiters', l: 'Recruiter NIKs (comma separated)', v: niks });
  return f;
 };
 /* the lists are replaced by what is in the fields (on edit an empty field clears them) */
 const tplBody = (v, isNew) => {
  const list = x => String(x || '').split(',').map(s => s.trim()).filter(Boolean);
  const b = { nama: v.nama, is_default: v.is_default === 'Yes' };
  if (v.copy_from) b.copy_from = Number(v.copy_from);
  if (v.items) {
   let a; try { a = JSON.parse(v.items) } catch (e) { throw new Error('Examinations must be valid JSON.') }
   if (!Array.isArray(a)) throw new Error('Examinations must be a JSON array.');
   b.items = a;
  } else if (!isNew) b.items = [];
  if (!isNew || v.ptk) b.ptk = list(v.ptk);
  if (!isNew || v.recruiters) b.recruiters = list(v.recruiters);
  return b;
 };
 RXO.acts.tpl = {
  page: d => { const s = rxoSt('tpl'); s.q.page = Math.max(1, (s.q.page || 1) + Number(d)); rxoReload('tpl') },
  find: () => { const s = rxoSt('tpl'); s.q.search = rxoIn('rxo-tpl-q'); s.q.page = 1; rxoReload('tpl') },
  view: rxoSafe(id => rxoView('MCU template ' + id, rxApi('GET', 'mcu-template/' + id))),
  add: rxoSafe(async () => {
   const opts = await tplOpts();
   rxoForm('Add MCU template', tplFields({}, true, opts), 'Save', false, v => {
    const b = tplBody(v, true);
    return () => rxoDo(rxApi('POST', 'mcu-template', b), () => rxoReload('tpl'), 'MCU template saved.');
   }, 'Leave the examinations empty to copy them from the template you pick.');
  }),
  edit: rxoSafe(async id => {
   const t = (await rxApi('GET', 'mcu-template/' + id)).data || {};
   rxoForm('Edit MCU template ' + id, tplFields(t, false), 'Save', false, v => {
    const b = tplBody(v, false);
    return () => rxoDo(rxApi('PUT', 'mcu-template/' + id, b), () => rxoReload('tpl'), 'MCU template updated.');
   }, 'The examinations, PTKs and recruiters are replaced by what is in the fields.');
  }),
  del: rxoSafe(id => rxoAsk('tpl', 'Delete this MCU template?', [], 'Delete', true, () => rxApi('DELETE', 'mcu-template/' + id), 'MCU template deleted.',
   'Not the default one. Its PTKs and recruiters fall back to the default template.')),
  dropdown: rxoSafe(() => rxoView('MCU templates (dropdown)', rxApi('GET', 'mcu-template/dropdown'))),
 };
 rxoPage('/rx_mcu_templates', 'rxo_tpl', 'MCU templates', 'MCU Templates', () => {
  const s = rxoSt('tpl');
  rxoLoad('tpl');
  let h = ph('MCU templates', 'The examinations the MCU letter lists, assigned to PTKs and recruiters. One is the default.');
  h += rxoBar('<label class="small mut">Search <input id="rxo-tpl-q" value="' + esc(s.q.search || '') + '" style="width:200px"></label>' + rxoB('Find', 'tpl', 'find', '') +
   rxoB('Add template', 'tpl', 'add', '', { p: 1 }) + rxoB('Dropdown', 'tpl', 'dropdown', ''));
  if (s.err) h += rxoErr(s.err);
  if (!s.loaded) return h + rxoMsg('Loading…');
  const rows = s.rows.map(r => '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.nama) + '</td><td>' + chipFor(yn(r.is_default)) + '</td><td>' + esc(r.jumlah_item) +
   '</td><td>' + esc((r.ptk || []).join(', ') || '—') + '</td><td>' + esc((r.recruiters || []).map(x => x.nama || x.nik).join(', ') || '—') +
   '</td><td><div class="row" style="gap:6px;flex-wrap:wrap">' + rxoB('Details', 'tpl', 'view', r.id) + rxoB('Edit', 'tpl', 'edit', r.id) + rxoB('Delete', 'tpl', 'del', r.id) + '</div></td></tr>').join('');
  return h + rxoTable(['ID', 'Name', 'Default', 'Examinations', 'PTKs', 'Recruiters', 'Actions'], rows) + rxoPager('tpl', s.meta);
 });

 /* ================= Labs (lab) and company letter details (surat-perusahaan): plain lists ================= */
 rxScreen('/rx_labs', {
  ti: 'Labs', su: 'Partner labs and clinics for the MCU. The code (kode) is generated when a lab is added.', add: 'Add lab', q: 'Search lab...',
  c: 'Kode#kode|Nama#nama|Alamat#alamat|Telp#telp|Aktif#aktif',
  f: 'Nama*#nama|Alamat*#alamat|Telp#telp|Aktif#aktif:sel=Yes,No',
  path: 'lab', key: 'kode', nav: 'API · Labs', acts: 'Detail|Detail',
  row: x => ({ kode: x.kode, nama: x.nama, alamat: x.alamat || '', telp: x.telp || '', aktif: yn(x.aktif) }),
  body: v => ({ nama: v.nama, alamat: v.alamat, telp: v.telp || null, aktif: v.aktif === 'Yes' }),
 });
 rxAct('/rx_labs', 'Detail', row => rxoView('Lab ' + row.__api.kode, rxApi('GET', 'lab/' + encodeURIComponent(row.__api.kode))));
 rxScreen('/rx_surat_perusahaan', {
  ti: 'Company Letter Details', su: 'Address, phone, header and recruitment manager printed on the letters of each active company. Delete removes the entry only; the company stays.',
  noAdd: true, q: 'Search company...',
  c: 'Kode#kode_perusahaan|Nama#nama|Inisial#inisial|Terisi#terisi|Alamat#alamat|No Kontak#no_kontak|Recruitment Manager#nama_recruitment_manager',
  f: 'Alamat#alamat:area|No Kontak#no_kontak|Recruitment Manager#nama_recruitment_manager|Kop#kop:area',
  path: 'surat-perusahaan', key: 'kode_perusahaan', nav: 'API · Company Letter Details', acts: 'Detail|Detail',
  row: x => ({ kode_perusahaan: x.kode_perusahaan, nama: x.nama, inisial: x.inisial || '', terisi: yn(x.terisi), alamat: x.alamat || '', no_kontak: x.no_kontak || '', nama_recruitment_manager: x.nama_recruitment_manager || '', kop: x.kop || '' }),
  body: v => ({ alamat: v.alamat, no_kontak: v.no_kontak, nama_recruitment_manager: v.nama_recruitment_manager, kop: v.kop }),
 });
 rxAct('/rx_surat_perusahaan', 'Detail', row => rxoView('Company letter details ' + row.__api.kode_perusahaan, rxApi('GET', 'surat-perusahaan/' + encodeURIComponent(row.__api.kode_perusahaan))));
}
