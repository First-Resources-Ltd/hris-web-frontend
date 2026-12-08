/* ===== Recruitment API screens: setup masters, form templates, recruitment templates, form designer, lookups (api-76) =====
 * Endpoints: routes/web-hris/recruitment.php in hris-backend (feat/ess-notifications), HRIS login token.
 * - Masters (list + add/edit/delete): alasan, hubungan, sumber-kandidat, dokumen, recruitment-cost.
 * - Form templates and recruitment templates: list + add/edit/delete, row actions Duplicate (and Forms for form templates).
 * - Form designer: the sections and fields of a candidate form, saved as JSON (PUT recruitment-forms/{form}), new forms
 *   (POST recruitment-form-templates/{formTemplate}/forms), delete.
 * - Setup Lookups: the dropdown, preview, catalog, payroll-component and single-record GETs.
 * The steps of a recruitment template and the sections of a form are JSON, in the same shape the server validates. ===== */
if (API_ON) {
 const rsYn = v => (v === 'Yes' || v === true ? true : v === 'No' || v === false ? false : undefined);
 const rsYnS = v => (v ? 'Yes' : 'No');
 const rsNum = v => (v === '' || v == null ? undefined : +v);
 const rsNull = v => (v === '' || v == null ? null : v);
 const rsList = t => String(t || '').split(/[\s,]+/).filter(Boolean);
 const rsJson = (t, label) => { try { return JSON.parse(t) } catch (e) { throw new Error(label + ' is not valid JSON: ' + e.message) } };
 const rsVal = id => { const e = document.getElementById(id); return e ? e.value : '' };
 /* the server call of api-70 (rxApi), copied: that one is private to its own block. Same contract: throws Error(message). */
 async function rsApi(method, path, payload) {
  method = (method || 'GET').toUpperCase();
  let url = apiBase() + '/' + String(path).replace(/^\//, '');
  const h = { Accept: 'application/json' }, t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  const opt = { method, headers: h };
  if (method === 'GET') { const s = new URLSearchParams(payload || {}).toString(); if (s) url += (url.includes('?') ? '&' : '?') + s }
  else { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload || {}) }
  const res = await fetch(url, opt);
  const txt = await res.text();
  let j; try { j = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status + ' on ' + method + ' ' + path) }
  if (res.status === 401 || j.expired_token) { apiExpired(); throw new Error(j.message || 'Session expired, please sign in again.') }
  if (j.success === false || res.status >= 400) { const m = j.message || (j.errors ? Object.values(j.errors).flat().join(', ') : '') || ('Server error ' + res.status); const e = new Error(typeof m === 'string' ? m : JSON.stringify(m)); e.status = res.status; e.body = j; throw e }
  return j;
 }
 /* the steps of a recruitment template, in the input shape: [{tahapan, urutan, forms: [kode]}] */
 const rsSteps = stages => (stages || []).flatMap(st => (st.steps || []).map(s => ({ tahapan: s.tahapan, urutan: st.urutan, forms: (s.forms || []).map(f => f.kode) })));
 /* a form's sections in the input shape: the keys the server sets itself (kode, sistem) are left out */
 const rsStrip = secs => (secs || []).map(s => {
  const { kode, fields, ...rest } = s;
  return { ...rest, fields: (fields || []).map(f => { const { kode: fk, sistem, ...g } = f; return { ...g, options: g.options || [] } }) };
 });
 /* every page of a paginated list (meta.last_page), 100 rows a page: the screens read the whole list */
 async function rsAll(path, q) {
  const out = [];
  for (let p = 1; ; p++) {
   const j = await rsApi('GET', path, Object.assign({}, q || {}, { per_page: 100, page: p }));
   out.push(...apiRows(j));
   const last = j.meta && j.meta.last_page;
   if (!last || p >= last) break;
  }
  return out;
 }
 const rsPaged = (route, path) => { APIMAP[route].list = () => rsAll(path) };

 /* ---------- masters: kode/nama + flags (kode is set on create and cannot change) ---------- */
 rxScreen('/rx_alasan', {
  ti: 'Alasan', su: 'Reasons for releasing or blacklisting a candidate. Kode cannot change after create.', add: 'Add Alasan',
  c: 'Kode|Nama|Kategori|Wajib Catatan|Aktif',
  f: 'Kode*|Nama*|Kategori*:sel=umum,offering,pool,reject|Wajib Catatan:bool|Aktif:bool',
  path: 'alasan', key: 'kode', nav: 'API · Alasan',
  row: x => ({ kode: x.kode, nama: x.nama, kategori: x.kategori, wajib_catatan: rsYnS(x.wajib_catatan), aktif: rsYnS(x.aktif) }),
  body: (v, isNew) => ({ ...(isNew ? { kode: v.kode } : {}), nama: v.nama, kategori: v.kategori, wajib_catatan: rsYn(v.wajib_catatan), aktif: rsYn(v.aktif) }),
 });
 rsPaged('/rx_alasan', 'alasan');

 rxScreen('/rx_hubungan', {
  ti: 'Hubungan', su: 'Relationship types for family and emergency contacts. Kode cannot change after create.', add: 'Add Hubungan',
  c: 'Kode|Nama|Aktif', f: 'Kode*|Nama*|Aktif:bool',
  path: 'hubungan', key: 'kode', nav: 'API · Hubungan',
  row: x => ({ kode: x.kode, nama: x.nama, aktif: rsYnS(x.aktif) }),
  body: (v, isNew) => ({ ...(isNew ? { kode: v.kode } : {}), nama: v.nama, aktif: rsYn(v.aktif) }),
 });

 rxScreen('/rx_sumber_kandidat', {
  ti: 'Sumber Kandidat', su: 'Candidate sources outside the job portal. Kode cannot change after create.', add: 'Add Sumber',
  c: 'Kode|Nama|Tampil di Portal|Urutan|Aktif',
  f: 'Kode*|Nama*|Tampil di Portal:bool|Urutan:num|Aktif:bool',
  path: 'sumber-kandidat', key: 'kode', nav: 'API · Sumber Kandidat',
  row: x => ({ kode: x.kode, nama: x.nama, tampil_di_portal: rsYnS(x.tampil_di_portal), urutan: x.urutan, aktif: rsYnS(x.aktif) }),
  body: (v, isNew) => ({ ...(isNew ? { kode: v.kode } : {}), nama: v.nama, tampil_di_portal: rsYn(v.tampil_di_portal), urutan: rsNum(v.urutan), aktif: rsYn(v.aktif) }),
 });

 rxScreen('/rx_dokumen', {
  ti: 'Dokumen', su: 'Document types HR can ask a candidate for. Syarat: when it is asked (selalu, berpengalaman, menikah, manual).', add: 'Add Dokumen',
  c: 'Kode|Nama|Syarat|Deskripsi|Aktif',
  f: 'Kode*|Nama*|Syarat*:sel=selalu,berpengalaman,menikah,manual|Deskripsi:area|Aktif:bool',
  path: 'dokumen', key: 'kode', nav: 'API · Dokumen',
  row: x => ({ kode: x.kode, nama: x.nama, syarat: x.syarat, deskripsi: x.deskripsi || '', aktif: rsYnS(x.aktif) }),
  body: (v, isNew) => ({ ...(isNew ? { kode: v.kode } : {}), nama: v.nama, syarat: v.syarat, deskripsi: rsNull(v.deskripsi), aktif: rsYn(v.aktif) }),
 });

 /* the recruitment cost items: the code is generated by the server, so it is never sent */
 rxScreen('/rx_recruitment_cost', {
  ti: 'Recruitment Cost', su: 'Cost items HR records per candidate. The code is generated. Refused once a candidate has an amount for it (set Aktif = No instead).', add: 'Add Cost',
  c: 'Kode|Nama|Tipe|Input Proses|Wajib#is_wajib|Aktif',
  f: 'Nama*|Tipe*:sel=alat_kerja,kandidat|Input Proses*#input_proses:sel=screening,interview,technical_test,psychotest,offering,mcu,onboarding|Wajib#is_wajib:bool|Aktif:bool',
  path: 'recruitment-cost', key: 'kode', nav: 'API · Recruitment Cost',
  row: x => ({ kode: x.kode, nama: x.nama, tipe: x.tipe, input_proses: x.input_proses, is_wajib: rsYnS(x.is_wajib), aktif: rsYnS(x.aktif) }),
  body: v => ({ nama: v.nama, tipe: v.tipe, input_proses: v.input_proses, is_wajib: rsYn(v.is_wajib), aktif: rsYn(v.aktif) }),
 });
 rsPaged('/rx_recruitment_cost', 'recruitment-cost');

 /* ---------- form templates: sets of candidate forms ---------- */
 const RSFT = '/rx_recruitment_form_templates', RST = '/rx_recruitment_templates', RXFR = '/rx_form_designer', RSLR = '/rx_setup_lookups';
 rxScreen(RSFT, {
  ti: 'Form Templates', su: 'Sets of candidate forms. A recruitment template picks one; the default is preselected. Open Forms to design the forms of a set.', add: 'Add Form Template',
  c: 'Kode|Nama|Deskripsi|Default#is_default|Aktif|Jumlah Form#jumlah_form|Dipakai#digunakan',
  f: 'Nama*|Deskripsi:area|Aktif:bool|Default?#is_default:bool',
  path: 'recruitment-form-templates', key: 'kode', nav: 'API · Form Templates',
  acts: 'Forms|Duplicate',
  row: x => ({
   kode: x.kode, nama: x.nama, deskripsi: x.deskripsi || '', is_default: rsYnS(x.is_default), aktif: rsYnS(x.aktif),
   // status: the reference dropdown of recruitment templates skips the inactive ones
   status: x.aktif ? 'Active' : 'Inactive', jumlah_form: (x.forms || []).length, digunakan: rsYnS(x.digunakan),
  }),
  body: v => ({ nama: v.nama, deskripsi: rsNull(v.deskripsi), aktif: rsYn(v.aktif), is_default: rsYn(v.is_default) }),
 });
 rsPaged(RSFT, 'recruitment-form-templates');
 rxAct(RSFT, 'Forms', row => { RXF.tpl = row.kode; RXF.fk = ''; RXF.err = ''; go(RXFR); return Promise.resolve() });
 rxAct(RSFT, 'Duplicate', row => {
  rxConfirm('Duplicate form template', 'Copy "' + row.nama + '" with all its forms and their content? The copy is active and is not the default.', 'Duplicate',
   () => rxRun(rsApi('POST', 'recruitment-form-templates/' + row.kode + '/duplicate', {}), [RSFT], 'Form template duplicated'));
  return Promise.resolve();
 });

 /* ---------- recruitment templates: the steps of a recruitment process ---------- */
 rxScreen(RST, {
  ti: 'Recruitment Templates', su: 'The recruitment process: steps in order and the forms of each step. Steps (JSON): [{"tahapan":"screening","urutan":1,"forms":["RFM..."]}, ...]. Onboarding is required and last. Recruiters: NIKs separated by commas.', add: 'Add Template',
  c: 'Kode|Nama|Form Template#nama_form_template|Default#is_default|Aktif|Jumlah PTK#jumlah_ptk|Dipakai#digunakan',
  f: 'Nama*|Form Template*:ref=' + RSFT + '>kode_form_template,nama_form_template|Recruiters (NIK)#recruiters_text:area|Steps (JSON)*#steps_json:area|Default?#is_default:bool|Aktif:bool',
  path: 'recruitment-templates', key: 'kode', nav: 'API · Recruitment Templates',
  acts: 'Duplicate',
  row: x => ({
   kode: x.kode, nama: x.nama, kode_form_template: x.kode_form_template, nama_form_template: x.nama_form_template,
   is_default: rsYnS(x.is_default), aktif: rsYnS(x.aktif), jumlah_ptk: x.jumlah_ptk, digunakan: rsYnS(x.digunakan),
   recruiters_text: (x.recruiters || []).map(r => r.nik).join(', '),
   steps_json: JSON.stringify(rsSteps(x.stages), null, 2),
  }),
  body: v => ({
   nama: v.nama, kode_form_template: v.kode_form_template, recruiters: rsList(v.recruiters_text),
   steps: rsJson(v.steps_json, 'Steps'), is_default: rsYn(v.is_default), aktif: rsYn(v.aktif),
  }),
 });
 rsPaged(RST, 'recruitment-templates');
 rxAct(RST, 'Duplicate', row => {
  rxConfirm('Duplicate recruitment template', 'Copy "' + row.nama + '" with its steps and forms? The copy is active, not the default, and has no recruiters.', 'Duplicate',
   () => rxRun(rsApi('POST', 'recruitment-templates/' + row.kode + '/duplicate', {}), [RST], 'Recruitment template duplicated'));
  return Promise.resolve();
 });

 /* ---------- form designer: one form of a set, its sections and fields ---------- */
 const RXF = { asked: {}, data: {}, err: '', busy: false, tpl: '', fk: '', txt: {} };
 const RXF_SAMPLE = JSON.stringify({ nama: 'Form baru', deskripsi: '', jenis_form: null, urutan: 1, aktif: true,
  sections: [{ judul: 'Data', fields: [{ kode_field: 'catatan', label: 'Catatan', tipe: 'textarea', wajib: false }] }] }, null, 2);
 const rxfTxt = (id, def) => (RXF.txt[id] !== undefined ? RXF.txt[id] : def);
 const rxfReset = () => { RXF.asked = {}; RXF.data = {} };
 /* reads once per key (a failed read is not retried by itself: Refresh asks again) */
 const rxfNeed = (key, get) => {
  if (RXF.asked[key]) return RXF.data[key];
  RXF.asked[key] = 1;
  Promise.resolve().then(get).then(d => { RXF.data[key] = d; render() })
   .catch(e => { RXF.data[key] = null; RXF.err = e.message; render() });
  return undefined;
 };
 /* one write: busy while it runs, then the screen reads again */
 const rxfWrite = (p, msg, after) => {
  RXF.busy = true; RXF.err = ''; render();
  p.then(res => { RXF.busy = false; if (after) after(); rxfReset(); toast((res && res.message) || msg); render() })
   .catch(e => { RXF.busy = false; RXF.err = e.message; render() });
 };
 V.rxform = () => {
  const tl = rxfNeed('tpls', () => rsAll('recruitment-form-templates'));
  const td = RXF.tpl ? rxfNeed('tpl:' + RXF.tpl, () => rsApi('GET', 'recruitment-form-templates/' + RXF.tpl).then(j => j.data)) : null;
  const fd = RXF.fk ? rxfNeed('form:' + RXF.fk, () => rsApi('GET', 'recruitment-forms/' + RXF.fk).then(j => j.data)) : null;
  const err = RXF.err ? '<div class="banner" role="alert" style="margin-bottom:14px">' + ic('alert', 18) + '<span style="flex:1">' + esc(RXF.err) + '</span></div>' : '';
  const busy = RXF.busy ? '<span class="mut small">Saving…</span>' : '';
  const tRows = Array.isArray(tl) ? tl.map(t => '<tr><td>' + esc(t.kode) + '</td><td>' + esc(t.nama) + '</td><td class="mut small">' + (t.forms || []).length + ' form(s)</td><td>' +
   B(RXF.tpl === t.kode ? 'Selected' : 'Open', 'rxfPick', { sm: 1, id: t.kode, p: RXF.tpl === t.kode }) + '</td></tr>').join('') : '';
  const tBox = '<section class="card" style="overflow:hidden;margin-bottom:16px"><div class="tbar"><div><b>Form templates</b><div class="mut small">Pick a set to see and design its forms.</div></div>' + busy + '</div>' +
   (tl === undefined ? '<div class="mut" style="padding:14px 16px">Loading…</div>' : tl === null ? '<div class="mut" style="padding:14px 16px">Could not read the form templates.</div>' :
   '<div class="tw"><table><thead><tr><th>Kode</th><th>Nama</th><th>Forms</th><th></th></tr></thead><tbody>' + (tRows || '<tr><td colspan="4" class="mut">No form template.</td></tr>') + '</tbody></table></div>') + '</section>';

  let formsBox = '';
  if (RXF.tpl) {
   const forms = td ? (td.forms || []) : [];
   const fRows = forms.map(f => '<tr><td>' + esc(f.kode) + '</td><td>' + esc(f.nama) + '</td><td class="mut small">' + esc(f.jenis_form_nama || '') + '</td><td class="mut small">' +
    f.jumlah_section + ' section(s), ' + f.jumlah_field + ' field(s)</td><td>' + chipFor(f.aktif ? 'Yes' : 'No') + '</td><td style="white-space:nowrap">' +
    B('Open', 'rxfOpen', { sm: 1, id: f.kode }) + ' ' + B('Delete', 'rxfDelForm', { sm: 1, d: 1, id: f.kode }) + '</td></tr>').join('');
   formsBox = '<section class="card" style="overflow:hidden;margin-bottom:16px"><div class="tbar"><div><b>Forms of ' + esc(td ? td.nama : RXF.tpl) + '</b>' +
    '<div class="mut small">A form is one candidate form (profile, application, C&amp;B, administration, or custom). One form per kind in a set.</div></div></div>' +
    (td === undefined ? '<div class="mut" style="padding:14px 16px">Loading…</div>' : td === null ? '<div class="mut" style="padding:14px 16px">Could not read this form template.</div>' :
    '<div class="tw"><table><thead><tr><th>Kode</th><th>Nama</th><th>Kind</th><th>Content</th><th>Aktif</th><th></th></tr></thead><tbody>' +
    (fRows || '<tr><td colspan="6" class="mut">No form yet.</td></tr>') + '</tbody></table></div>' +
    '<div style="padding:14px 16px;display:grid;gap:8px"><span class="small mut">New form: the body of POST recruitment-form-templates/{kode}/forms (sections are required). Kinds: jenis_form null, profile_form, application_form, cnb_form, administration_form.</span>' +
    '<textarea id="rxf-new" rows="12" style="width:100%;font-family:monospace">' + esc(rxfTxt('rxf-new', RXF_SAMPLE)) + '</textarea><div class="row">' + B('Create form', 'rxfNewForm', { p: 1 }) + '</div></div>') + '</section>';
  }

  let detail = '';
  if (RXF.fk) {
   const secs = fd ? (fd.sections || []) : [];
   const sRows = secs.map(s => '<div style="margin-bottom:12px"><b>' + esc(s.judul) + '</b>' + (s.berulang ? ' <span class="chip"><i></i>repeatable' + (s.binding ? ' · ' + esc(s.binding) : '') + '</span>' : '') +
    (s.tampilan === 'table' ? ' <span class="chip"><i></i>table</span>' : '') +
    '<div class="tw"><table><thead><tr><th>Key</th><th>Label</th><th>Type</th><th>Required</th><th>Binding</th></tr></thead><tbody>' +
    (s.fields || []).map(f => '<tr><td class="mut small">' + esc(f.kode_field) + '</td><td>' + esc(f.label) + '</td><td class="mut small">' + esc(f.tipe) + '</td><td>' + chipFor(f.wajib ? 'Yes' : 'No') +
     '</td><td class="mut small">' + esc(f.binding || '') + '</td></tr>').join('') + '</tbody></table></div></div>').join('');
   const inUse = fd && fd.digunakan ? '<div class="banner" style="margin-bottom:12px">' + ic('info', 18) + '<span>In use: the content cannot change now (the server refuses a content save).</span></div>' : '';
   detail = '<section class="card" style="overflow:hidden;margin-bottom:16px"><div class="tbar"><div><b>' + esc(fd ? fd.nama : RXF.fk) + '</b><div class="mut small">' + esc(fd ? fd.kode + ' · ' + (fd.jenis_form_nama || '') : '') + '</div></div>' +
    B('Close', 'rxfShut', { sm: 1 }) + '</div><div style="padding:14px 16px;display:grid;gap:14px">' +
    (fd === undefined ? '<div class="mut">Loading…</div>' : fd === null ? '<div class="mut">Could not read this form.</div>' : inUse +
    '<div><div class="small mut" style="margin-bottom:6px">Sections and fields</div>' + (sRows || '<div class="mut">No section.</div>') + '</div>' +
    '<div style="display:grid;gap:10px;max-width:640px"><b>Details</b>' +
    '<label class="lbl"><span>Nama</span><input id="rxf-nama" value="' + esc(fd.nama) + '"></label>' +
    '<label class="lbl"><span>Deskripsi</span><input id="rxf-desc" value="' + esc(fd.deskripsi || '') + '"></label>' +
    '<label class="lbl"><span>Urutan</span><input id="rxf-urutan" type="number" value="' + esc(fd.urutan) + '"></label>' +
    '<label class="lbl"><span>Aktif</span><select id="rxf-aktif"><option value="Yes"' + (fd.aktif ? ' selected' : '') + '>Yes</option><option value="No"' + (fd.aktif ? '' : ' selected') + '>No</option></select></label>' +
    '<div class="row">' + B('Save details', 'rxfSaveForm', { p: 1 }) + B('Delete form', 'rxfDelForm', { d: 1, id: fd.kode }) + '</div></div>' +
    '<div style="display:grid;gap:8px"><b>Sections (JSON)</b><span class="small mut">The whole content: sections, then fields and options. Save content sends sections only (the server refuses a change to a form whose content is in use).</span>' +
    '<textarea id="rxf-sec" rows="16" style="width:100%;font-family:monospace">' + esc(rxfTxt('rxf-sec', JSON.stringify(rsStrip(secs), null, 2))) + '</textarea>' +
    '<div class="row">' + B('Save content', 'rxfSaveSections', { p: 1 }) + '</div></div>') + '</div></section>';
  }

  return ph('Form Designer', 'Design the candidate forms of a form template: details, sections and fields. Catalog and payroll components are in Setup Lookups.',
   B('Refresh', 'rxfRefresh', { sm: 1, i: 'refresh' })) + err + tBox + formsBox + detail;
 };
 ACT.rxfPick = id => { RXF.tpl = String(id); RXF.fk = ''; RXF.err = ''; render() };
 ACT.rxfOpen = id => { RXF.fk = String(id); RXF.err = ''; delete RXF.txt['rxf-sec']; render() };
 ACT.rxfShut = () => { RXF.fk = ''; RXF.err = ''; render() };
 ACT.rxfRefresh = () => { rxfReset(); render() };
 ACT.rxfSaveForm = () => {
  const body = { nama: rsVal('rxf-nama').trim(), deskripsi: rsNull(rsVal('rxf-desc').trim()), urutan: rsNum(rsVal('rxf-urutan')), aktif: rsYn(rsVal('rxf-aktif')) };
  rxfWrite(rsApi('PUT', 'recruitment-forms/' + RXF.fk, body), 'Form saved');
 };
 ACT.rxfSaveSections = () => {
  RXF.txt['rxf-sec'] = rsVal('rxf-sec');
  try { const sections = rsJson(RXF.txt['rxf-sec'], 'Sections'); rxfWrite(rsApi('PUT', 'recruitment-forms/' + RXF.fk, { sections }), 'Form content saved') }
  catch (e) { RXF.err = e.message; render() }
 };
 ACT.rxfNewForm = () => {
  RXF.txt['rxf-new'] = rsVal('rxf-new');
  try { const body = rsJson(RXF.txt['rxf-new'], 'New form'); rxfWrite(rsApi('POST', 'recruitment-form-templates/' + RXF.tpl + '/forms', body), 'Form created') }
  catch (e) { RXF.err = e.message; render() }
 };
 ACT.rxfDelForm = id => rxConfirm('Delete form', 'Delete this form with its sections and fields? The server refuses it when a recruitment template has it on a step, or the form template is in use.', 'Delete',
  () => rxfWrite(rsApi('DELETE', 'recruitment-forms/' + id), 'Form deleted', () => { RXF.fk = '' }));
 L(RXFR, { t: 'rxform', ti: 'Form Designer', c: '', f: '' });
 LIVE.add(RXFR);
 navAdd30('rec', I('API · Form Designer', RXFR, 'R'));

 /* ---------- setup lookups: read-only dropdowns, previews, catalog and single-record reads ---------- */
 /* [id, label, path (with {params}), path params, query params] */
 const RSLE = [
  ['alasan_dd', 'alasan/dropdown', 'alasan/dropdown', [], ['kategori']],
  ['alasan_one', 'alasan/{kode}', 'alasan/{kode}', ['kode'], []],
  ['hubungan_one', 'hubungan/{kode}', 'hubungan/{kode}', ['kode'], []],
  ['dokumen_one', 'dokumen/{kode}', 'dokumen/{kode}', ['kode'], []],
  ['sumber_one', 'sumber-kandidat/{kode}', 'sumber-kandidat/{kode}', ['kode'], []],
  ['cost_one', 'recruitment-cost/{kode}', 'recruitment-cost/{kode}', ['kode'], []],
  ['rt_dd', 'recruitment-templates/dropdown', 'recruitment-templates/dropdown', [], []],
  ['rt_prev', 'recruitment-templates/preview', 'recruitment-templates/preview', [], ['nik_recruiter']],
  ['rt_one', 'recruitment-templates/{template}', 'recruitment-templates/{template}', ['template'], []],
  ['rft_dd', 'recruitment-form-templates/dropdown', 'recruitment-form-templates/dropdown', [], []],
  ['rft_cat', 'recruitment-form-templates/catalog', 'recruitment-form-templates/catalog', [], []],
  ['rft_pay', 'recruitment-form-templates/payroll-components', 'recruitment-form-templates/payroll-components', [], ['search']],
  ['rft_one', 'recruitment-form-templates/{formTemplate}', 'recruitment-form-templates/{formTemplate}', ['formTemplate'], []],
  ['rf_one', 'recruitment-forms/{form}', 'recruitment-forms/{form}', ['form'], []],
 ];
 const RSL = { ep: '', res: '', busy: false, pv: {} };
 V.rxlook = () => {
  const cur = RSLE.find(x => x[0] === RSL.ep);
  const rows = RSLE.map(x => '<tr><td><b>GET</b></td><td style="word-break:break-all">' + esc(x[1]) + '</td><td class="mut small">' + esc((x[3].concat(x[4])).join(', ') || '—') + '</td><td>' +
   B(cur && cur[0] === x[0] ? 'Selected' : 'Use', 'rslPick', { sm: 1, id: x[0], p: !!(cur && cur[0] === x[0]) }) + '</td></tr>').join('');
  let panel = '';
  if (cur) {
   const inputs = cur[3].concat(cur[4]).map(n => '<label class="lbl"><span>' + esc(n) + (cur[3].includes(n) ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</span>' +
    '<input id="rsl-' + n + '" value="' + esc(RSL.pv[n] || '') + '"></label>').join('');
   panel = '<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><div><b>GET ' + esc(cur[1]) + '</b><div class="mut small">Read only. Path values are required; query values are optional.</div></div></div>' +
    '<div style="padding:14px 16px;display:grid;gap:12px;max-width:640px">' + (inputs || '<span class="mut small">No input.</span>') +
    '<div class="row">' + B('Send GET', 'rslSend', { p: 1, dis: RSL.busy }) + (RSL.busy ? '<span class="mut small">Sending…</span>' : '') + '</div>' +
    (RSL.res ? '<pre style="white-space:pre-wrap;word-break:break-word;max-height:420px;overflow:auto;margin:0;font-size:12px">' + esc(RSL.res) + '</pre>' : '') + '</div></section>';
  }
  return ph('Setup Lookups', 'Read-only calls behind the recruitment setup: dropdowns, previews, the form catalog, payroll components and single records.') +
   '<section class="card" style="overflow:hidden"><div class="tw"><table><thead><tr><th>Method</th><th>Path</th><th>Inputs</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' + panel;
 };
 ACT.rslPick = id => { RSL.ep = String(id); RSL.res = ''; RSL.pv = {}; render() };
 ACT.rslSend = () => {
  const cur = RSLE.find(x => x[0] === RSL.ep);
  if (!cur) return;
  const pv = {};
  cur[3].concat(cur[4]).forEach(n => { pv[n] = rsVal('rsl-' + n).trim() });
  RSL.pv = pv;
  const miss = cur[3].filter(n => !pv[n]);
  if (miss.length) { RSL.res = 'Fill in: ' + miss.join(', ') + '.'; render(); return }
  let path = cur[2];
  cur[3].forEach(n => { path = path.replace('{' + n + '}', encodeURIComponent(pv[n])) });
  const q = {};
  cur[4].forEach(n => { if (pv[n]) q[n] = pv[n] });
  RSL.busy = true; RSL.res = ''; render();
  rsApi('GET', path, q).then(j => { RSL.res = JSON.stringify(j, null, 2) })
   .catch(e => { RSL.res = 'Error: ' + e.message })
   .finally(() => { RSL.busy = false; render() });
 };
 L(RSLR, { t: 'rxlook', ti: 'Setup Lookups', c: '', f: '' });
 LIVE.add(RSLR);
 navAdd30('rec', I('API · Setup Lookups', RSLR, 'R'));
}
