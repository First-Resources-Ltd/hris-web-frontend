/* ===== Recruitment API screens (api-75): PTK (talent requests), talent pool, recruitment dashboard, SLA and the lookup lists
 * (position, org structure, location, employee, superior, employee type, vacancy). Backend: routes/web-hris/recruitment.php in
 * hris-backend (feat/ess-notifications). Paths passed to rxApi / rxScreen have no leading "api/" (apiBase() already ends in /api).
 * Custom screens keep their state in RXP (PTK), RXT (talent pool), RXD (dashboard) and RXL (lookups). Form fields use
 * rxpFld / rxpRead / rxpBody, and forms open in the info modal (rxpModal) or inline in the screen.
 * Everything sits inside `if (API_ON)`. ===== */
if (API_ON) {
 const rxpEnc = encodeURIComponent;
 const rxpPer = 50;
 const rxpBusy = { v: false };

 /* ---------- generic helpers ---------- */
 /* drops blank, null and undefined values from a query object */
 const rxpOpt = o => { const r = {}; Object.keys(o || {}).forEach(k => { const v = o[k]; if (v !== undefined && v !== null && v !== '') r[k] = v }); return r };
 /* the message of a failed response; the 422 "missing" list is shown too */
 const rxpMsg = (j, status) => {
  let m = j.message;
  if (m && typeof m === 'object') m = typeof m.message === 'string' ? m.message : JSON.stringify(m);
  if (!m && j.errors) m = Object.values(j.errors).flat().join(', ');
  let s = String(m || ('Server error ' + status));
  const miss = j.data && j.data.missing;
  if (Array.isArray(miss) && miss.length) s += ' (' + miss.join(', ') + ')';
  return s;
 };
 /* one server call: JSON, or multipart when given a FormData. GET sends payload as the query string. Throws Error(message). */
 const rxpCall = async (method, path, payload) => {
  const h = { Accept: 'application/json' }, t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  let url = apiBase() + '/' + path;
  const opt = { method, headers: h };
  if (method === 'GET') { const s = new URLSearchParams(rxpOpt(payload || {})).toString(); if (s) url += '?' + s }
  else if (typeof FormData !== 'undefined' && payload instanceof FormData) opt.body = payload;
  else { h['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload || {}) }
  const res = await fetch(url, opt);
  const txt = await res.text();
  let j = {};
  try { j = txt ? JSON.parse(txt) : {} } catch (e) { throw new Error('Server error ' + res.status + ' on ' + method + ' ' + path) }
  if (res.status === 401 || j.expired_token) { apiExpired(); throw new Error(j.message || 'Session expired, please sign in again.') }
  if (j.success === false || res.status >= 400) throw new Error(rxpMsg(j, res.status));
  return j;
 };
 /* a file download (CV): the bearer token is needed, so it cannot be a plain link */
 const rxpBlob = async path => {
  const h = {}, t = apiTok.get();
  if (t) h.Authorization = 'Bearer ' + t;
  const res = await fetch(apiBase() + '/' + path, { headers: h });
  if (!res.ok) { let m = 'Server error ' + res.status; try { m = rxpMsg(await res.json(), res.status) } catch (e) { /* not JSON */ } throw new Error(m) }
  return res.blob();
 };
 /* the multipart body of a pool row: booleans as 1/0 (Laravel's boolean rule), the CV as file, PUT by method spoofing */
 const rxpFormData = (body, file, method) => {
  const fd = new FormData();
  Object.keys(body).forEach(k => { const v = body[k]; if (v === null || v === undefined) return; fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)) });
  if (method) fd.append('_method', method);
  if (file) fd.append('cv', file);
  return fd;
 };
 /* a write from these screens: busy flag, the server call, a toast, then the reload */
 const rxpRun = async (p, msg, reload) => {
  S.modal = null; rxpBusy.v = true; render();
  try { const res = await p; toast((res && res.message) || msg); if (reload) await reload(res) }
  catch (e) { toast(esc(e.message), 'err') }
  rxpBusy.v = false; render();
 };
 const rxpModal = (title, body, foot) => openModal({ k: 'info', w: 680, t: esc(title), b: body + '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">' + (foot || '') + '</div>' });
 const rxpBanner = msg => '<div class="banner" role="alert" style="border-color:#F3C7C7;background:var(--bab);color:var(--ba);margin-bottom:14px">' + ic('alert', 18) + '<span style="flex:1">' + esc(msg) + '</span></div>';
 const rxpCard = (title, inner) => '<section class="card" style="margin-top:16px;overflow:hidden"><div class="tbar"><b>' + esc(title) + '</b></div><div style="padding:14px 16px;display:grid;gap:12px">' + inner + '</div></section>';
 const rxpGrid = inner => '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px">' + inner + '</div>';
 const rxpTable = (heads, body, empty) => '<div class="tw"><table><thead><tr>' + heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
  (body || '<tr><td colspan="' + heads.length + '" class="mut">' + esc(empty || 'No rows.') + '</td></tr>') + '</tbody></table></div>';
 const rxpCell = v => (v === null || v === undefined || v === '') ? '—' : esc(typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v);

 /* ---------- form fields: {k, l, t: text|area|num|date|sel|bool, req, o: [[value, label]] (sel), n: numeric select, only: 'c'|'e'} ---------- */
 const rxpId = (pre, k) => 'rx' + pre + '-' + k;
 const rxpFld = (pre, f, d) => {
  const v = (d && d[f.k] !== undefined && d[f.k] !== null) ? d[f.k] : '', id = rxpId(pre, f.k);
  let inp;
  if (f.t === 'sel' || f.t === 'bool') {
   const opts = f.t === 'bool' ? [['true', 'Yes'], ['false', 'No']] : (f.o || []);
   inp = '<select id="' + id + '"><option value="">—</option>' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  } else if (f.t === 'area') inp = '<textarea id="' + id + '" rows="2">' + esc(v) + '</textarea>';
  else inp = '<input id="' + id + '" type="' + (f.t === 'date' ? 'date' : f.t === 'num' ? 'number' : 'text') + '"' + (f.t === 'num' ? ' step="any"' : '') + ' value="' + esc(v) + '">';
  return '<label style="display:grid;gap:4px"><span class="small mut">' + esc(f.l) + (f.req ? ' *' : '') + '</span>' + inp + '</label>';
 };
 /* the raw values of the fields that are on screen now */
 const rxpRead = (pre, fields) => { const o = {}; fields.forEach(f => { const el = document.getElementById(rxpId(pre, f.k)); if (el) o[f.k] = el.value }); return o };
 /* the request body from raw values: blanks are left out, numbers and yes/no are typed */
 const rxpBody = (fields, raw) => {
  const o = {};
  fields.forEach(f => {
   let v = raw[f.k] === undefined || raw[f.k] === null ? '' : String(raw[f.k]).trim();
   if (v === '') return;
   if (f.t === 'num' || f.n) v = Number(v); else if (f.t === 'bool') v = v === 'true';
   o[f.k] = v;
  });
  return o;
 };
 const rxpYN = b => (b === undefined || b === null) ? '' : (b ? 'true' : 'false');

 /* =====================================================================
  * PTK (talent requests): list, detail, new. Route /rx_talent_requests
  * ===================================================================== */
 const RXP_ROUTE = '/rx_talent_requests';
 const RXP_ST = { '': 'All', waiting_approval: 'Waiting approval', waiting_od: 'Waiting OD', approved: 'Approved', posted: 'Posted', closed: 'Closed', rejected: 'Rejected', rejected_od: 'Rejected by OD', cancelled: 'Cancelled' };
 const RXP_END = ['rejected', 'rejected_od', 'cancelled', 'closed'];
 const RXP_LVL = [['tidak_perlu', 'Not needed'], ['dasar', 'Basic'], ['menengah', 'Intermediate'], ['mahir', 'Fluent']];
 const RXP_LANG = [['English', 'English'], ['Mandarin', 'Mandarin'], ['Indonesia', 'Indonesia']];
 const RXP = { mode: 'list', tab: '', q: '', page: 1, rows: [], meta: null, counts: null, loaded: false, loading: false, err: '',
  kode: null, d: null, recs: [], tmpl: [], alasan: [], slots: [], tipe: [], comp: [], hist: [], newReady: false, draft: {} };
 const rxpSt = s => RXP_ST[s] || s || '—';
 const rxpA = v => (v && typeof v === 'object') ? (v.nama || v.nik || '') : v;
 const rxpNm = o => (o && (o.nama || o.nik)) ? (o.nama || o.nik) : '';

 const rxpLoadList = async () => {
  RXP.loading = true; RXP.err = '';
  try {
   const j = await rxpCall('GET', 'talent-requests', { per_page: rxpPer, page: RXP.page, status: RXP.tab, text: RXP.q });
   RXP.rows = Array.isArray(j.data) ? j.data : []; RXP.meta = j.meta || null; RXP.counts = j.status_count || null;
  } catch (e) { RXP.err = e.message; RXP.rows = [] }
  RXP.loaded = true; RXP.loading = false; render();
 };
 const rxpLoadDetail = async () => {
  const kode = RXP.kode, k = rxpEnc(kode);
  RXP.loading = true; RXP.err = '';
  try {
   const [det, hist, comp, recs, alas, tmpl] = await Promise.all([
    rxpCall('GET', 'talent-requests/' + k),
    rxpCall('GET', 'talent-requests/' + k + '/history').catch(() => ({ data: [] })),
    rxpCall('GET', 'talent-requests/' + k + '/companies').catch(() => ({ data: [] })),
    rxpCall('GET', 'talent-requests/recruiters', { limit: 200 }).catch(() => ({ data: [] })),
    rxpCall('GET', 'alasan/dropdown', { kategori: 'umum' }).catch(() => ({ data: [] })),
    rxpCall('GET', 'recruitment-templates/dropdown').catch(() => ({ data: [] }))
   ]);
   if (RXP.kode === kode) {
    RXP.d = det.data || {}; RXP.hist = hist.data || []; RXP.comp = comp.data || [];
    RXP.recs = recs.data || []; RXP.alasan = alas.data || []; RXP.tmpl = tmpl.data || [];
   }
  } catch (e) { RXP.err = e.message }
  RXP.loading = false; render();
 };
 const rxpLoadNew = async () => {
  RXP.loading = true; RXP.err = '';
  try {
   const [s, t, m] = await Promise.all([
    rxpCall('GET', 'struktur-organisasi/dropdown', { vacant: 1 }),
    rxpCall('GET', 'tipe-karyawan/dropdown'),
    rxpCall('GET', 'recruitment-templates/dropdown').catch(() => ({ data: [] }))
   ]);
   RXP.slots = s.data || []; RXP.tipe = t.data || []; RXP.tmpl = m.data || []; RXP.newReady = true;
  } catch (e) { RXP.err = e.message; RXP.mode = 'list' }
  RXP.loading = false; render();
 };

 /* the PTK form (new request). Options come from the org structure, the employee types and the templates. */
 const rxpNewF = () => [
  { k: 'alasan_kebutuhan', l: 'Reason for the need', t: 'sel', req: 1, o: [['posisi_baru', 'New position'], ['penggantian', 'Replacement']] },
  { k: 'kategori_kebutuhan', l: 'Category', t: 'sel', req: 1, o: [['penambahan', 'Addition'], ['penggantian', 'Replacement']] },
  { k: 'id_struktur_organisasi_detail', l: 'Org structure slot (new position)', t: 'sel', n: 1, o: RXP.slots.map(s => [s.id, (s.nama || '') + ' · ' + (s.posisi || '') + ' · left ' + (s.sisa === undefined ? '' : s.sisa)]) },
  { k: 'nik_digantikan', l: 'Replaced NIK (replacement)', t: 'text' },
  { k: 'keterangan_penggantian', l: 'Replacement reason', t: 'sel', o: [['resign', 'Resign'], ['promosi', 'Promotion'], ['mutasi', 'Transfer'], ['terminasi', 'Termination'], ['pensiun', 'Retirement']] },
  { k: 'tanggal_terakhir_bekerja', l: 'Last working day', t: 'date' },
  { k: 'kode_tipe_karyawan', l: 'Employee type', t: 'sel', req: 1, o: RXP.tipe.filter(x => x.check_so).map(x => [x.kode, x.nama]) },
  { k: 'tanggal_dibutuhkan', l: 'Needed by', t: 'date', req: 1 },
  { k: 'alasan_permohonan', l: 'Reason for the request', t: 'area', req: 1 },
  { k: 'pengalaman_minimum_tahun', l: 'Minimum experience (years)', t: 'num', req: 1 },
  { k: 'durasi_bulan', l: 'Duration (months)', t: 'num' },
  { k: 'is_dianggarkan', l: 'Budgeted', t: 'bool', req: 1 },
  { k: 'is_diiklankan', l: 'Advertised', t: 'bool', req: 1 },
  { k: 'is_rahasia', l: 'Confidential', t: 'bool', req: 1 },
  { k: 'kode_recruitment_template', l: 'Recruitment template', t: 'sel', o: RXP.tmpl.map(x => [x.kode, x.nama + (x.is_default ? ' (default)' : '')]) },
  { k: 'deskripsi_pekerjaan', l: 'Job description', t: 'area' },
  { k: 'kompetensi_wajib', l: 'Required competencies', t: 'area' },
  { k: 'kompetensi_tambahan', l: 'Additional competencies', t: 'area' },
  { k: 'pendidikan_minimum', l: 'Minimum education', t: 'sel', o: [['SMA/SMK', 'SMA/SMK'], ['D1/D2/D3', 'D1/D2/D3'], ['D4/S1', 'D4/S1'], ['S2/S3', 'S2/S3']] },
  { k: 'jurusan', l: 'Major', t: 'text' },
  { k: 'status_pernikahan', l: 'Marital status', t: 'sel', o: [['menikah', 'Married'], ['lajang', 'Single'], ['tidak_ditentukan', 'Not specified']] },
  { k: 'usia_min', l: 'Minimum age', t: 'num' },
  { k: 'usia_maks', l: 'Maximum age', t: 'num' },
  { k: 'preferensi_industri', l: 'Preferred industry', t: 'area' },
  { k: 'preferensi_wilayah', l: 'Preferred region', t: 'area' },
  { k: 'preferensi_perusahaan_universitas', l: 'Preferred companies / universities', t: 'area' },
  { k: 'informasi_lain', l: 'Other information', t: 'area' },
  { k: 'b0_bahasa', l: 'Language 1', t: 'sel', o: RXP_LANG }, { k: 'b0_tertulis', l: 'Language 1: written', t: 'sel', o: RXP_LVL }, { k: 'b0_lisan', l: 'Language 1: spoken', t: 'sel', o: RXP_LVL },
  { k: 'b1_bahasa', l: 'Language 2', t: 'sel', o: RXP_LANG }, { k: 'b1_tertulis', l: 'Language 2: written', t: 'sel', o: RXP_LVL }, { k: 'b1_lisan', l: 'Language 2: spoken', t: 'sel', o: RXP_LVL },
  { k: 'b2_bahasa', l: 'Language 3', t: 'sel', o: RXP_LANG }, { k: 'b2_tertulis', l: 'Language 3: written', t: 'sel', o: RXP_LVL }, { k: 'b2_lisan', l: 'Language 3: spoken', t: 'sel', o: RXP_LVL }
 ];
 const RXP_FLAGS = [{ k: 'is_diiklankan', l: 'Advertised', t: 'bool' }, { k: 'is_rahasia', l: 'Confidential', t: 'bool' }];
 const RXP_REC = () => [{ k: 'nik_recruiter', l: 'Recruiter', t: 'sel', req: 1, o: RXP.recs.map(x => [x.nik, x.nama + ' (' + x.nik + ')']) }];
 const RXP_TMPL = () => [{ k: 'kode_recruitment_template', l: "Recruitment template (blank = recruiter's, else default)", t: 'sel', o: RXP.tmpl.map(x => [x.kode, x.nama + (x.is_default ? ' (default)' : '')]) }];
 const RXP_CANCEL = () => [{ k: 'kode_alasan', l: 'Reason', t: 'sel', req: 1, o: RXP.alasan.map(a => [a.kode, a.nama + (a.wajib_catatan ? ' (note required)' : '')]) }, { k: 'catatan', l: 'Note', t: 'area' }];
 const RXP_VAC_POST = [{ k: 'deskripsi', l: 'Vacancy description (blank = the position master)', t: 'area' }];
 const RXP_VAC_EDIT = [{ k: 'tanggal_nonaktif', l: 'Last day open', t: 'date' }, { k: 'deskripsi', l: 'Vacancy description', t: 'area' }];
 const RXP_OD = [{ k: 'catatan', l: 'Note (required to reject, at least 5 characters)', t: 'area' }];
 const RXP_OD_LABEL = { waiting: 'Waiting OD', verified: 'Verified', rejected: 'Rejected by OD' };

 const rxpListView = () => {
  const tabs = Object.keys(RXP_ST).map(s => B(RXP_ST[s] + (RXP.counts && RXP.counts[s] !== undefined ? ' (' + RXP.counts[s] + ')' : ''), 'rxpTab', { sm: 1, id: s, p: RXP.tab === s })).join(' ');
  const rows = RXP.rows.map(r => '<tr><td>' + B(r.kode, 'rxpOpen', { sm: 1, id: r.kode }) + '</td>' +
   '<td>' + rxpCell(rxpNm(r.posisi)) + '</td><td>' + rxpCell(rxpNm(r.lokasi)) + '</td><td>' + rxpCell(rxpNm(r.requester)) + '</td>' +
   '<td>' + rxpCell(r.tanggal_dibutuhkan) + '</td><td>' + rxpCell(rxpSt(r.status)) + '</td>' +
   '<td>' + (r.approvals ? r.approvals.approved + ' / ' + r.approvals.required : '—') + '</td><td>' + rxpCell(rxpNm(r.recruiter)) + '</td>' +
   '<td class="small mut">' + rxpCell(r.created_at) + '</td></tr>').join('');
  const m = RXP.meta;
  const pager = m ? '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">' + B('Previous', 'rxpPage', { sm: 1, id: -1, dis: RXP.page <= 1 }) +
   '<span class="small mut">Page ' + m.current_page + ' of ' + Math.max(1, m.last_page) + ' · ' + m.total + ' PTKs</span>' +
   B('Next', 'rxpPage', { sm: 1, id: 1, dis: m.current_page >= m.last_page }) + '</div>' : '';
  return ph('Talent requests (PTK)', 'The PTKs filed by HR. Approvers approve them in MSS; OD verifies, then a recruiter and a vacancy are set here.',
   B('Refresh', 'rxpRefresh', { sm: 1, i: 'refresh' }) + B('New PTK', 'rxpNew', { p: 1, i: 'plus' })) +
   (RXP.err ? rxpBanner(RXP.err) : '') +
   '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + tabs + '</div>' +
   '<div class="row" style="gap:8px;margin-bottom:12px"><input id="rxp-q" value="' + esc(RXP.q) + '" placeholder="Search code, position, location..." style="max-width:360px">' + B('Search', 'rxpSearch', { sm: 1, i: 'filter' }) + '</div>' +
   '<section class="card" style="overflow:hidden">' + rxpTable(['PTK', 'Position', 'Location', 'Requester', 'Needed by', 'Status', 'Approvals', 'Recruiter', 'Created'], rows,
    RXP.loading ? 'Loading…' : 'No PTKs for this filter.') + '</section>' + pager;
 };

 const rxpDetailView = () => {
  const d = RXP.d;
  const back = B('Back to the list', 'rxpBack', { sm: 1, i: 'left' });
  if (!d) return ph('Talent request', '', back) + (RXP.err ? rxpBanner(RXP.err) : '') + (RXP.err ? '' : '<div class="card empty" style="padding:40px">Loading…</div>');
  const kv = (label, html) => '<div><div class="small mut">' + esc(label) + '</div><div>' + html + '</div></div>';
  const T = v => rxpCell(rxpA(v));
  const P = o => (o && (o.nama || o.nik)) ? esc(o.nama || o.nik) : '—';
  const odTxt = d.od ? (RXP_OD_LABEL[d.od.status] || d.od.status) + (d.od.oleh ? ' by ' + (d.od.oleh.nama || d.od.oleh.nik) : '') : '—';
  const grid = items => rxpGrid(items.map(x => kv(x[0], x[1])).join(''));
  const summary = grid([
   ['Status', esc(rxpSt(d.status))], ['Position', P(d.posisi)], ['Department', P(d.department)], ['Location', P(d.lokasi)],
   ['Company', P(d.perusahaan)], ['Requester', P(d.requester)], ['Requester position', T(d.requester_jabatan)], ['Employee type', P(d.tipe_karyawan)],
   ['Category', T(d.kategori_kebutuhan)], ['Reason', T(d.alasan_kebutuhan)], ['Needed by', T(d.tanggal_dibutuhkan)], ['Headcount', T(d.jumlah_kebutuhan)],
   ['Approvals', d.approvals ? d.approvals.approved + ' / ' + d.approvals.required : '—'], ['OD', esc(odTxt)],
   ['Recruiter', P(d.recruiter) + (d.recruiter && d.recruiter.assigned_at ? ' <span class="mut small">since ' + esc(d.recruiter.assigned_at) + '</span>' : '')],
   ['Posted on', T(d.tanggal_posting)], ['Vacancy', d.vacancy ? (d.vacancy.aktif ? 'Open' : 'Not open') + ' · last day ' + esc(d.vacancy.tanggal_nonaktif || '—') : '—'],
   ['Cancellation', d.cancellation ? esc(rxpA(d.cancellation.alasan) || '') + (d.cancellation.catatan ? ' · ' + esc(d.cancellation.catatan) : '') : '—'],
   ['Closed at', T(d.closed_at)], ['Created', T(d.created_at)]
  ]);
  const long = (label, v) => '<div><div class="small mut">' + esc(label) + '</div><div style="white-space:pre-wrap">' + (v ? esc(v) : '—') + '</div></div>';
  const langs = (d.bahasa || []).map(b => esc(b.bahasa) + ' (written ' + esc(b.level_tertulis) + ', spoken ' + esc(b.level_lisan) + ')').join('; ');
  const form = grid([
   ['Replaces', P(d.digantikan)], ['Replacement reason', T(d.keterangan_penggantian)], ['Last working day', T(d.tanggal_terakhir_bekerja)],
   ['Duration (months)', T(d.durasi_bulan)], ['Budgeted', T(d.is_dianggarkan)], ['Minimum education', T(d.pendidikan_minimum)], ['Major', T(d.jurusan)],
   ['Minimum experience (years)', T(d.pengalaman_minimum_tahun)], ['Marital status', T(d.status_pernikahan)],
   ['Age range', (d.usia_min || d.usia_maks) ? esc((d.usia_min || '') + ' - ' + (d.usia_maks || '')) : '—'], ['Languages', langs || '—'],
   ['Recruitment template', T(d.kode_recruitment_template)]
  ]) + '<div style="display:grid;gap:10px;margin-top:12px">' +
   long('Job description', d.deskripsi_pekerjaan) + long('Reason for the request', d.alasan_permohonan) + long('Required competencies', d.kompetensi_wajib) +
   long('Additional competencies', d.kompetensi_tambahan) + long('Preferred industry', d.preferensi_industri) + long('Preferred region', d.preferensi_wilayah) +
   long('Preferred companies / universities', d.preferensi_perusahaan_universitas) + long('Other information', d.informasi_lain) + '</div>';
  const apprs = (d.approvers || []).map(a => '<li>' + esc(a.nama || a.nik) + ' <span class="mut small">' + (a.approved_at ? 'approved ' + esc(a.approved_at) : 'pending') + '</span></li>').join('');
  const actions = [];
  if (d.can_edit_flags) actions.push(rxpCard('Flags (Talent Management Manager)', rxpGrid(RXP_FLAGS.map(f => rxpFld('pf', f, d)).join('')) + '<div class="row">' + B('Save flags', 'rxpFlags', { sm: 1, p: 1 }) + '</div>'));
  actions.push(rxpCard('Recruiter', rxpGrid(rxpFld('pr', RXP_REC()[0], { nik_recruiter: d.recruiter ? d.recruiter.nik : '' })) +
   '<p class="small mut" style="margin:0">Only an OD-verified PTK can get a recruiter. The recruiter list is limited to the recruitment tree (200 names).</p>' +
   '<div class="row">' + B('Assign recruiter', 'rxpRecruiter', { p: 1, i: 'check' }) + '</div>'));
  if (d.can_edit_template) actions.push(rxpCard('Recruitment template', rxpGrid(rxpFld('pt', RXP_TMPL()[0], { kode_recruitment_template: d.kode_recruitment_template || '' })) +
   '<div class="row">' + B('Save template', 'rxpTemplate', { sm: 1, p: 1 }) + '</div>'));
  if (d.od && d.od.status === 'waiting') actions.push(rxpCard('OD verification', rxpGrid(RXP_OD.map(f => rxpFld('po', f, {})).join('')) +
   '<div class="row">' + B('Verify', 'rxpOdVerify', { sm: 1, p: 1, i: 'check' }) + B('Reject', 'rxpOdReject', { sm: 1, d: 1, i: 'x' }) + '</div>'));
  if (d.status === 'approved') actions.push(rxpCard('Post the vacancy', rxpGrid(RXP_VAC_POST.map(f => rxpFld('pv', f, {})).join('')) +
   '<p class="small mut" style="margin:0">Needs a recruiter; the company is the PTK\'s (empty for a new seat). Only the Talent Management Manager can post.</p>' +
   '<div class="row">' + B('Post vacancy', 'rxpPostVac', { p: 1, i: 'send' }) + '</div>'));
  if (d.status === 'posted') actions.push(rxpCard('Edit the vacancy', rxpGrid(RXP_VAC_EDIT.map(f => rxpFld('ve', f, { tanggal_nonaktif: d.vacancy ? d.vacancy.tanggal_nonaktif : '', deskripsi: d.vacancy ? d.vacancy.deskripsi : '' })).join('')) +
   '<div class="row">' + B('Save vacancy', 'rxpEditVac', { sm: 1, p: 1 }) + '</div>'));
  if (!RXP_END.includes(d.status)) actions.push(rxpCard('Cancel the PTK', rxpGrid(RXP_CANCEL().map(f => rxpFld('pc', f, {})).join('')) +
   '<p class="small mut" style="margin:0">The recruiter cancels a PTK that has one; otherwise the request is cancelled as it stands.</p>' +
   '<div class="row">' + B('Cancel PTK', 'rxpCancel', { sm: 1, d: 1, i: 'ban' }) + '</div>'));
  const comp = RXP.comp.length ? rxpTable(Object.keys(RXP.comp[0]).filter(k => !Array.isArray(RXP.comp[0][k])), RXP.comp.map(c => '<tr>' +
   Object.keys(RXP.comp[0]).filter(k => !Array.isArray(RXP.comp[0][k])).map(k => '<td>' + rxpCell(rxpA(c[k])) + '</td>').join('') + '</tr>').join(''), '') : '<p class="small mut" style="margin:0">No companies are mapped to this location.</p>';
  const hist = rxpTable(['Field', 'From', 'To', 'By', 'At'], RXP.hist.map(h => '<tr><td>' + rxpCell(h.kolom) + '</td><td>' + rxpCell(h.dari) + '</td><td>' + rxpCell(h.ke) + '</td><td>' +
   rxpCell(rxpNm(h.oleh)) + '</td><td class="small mut">' + rxpCell(h.created_at) + '</td></tr>').join(''), 'No changes after filing.');
  return ph('PTK ' + d.kode, rxpSt(d.status) + (d.is_rahasia ? ' · confidential' : ''),
   back + B('Refresh', 'rxpRefresh', { sm: 1, i: 'refresh' })) +
   (RXP.err ? rxpBanner(RXP.err) : '') +
   rxpCard('Summary', summary) + rxpCard('Request details', form) +
   rxpCard('Approvers', apprs ? '<ul style="margin:0;padding-left:18px">' + apprs + '</ul>' : '<p class="small mut" style="margin:0">No approvers.</p>') +
   actions.join('') +
   rxpCard('Companies at this location', comp) + rxpCard('History', hist);
 };

 const rxpNewView = () => {
  const F = rxpNewF();
  return ph('New talent request', 'File a PTK for an open seat of the org structure, or for a replacement. Approvers then approve it in MSS.', B('Back', 'rxpBack', { sm: 1, i: 'left' })) +
   (RXP.err ? rxpBanner(RXP.err) : '') +
   rxpCard('Request', rxpGrid(F.map(f => rxpFld('pn', f, RXP.draft)).join(''))) +
   '<div class="row" style="margin-top:14px">' + B('Prefill from slot or replaced NIK', 'rxpPrefill', { sm: 1, i: 'refresh' }) + B('File PTK', 'rxpSave', { p: 1, i: 'check' }) + '</div>';
 };

 V.rxp = () => {
  if (RXP.mode === 'detail') { if (!RXP.d && !RXP.loading && !RXP.err) rxpLoadDetail(); return rxpDetailView() }
  if (RXP.mode === 'new') { if (!RXP.newReady && !RXP.loading && !RXP.err) rxpLoadNew(); return rxpNewView() }
  if (!RXP.loaded && !RXP.loading) rxpLoadList();
  return rxpListView();
 };

 ACT.rxpTab = id => { RXP.tab = id; RXP.page = 1; RXP.loaded = false; render() };
 ACT.rxpSearch = () => { RXP.q = ((document.getElementById('rxp-q') || {}).value || '').trim(); RXP.page = 1; RXP.loaded = false; render() };
 ACT.rxpPage = id => { RXP.page = Math.max(1, RXP.page + Number(id)); RXP.loaded = false; render() };
 ACT.rxpRefresh = () => { if (RXP.mode === 'detail') { RXP.d = null; RXP.err = '' } else if (RXP.mode === 'list') RXP.loaded = false; render() };
 ACT.rxpOpen = id => { RXP.mode = 'detail'; RXP.kode = String(id); RXP.d = null; RXP.err = ''; RXP.comp = []; RXP.hist = []; render() };
 ACT.rxpBack = () => { RXP.mode = 'list'; RXP.d = null; RXP.kode = null; RXP.err = ''; render() };
 ACT.rxpNew = () => {
  RXP.mode = 'new'; RXP.newReady = false; RXP.err = '';
  RXP.draft = { alasan_kebutuhan: 'posisi_baru', kategori_kebutuhan: 'penambahan', is_dianggarkan: 'true', is_diiklankan: 'true', is_rahasia: 'false' };
  render();
 };
 /* the values on screen are kept in the draft before a prefill re-renders the form */
 const rxpKeepDraft = () => { Object.assign(RXP.draft, rxpRead('pn', rxpNewF())) };
 ACT.rxpPrefill = async () => {
  rxpKeepDraft();
  const q = { id_struktur_organisasi_detail: RXP.draft.id_struktur_organisasi_detail, nik_digantikan: RXP.draft.nik_digantikan };
  if (!q.id_struktur_organisasi_detail && !q.nik_digantikan) { toast('Choose the org structure slot, or type the replaced NIK, first.', 'err'); return }
  rxpBusy.v = true; render();
  try {
   const p = (await rxpCall('GET', 'talent-requests/prefill', q)).data || {};
   ['deskripsi_pekerjaan', 'kompetensi_wajib', 'kompetensi_tambahan'].forEach(k => { if (p[k] && !RXP.draft[k]) RXP.draft[k] = p[k] });
   toast('Prefilled from the position master. Your own text is kept.');
  } catch (e) { toast(esc(e.message), 'err') }
  rxpBusy.v = false; render();
 };
 ACT.rxpSave = () => {
  rxpKeepDraft();
  const F = rxpNewF(), raw = RXP.draft;
  const body = rxpBody(F.filter(f => !/^b\d_/.test(f.k)), raw);
  const bahasa = [];
  [0, 1, 2].forEach(i => { const b = raw['b' + i + '_bahasa'], t = raw['b' + i + '_tertulis'], l = raw['b' + i + '_lisan']; if (b || t || l) bahasa.push({ bahasa: b, level_tertulis: t, level_lisan: l }) });
  if (bahasa.length) body.bahasa = bahasa;
  rxpRun(rxpCall('POST', 'talent-requests', body), 'PTK filed.', async res => {
   RXP.mode = 'detail'; RXP.kode = res.data.kode; RXP.d = null; RXP.err = ''; RXP.comp = []; RXP.hist = []; await rxpLoadDetail();
  });
 };

 /* detail actions: each reads its own fields first, then calls the server (confirm where it ends a PTK) */
 ACT.rxpFlags = () => rxpRun(rxpCall('PATCH', 'talent-requests/' + rxpEnc(RXP.kode) + '/flags', rxpBody(RXP_FLAGS, rxpRead('pf', RXP_FLAGS))), 'Flags updated.', rxpLoadDetail);
 ACT.rxpRecruiter = () => {
  const body = rxpBody(RXP_REC(), rxpRead('pr', RXP_REC()));
  rxConfirm('Assign this recruiter?', 'The recruiter takes the PTK and can then post the vacancy.', 'Assign', () =>
   rxpRun(rxpCall('PUT', 'talent-requests/' + rxpEnc(RXP.kode) + '/recruiter', body), 'Recruiter assigned.', rxpLoadDetail));
 };
 ACT.rxpTemplate = () => {
  const raw = rxpRead('pt', RXP_TMPL()), v = raw.kode_recruitment_template;
  rxpRun(rxpCall('PUT', 'talent-requests/' + rxpEnc(RXP.kode) + '/template', { kode_recruitment_template: v ? v : null }), 'Template saved.', rxpLoadDetail);
 };
 ACT.rxpOdVerify = () => {
  const c = ((document.getElementById(rxpId('po', 'catatan')) || {}).value || '').trim();
  rxConfirm('Verify this PTK?', 'OD verifies the PTK. A recruiter can then be assigned.', 'Verify', () =>
   rxpRun(rxpCall('POST', 'talent-requests/' + rxpEnc(RXP.kode) + '/od-verify', c ? { catatan: c } : {}), 'PTK verified by OD.', rxpLoadDetail));
 };
 ACT.rxpOdReject = () => {
  const c = ((document.getElementById(rxpId('po', 'catatan')) || {}).value || '').trim();
  if (c.length < 5) { toast('Write the reason for the rejection (at least 5 characters).', 'err'); return }
  rxConfirm('Reject this PTK?', 'The PTK ends as rejected by OD. The requester and the approvers are told the reason.', 'Reject', () =>
   rxpRun(rxpCall('POST', 'talent-requests/' + rxpEnc(RXP.kode) + '/od-reject', { catatan: c }), 'PTK rejected by OD.', rxpLoadDetail));
 };
 ACT.rxpPostVac = () => {
  const body = rxpBody(RXP_VAC_POST, rxpRead('pv', RXP_VAC_POST));
  rxConfirm('Post the vacancy?', 'The vacancy goes live on the web portal from today.', 'Post', () =>
   rxpRun(rxpCall('POST', 'talent-requests/' + rxpEnc(RXP.kode) + '/vacancy', body), 'Vacancy posted.', rxpLoadDetail));
 };
 ACT.rxpEditVac = () => rxpRun(rxpCall('PUT', 'talent-requests/' + rxpEnc(RXP.kode) + '/vacancy', rxpBody(RXP_VAC_EDIT, rxpRead('ve', RXP_VAC_EDIT))), 'Vacancy updated.', rxpLoadDetail);
 ACT.rxpCancel = () => {
  const body = rxpBody(RXP_CANCEL(), rxpRead('pc', RXP_CANCEL()));
  if (!body.kode_alasan) { toast('Choose a reason for the cancellation.', 'err'); return }
  rxConfirm('Cancel this PTK?', 'The PTK ends as cancelled and its seat is free again. This cannot be undone.', 'Cancel PTK', () =>
   rxpRun(rxpCall('POST', 'talent-requests/' + rxpEnc(RXP.kode) + '/cancel', body), 'PTK cancelled.', rxpLoadDetail));
 };

 /* =====================================================================
  * Talent pool. Route /rx_talent_pools
  * ===================================================================== */
 const RXT_ROUTE = '/rx_talent_pools';
 const RXT = { q: '', src: '', bl: '', page: 1, rows: [], meta: null, loaded: false, loading: false, err: '', alasan: [], ptk: [] };
 const RXT_SRC = [['', 'All sources'], ['released', 'Released from a process'], ['applicant', 'From applicants'], ['manual', 'Entered by hand']];
 const RXT_EDU = [['SMA/SMK', 'SMA/SMK'], ['D3', 'D3'], ['D4', 'D4'], ['S1', 'S1'], ['S2', 'S2'], ['S3', 'S3']];
 const rxtFields = isNew => [
  { k: 'nama', l: 'Full name', t: 'text', req: 1 },
  { k: 'email', l: 'Email', t: 'text', req: 1, only: 'c' },
  { k: 'nama_depan', l: 'First name', t: 'text', req: 1 },
  { k: 'nama_belakang', l: 'Last name', t: 'text' },
  { k: 'tanggal_lahir', l: 'Birth date', t: 'date', req: 1 },
  { k: 'no_identitas', l: 'ID number (KTP)', t: 'text' },
  { k: 'no_hp', l: 'Phone', t: 'text' },
  { k: 'kode_domisili', l: 'Domicile province code', t: 'text', req: 1 },
  { k: 'pendidikan_terakhir', l: 'Last education', t: 'sel', req: 1, o: RXT_EDU },
  { k: 'tahun_pengalaman', l: 'Years of experience', t: 'num', req: 1 },
  { k: 'is_fresh_graduate', l: 'Fresh graduate', t: 'bool' },
  { k: 'posisi_pengalaman', l: 'Previous position (if no position code)', t: 'text' },
  { k: 'kode_posisi', l: 'Position code', t: 'text' },
  { k: 'perusahaan_terakhir', l: 'Last company', t: 'text' },
  { k: 'kode_sumber_kandidat', l: 'Source code', t: 'text', req: 1 },
  { k: 'nama_jabatan_ptk', l: 'PTK position name', t: 'text', req: 1 },
  { k: 'nama_organisasi_ptk', l: 'PTK organisation name', t: 'text', req: 1 },
  { k: 'talent_request_id', l: 'PTK code (optional)', t: 'text' },
  { k: 'kode_alasan', l: 'Reason to pool', t: 'sel', req: 1, o: RXT.alasan.map(a => [a.kode, a.nama]) },
  { k: 'catatan', l: 'Notes', t: 'area' },
  { k: 'active', l: 'Active', t: 'bool', only: 'e' }
 ].filter(f => !f.only || f.only === (isNew ? 'c' : 'e'));

 const rxtFetch = async () => {
  RXT.loading = true; RXT.err = '';
  try {
   const j = await rxpCall('GET', 'talent-pools', { search: RXT.q, pool_source: RXT.src, blacklisted: RXT.bl, page: RXT.page, per_page: rxpPer });
   RXT.rows = Array.isArray(j.data) ? j.data : []; RXT.meta = j.meta || null;
  } catch (e) { RXT.err = e.message; RXT.rows = [] }
  RXT.loaded = true; RXT.loading = false; render();
 };
 const rxtAlasan = async () => { try { RXT.alasan = (await rxpCall('GET', 'alasan/dropdown', { kategori: 'pool' })).data || [] } catch (e) { toast(esc(e.message), 'err') } };
 const rxtRow = id => RXT.rows.find(x => String(x.id) === String(id));
 const rxtOpenForm = (isNew, vals, id) => {
  const F = rxtFields(isNew);
  rxpModal(isNew ? 'New talent pool entry' : 'Edit talent pool entry',
   rxpGrid(F.map(f => rxpFld('tl', f, vals)).join('')) +
   '<label style="display:grid;gap:4px;margin-top:12px"><span class="small mut">CV (PDF, max 2 MB)' + (isNew ? ' *' : ' - optional, replaces the current CV') + '</span><input type="file" id="rxtl-cv" accept="application/pdf"></label>',
   B('Save', 'rxtSave', { p: 1, i: 'check', id: isNew ? '' : id }));
 };
 ACT.rxtNew = async () => { await rxtAlasan(); rxtOpenForm(true, { is_fresh_graduate: 'false', active: 'true' }, '') };
 ACT.rxtEdit = async id => {
  const r = rxtRow(id); if (!r) return;
  let fresh = r;
  try { fresh = (await rxpCall('GET', 'talent-pools/' + rxpEnc(id))).data || r } catch (e) { toast(esc(e.message), 'err') }
  await rxtAlasan();
  const v = Object.assign({}, fresh, { is_fresh_graduate: rxpYN(!!fresh.is_fresh_graduate), active: rxpYN(!!fresh.active) });
  rxtOpenForm(false, v, id);
 };
 ACT.rxtSave = async (id) => {
  const isNew = !id, F = rxtFields(isNew);
  const body = rxpBody(F, rxpRead('tl', F));
  const cv = document.getElementById('rxtl-cv'), file = cv && cv.files && cv.files[0];
  if (isNew && !file) { toast('The CV (PDF) is required.', 'err'); return }
  let p;
  if (isNew) p = rxpCall('POST', 'talent-pools', rxpFormData(body, file));
  else if (file) p = rxpCall('POST', 'talent-pools/' + rxpEnc(id), rxpFormData(body, file, 'PUT'));
  else p = rxpCall('PUT', 'talent-pools/' + rxpEnc(id), body);
  rxpRun(p, isNew ? 'Talent pool entry created.' : 'Talent pool entry updated.', rxtFetch);
 };
 ACT.rxtDel = id => rxConfirm('Delete this entry?', 'The row leaves the talent pool. The server refuses it while other data still uses it.', 'Delete', () =>
  rxpRun(rxpCall('DELETE', 'talent-pools/' + rxpEnc(id)), 'Entry deleted.', rxtFetch));
 ACT.rxtBl = id => rxConfirm('Blacklist this person?', 'Every row with this email (and the same ID number and birth date) is blacklisted.', 'Blacklist', () =>
  rxpRun(rxpCall('POST', 'talent-pools/' + rxpEnc(id) + '/blacklist'), 'Blacklisted.', rxtFetch));
 ACT.rxtUnbl = id => rxConfirm('Remove the blacklist?', 'Every row of this person is made available again.', 'Remove blacklist', () =>
  rxpRun(rxpCall('DELETE', 'talent-pools/' + rxpEnc(id) + '/blacklist'), 'Blacklist removed.', rxtFetch));
 ACT.rxtCv = async id => {
  try {
   const blob = await rxpBlob('talent-pools/' + rxpEnc(id) + '/cv');
   const a = document.createElement('a');
   a.href = URL.createObjectURL(blob); a.download = 'cv-' + id + '.pdf';
   document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { toast(esc(e.message), 'err') }
 };
 /* Process: the row goes into Recruitment Process for a PTK the user picks (open PTKs only) */
 const rxtProcF = () => [
  { k: 'kode_talent_request', l: 'PTK to process into', t: 'sel', req: 1, o: RXT.ptk.map(p => [p.kode, p.kode + ' · ' + (p.nama || '') + (p.posisi ? ' · ' + p.posisi : '')]) },
  { k: 'create_account', l: 'Create a portal account (if none)', t: 'bool' },
  { k: 'kode_domisili', l: 'Domicile code (if the row has none)', t: 'text' },
  { k: 'no_hp', l: 'Phone (if the row has none)', t: 'text' },
  { k: 'kode_sumber_kandidat', l: 'Source code (if the row has none)', t: 'text' }
 ];
 ACT.rxtProcess = async id => {
  const r = rxtRow(id) || {};
  try { RXT.ptk = (await rxpCall('GET', 'talent-requests/dropdown')).data || [] } catch (e) { toast(esc(e.message), 'err'); return }
  rxpModal('Process candidate', '<p class="small mut" style="margin:0">Puts ' + esc(r.nama || '') + ' into Recruitment Process for the PTK chosen. A released candidate who failed a step continues where they stopped.</p>' +
   rxpGrid(rxtProcF().map(f => rxpFld('tp', f, { kode_domisili: r.kode_domisili || '', no_hp: r.no_hp || '', kode_sumber_kandidat: r.kode_sumber_kandidat || '' })).join('')),
   B('Process', 'rxtProcessOk', { p: 1, i: 'play', id: id }));
 };
 ACT.rxtProcessOk = id => {
  const F = rxtProcF(), body = rxpBody(F, rxpRead('tp', F));
  rxpRun(rxpCall('POST', 'talent-pools/' + rxpEnc(id) + '/process', body), 'Candidate moved into the process.', rxtFetch);
 };
 V.rxt = () => {
  if (!RXT.loaded && !RXT.loading) rxtFetch();
  const rows = RXT.rows.map(r => {
   const bl = !!r.blacklisted_at;
   return '<tr><td>' + rxpCell(r.nama) + '</td><td>' + rxpCell(r.email) + '</td><td>' + rxpCell(r.nama_jabatan_ptk) + '</td><td>' + rxpCell(r.nama_organisasi_ptk) +
    '</td><td>' + rxpCell(r.pool_source) + '</td><td>' + (bl ? '<span class="chip">Blacklisted</span>' : 'No') + '</td><td>' + rxpCell(r.has_account) +
    '</td><td>' + rxpCell(r.diproses_di && (r.diproses_di.kode || 'Yes')) + '</td><td>' + rxpCell((r.needs || []).join(', ')) + '</td><td>' +
    '<div class="row" style="gap:6px;flex-wrap:wrap">' + B('Process', 'rxtProcess', { sm: 1, id: r.id, dis: bl }) + B('Edit', 'rxtEdit', { sm: 1, id: r.id }) +
    (bl ? B('Remove blacklist', 'rxtUnbl', { sm: 1, id: r.id }) : B('Blacklist', 'rxtBl', { sm: 1, id: r.id, d: 1 })) +
    B('CV', 'rxtCv', { sm: 1, id: r.id }) + B('Delete', 'rxtDel', { sm: 1, id: r.id, d: 1 }) + '</div></td></tr>';
  }).join('');
  const m = RXT.meta;
  const pager = m ? '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">' + B('Previous', 'rxtPage', { sm: 1, id: -1, dis: RXT.page <= 1 }) +
   '<span class="small mut">Page ' + m.current_page + ' of ' + Math.max(1, m.last_page) + ' · ' + m.total + ' people</span>' +
   B('Next', 'rxtPage', { sm: 1, id: 1, dis: m.current_page >= m.last_page }) + '</div>' : '';
  return ph('Talent pool', 'Candidates released from a process, applicants saved for later, and entries made by hand. Process moves a person into a PTK.',
   B('New entry', 'rxtNew', { p: 1, i: 'plus' })) +
   (RXT.err ? rxpBanner(RXT.err) : '') +
   '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
   '<input id="rxtl-q" value="' + esc(RXT.q) + '" placeholder="Search name" style="max-width:260px">' +
   '<select id="rxtl-src">' + RXT_SRC.map(o => '<option value="' + o[0] + '"' + (RXT.src === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' +
   '<select id="rxtl-bl"><option value="">Any</option><option value="0"' + (RXT.bl === '0' ? ' selected' : '') + '>Not blacklisted</option><option value="1"' + (RXT.bl === '1' ? ' selected' : '') + '>Blacklisted</option></select>' +
   B('Show', 'rxtGo', { sm: 1, i: 'filter' }) + '</div>' +
   '<section class="card" style="overflow:hidden">' + rxpTable(['Name', 'Email', 'PTK position', 'PTK organisation', 'Source', 'Blacklisted', 'Portal account', 'In process elsewhere', 'Still needed', 'Actions'], rows,
    RXT.loading ? 'Loading…' : 'No entries.') + '</section>' + pager;
 };
 ACT.rxtGo = () => {
  const g = id => ((document.getElementById(id) || {}).value || '').trim();
  RXT.q = g('rxtl-q'); RXT.src = g('rxtl-src'); RXT.bl = g('rxtl-bl'); RXT.page = 1; RXT.loaded = false; render();
 };
 ACT.rxtPage = id => { RXT.page = Math.max(1, RXT.page + Number(id)); RXT.loaded = false; render() };

 /* =====================================================================
  * Recruitment dashboard. Route /rx_recruitment_dashboard
  * ===================================================================== */
 const RXD_ROUTE = '/rx_recruitment_dashboard';
 const RXD = { tab: 'overview', tahun: '', bulan: '', dep: '', opts: null, data: null, loading: false, err: '' };
 const RXD_TABS = [['overview', 'Overview'], ['action', 'Action needed'], ['process', 'Process'], ['recruiters', 'Recruiters'], ['demand', 'Demand and cost']];
 const rxdLabel = k => String(k).replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
 const rxdFmt = v => {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number') return fmtN(v);
  if (typeof v === 'object') return v.nama || v.nik || v.kode || v.posisi || JSON.stringify(v);
  return String(v);
 };
 /* a generic view of any dashboard payload: scalars become stat tiles, lists of objects become tables, nested objects become sections */
 const rxdBlock = (title, v) => {
  const head = title ? '<div class="tbar"><b>' + esc(title) + '</b></div>' : '';
  if (Array.isArray(v)) {
   if (!v.length) return '<section class="card" style="margin-top:14px">' + head + '<p class="mut small" style="padding:12px 16px;margin:0">None.</p></section>';
   if (v[0] && typeof v[0] === 'object') {
    const cols = Object.keys(v[0]).filter(k => !Array.isArray(v[0][k]));
    const body = v.slice(0, 200).map(row => '<tr>' + cols.map(k => '<td>' + esc(rxdFmt(row[k])) + '</td>').join('') + '</tr>').join('');
    return '<section class="card" style="margin-top:14px;overflow:hidden">' + head + rxpTable(cols.map(rxdLabel), body, '') +
     (v.length > 200 ? '<p class="mut small" style="padding:8px 16px;margin:0">First 200 of ' + v.length + ' rows.</p>' : '') + '</section>';
   }
   return '<section class="card" style="margin-top:14px">' + head + '<p style="padding:12px 16px;margin:0">' + v.map(x => esc(rxdFmt(x))).join(', ') + '</p></section>';
  }
  if (!v || typeof v !== 'object') return '';
  const keys = Object.keys(v), sc = keys.filter(k => v[k] === null || typeof v[k] !== 'object'), nest = keys.filter(k => v[k] !== null && typeof v[k] === 'object');
  let h = '<section class="card" style="margin-top:14px;overflow:hidden">' + head + '<div style="padding:14px 16px;display:grid;gap:14px">';
  if (sc.length) h += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">' + sc.map(k =>
   '<div class="card" style="padding:12px"><div class="small mut">' + esc(rxdLabel(k)) + '</div><div style="font-size:20px;font-weight:700">' + esc(rxdFmt(v[k])) + '</div></div>').join('') + '</div>';
  h += nest.map(k => rxdBlock(rxdLabel(k), v[k])).join('');
  return h + '</div></section>';
 };
 const rxdLoad = async () => {
  RXD.loading = true; RXD.err = '';
  try {
   if (!RXD.opts) RXD.opts = (await rxpCall('GET', 'recruitment-dashboard/options')).data || { tahun: [], departments: [] };
   const path = RXD.tab === 'overview' ? 'recruitment-dashboard' : 'recruitment-dashboard/' + RXD.tab;
   RXD.data = (await rxpCall('GET', path, { tahun: RXD.tahun, bulan: RXD.bulan, department: RXD.dep })).data || {};
  } catch (e) { RXD.err = e.message; RXD.data = null }
  RXD.loading = false; render();
 };
 V.rxd = () => {
  if (RXD.data === null && !RXD.loading && !RXD.err) rxdLoad();
  const o = RXD.opts || { tahun: [], departments: [] };
  const tabs = RXD_TABS.map(t => B(t[1], 'rxdTab', { sm: 1, id: t[0], p: RXD.tab === t[0] })).join(' ');
  const sel = (id, cur, opts) => '<select id="' + id + '">' + opts.map(x => '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>';
  const years = [['', 'This year (default)']].concat((o.tahun || []).map(y => [String(y), String(y)]));
  const months = [['', 'Whole year']].concat(MON.map((m, i) => [String(i + 1), m]));
  const deps = [['', 'All departments']].concat((o.departments || []).map(x => [x.kode, x.nama || x.kode]));
  const filters = '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + sel('rxd-tahun', RXD.tahun, years) + sel('rxd-bulan', RXD.bulan, months) +
   sel('rxd-dep', RXD.dep, deps) + B('Apply', 'rxdGo', { sm: 1, i: 'filter' }) + '</div>';
  const body = RXD.err ? rxpBanner(RXD.err) : (RXD.loading || RXD.data === null) ? '<div class="card empty" style="padding:40px">Loading…</div>' : rxdBlock('', RXD.data);
  return ph('Recruitment dashboard', 'Figures from the PTKs, candidates and costs. The Action tab ignores the period.') + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + tabs + '</div>' + filters + body;
 };
 ACT.rxdTab = id => { RXD.tab = id; RXD.data = null; RXD.err = ''; render() };
 ACT.rxdGo = () => {
  const g = id => ((document.getElementById(id) || {}).value || '');
  RXD.tahun = g('rxd-tahun'); RXD.bulan = g('rxd-bulan'); RXD.dep = g('rxd-dep');
  RXD.data = null; RXD.err = ''; render();
 };

 /* =====================================================================
  * Lookup lists (read only, with a search box). One config per route.
  * ===================================================================== */
 const RXL_NM = o => (o && (o.nama || o.nik)) ? (o.nama || o.nik) : '';
 const RXLK = {
  '/rx_posisi': { ti: 'Positions', nav: 'Positions (posisi)', path: 'posisi/dropdown', search: 1,
   cols: [['Code', r => r.kode], ['Name', r => r.nama], ['Start level', r => r.nama_tingkat_jabatan_awal], ['End level', r => r.nama_tingkat_jabatan_akhir]] },
  '/rx_struktur_organisasi': { ti: 'Org structure slots', nav: 'Org structure slots', path: 'struktur-organisasi/dropdown', search: 1, vacant: 1,
   cols: [['Slot', r => r.nama], ['Position', r => r.posisi], ['Department', r => r.department], ['Structure', r => r.struktur], ['Budget', r => r.budget], ['Filled', r => r.terisi], ['Left', r => r.sisa]] },
  '/rx_lokasi': { ti: 'Locations', nav: 'Locations', path: 'lokasi/dropdown', search: 1,
   cols: [['Code', r => r.kode], ['Name', r => r.nama], ['Location group', r => r.nama_lokasi_grup]] },
  '/rx_karyawan': { ti: 'Employees', nav: 'Employees (lookup)', path: 'karyawan/dropdown', search: 1, limit: 200,
   cols: [['NIK', r => r.nik], ['Name', r => r.nama], ['Office email', r => r.email_kantor]] },
  '/rx_atasan': { ti: 'Superiors', nav: 'Superiors (atasan)', path: 'atasan/dropdown', nik: 1,
   cols: [['Level', r => r.level], ['NIK', r => r.nik], ['Name', r => r.nama]] },
  '/rx_tipe_karyawan': { ti: 'Employee types', nav: 'Employee types', path: 'tipe-karyawan/dropdown', search: 1,
   cols: [['Code', r => r.kode], ['Name', r => r.nama], ['Months', r => r.bulan], ['Uses an org slot', r => r.check_so ? 'Yes' : 'No']] },
  '/rx_vacancy': { ti: 'Job vacancies', nav: 'Job vacancies', path: 'vacancy', text: 1, aktif: 1, paged: 1,
   cols: [['Job ID', r => r.job_id], ['PTK', r => r.kode_talent_request], ['Position', r => RXL_NM(r.posisi)], ['Company', r => RXL_NM(r.perusahaan)], ['Location', r => RXL_NM(r.lokasi)],
    ['Applicants', r => r.applicants], ['In process', r => r.in_process], ['Posted', r => r.tanggal_posting], ['Open until', r => r.tanggal_nonaktif],
    ['Open now', r => r.aktif ? 'Yes' : 'No'], ['Recruiter', r => RXL_NM(r.recruiter)]] }
 };
 const RXL = {};
 const rxlState = route => RXL[route] || (RXL[route] = { q: '', vacant: '', aktif: '', page: 1, rows: [], meta: null, loaded: false, loading: false, err: '' });
 const rxlId = (route, n) => 'rxl-' + route.replace(/[^A-Za-z0-9]/g, '') + '-' + n;
 const rxlLoad = async route => {
  const c = RXLK[route], st = rxlState(route);
  st.loading = true; st.err = '';
  try {
   const p = { page: st.page, per_page: rxpPer, limit: c.limit };
   if (c.search) p.search = st.q;
   if (c.nik) p.nik = st.q;
   if (c.text) p.text = st.q;
   if (c.vacant && st.vacant) p.vacant = st.vacant;
   if (c.aktif && st.aktif) p.aktif = st.aktif;
   const j = await rxpCall('GET', c.path, p);
   st.rows = Array.isArray(j.data) ? j.data : ((j.data && j.data.data) || []);
   st.meta = j.meta || null;
  } catch (e) { st.err = e.message; st.rows = [] }
  st.loaded = true; st.loading = false; render();
 };
 V.rxl = route => {
  const c = RXLK[route], st = rxlState(route);
  if (!st.loaded && !st.loading) rxlLoad(route);
  const fields = [];
  if (c.search || c.text || c.nik) fields.push('<label style="display:grid;gap:4px"><span class="small mut">' + (c.nik ? 'NIK (empty = you)' : 'Search') + '</span><input id="' + rxlId(route, 'q') + '" value="' + esc(st.q) + '" placeholder="' + (c.nik ? 'NIK' : 'Type to search') + '" style="min-width:220px"></label>');
  if (c.vacant) fields.push('<label style="display:grid;gap:4px"><span class="small mut">Slots</span><select id="' + rxlId(route, 'vacant') + '"><option value="">All</option><option value="1"' + (st.vacant === '1' ? ' selected' : '') + '>Vacant only</option></select></label>');
  if (c.aktif) fields.push('<label style="display:grid;gap:4px"><span class="small mut">Open</span><select id="' + rxlId(route, 'aktif') + '">' +
   [['', 'All'], ['1', 'Open today'], ['0', 'Not open today']].map(o => '<option value="' + o[0] + '"' + (st.aktif === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>');
  const cells = r => c.cols.map(col => '<td>' + rxpCell(col[1](r)) + '</td>').join('');
  const body = st.rows.map(r => '<tr>' + cells(r) + '</tr>').join('');
  const m = st.meta;
  const pager = c.paged && m ? '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">' + B('Previous', 'rxlPage', { sm: 1, r: route, id: -1, dis: st.page <= 1 }) +
   '<span class="small mut">Page ' + m.current_page + ' of ' + Math.max(1, m.last_page) + ' · ' + m.total + ' rows</span>' +
   B('Next', 'rxlPage', { sm: 1, r: route, id: 1, dis: m.current_page >= m.last_page }) + '</div>' : '';
  return ph(c.ti, 'Read-only list from the server. Type, then press Show.') +
   (st.err ? rxpBanner(st.err) : '') +
   '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px">' + fields.join('') + B('Show', 'rxlGo', { p: 1, r: route, i: 'filter' }) + '</div>' +
   '<section class="card" style="overflow:hidden">' + rxpTable(c.cols.map(x => x[0]), body, st.loading ? 'Loading…' : 'No rows.') + '</section>' + pager;
 };
 ACT.rxlGo = (id, b) => {
  const route = b.dataset.r, st = rxlState(route);
  const g = n => ((document.getElementById(rxlId(route, n)) || {}).value || '').trim();
  st.q = g('q'); st.vacant = g('vacant'); st.aktif = g('aktif'); st.page = 1; st.loaded = false; render();
 };
 ACT.rxlPage = (id, b) => { const st = rxlState(b.dataset.r); st.page = Math.max(1, st.page + Number(id)); st.loaded = false; render() };

 /* =====================================================================
  * Registration: menu entries under Recruitment (rec) and the screens
  * ===================================================================== */
 const rxpReg = (route, nav, t, ti) => {
  L(route, { t, ti, c: '', f: '', apiNone: true });
  LIVE.add(route);
  navAdd30('rec', I('API · ' + nav, route, 'R'));
 };
 rxpReg(RXP_ROUTE, 'Talent requests (PTK)', 'rxp', 'Talent requests (PTK)');
 rxpReg(RXT_ROUTE, 'Talent pool', 'rxt', 'Talent pool');
 rxpReg(RXD_ROUTE, 'Recruitment dashboard', 'rxd', 'Recruitment dashboard');
 Object.keys(RXLK).forEach(route => rxpReg(route, RXLK[route].nav, 'rxl', RXLK[route].ti));

 /* SLA: plain list with edit of the lead time (PUT api/recruitment-sla/{id}, body lead_time_ptk) */
 rxScreen('/rx_recruitment_sla', {
  ti: 'Recruitment SLA', su: 'Lead time in days, per location: how long a PTK may take to reach its offer',
  c: 'Location#lokasi|Location name#nama_lokasi|Lead time (days)#lead_time_ptk|Updated#updated_at',
  f: 'Lead time (days)*#lead_time_ptk:num',
  path: 'recruitment-sla', key: 'id', noAdd: true, noDel: true, nav: 'API · Recruitment SLA',
  row: x => ({ id: x.id, lokasi: x.lokasi, nama_lokasi: x.nama_lokasi || '', lead_time_ptk: x.lead_time_ptk, updated_at: x.updated_at }),
  body: v => ({ lead_time_ptk: Number(v.lead_time_ptk) }),
  q: 'Search location...'
 });
}
