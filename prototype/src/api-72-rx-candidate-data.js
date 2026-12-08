/* ===== Recruitment API screens: candidate sub-resources (api-72). Route names: /rx_candidate_<name>.
 * Every REC endpoint under api/candidates/{candidate}/... is here (families, trainings, job-experiences, references,
 * technical tests and results, psikotes, C&B form and proposals, koreksi, internal equity, BPJS, offerings, onboarding,
 * MCU, documents, forms, steps, costs, detail, actions), plus api/applied-candidates, api/candidate-database and
 * api/candidate-forms. The candidate is picked once at the top of each screen (list from GET api/candidates);
 * {candidate} in a path is the candidate's kode (the route key of TrnCandidateModel).
 * A screen is a def: {ti, su, nav, pick (false = no candidate), list, create, update, del, form, ops}.
 *  list: GET rows; cols = [label, key or fn]; key = row id field. create/update/del: the form and row buttons.
 *  ops: one card per endpoint: {l, m, p, rk (path param filled from a row), pp (param choices), fx (fixed params),
 *        f (fields sent as JSON body, or as query for GET), c (confirm text), d (danger), dl (download a file)}.
 * Everything sits inside `if (API_ON)`. Names are prefixed rc / RC / RCN / RCD. ===== */
if (API_ON) {
 const RCN = { cands: null, candBusy: false, candErr: '', pick: '', rows: {}, loaded: {}, busy: {}, edit: {}, res: {}, err: {}, draft: {} };
 const RCD = {};
 const rcFid = (r, part, k) => 'rc_' + r.replace(/\W+/g, '_') + '_' + part + '_' + k;
 const rcText = v => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
 const rcDate = v => (v == null ? '' : String(v).slice(0, 10));
 const rcMonth = v => (v == null ? '' : String(v).slice(0, 7));
 const rcCand = () => (RCN.cands || []).find(c => c.kode === RCN.pick);
 const RCF = (k, l, t, req, x) => Object.assign({ k, l, t: t || 'text', req: !!req }, x || {});
 const RC_GENDER = [['L', 'Laki-laki (L)'], ['P', 'Perempuan (P)']];
 const RC_EDU = [['SMA/SMK', 'SMA/SMK'], ['D3', 'D3'], ['D4', 'D4'], ['S1', 'S1'], ['S2', 'S2'], ['S3', 'S3']];
 const RC_STEPS = 'screening,interview,technical_test,psychotest,document_administration,offering,mcu,onboarding';
 const RC_FORMS = 'administration_form,application_form,cnb_form,profile_form';
 const RC_TESTS = 'cfit,papi,kraeplin,ist_ra,ist_zr';
 const RC_JAWABAN = [['setuju', 'Setuju (agree)'], ['nego', 'Nego (negotiate)'], ['tolak', 'Tolak (decline)']];
 const RC_POOL = 'release,blacklist';

 /* ---------- path, fields, requests ---------- */
 /* fills {candidate} with the picked kode and the other {names} from params; miss = the first empty name */
 const rcPath = (tpl, params) => {
  let miss = null;
  const p = tpl.replace(/\{(\w+)\}/g, (_, k) => {
   const v = k === 'candidate' ? (rcCand() || {}).kode : params[k];
   if (v == null || v === '') miss = miss || k;
   return encodeURIComponent(v == null ? '' : v);
  });
  return { p, miss };
 };
 /* reads the inputs of a field list. idOf(k) gives the input id. body = the JSON payload (or the whole JSON when a field
  * has whole:true); raw = the typed strings (kept when a save fails); errs = what to fix first. */
 const rcRead = (fields, idOf) => {
  const body = {}, raw = {}, errs = [];
  let whole, file = null;
  (fields || []).forEach(f => {
   const el = document.getElementById(idOf(f.k));
   if (!el) return;
   if (f.t === 'file') { if (el.files && el.files[0]) file = { k: f.k, file: el.files[0] }; else if (f.req) errs.push(f.l + ' is required'); return }
   const v = String(el.value == null ? '' : el.value).trim();
   raw[f.k] = v;
   if (f.t === 'json') {
    if (!v) { if (f.req) errs.push(f.l + ' is required'); return }
    try { const j = JSON.parse(v); if (f.whole) whole = j; else body[f.k] = j } catch (e) { errs.push(f.l + ': not valid JSON (' + e.message + ')') }
    return;
   }
   if (v === '') { if (f.req) errs.push(f.l + ' is required'); else if (f.nul) body[f.k] = null; else if (f.t === 'list' && f.arr) body[f.k] = []; return }
   if (f.t === 'num') { if (isNaN(+v)) errs.push(f.l + ' must be a number'); else body[f.k] = +v }
   else if (f.t === 'bool') body[f.k] = v === '1' ? 1 : 0;
   else if (f.t === 'list') body[f.k] = v.split(',').map(x => x.trim()).filter(Boolean);
   else body[f.k] = v;
  });
  return { body: whole !== undefined ? whole : body, raw, errs, file };
 };
 /* one HTTP call from a screen. Shows the response (or the error) under the card, toasts the message and reloads the list
  * after a change. Returns true when the call succeeded. */
 async function rcCall(route, k, o) {
  const key = route + '#' + k, built = rcPath(o.p, o.params || {});
  if (built.miss) { toast(esc(built.miss === 'candidate' ? 'Pick a candidate first.' : built.miss + ' is required.'), 'err'); return false }
  RCN.busy[key] = true; render();
  let ok = false;
  try {
   if (o.dl) {
    const res = await api('GET', built.p, null, { raw: true });
    if (!res.ok) throw new Error('The download failed (HTTP ' + res.status + ').');
    const m = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(res.headers.get('Content-Disposition') || '');
    const name = m ? decodeURIComponent(m[1]) : o.dl;
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    RCN.res[key] = 'Downloaded ' + name;
    toast(esc('Downloaded ' + name));
   } else {
    let j;
    if (o.file) {
     const fd = new FormData();
     Object.keys(o.body || {}).forEach(x => fd.append(x, typeof o.body[x] === 'object' ? JSON.stringify(o.body[x]) : String(o.body[x])));
     fd.append(o.file.k, o.file.file);
     j = await api(o.m, built.p, fd);
    } else {
     j = await api(o.m, built.p, o.m === 'GET' ? (o.body && Object.keys(o.body).length ? o.body : null) : (o.body || {}));
    }
    const data = j.data !== undefined ? j.data : null;
    const txt = data === null ? '' : JSON.stringify(data, null, 2);
    RCN.res[key] = (j.message ? j.message + '\n' : '') + (txt.length > 20000 ? txt.slice(0, 20000) + '\n... (cut)' : txt);
    toast(esc(j.message || o.msg || 'Done'));
    if (o.m !== 'GET' && RCD[route] && RCD[route].list) await rcLoad(route, true);
   }
   ok = true;
  } catch (e) { RCN.res[key] = 'Error: ' + e.message; toast(esc(e.message), 'err') }
  RCN.busy[key] = false;
  render();
  return ok;
 }
 function rcSaveBlob(blob, name) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click() }

 /* ---------- loading ---------- */
 /* the candidate list (GET api/candidates, every page, at most 20 pages) */
 async function rcCands() {
  if (RCN.candBusy) return;
  RCN.candBusy = true;
  const out = []; let last = 1, p = 1;
  try {
   do { const j = await api('GET', 'candidates', { per_page: 100, page: p }); out.push(...apiRows(j)); last = (j.meta && j.meta.last_page) || 1; p++ } while (p <= last && p <= 20);
   RCN.cands = out; RCN.candErr = '';
  } catch (e) { RCN.cands = RCN.cands || []; RCN.candErr = e.message }
  RCN.candBusy = false;
  render();
 }
 /* the rows of a screen's list (for the picked candidate) */
 async function rcLoad(route, force) {
  const d = RCD[route];
  if (!d || !d.list) return;
  if (d.pick !== false && !RCN.pick) { RCN.rows[route] = []; RCN.loaded[route] = true; return }
  if (RCN.loaded[route] && !force) return;
  if (RCN.busy['L' + route]) return;
  RCN.busy['L' + route] = true;
  try {
   const b = rcPath(d.list.p, {});
   const j = await api('GET', b.p, Object.assign({}, d.list.q || {}));
   RCN.rows[route] = apiRows(j);
   RCN.err[route] = '';
  } catch (e) { RCN.rows[route] = []; RCN.err[route] = e.message }
  RCN.loaded[route] = true;
  RCN.busy['L' + route] = false;
  render();
 }

 /* ---------- drawing ---------- */
 const rcInput = (id, f, v) => {
  const a = ' id="' + id + '" name="' + esc(f.k) + '"';
  let s = v == null ? '' : v;
  if (f.t === 'bool') {
   s = s === true || s === 1 || s === '1' ? '1' : (s === false || s === 0 || s === '0' ? '0' : '');
   return '<select' + a + '><option value="">—</option><option value="1"' + (s === '1' ? ' selected' : '') + '>Yes</option><option value="0"' + (s === '0' ? ' selected' : '') + '>No</option></select>';
  }
  if (f.t === 'sel') return '<select' + a + '><option value="">—</option>' + (f.o || []).map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(s) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  if (f.t === 'area' || f.t === 'json') return '<textarea' + a + ' rows="' + (f.t === 'json' ? 8 : 3) + '" style="width:100%;font-family:monospace">' + esc(typeof s === 'object' ? JSON.stringify(s, null, 2) : s) + '</textarea>';
  if (f.t === 'file') return '<input' + a + ' type="file">';
  if (Array.isArray(s)) s = s.join(',');
  if (f.t === 'date') s = rcDate(s);
  if (f.t === 'month') s = rcMonth(s);
  const type = { date: 'date', month: 'month', num: 'number' }[f.t] || 'text';
  return '<input' + a + ' type="' + type + '" value="' + esc(s) + '"' + (f.t === 'num' ? ' step="any"' : '') + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '>';
 };
 const rcField = (id, f, v) => '<label class="lbl' + (f.t === 'area' || f.t === 'json' ? ' full' : '') + '"><span>' + esc(f.l) + (f.req ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</span>' + rcInput(id, f, v) + (f.h ? '<small class="mut">' + esc(f.h) + '</small>' : '') + '</label>';
 const rcPicker = () => {
  const cs = RCN.cands || [];
  const opts = '<option value="">Select a candidate…</option>' + cs.map(c => '<option value="' + esc(c.kode) + '"' + (c.kode === RCN.pick ? ' selected' : '') + '>' + esc(((rcText(c.nama_depan) + ' ' + rcText(c.nama_belakang)).trim() || c.kode) + ' · ' + c.kode + (c.status_rekrutmen ? ' · ' + rcText(c.status_rekrutmen) : '')) + '</option>').join('');
  return '<section class="card" style="padding:12px 16px;margin-bottom:14px"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><label class="lbl" style="min-width:320px;flex:1"><span>Candidate</span><select id="rc-pick">' + opts + '</select></label>' +
   B('Reload candidates', 'rcRefresh', { sm: 1 }) + (RCN.cands === null ? '<span class="mut small">Loading candidates…</span>' : '') +
   (RCN.candErr ? '<span class="small" style="color:var(--err,#b42318)">' + esc(RCN.candErr) + '</span>' : '') + '</div></section>';
 };
 const rcRowLabel = (x, d) => { const c = d.list.cols && d.list.cols[0]; if (!c) return rcText(x[d.list.key || 'id']); return rcText(typeof c[1] === 'function' ? c[1](x) : x[c[1]]) };
 const rcRowOpts = (r, d) => (RCN.rows[r] || []).map(x => '<option value="' + esc(rcText(x[d.list.key || 'id'])) + '">' + esc(rcRowLabel(x, d)) + '</option>').join('');
 const rcListHtml = (r, d) => {
  if (!d.list) return '';
  const rows = RCN.rows[r] || [], key = d.list.key || 'id', cols = d.list.cols || [];
  const body = rows.map(x => {
   const id = x[key];
   const cells = cols.map(c => '<td>' + esc(rcText(typeof c[1] === 'function' ? c[1](x) : x[c[1]])) + '</td>').join('');
   const acts = (d.update ? B('Edit', 'rcEdit', { sm: 1, r, id }) : '') + (d.del ? ' ' + B('Delete', 'rcDel', { sm: 1, r, id, d: 1 }) : '');
   return '<tr>' + cells + '<td style="white-space:nowrap">' + acts + '</td></tr>';
  }).join('');
  const empty = d.pick !== false && !RCN.pick ? 'Pick a candidate above.' : (RCN.busy['L' + r] ? 'Loading…' : 'No rows.');
  return '<section class="card" style="overflow:hidden;margin-bottom:14px"><div class="tbar"><div><b>' + esc(d.list.t || 'Rows') + '</b><div class="mut small">' + rows.length + ' row(s)' +
   (RCN.err[r] ? ' · ' + esc(RCN.err[r]) : '') + '</div></div>' + B('Refresh', 'rcReload', { sm: 1, r }) + '</div><div class="tw"><table><thead><tr>' +
   cols.map(c => '<th>' + esc(c[0]) + '</th>').join('') + '<th></th></tr></thead><tbody>' +
   (body || '<tr><td class="mut" colspan="' + (cols.length + 1) + '">' + esc(empty) + '</td></tr>') + '</tbody></table></div></section>';
 };
 const rcFormHtml = (r, d) => {
  if (!d.form || !(d.create || d.update)) return '';
  const ed = RCN.edit[r], rows = RCN.rows[r] || [], key = (d.list && d.list.key) || 'id';
  const row = ed ? rows.find(x => String(x[key]) === String(ed)) : null;
  const editing = !!(ed && row), part = editing ? 'e' : 'a';
  const dr = RCN.draft[r] && RCN.draft[r].part === part ? RCN.draft[r].raw : null;
  const val = f => {
   if (dr) return dr[f.k] !== undefined ? dr[f.k] : '';
   if (editing && row[f.k] != null) return row[f.k];
   return f.def || '';
  };
  return '<section class="card" style="padding:0;overflow:hidden;margin-bottom:14px"><div class="tbar"><div><b>' + (editing ? 'Edit row' : (d.addLabel || 'Add')) + '</b>' +
   (d.formNote ? '<div class="mut small">' + esc(d.formNote) + '</div>' : '') + '</div>' + (editing ? B('Cancel edit', 'rcCancel', { sm: 1, r }) : '') + '</div>' +
   '<div class="fg" style="padding:14px 16px">' + d.form.map(f => rcField(rcFid(r, part, f.k), f, val(f))).join('') + '</div>' +
   '<div class="row" style="padding:0 16px 14px">' + B(editing ? 'Save changes' : (d.addLabel || 'Add'), 'rcSave', { p: 1, r, id: editing ? String(ed) : '' }) + '</div></section>';
 };
 const rcOpsHtml = (r, d) => (d.ops || []).map((o, i) => {
  const key = r + '#' + i, part = 'o' + i;
  const names = (o.p.match(/\{(\w+)\}/g) || []).map(s => s.slice(1, -1)).filter(x => x !== 'candidate' && !(o.fx && o.fx[x] !== undefined));
  const pin = names.map(x => {
   const id = rcFid(r, part, 'p_' + x);
   let inner;
   if (o.rk === x && d.list) inner = '<select id="' + id + '"><option value="">— pick a row —</option>' + rcRowOpts(r, d) + '</select>';
   else if (o.pp && o.pp[x]) inner = '<select id="' + id + '"><option value="">—</option>' + o.pp[x].split(',').map(v => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('') + '</select>';
   else inner = '<input id="' + id + '" type="text">';
   return '<label class="lbl"><span>' + esc(x) + ' <span class="req" aria-hidden="true">*</span></span>' + inner + '</label>';
  }).join('');
  const fin = (o.f || []).map(f => rcField(rcFid(r, part, f.k), f, f.def || '')).join('');
  const res = RCN.res[key];
  return '<section class="card" style="padding:0;overflow:hidden;margin-bottom:12px"><div class="tbar"><div><b>' + esc(o.l) + '</b><div class="mut small">' + esc(o.m + ' /api/' + o.p) + '</div>' +
   (o.n ? '<div class="mut small">' + esc(o.n) + '</div>' : '') + '</div>' +
   B(o.dl ? 'Download' : 'Run', 'rcOp', { sm: 1, p: !o.d, d: o.d, r, id: i, dis: !!RCN.busy[key] }) + '</div>' +
   ((pin || fin) ? '<div class="fg" style="padding:12px 16px">' + pin + fin + '</div>' : '') +
   (res ? '<pre style="white-space:pre-wrap;word-break:break-word;max-height:300px;overflow:auto;margin:0;padding:0 16px 14px;font-size:12px">' + esc(res) + '</pre>' : '') + '</section>';
 }).join('');
 function rcRender(r) {
  const d = RCD[r];
  if (d.pick !== false && RCN.cands === null && !RCN.candBusy) rcCands();
  if (d.list && !RCN.loaded[r]) rcLoad(r);
  const needPick = d.pick !== false && !RCN.pick;
  return ph(d.ti, d.su || '') + (d.pick !== false ? rcPicker() : '') +
   (needPick ? '<p class="mut" style="margin:0 0 14px">Pick a candidate above to load this screen.</p>' : rcListHtml(r, d) + rcFormHtml(r, d) + rcOpsHtml(r, d));
 }

 /* ---------- actions ---------- */
 ACT.rcRefresh = () => { RCN.cands = null; render() };
 ACT.rcReload = (id, b) => { const r = b.dataset.r; RCN.loaded[r] = false; rcLoad(r, true) };
 ACT.rcCancel = (id, b) => { RCN.edit[b.dataset.r] = null; RCN.draft[b.dataset.r] = null; render() };
 ACT.rcEdit = (id, b) => { const r = b.dataset.r; RCN.edit[r] = String(id); RCN.draft[r] = null; render() };
 ACT.rcSave = (id, b) => {
  const r = b.dataset.r, d = RCD[r], editing = !!id, part = editing ? 'e' : 'a';
  const rd = rcRead(d.form, k => rcFid(r, part, k));
  RCN.draft[r] = { part, raw: rd.raw };
  if (rd.errs.length) { toast(esc(rd.errs.join(' · ')), 'err'); render(); return }
  const spec = editing ? d.update : d.create;
  rcCall(r, part + id, { m: spec.m, p: spec.p, params: editing ? { id } : {}, body: rd.body, file: rd.file, msg: editing ? 'Saved' : 'Added' })
   .then(ok => { if (ok) { RCN.edit[r] = null; RCN.draft[r] = null; render() } });
 };
 ACT.rcDel = (id, b) => {
  const r = b.dataset.r, d = RCD[r];
  rxConfirm('Delete', d.del.c || 'Delete this row?', 'Delete', () => rcCall(r, 'del' + id, { m: d.del.m, p: d.del.p, params: { id }, msg: 'Deleted' }));
 };
 ACT.rcOp = (id, b) => {
  const r = b.dataset.r, d = RCD[r], i = +id, o = d.ops[i], part = 'o' + i;
  const params = {}, errs = [];
  (o.p.match(/\{(\w+)\}/g) || []).map(s => s.slice(1, -1)).filter(x => x !== 'candidate').forEach(x => {
   if (o.fx && o.fx[x] !== undefined) { params[x] = o.fx[x]; return }
   const el = document.getElementById(rcFid(r, part, 'p_' + x));
   const v = el ? String(el.value).trim() : '';
   if (!v) errs.push(x + ' is required');
   params[x] = v;
  });
  const rd = rcRead(o.f, k => rcFid(r, part, k));
  errs.push(...rd.errs);
  if (errs.length) { toast(esc(errs.join(' · ')), 'err'); render(); return }
  const go = () => rcCall(r, part, { m: o.m, p: o.p, params, body: rd.body, file: rd.file, dl: o.dl, msg: o.l + ': done' });
  if (o.c) rxConfirm(o.l, o.c, 'Confirm', go); else go();
 };

 /* ---------- screens ---------- */
 const RC_DEFS = {
  '/rx_candidate_detail': {
   ti: 'Candidate detail', su: 'Personal and application detail of the picked candidate (one record per candidate).', nav: 'Candidate detail',
   ops: [
    { l: 'Show detail', m: 'GET', p: 'candidates/{candidate}/detail' },
    { l: 'Save detail', m: 'PUT', p: 'candidates/{candidate}/detail', n: 'Body = the CandidateDetailRequest fields as JSON (jenis_kelamin L|P, tanggal_lahir YYYY-MM-DD, tempat_lahir kode kota, kode_agama, alamat_saat_ini, ipk, gaji_diharapkan, ...). Only the keys sent are changed.',
     f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "jenis_kelamin": "L",\n  "alamat_saat_ini": ""\n}' })] },
    { l: 'Delete detail', m: 'DELETE', p: 'candidates/{candidate}/detail', d: 1, c: 'Delete the detail of this candidate?' },
   ] },
  '/rx_candidate_families': {
   ti: 'Candidate families', su: 'Family members of the picked candidate (BPJS Kesehatan picks from these).', nav: 'Candidate families', addLabel: 'Add family member',
   list: { m: 'GET', p: 'candidates/{candidate}/families', key: 'id', t: 'Family members', cols: [['Name', 'nama'], ['Relation', 'kode_hubungan'], ['Gender', 'jenis_kelamin'], ['Birth date', 'tanggal_lahir'], ['Alive', 'masih_hidup']] },
   create: { m: 'POST', p: 'candidates/{candidate}/families' }, update: { m: 'PUT', p: 'candidates/{candidate}/families/{id}' },
   del: { m: 'DELETE', p: 'candidates/{candidate}/families/{id}', c: 'Delete this family member?' },
   form: [RCF('nama', 'Name', 'text', true), RCF('kode_hubungan', 'Relation code', 'text', true, { h: 'kode of mst_hubungan' }),
    RCF('jenis_kelamin', 'Gender', 'sel', false, { o: RC_GENDER }), RCF('kode_status_pernikahan', 'Marital status code', 'text'),
    RCF('tanggal_lahir', 'Birth date', 'date'), RCF('masih_hidup', 'Alive', 'bool'), RCF('pekerjaan', 'Occupation', 'text')],
   ops: [{ l: 'Show one family member', m: 'GET', p: 'candidates/{candidate}/families/{id}', rk: 'id' }] },
  '/rx_candidate_trainings': {
   ti: 'Candidate trainings', su: 'Trainings of the picked candidate.', nav: 'Candidate trainings', addLabel: 'Add training',
   list: { m: 'GET', p: 'candidates/{candidate}/trainings', key: 'id', t: 'Trainings', cols: [['Subject', 'subjek'], ['Organizer', 'penyelenggara'], ['Duration', 'durasi'], ['Period', 'periode']] },
   create: { m: 'POST', p: 'candidates/{candidate}/trainings' }, update: { m: 'PUT', p: 'candidates/{candidate}/trainings/{id}' },
   del: { m: 'DELETE', p: 'candidates/{candidate}/trainings/{id}', c: 'Delete this training?' },
   form: [RCF('subjek', 'Subject', 'text', true), RCF('penyelenggara', 'Organizer', 'text'), RCF('durasi', 'Duration', 'text'), RCF('periode', 'Period', 'text')],
   ops: [{ l: 'Show one training', m: 'GET', p: 'candidates/{candidate}/trainings/{id}', rk: 'id' }] },
  '/rx_candidate_job_experiences': {
   ti: 'Candidate job experiences', su: 'Work history of the picked candidate. Dates are months (YYYY-MM).', nav: 'Candidate job experiences', addLabel: 'Add job experience',
   list: { m: 'GET', p: 'candidates/{candidate}/job-experiences', key: 'id', t: 'Job experiences', cols: [['Company', 'nama_perusahaan'], ['Last position', 'posisi_terakhir'], ['From', 'tanggal_mulai'], ['To', 'tanggal_selesai']] },
   create: { m: 'POST', p: 'candidates/{candidate}/job-experiences' }, update: { m: 'PUT', p: 'candidates/{candidate}/job-experiences/{id}' },
   del: { m: 'DELETE', p: 'candidates/{candidate}/job-experiences/{id}', c: 'Delete this job experience?' },
   form: [RCF('nama_perusahaan', 'Company', 'text', true), RCF('tanggal_mulai', 'From', 'month'), RCF('tanggal_selesai', 'To', 'month'),
    RCF('lokasi_kerja', 'Work location', 'text'), RCF('posisi_terakhir', 'Last position', 'text'), RCF('posisi_dalam_struktur', 'Position in structure', 'text'),
    RCF('tanggung_jawab', 'Responsibilities', 'area'), RCF('alasan_keluar', 'Reason for leaving', 'text')],
   ops: [{ l: 'Show one job experience', m: 'GET', p: 'candidates/{candidate}/job-experiences/{id}', rk: 'id' }] },
  '/rx_candidate_references': {
   ti: 'Candidate references', su: 'References of the picked candidate.', nav: 'Candidate references', addLabel: 'Add reference',
   list: { m: 'GET', p: 'candidates/{candidate}/references', key: 'id', t: 'References', cols: [['Name', 'nama'], ['Relation', 'kode_hubungan'], ['Phone', 'no_hp'], ['Company', 'perusahaan']] },
   create: { m: 'POST', p: 'candidates/{candidate}/references' }, update: { m: 'PUT', p: 'candidates/{candidate}/references/{id}' },
   del: { m: 'DELETE', p: 'candidates/{candidate}/references/{id}', c: 'Delete this reference?' },
   form: [RCF('nama', 'Name', 'text', true), RCF('kode_hubungan', 'Relation code', 'text', false, { h: 'kode of mst_hubungan' }), RCF('no_hp', 'Phone', 'text'), RCF('perusahaan', 'Company', 'text')],
   ops: [{ l: 'Show one reference', m: 'GET', p: 'candidates/{candidate}/references/{id}', rk: 'id' }] },
  '/rx_candidate_technical_tests': {
   ti: 'Technical tests', su: 'Technical tests assigned to the picked candidate (the list, and a new test with its brief).', nav: 'Candidate technical tests', addLabel: 'Assign technical test',
   list: { m: 'GET', p: 'candidates/{candidate}/technical-tests', key: 'id', t: 'Technical tests', cols: [['Description', 'deskripsi'], ['Deadline', 'deadline'], ['Assessor NIK', 'nik_assessor'], ['Status', 'status']] },
   create: { m: 'POST', p: 'candidates/{candidate}/technical-tests' },
   form: [RCF('deskripsi', 'Description', 'area', true), RCF('deadline', 'Deadline', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS', h: 'must be in the future' }),
    RCF('nik_assessor', 'Assessor NIK', 'text', true), RCF('brief', 'Brief (PDF or ZIP, max 20 MB)', 'file')],
   ops: [] },
  '/rx_candidate_technical_test_results': {
   ti: 'Technical test results', su: 'Result files the candidate or HR uploaded for the picked candidate.', nav: 'Candidate technical test results', addLabel: 'Upload result file',
   list: { m: 'GET', p: 'candidates/{candidate}/technical-test-results', key: 'id', t: 'Result files', cols: [['File', 'nama_file'], ['Size (bytes)', 'ukuran'], ['Type', 'mime']] },
   create: { m: 'POST', p: 'candidates/{candidate}/technical-test-results' },
   del: { m: 'DELETE', p: 'candidates/{candidate}/technical-test-results/{id}', c: 'Delete this result file?' },
   form: [RCF('file', 'File (PDF, image, ZIP/RAR or Office, max 20 MB)', 'file', true)],
   ops: [{ l: 'Download result file', m: 'GET', p: 'candidates/{candidate}/technical-test-results/{id}/file', rk: 'id', dl: 'technical-test-result' }] },
  '/rx_candidate_psikotes': {
   ti: 'Candidate psikotes', su: 'Psikotes of the picked candidate: scores, account, invitation, schedule, retest decisions.', nav: 'Candidate psikotes',
   ops: [
    { l: 'Psikotes scores (sheet)', m: 'GET', p: 'candidates/{candidate}/psikotes' },
    { l: 'Psikotes account', m: 'GET', p: 'candidates/{candidate}/psikotes/account' },
    { l: 'Psikotes history', m: 'GET', p: 'candidates/{candidate}/psikotes/history' },
    { l: 'Psikotes report', m: 'GET', p: 'candidates/{candidate}/psikotes/report' },
    { l: 'Psikotes images', m: 'GET', p: 'candidates/{candidate}/psikotes/images' },
    { l: 'Score of one test', m: 'GET', p: 'candidates/{candidate}/psikotes/scores/{test}', pp: { test: RC_TESTS } },
    { l: 'Assign psikotes', m: 'POST', p: 'candidates/{candidate}/psikotes', n: 'tests: comma separated (cfit,papi,kraeplin,ist_ra,ist_zr). catatan is required when this is a retest.',
     f: [RCF('tests', 'Tests', 'list', true, { h: RC_TESTS }), RCF('tanggal_awal', 'Test start', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS' }), RCF('tanggal_akhir', 'Test end', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS' }), RCF('catatan', 'Note (retest)', 'area')] },
    { l: 'Change the schedule', m: 'PATCH', p: 'candidates/{candidate}/psikotes', f: [RCF('tanggal_awal', 'Test start', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS' }), RCF('tanggal_akhir', 'Test end', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS' })] },
    { l: 'Cancel the attempt', m: 'DELETE', p: 'candidates/{candidate}/psikotes/attempt', d: 1, c: 'Cancel the running psikotes attempt of this candidate?' },
    { l: 'Send invitation', m: 'POST', p: 'candidates/{candidate}/psikotes/invitation' },
    { l: 'Reset psikotes login', m: 'POST', p: 'candidates/{candidate}/psikotes/reset-login', c: 'Reset the psikotes login of this candidate?' },
    { l: 'Approve retest', m: 'POST', p: 'candidates/{candidate}/psikotes/retest/{keputusan}', fx: { keputusan: 'approve' }, f: [RCF('catatan', 'Note', 'area')] },
    { l: 'Reject retest', m: 'POST', p: 'candidates/{candidate}/psikotes/retest/{keputusan}', fx: { keputusan: 'reject' }, d: 1, c: 'Reject the retest request?', f: [RCF('alasan', 'Reason (min 5 characters)', 'area', true)] },
    { l: 'Use an attempt result', m: 'POST', p: 'candidates/{candidate}/psikotes/use', f: [RCF('id_sesi', 'Attempt (id_sesi)', 'num', true)] },
   ] },
  '/rx_candidate_cnb': {
   ti: 'C&B form (candidate)', su: 'The candidate C&B form of the picked candidate, and payroll confirmation.', nav: 'Candidate C&B form',
   ops: [
    { l: 'Show C&B form', m: 'GET', p: 'candidates/{candidate}/cnb' },
    { l: 'C&B components', m: 'GET', p: 'candidates/{candidate}/cnb/components' },
    { l: 'Save C&B form', m: 'PUT', p: 'candidates/{candidate}/cnb', n: 'Body = CnbFormRequest as JSON: items[] {kode_field|kode_komponen, sisi current|expected, jumlah, basis, ...}, thp_saat_ini, thp_diharapkan, posisi_saat_ini, perusahaan_saat_ini, kode_tipe_ptkp.',
     f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "items": []\n}' })] },
    { l: 'Confirm (payroll)', m: 'POST', p: 'candidates/{candidate}/cnb/confirm', c: 'Confirm this C&B form as payroll?' },
    { l: 'Unconfirm (payroll)', m: 'POST', p: 'candidates/{candidate}/cnb/unconfirm', d: 1, c: 'Unconfirm the C&B form?' },
    { l: 'Download payslip', m: 'GET', p: 'candidates/{candidate}/cnb/payslips/{payslip}/file', dl: 'payslip' },
   ] },
  '/rx_candidate_cnb_proposals': {
   ti: 'C&B proposals', su: 'Proposal versions of the picked candidate. Versions are listed; the body of a version is sent as JSON.', nav: 'Candidate C&B proposals',
   list: { m: 'GET', p: 'candidates/{candidate}/cnb-proposals', key: 'versi', t: 'Proposal versions', cols: [['Version', 'versi'], ['Valid from', 'tanggal_berlaku'], ['Calculated at', 'dihitung_at'], ['Locked', 'locked']] },
   ops: [
    { l: 'Latest version', m: 'GET', p: 'candidates/{candidate}/cnb-proposals/latest' },
    { l: 'Prefill', m: 'GET', p: 'candidates/{candidate}/cnb-proposals/prefill' },
    { l: 'Options', m: 'GET', p: 'candidates/{candidate}/cnb-proposals/options' },
    { l: 'Show version', m: 'GET', p: 'candidates/{candidate}/cnb-proposals/{versi}', rk: 'versi' },
    { l: 'Calculate (preview)', m: 'POST', p: 'candidates/{candidate}/cnb-proposals/calculate', n: 'Body = CnbProposalRequest: lines[] {kode_komponen_gaji, sisi current|proposal, jumlah, basis gross|nett, periode bulanan|tahunan}, benefits[], current_rumus[], tanggal_berlaku, kode_* codes.',
     f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "lines": [],\n  "benefits": []\n}' })] },
    { l: 'Generate from koreksi', m: 'POST', p: 'candidates/{candidate}/cnb-proposals/generate', n: 'Body = CnbProposalGenerateRequest: proposal[] {kode_komponen_gaji, jumlah}, tanggal_berlaku, kode_*.',
     f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "proposal": []\n}' })] },
    { l: 'Create a version', m: 'POST', p: 'candidates/{candidate}/cnb-proposals', f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "lines": [],\n  "benefits": []\n}' })] },
    { l: 'Update a version', m: 'PUT', p: 'candidates/{candidate}/cnb-proposals/{versi}', rk: 'versi', f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "lines": [],\n  "benefits": []\n}' })] },
    { l: 'Duplicate a version', m: 'POST', p: 'candidates/{candidate}/cnb-proposals/{versi}/duplicate', rk: 'versi' },
    { l: 'Submit a version', m: 'POST', p: 'candidates/{candidate}/cnb-proposals/{versi}/submit', rk: 'versi', c: 'Submit this proposal version?' },
    { l: 'Candidate answer', m: 'POST', p: 'candidates/{candidate}/cnb-proposals/{versi}/jawaban', rk: 'versi', f: [
     RCF('jawaban', 'Answer', 'sel', true, { o: RC_JAWABAN }), RCF('catatan', 'Note (nego)', 'area'), RCF('kode_alasan', 'Reason code (tolak)', 'text'),
     RCF('tanggal_bergabung', 'Join date (setuju)', 'date')] },
    { l: 'Save placement', m: 'PUT', p: 'candidates/{candidate}/cnb-proposals/penempatan', f: [RCF('kode_perusahaan', 'Company code', 'text', true), RCF('kode_lokasi_payroll', 'Payroll location', 'text', true),
     RCF('kode_tingkat_jabatan', 'Level code', 'text', true), RCF('kode_template_gaji', 'Salary template', 'text', true), RCF('tanggal_bergabung', 'Join date', 'date'), RCF('kode_tipe_ptkp', 'PTKP type', 'text', true)] },
   ] },
  '/rx_candidate_cnb_koreksi': {
   ti: 'C&B koreksi', su: 'Corrections of the candidate C&B form, applied when a proposal is generated.', nav: 'Candidate C&B koreksi', addLabel: 'Save correction',
   list: { m: 'GET', p: 'candidates/{candidate}/cnb-proposals/koreksi', key: 'id', t: 'Corrections', cols: [['Field', 'kode_field'], ['Action', 'aksi'], ['Side', 'sisi'], ['Component', 'kode_komponen_gaji'], ['Amount', 'jumlah']] },
   create: { m: 'PUT', p: 'candidates/{candidate}/cnb-proposals/koreksi' },
   del: { m: 'DELETE', p: 'candidates/{candidate}/cnb-proposals/koreksi/{id}', c: 'Delete this correction?' },
   form: [RCF('kode_field', 'Field', 'text', true), RCF('urutan', 'Order (1-7)', 'num'),
    RCF('aksi', 'Action', 'sel', true, { o: [['pindah', 'pindah'], ['ubah', 'ubah'], ['abaikan', 'abaikan'], ['nol', 'nol'], ['rumus', 'rumus']] }),
    RCF('sisi', 'Side', 'sel', false, { o: [['current', 'current'], ['expected', 'expected']] }), RCF('kode_komponen_gaji', 'Component (pindah)', 'text'),
    RCF('mode', 'Mode (pindah)', 'sel', false, { o: [['jumlahkan', 'jumlahkan'], ['ganti', 'ganti']] }), RCF('jumlah', 'Amount', 'num'),
    RCF('basis', 'Basis', 'sel', false, { o: [['gross', 'gross'], ['nett', 'nett']] }), RCF('alasan', 'Reason', 'area')] },
  '/rx_candidate_internal_equity': {
   ti: 'Internal equity', su: 'Salary ranges of the picked candidate, uploaded by payroll. A save replaces all rows.', nav: 'Candidate internal equity',
   ops: [
    { l: 'Show internal equity', m: 'GET', p: 'candidates/{candidate}/internal-equity' },
    { l: 'Replace internal equity', m: 'PUT', p: 'candidates/{candidate}/internal-equity', n: 'Body = {rows: [{kelompok, keterangan: Min|Max|Median|75%, gp, tp}]}.', d: 1, c: 'Replace all internal equity rows of this candidate?',
     f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "rows": [\n    {"kelompok": "", "keterangan": "Min", "gp": 0, "tp": 0}\n  ]\n}' })] },
   ] },
  '/rx_candidate_bpjs': {
   ti: 'BPJS Kesehatan tambahan', su: 'Family members added to the BPJS Kesehatan of the picked candidate (at most 5 family ids).', nav: 'Candidate BPJS tambahan',
   ops: [
    { l: 'Show BPJS tambahan', m: 'GET', p: 'candidates/{candidate}/bpjs-kes-tambahan' },
    { l: 'Save BPJS tambahan', m: 'PATCH', p: 'candidates/{candidate}/bpjs-kes-tambahan', n: 'family_ids: comma separated ids of the families (empty = none).', f: [RCF('family_ids', 'Family ids', 'list', false, { arr: true, h: 'from Candidate families, max 5' })] },
   ] },
  '/rx_candidate_offerings': {
   ti: 'Offerings (candidate)', su: 'Offerings of the picked candidate and the signed offer letter.', nav: 'Candidate offerings',
   list: { m: 'GET', p: 'candidates/{candidate}/offerings', key: 'id', t: 'Offerings', cols: [['Status', 'status'], ['Created', 'created_at']] },
   ops: [
    { l: 'Create offering', m: 'POST', p: 'candidates/{candidate}/offerings', c: 'Create an offering for this candidate? It needs an approved C&B form.' },
    { l: 'Upload signed offer', m: 'POST', p: 'candidates/{candidate}/offering/signed', n: 'PDF, JPG or PNG, max 5 MB.', f: [RCF('file', 'Signed offer file', 'file', true)] },
   ] },
  '/rx_candidate_onboarding': {
   ti: 'Onboarding (candidate)', su: 'Onboarding of the picked candidate.', nav: 'Candidate onboarding',
   ops: [
    { l: 'Show onboarding', m: 'GET', p: 'candidates/{candidate}/onboarding' },
    { l: 'Create onboarding', m: 'POST', p: 'candidates/{candidate}/onboarding', f: [
     RCF('tanggal_bergabung', 'Join date', 'date', true), RCF('kode_tipe_karyawan', 'Employee type code', 'text'), RCF('durasi_kontrak_bulan', 'Contract months', 'num'),
     RCF('kode_posisi', 'Position code', 'text'), RCF('kode_tingkat_jabatan', 'Level code', 'text'), RCF('kode_perusahaan', 'Company code', 'text'),
     RCF('kode_lokasi', 'Location code', 'text'), RCF('nik_atasan', 'Supervisor NIK', 'text'), RCF('masa_percobaan_bulan', 'Probation months', 'num'),
     RCF('tanggal_mulai', 'Contract start', 'date'), RCF('spt_process', 'SPT process date', 'date'), RCF('spt13', 'SPT 13', 'num'), RCF('spt18', 'SPT 18', 'num')] },
   ] },
  '/rx_candidate_mcus': {
   ti: 'MCU (candidate)', su: 'Medical check-ups (MCU) of the picked candidate.', nav: 'Candidate MCU', addLabel: 'Schedule MCU',
   list: { m: 'GET', p: 'candidates/{candidate}/mcus', key: 'id', t: 'MCU', cols: [['Date', 'tanggal'], ['Lab', 'kode_lab'], ['Result', 'hasil'], ['Status', 'status']] },
   create: { m: 'POST', p: 'candidates/{candidate}/mcus' },
   form: [RCF('tanggal', 'Date', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS' }), RCF('kode_lab', 'Lab code', 'text', true, { h: 'an active lab' }), RCF('alamat', 'Address', 'area')],
   ops: [] },
  '/rx_candidate_documents': {
   ti: 'Document administration (candidate)', su: 'Document administration records of the picked candidate (read only here; per-item actions are on the document screen).', nav: 'Candidate documents',
   list: { m: 'GET', p: 'candidates/{candidate}/document-administrations', key: 'id', t: 'Document administrations', cols: [['Id', 'id'], ['Status', 'status'], ['Created', 'created_at']] },
   ops: [] },
  '/rx_candidate_forms': {
   ti: 'Candidate forms', su: 'Forms of the picked candidate and their review (confirm or reject).', nav: 'Candidate forms',
   list: { m: 'GET', p: 'candidates/{candidate}/forms', key: 'jenis_form', t: 'Forms', cols: [['Form', 'jenis_form'], ['Step', 'tahapan'], ['Status', 'status']] },
   ops: [{ l: 'Review form', m: 'POST', p: 'candidates/{candidate}/forms/{jenisForm}/review', pp: { jenisForm: RC_FORMS }, n: 'submitted_at is the time the candidate submitted the form (YYYY-MM-DD HH:MM:SS). catatan is required when rejected.', f: [
    RCF('keputusan', 'Decision', 'sel', true, { o: [['confirmed', 'confirmed'], ['rejected', 'rejected']] }), RCF('submitted_at', 'Submitted at', 'text', true, { ph: 'YYYY-MM-DD HH:MM:SS' }), RCF('catatan', 'Note', 'area')] }] },
  '/rx_candidate_forms_queue': {
   ti: 'Candidate forms queue', su: 'Forms waiting for review, for every candidate in your PTKs.', nav: 'Candidate forms queue', pick: false,
   list: { m: 'GET', p: 'candidate-forms', key: 'id', t: 'Form queue', cols: [['Candidate', 'kode_candidate'], ['Form', 'jenis_form'], ['Status', 'status']] } },
  '/rx_candidate_steps': {
   ti: 'Steps (candidate)', su: 'Recruitment steps and the result of a step for the picked candidate.', nav: 'Candidate steps',
   ops: [
    { l: 'Steps', m: 'GET', p: 'candidates/{candidate}/steps' },
    { l: 'Process', m: 'GET', p: 'candidates/{candidate}/process' },
    { l: 'Record step result', m: 'POST', p: 'candidates/{candidate}/steps/{tahapan}/result', pp: { tahapan: RC_STEPS }, n: 'pool (release|blacklist) only with hasil failed; kode_alasan_pool is required with release.', d: 1, c: 'Record this step result? A failed step can end the candidate process.', f: [
     RCF('hasil', 'Result', 'sel', true, { o: [['passed', 'passed'], ['failed', 'failed']] }), RCF('kode_alasan', 'Reason code', 'text'), RCF('catatan', 'Note', 'area'),
     RCF('pool', 'Pool', 'sel', false, { o: [['release', 'release'], ['blacklist', 'blacklist']] }), RCF('kode_alasan_pool', 'Pool reason code', 'text'), RCF('catatan_pool', 'Pool note', 'text')] },
    { l: 'Save screening notes', m: 'PUT', p: 'candidates/{candidate}/screening-notes', f: [RCF('catatan_screening', 'Screening notes', 'area', false, { nul: true })] },
   ] },
  '/rx_candidate_costs': {
   ti: 'Recruitment costs (candidate)', su: 'Recruitment cost amounts of the picked candidate. There is no list endpoint: use the bulk save or one item.', nav: 'Candidate costs',
   ops: [
    { l: 'Save costs (bulk)', m: 'PUT', p: 'candidates/{candidate}/costs', n: 'Body = {items: [{kode: recruitment cost kode, jumlah: amount or null to clear}]}.', f: [RCF('body', 'Body (JSON)', 'json', true, { whole: true, def: '{\n  "items": [{"kode": "", "jumlah": 0}]\n}' })] },
    { l: 'Save one cost item', m: 'PUT', p: 'candidates/{candidate}/costs/{item}', f: [RCF('jumlah', 'Amount', 'num', true)] },
    { l: 'Delete one cost item', m: 'DELETE', p: 'candidates/{candidate}/costs/{item}', d: 1, c: 'Delete (clear) this cost item?' },
   ] },
  '/rx_candidate_actions': {
   ti: 'Candidate actions', su: 'Actions on the picked candidate: history, CV, point of hire, join date, account, release, withdraw.', nav: 'Candidate actions',
   ops: [
    { l: 'History', m: 'GET', p: 'candidates/{candidate}/history' },
    { l: 'Download CV', m: 'GET', p: 'candidates/{candidate}/cv', dl: 'candidate-cv' },
    { l: 'Save point of hire', m: 'PUT', p: 'candidates/{candidate}/poh', f: [RCF('kode_poh', 'Point of hire (province code)', 'text', true)] },
    { l: 'Save join date', m: 'PATCH', p: 'candidates/{candidate}/join-date', n: 'Empty = clear the join date.', f: [RCF('tanggal_bergabung', 'Join date', 'date', false, { nul: true })] },
    { l: 'Generate account', m: 'POST', p: 'candidates/{candidate}/account', c: 'Create the candidate account (psikotes/portal login)?' },
    { l: 'Extend account', m: 'POST', p: 'candidates/{candidate}/account/extend' },
    { l: 'Account password', m: 'GET', p: 'candidates/{candidate}/account/password', n: 'Shows the account password in the answer. Handle with care.' },
    { l: 'Withdraw candidate', m: 'POST', p: 'candidates/{candidate}/withdraw', d: 1, c: 'Withdraw this candidate from the process?', f: [RCF('kode_alasan', 'Reason code', 'text', true), RCF('catatan', 'Note', 'area')] },
    { l: 'Release candidate', m: 'POST', p: 'candidates/{candidate}/release', d: 1, c: 'Release this candidate? It can end in the talent pool or the blacklist.', f: [
     RCF('kode_alasan', 'Reason code', 'text', true), RCF('catatan', 'Note', 'area'), RCF('blacklist', 'Blacklist', 'bool', true),
     RCF('nama_jabatan_ptk', 'PTK position name', 'text', true), RCF('nama_organisasi_ptk', 'PTK organization name', 'text', true)] },
   ] },
  '/rx_candidate_applied': {
   ti: 'Applied candidates', su: 'Applicants (applied-candidates): review, check identity, to pool, reject.', nav: 'Applied candidates', pick: false, addLabel: 'Add applicant',
   list: { m: 'GET', p: 'applied-candidates', q: { per_page: 100 }, key: 'kode', t: 'Applicants', cols: [['Code', 'kode'], ['Name', r => ((r.nama_depan || '') + ' ' + (r.nama_belakang || '')).trim()], ['Email', 'email'], ['Status', 'status']] },
   create: { m: 'POST', p: 'applied-candidates' }, update: { m: 'PUT', p: 'applied-candidates/{id}' },
   del: { m: 'DELETE', p: 'applied-candidates/{id}', c: 'Delete this applicant?' },
   form: [RCF('nama_depan', 'First name', 'text', true), RCF('nama_belakang', 'Last name', 'text'), RCF('no_hp', 'Phone', 'text', true),
    RCF('email', 'Email', 'text', true), RCF('tanggal_lahir', 'Birth date', 'date'), RCF('kode_domisili', 'Domicile (province code)', 'text', true),
    RCF('kode_sumber_kandidat', 'Source code (create)', 'text', false, { h: 'required on create' }), RCF('kode_talent_request', 'PTK code', 'text'),
    RCF('kode_posisi', 'Position code', 'text'), RCF('is_fresh_graduate', 'Fresh graduate', 'bool'), RCF('pendidikan_terakhir', 'Last education', 'sel', false, { o: RC_EDU }),
    RCF('tahun_pengalaman', 'Years of experience', 'num'), RCF('posisi_pengalaman', 'Experience position', 'text'), RCF('perusahaan_terakhir', 'Last company', 'text'),
    RCF('catatan_screening', 'Screening notes', 'area')],
   ops: [
    { l: 'Check identity', m: 'POST', p: 'applied-candidates/check', f: [RCF('no_identitas', 'Identity number', 'text', true), RCF('tanggal_lahir', 'Birth date', 'date', true), RCF('email', 'Email', 'text')] },
    { l: 'Mark reviewed', m: 'POST', p: 'applied-candidates/review', n: 'kode: comma separated applicant codes.', f: [RCF('kode', 'Applicant codes', 'list', true), RCF('reviewed', 'Reviewed', 'bool')] },
    { l: 'Show applicant', m: 'GET', p: 'applied-candidates/{id}', rk: 'id' },
    { l: 'Download CV', m: 'GET', p: 'applied-candidates/{id}/cv', rk: 'id', dl: 'applicant-cv' },
    { l: 'Move to pool', m: 'POST', p: 'applied-candidates/{id}/to-pool', rk: 'id', n: 'kode_alasan is a pool reason (kategori pool).', f: [
     RCF('kode_alasan', 'Pool reason code', 'text', true), RCF('catatan', 'Note', 'area'), RCF('nama_jabatan_ptk', 'PTK position name', 'text'),
     RCF('nama_organisasi_ptk', 'PTK organization name', 'text'), RCF('no_identitas', 'Identity number', 'text'), RCF('tanggal_lahir', 'Birth date', 'date'), RCF('active', 'Active', 'bool')] },
    { l: 'Reject applicant', m: 'POST', p: 'applied-candidates/{id}/reject', rk: 'id', d: 1, c: 'Reject this applicant?', n: 'kode_alasan is a reject reason (kategori reject).', f: [RCF('kode_alasan', 'Reject reason code', 'text', true), RCF('catatan', 'Note', 'area')] },
   ] },
  '/rx_candidate_database': {
   ti: 'Candidate database', su: 'Every candidate ever recorded (candidate-database), by email.', nav: 'Candidate database', pick: false,
   list: { m: 'GET', p: 'candidate-database', q: { per_page: 100 }, key: 'email', t: 'Candidates', cols: [['Email', 'email'], ['Name', r => ((r.nama_depan || '') + ' ' + (r.nama_belakang || '')).trim()], ['Status', 'status']] },
   ops: [
    { l: 'Show by email', m: 'GET', p: 'candidate-database/{email}', rk: 'email' },
    { l: 'Export', m: 'GET', p: 'candidate-database/export', dl: 'candidate-database-export' },
   ] },
 };
 Object.keys(RC_DEFS).forEach(r => {
  const d = RC_DEFS[r];
  RCD[r] = d;
  L(r, { t: 'rcand', ti: d.ti, su: d.su || '', c: '', f: '' });
  LIVE.add(r);
  navAdd30('rec', I('API · ' + d.nav, r, 'R'));
 });
 V.rcand = r => rcRender(r);
 document.addEventListener('change', e => {
  const el = e.target;
  if (!el || el.id !== 'rc-pick') return;
  RCN.pick = el.value; RCN.rows = {}; RCN.loaded = {}; RCN.edit = {}; RCN.draft = {}; RCN.res = {};
  render();
 });
}
