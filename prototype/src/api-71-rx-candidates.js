/* ===== api-71: Recruitment · Candidates (the candidate core, hris-backend CandidateController and its status/step/account
 * controllers). Three screens:
 *  - /rx_candidates: the list. Add picks a shortlisted applicant (POST candidates), Edit changes the profile (PUT candidates/{kode}),
 *    row actions: open, send to user, confirm, release, withdraw, account, CV.
 *  - /rx_candidate_view: one candidate with tabs Process (steps, pass/fail, screening notes), Detail (candidate detail),
 *    History, Account and Actions (point of hire, release, withdraw).
 *  - /rx_candidate_manual: HRIS Manual Input (POST candidates/manual, multipart with the CV).
 * Left to api-72 (nested under a candidate, not here): families, trainings, job-experiences, references, costs, cnb and
 * cnb-proposals, technical-tests and technical-test-results, psikotes, mcus, offerings, offering/signed, onboarding,
 * document-administrations, forms and forms/review, internal-equity, bpjs-kes-tambahan, join-date. candidate-forms is not under
 * candidates/ and is left to api-72 too.
 * process and steps are the same handler (CandidateStepController::index); the view calls steps, process is not called.
 * Reasons come from GET alasan/dropdown (no screen of its own here). ===== */
if (API_ON) {
 const CANDR = '/rx_candidates', CANDV = '/rx_candidate_view', CANDM = '/rx_candidate_manual';
 const CS = { kode: null, tab: 'proc', d: null, steps: null, hist: null, det: undefined, err: '' };
 const STEP_RES = ['screening', 'interview', 'technical_test', 'psychotest', 'offering', 'mcu'];
 const TABS = [['proc', 'Process'], ['det', 'Detail'], ['hist', 'History'], ['acc', 'Account'], ['act', 'Actions']];
 const EDU = ['SMA/SMK', 'D3', 'D4', 'S1', 'S2', 'S3'];
 /* profile fields PUT candidates/{kode} takes (CandidateRequest); NULLABLE ones may be cleared with an empty value */
 const EDIT_KEYS = ['nama_depan', 'nama_belakang', 'no_hp', 'email', 'tanggal_lahir', 'pendidikan_terakhir', 'tahun_pengalaman',
  'is_fresh_graduate', 'posisi_pengalaman', 'perusahaan_terakhir', 'kode_posisi_terakhir', 'kode_sumber_kandidat', 'kode_domisili'];
 const EDIT_NULLABLE = ['nama_belakang', 'tanggal_lahir', 'pendidikan_terakhir', 'posisi_pengalaman', 'perusahaan_terakhir',
  'kode_posisi_terakhir', 'kode_sumber_kandidat'];
 /* candidate detail fields (CandidateDetailRequest): the common ones, the master-code fields are not in this form */
 const DETF = [
  ['jenis_kelamin', 'Gender', 'sel', [['L', 'Male (L)'], ['P', 'Female (P)']]],
  ['tanggal_lahir', 'Birth date', 'date'],
  ['no_identitas', 'KTP number', 'text'],
  ['alamat_saat_ini', 'Current address', 'area'],
  ['alamat_ktp_sama', 'KTP address is the same', 'yn'],
  ['alamat_ktp', 'KTP address', 'area'],
  ['jenjang', 'Last education level', 'sel', EDU.map(x => [x, x])],
  ['fakultas', 'Faculty', 'text'],
  ['tahun_mulai', 'Year started', 'num'],
  ['tahun_selesai', 'Year finished', 'num'],
  ['ipk', 'GPA (0 to 4)', 'num'],
  ['gaji_saat_ini', 'Current salary', 'num'],
  ['gaji_diharapkan', 'Expected salary', 'num'],
  ['darurat_nama', 'Emergency contact: name', 'text'],
  ['darurat_kode_hubungan', 'Emergency contact: relation code', 'text'],
  ['darurat_no_hp', 'Emergency contact: phone', 'text'],
  ['darurat_alamat', 'Emergency contact: address', 'text'],
 ];
 const CAND_F = 'Applicant kode (Add only)#kode_applied_candidate|First name#nama_depan|Last name#nama_belakang|Phone#no_hp|' +
  'Email#email:email|Birth date#tanggal_lahir:date|Education#pendidikan_terakhir:sel=SMA/SMK,D3,D4,S1,S2,S3|' +
  'Years of experience#tahun_pengalaman:num|Fresh graduate#is_fresh_graduate:bool|Last position (typed)#posisi_pengalaman|' +
  'Last position kode#kode_posisi_terakhir|Last company#perusahaan_terakhir|Source kode#kode_sumber_kandidat|' +
  'Domicile province kode#kode_domisili';

 /* ---------- calls ---------- */
 /* the message a failed call shows: a 400 validation answer lists its field messages, a 422 lists what is missing */
 const candErrMsg = e => {
  const d = e && e.body && e.body.data;
  let msg = (e && e.message) || 'Request failed.';
  if (d && typeof d === 'object' && !Array.isArray(d)) {
   if (/failed\.$/.test(msg)) { const m = Object.values(d).flat().filter(x => typeof x === 'string'); if (m.length) msg = m.join(' ') }
   else if (Array.isArray(d.missing) && d.missing.length) msg += ' Missing: ' + d.missing.filter(x => typeof x === 'string').join(', ');
  }
  return msg;
 };
 /* HRIS login token (tok '') on every candidate call */
 const candCall = (method, path, body) => rxApi(method, path, body, '').catch(e => { e.message = candErrMsg(e); throw e });
 const candPath = (kode, sub) => 'candidates/' + encodeURIComponent(kode) + (sub ? '/' + sub : '');
 const candReasons = async kategori => apiRows(await rxApi('GET', 'alasan/dropdown', kategori ? { kategori } : {}, ''));
 /* a mutation: reload the list and the open candidate, then the rxRun toast */
 const candAfter = async () => {
  CS.hist = null; CS.det = undefined;
  await apiLoad(CANDR, true);
  if (CS.kode) { await candLoadView(); if (CS.tab === 'hist' || CS.tab === 'det') await candLoadTab(CS.tab) }
 };
 const candMut = (p, msg) => rxRun(Promise.resolve(p).then(async r => { await candAfter(); return r }), [], msg);
 const candSetStatus = (kode, status, msg) => candMut(candCall('PUT', candPath(kode), { status }), msg);
 /* every row of the list (the endpoint pages, 100 at a time) */
 const candListAll = async () => {
  const out = [];
  for (let page = 1, last = 1; page <= last; page++) {
   const j = await rxApi('GET', 'candidates', { per_page: 100, page }, '');
   out.push(...apiRows(j));
   last = (j.meta && j.meta.last_page) || 1;
  }
  return out;
 };

 /* ---------- the list screen ---------- */
 const candRow = x => {
  const lw = x.lowongan || {};
  return {
   kode: x.kode, nama: [x.nama_depan, x.nama_belakang].filter(Boolean).join(' '),
   nama_depan: x.nama_depan || '', nama_belakang: x.nama_belakang || '', no_hp: x.no_hp || '', email: x.email || '',
   kode_talent_request: x.kode_talent_request || '', posisi: lw.posisi || '', department: lw.department || '',
   status: x.status || '', status_rekrutmen: x.status_rekrutmen || '', tahap: x.tahap || '',
   is_fresh_graduate: x.is_fresh_graduate ? 'Yes' : 'No', tahun_pengalaman: x.tahun_pengalaman == null ? '' : x.tahun_pengalaman,
   tanggal_lahir: x.tanggal_lahir || '', pendidikan_terakhir: x.pendidikan_terakhir || '', posisi_pengalaman: x.posisi_pengalaman || '',
   perusahaan_terakhir: x.perusahaan_terakhir || '', kode_posisi_terakhir: x.kode_posisi_terakhir || '',
   kode_sumber_kandidat: x.kode_sumber_kandidat || '', kode_domisili: x.kode_domisili || '',
  };
 };
 /* Add: only the applicant kode. Edit: only the fields that changed from the row (the row may not hold every profile field). */
 const candBody = (v, isNew, old) => {
  if (isNew) return { kode_applied_candidate: String(v.kode_applied_candidate || '').trim() };
  const out = {};
  EDIT_KEYS.forEach(k => {
   const now = v[k] == null ? '' : String(v[k]).trim();
   const was = old && old[k] != null ? String(old[k]) : '';
   if (now === was) return;
   if (k === 'is_fresh_graduate') { out[k] = now === 'Yes'; return }
   if (now === '') { if (EDIT_NULLABLE.includes(k)) out[k] = null; return }
   out[k] = k === 'tahun_pengalaman' ? Number(now) : now;
  });
  return out;
 };

 rxScreen(CANDR, {
  ti: 'Candidates', su: 'Candidates picked from the shortlist. Open one for its process, detail, history and account.',
  add: 'Pick applicant', noDel: true, key: 'kode', nav: 'API · Candidates', path: 'candidates',
  q: 'Search candidates...',
  c: 'Name#nama|Email#email|Position#posisi|PTK#kode_talent_request|Status#status|Recruitment#status_rekrutmen|Stage#tahap',
  f: CAND_F,
  acts: 'Cand · Open|Cand · Send to user|Cand · Confirm|Cand · Release|Cand · Withdraw|Cand · Generate account|Cand · Extend account|Cand · Password|Cand · CV',
  row: candRow, body: candBody,
 });
 APIMAP[CANDR].list = candListAll;

 /* ---------- the candidate view: state, loading, the tabs ---------- */
 const candLoadView = async () => {
  const kode = CS.kode;
  if (!kode) return;
  try {
   const [c, s] = await Promise.all([candCall('GET', candPath(kode)), candCall('GET', candPath(kode, 'steps'))]);
   if (CS.kode !== kode) return;
   CS.d = c.data; CS.steps = s.data; CS.err = '';
  } catch (e) { if (CS.kode === kode) CS.err = e.message }
  render();
 };
 const candLoadTab = async tab => {
  const kode = CS.kode;
  try {
   if (tab === 'hist' && CS.hist == null) { const j = await candCall('GET', candPath(kode, 'history')); if (CS.kode === kode) CS.hist = j.data || [] }
   if (tab === 'det' && CS.det === undefined) {
    try { const j = await candCall('GET', candPath(kode, 'detail')); if (CS.kode === kode) CS.det = j.data }
    catch (e) { if (e.status === 404) { if (CS.kode === kode) CS.det = null } else throw e }
   }
  } catch (e) { toast(esc(e.message), 'err') }
  render();
 };
 const candOpen = kode => {
  Object.assign(CS, { kode, tab: 'proc', d: null, steps: null, hist: null, det: undefined, err: '' });
  go(CANDV);
  return candLoadView();
 };

 /* ---------- small UI helpers ---------- */
 const fvId = id => { const el = document.getElementById(id); return el ? String(el.value || '').trim() : '' };
 const fileId = id => { const el = document.getElementById(id); return el && el.files ? el.files[0] : null };
 const ynOf = v => (v === true || v === 1 || v === '1' || v === 'Yes') ? 'Yes' : ((v === false || v === 0 || v === '0' || v === 'No') ? 'No' : '');
 const candField = (id, label, type, val, opts) => {
  let inner;
  if (type === 'sel' || type === 'yn') {
   const o = [['', '—']].concat(type === 'yn' ? [['Yes', 'Yes'], ['No', 'No']] : (opts || []));
   inner = '<select id="' + id + '" style="width:100%">' + o.map(([v, l]) => '<option value="' + esc(v) + '"' + (String(val == null ? '' : val) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
  } else if (type === 'area') inner = '<textarea id="' + id + '" rows="2" style="width:100%">' + esc(val == null ? '' : val) + '</textarea>';
  else if (type === 'file') inner = '<input id="' + id + '" type="file" accept="application/pdf,.pdf">';
  else inner = '<input id="' + id + '" type="' + (type === 'date' ? 'date' : type === 'num' ? 'number' : 'text') + '" step="any" value="' + esc(val == null ? '' : val) + '" style="width:100%">';
  return '<label style="display:grid;gap:4px"><span class="small mut">' + esc(label) + '</span>' + inner + '</label>';
 };
 const candReasonField = (id, label, rows) => candField(id, label, 'sel', '', rows.map(r => [r.kode, r.nama + (r.wajib_catatan ? ' (notes required)' : '')]));
 const candModal = (title, w, body, btns) => openModal({ k: 'info', w: w || 560, t: esc(title), b: body + '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">' + btns + '</div>' });
 const candShowPw = (title, a) => openModal({ k: 'info', w: 480, t: esc(title), b: '<p>Email: <b>' + esc(a.email) + '</b></p><p>Password: <code>' + esc(a.password) + '</code></p><p class="mut small">Shown here once. Give it to the candidate if the email did not reach them.</p>' });
 const candPre = d => ({ jab: (d && d.lowongan && d.lowongan.posisi) || '', org: (d && d.lowongan && d.lowongan.department) || '' });

 /* ---------- actions shared by the list and the view ---------- */
 const candConfirm = kode => rxConfirm('Confirm by user', 'The candidate confirms the process. Passing the interview needs its recruitment costs filled in first.', 'Confirm',
  () => candSetStatus(kode, 'confirmed_by_user', 'Candidate confirmed by the user.'));

 const candReleaseForm = async (kode, pre) => {
  let rs; try { rs = await candReasons() } catch (e) { return toast(esc(candErrMsg(e)), 'err') }
  candModal('Release to talent pool', 560,
   candReasonField('cr-reason', 'Reason', rs) + candField('cr-note', 'Notes', 'area', '') +
   candField('cr-bl', 'Also blacklist this email', 'yn', 'No') +
   candField('cr-jab', 'PTK position name', 'text', pre.jab) + candField('cr-org', 'PTK organisation name', 'text', pre.org),
   B('Release', 'candReleaseGo', { d: 1, id: kode }));
 };
 const candWithdrawForm = async kode => {
  let rs; try { rs = await candReasons() } catch (e) { return toast(esc(candErrMsg(e)), 'err') }
  candModal('Withdraw candidate', 520, candReasonField('cw-reason', 'Reason', rs) + candField('cw-note', 'Notes', 'area', ''),
   B('Withdraw', 'candWithdrawGo', { d: 1, id: kode }));
 };
 const candGenerate = kode => rxConfirm('Generate account', 'A new temporary password is emailed to the candidate. The old password stops working and open sessions end.', 'Generate',
  () => candCall('POST', candPath(kode, 'account')).then(async r => { S.modal = null; await candAfter(); candShowPw('Account generated', r.data); toast(esc(r.message || 'Account generated.')) })
   .catch(e => { S.modal = null; render(); toast(esc(e.message), 'err') }));
 const candPassword = kode => candCall('GET', candPath(kode, 'account/password'))
  .then(r => candShowPw('Account password', r.data)).catch(e => toast(esc(e.message), 'err'));
 const candCv = async kode => {
  try {
   const h = { Accept: '*/*' }, t = apiTok.get();
   if (t) h.Authorization = 'Bearer ' + t;
   const res = await fetch(apiBase() + '/' + candPath(kode, 'cv'), { headers: h });
   if (!res.ok) throw new Error('The CV could not be opened (' + res.status + ').');
   window.open(URL.createObjectURL(await res.blob()), '_blank');
  } catch (e) { toast(esc(e.message), 'err') }
 };

 rxAct(CANDR, 'Cand · Open', r => candOpen(r.kode));
 rxAct(CANDR, 'Cand · Send to user', r => candSetStatus(r.kode, 'waiting_user_review', 'Candidate sent to the user for review.'));
 rxAct(CANDR, 'Cand · Confirm', r => candConfirm(r.kode));
 rxAct(CANDR, 'Cand · Release', r => candReleaseForm(r.kode, { jab: r.posisi, org: r.department }));
 rxAct(CANDR, 'Cand · Withdraw', r => candWithdrawForm(r.kode));
 rxAct(CANDR, 'Cand · Generate account', r => candGenerate(r.kode));
 rxAct(CANDR, 'Cand · Extend account', r => candMut(candCall('POST', candPath(r.kode, 'account/extend')), 'Account extended.'));
 rxAct(CANDR, 'Cand · Password', r => candPassword(r.kode));
 rxAct(CANDR, 'Cand · CV', r => candCv(r.kode));

 /* modal submits (the id carries the candidate kode) */
 ACT.candReleaseGo = kode => {
  const reason = fvId('cr-reason'), bl = fvId('cr-bl') === 'Yes', jab = fvId('cr-jab'), org = fvId('cr-org');
  if (!reason || !jab || !org) return toast('Pick the reason and fill in the PTK position and organisation.', 'err');
  const body = { kode_alasan: reason, catatan: fvId('cr-note') || null, blacklist: bl, nama_jabatan_ptk: jab, nama_organisasi_ptk: org };
  rxConfirm('Release candidate', bl ? 'The candidate goes to the talent pool and the email is blacklisted.' : 'The candidate goes to the talent pool.', 'Release',
   () => candMut(candCall('POST', candPath(kode, 'release'), body), 'Candidate released.'));
 };
 ACT.candWithdrawGo = kode => {
  const reason = fvId('cw-reason');
  if (!reason) return toast('Pick the reason first.', 'err');
  rxConfirm('Withdraw candidate', 'The candidate pulls out of the process. This is final.', 'Withdraw',
   () => candMut(candCall('POST', candPath(kode, 'withdraw'), { kode_alasan: reason, catatan: fvId('cw-note') || null }), 'Candidate withdrawn.'));
 };

 /* ---------- the view ---------- */
 L(CANDV, { t: 'candView', ti: 'Candidate' });
 LIVE.add(CANDV);

 const candProcHtml = () => {
  const p = CS.steps;
  if (!p) return '<p class="mut">Loading…</p>';
  const stages = (p.stages || []).map(st => {
   const rows = (st.steps || []).map(s => {
    const prog = s.progress || s.own_progress || '';
    const can = !!st.open && STEP_RES.includes(s.tahapan) && prog !== 'passed' && prog !== 'failed';
    return '<div class="row" style="justify-content:space-between;gap:8px;padding:6px 0;flex-wrap:wrap"><span><b>' + esc(s.tahapan) + '</b> <span class="mut small">' + esc(prog) + '</span></span>' +
     (can ? '<span class="row" style="gap:6px">' + B('Pass', 'candPass', { sm: 1, id: s.tahapan }) + B('Fail', 'candFail', { sm: 1, d: 1, id: s.tahapan }) + '</span>' : '') + '</div>';
   }).join('');
   return '<div class="colh" style="margin-top:12px">Stage ' + esc(st.urutan) + (st.open ? ' · open' : '') + (st.passed ? ' · passed' : '') + '</div>' + rows;
  }).join('');
  const editable = !!p.catatan_screening_editable;
  return '<p class="mut small">Status: ' + esc(p.status_rekrutmen || '') + ' · tab: ' + esc(p.tahap || '—') + '</p>' + (stages || '<p class="mut">No steps.</p>') +
   '<div class="colh" style="margin-top:16px">Screening notes (internal)</div>' +
   '<textarea id="cs-notes" rows="3" style="width:100%"' + (editable ? '' : ' disabled') + '>' + esc(p.catatan_screening || '') + '</textarea>' +
   (editable ? '<div class="row" style="margin-top:6px">' + B('Save notes', 'candNotes', { sm: 1 }) + '</div>' : '<p class="mut small">Locked: screening is confirmed or decided.</p>');
 };
 const candDetHtml = () => {
  if (CS.det === undefined) return '<p class="mut">Loading…</p>';
  const v = CS.det || {};
  const fields = DETF.map(([k, l, t, o]) => candField('cd-' + k, l, t,
   t === 'yn' ? ynOf(v[k]) : (t === 'date' && v[k] ? String(v[k]).slice(0, 10) : v[k]), o)).join('');
  return '<p class="mut small">' + (CS.det === null ? 'Not filled in yet: saving creates it.' : 'Psychotest-step details. Master-code fields (region, religion, school, major) are not in this form.') + '</p>' +
   '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' + fields + '</div>' +
   '<div class="row" style="gap:8px;margin-top:12px">' + B('Save detail', 'candDetSave', { p: 1 }) + (CS.det ? B('Delete detail', 'candDetDel', { d: 1 }) : '') + '</div>';
 };
 const candHistHtml = () => {
  if (!CS.hist) return '<p class="mut">Loading…</p>';
  if (!CS.hist.length) return '<p class="mut">No history yet.</p>';
  return '<div class="tw"><table><thead><tr><th>When</th><th>What</th><th>Step</th><th>From → to</th><th>Who</th><th>Note</th></tr></thead><tbody>' +
   CS.hist.map(h => '<tr><td class="small">' + esc(h.at) + '</td><td>' + esc(h.label) + '</td><td>' + esc(h.tahapan || '—') + '</td><td class="small">' +
    esc((h.dari || '—') + ' → ' + (h.ke || '—')) + '</td><td>' + esc((h.pelaku && h.pelaku.nama) || '') + '</td><td class="small">' +
    esc([h.catatan, h.alasan && h.alasan.nama].filter(Boolean).join(' · ')) + '</td></tr>').join('') + '</tbody></table></div>';
 };
 const candAccHtml = d => {
  const a = d.account;
  const info = a ? '<dl class="kv"><dt>Email</dt><dd>' + esc(a.email) + '</dd><dt>Expires</dt><dd>' + esc(a.expired_at || '—') +
   '</dd><dt>Password still temporary</dt><dd>' + (a.is_password_temporary ? 'Yes' : 'No') + '</dd><dt>Deletion scheduled</dt><dd>' +
   esc(a.delete_at || '—') + '</dd><dt>Last login</dt><dd>' + esc(a.last_login_at || '—') + '</dd></dl>' : '<p class="mut">No portal account yet.</p>';
  return info + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' + B('Generate account', 'candGen', { p: 1 }) +
   B('Extend 14 days', 'candExt', { sm: 1 }) + B('Show password', 'candPw', { sm: 1 }) + '</div>';
 };
 const candActHtml = d => {
  const btns = [];
  if (d.status === 'reviewed_by_hr') btns.push(B('Send to user for review', 'candSend', { p: 1 }));
  if (d.status === 'waiting_user_review') btns.push(B('Confirm by user', 'candConfirmV', { p: 1 }));
  btns.push(B('Release to talent pool', 'candReleaseV', { d: 1 }), B('Withdraw candidate', 'candWithdrawV', { d: 1 }), B('CV', 'candCvV', { sm: 1 }));
  return '<div class="row" style="gap:8px;flex-wrap:wrap">' + btns.join('') + '</div>' +
   '<div class="colh" style="margin-top:16px">Point of hire (province kode)</div>' +
   '<div class="row" style="gap:8px;flex-wrap:wrap"><input id="cs-poh" value="' + esc(d.kode_poh || '') + '" placeholder="Province kode">' + B('Save point of hire', 'candPoh', { sm: 1 }) + '</div>';
 };

 V.candView = () => {
  const back = B('Back to candidates', 'candBack', { sm: 1 });
  if (!CS.kode) return ph('Candidate', 'No candidate open. Pick one from the list.', back);
  const d = CS.d;
  if (!d) return ph('Candidate', CS.err || 'Loading…', back);
  const name = [d.nama_depan, d.nama_belakang].filter(Boolean).join(' ');
  const lw = d.lowongan || {};
  const head = '<section class="card" style="padding:14px 16px;margin-bottom:12px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">' +
   '<div><b style="font-size:18px">' + esc(name) + '</b><div class="mut small">' + esc(d.kode) + ' · ' + esc(d.email || 'no email') + ' · ' + esc(d.no_hp || '') + '</div>' +
   '<div class="small">' + esc(lw.posisi || '') + (lw.department ? ' · ' + esc(lw.department) : '') + ' · PTK ' + esc(d.kode_talent_request || '—') + '</div></div>' +
   '<div class="row" style="gap:6px;flex-wrap:wrap"><span class="chip">' + esc(d.status || '') + '</span><span class="chip">' + esc(d.status_rekrutmen || '') + '</span><span class="chip">' + esc(d.tahap || '—') + '</span>' +
   B('Refresh', 'candRefresh', { sm: 1 }) + back + '</div></div></section>';
  const tabs = '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + TABS.map(([id, l]) => B(l, 'candTab', { sm: 1, id, p: CS.tab === id })).join('') + '</div>';
  const body = CS.tab === 'det' ? candDetHtml() : CS.tab === 'hist' ? candHistHtml() : CS.tab === 'acc' ? candAccHtml(d) : CS.tab === 'act' ? candActHtml(d) : candProcHtml();
  return ph('Candidate', 'Process, detail, history, account and actions for one candidate.') + head + tabs + '<section class="card" style="padding:16px">' + body + '</section>';
 };

 ACT.candBack = () => go(CANDR);
 ACT.candRefresh = () => candLoadView();
 ACT.candTab = id => { CS.tab = id; render(); candLoadTab(id) };
 ACT.candPass = tahapan => candMut(candCall('POST', candPath(CS.kode, 'steps/' + tahapan + '/result'), { hasil: 'passed' }), 'Step result recorded.');
 ACT.candFail = async tahapan => {
  let rs, ps;
  try { [rs, ps] = await Promise.all([candReasons(), candReasons('pool')]) } catch (e) { return toast(esc(candErrMsg(e)), 'err') }
  candModal('Fail · ' + tahapan, 600,
   candReasonField('cf-reason', 'Reason', rs) + candField('cf-note', 'Notes', 'area', '') +
   candField('cf-pool', 'Also put the candidate in the talent pool or blacklist', 'sel', '', [['release', 'Release to talent pool'], ['blacklist', 'Blacklist']]) +
   candReasonField('cf-reason-pool', 'Talent pool reason (when released)', ps) + candField('cf-note-pool', 'Talent pool notes', 'area', ''),
   B('Fail candidate', 'candFailGo', { d: 1, id: tahapan }));
 };
 ACT.candFailGo = tahapan => {
  const reason = fvId('cf-reason'), pool = fvId('cf-pool'), poolReason = fvId('cf-reason-pool');
  if (!reason) return toast('Pick the reason first.', 'err');
  if (pool === 'release' && !poolReason) return toast('Pick the talent pool reason.', 'err');
  const body = { hasil: 'failed', kode_alasan: reason, catatan: fvId('cf-note') || null };
  if (pool) { body.pool = pool; if (pool === 'release') { body.kode_alasan_pool = poolReason; body.catatan_pool = fvId('cf-note-pool') || null } }
  const kode = CS.kode;
  rxConfirm('Fail candidate', 'The candidate fails ' + tahapan + '. This is recorded and fails the candidate.', 'Fail',
   () => candMut(candCall('POST', candPath(kode, 'steps/' + tahapan + '/result'), body), 'Step result recorded.'));
 };
 ACT.candNotes = () => candMut(candCall('PUT', candPath(CS.kode, 'screening-notes'), { catatan_screening: fvId('cs-notes') || null }), 'Screening notes saved.');
 ACT.candSend = () => candSetStatus(CS.kode, 'waiting_user_review', 'Candidate sent to the user for review.');
 ACT.candConfirmV = () => candConfirm(CS.kode);
 ACT.candReleaseV = () => candReleaseForm(CS.kode, candPre(CS.d));
 ACT.candWithdrawV = () => candWithdrawForm(CS.kode);
 ACT.candCvV = () => candCv(CS.kode);
 ACT.candPoh = () => candMut(candCall('PUT', candPath(CS.kode, 'poh'), { kode_poh: fvId('cs-poh') }), 'Point of hire saved.');
 ACT.candGen = () => candGenerate(CS.kode);
 ACT.candExt = () => candMut(candCall('POST', candPath(CS.kode, 'account/extend')), 'Account extended.');
 ACT.candPw = () => candPassword(CS.kode);
 ACT.candDetSave = () => {
  const body = {};
  DETF.forEach(([k, , t]) => {
   const v = fvId('cd-' + k);
   if (t === 'yn') body[k] = v === '' ? null : v === 'Yes';
   else if (t === 'num') body[k] = v === '' ? null : Number(v);
   else body[k] = v === '' ? null : v;
  });
  candMut(candCall('PUT', candPath(CS.kode, 'detail'), body), 'Candidate detail saved.');
 };
 ACT.candDetDel = () => rxConfirm('Delete candidate detail', 'The psychotest-step details of this candidate are deleted.', 'Delete',
  () => candMut(candCall('DELETE', candPath(CS.kode, 'detail')), 'Candidate detail deleted.'));

 /* ---------- HRIS Manual Input: one multipart POST with the CV ---------- */
 L(CANDM, { t: 'candManual', ti: 'Candidate manual input' });
 LIVE.add(CANDM);
 navAdd30('rec', I('API · Candidate manual input', CANDM, 'R'));
 V.candManual = () => {
  const fields = [
   ['kode_talent_request', 'PTK kode *', 'text'], ['kode_sumber_kandidat', 'Source kode *', 'text'],
   ['nama_depan', 'First name *', 'text'], ['nama_belakang', 'Last name', 'text'], ['no_hp', 'Phone *', 'text'],
   ['email', 'Email *', 'text'], ['tanggal_lahir', 'Birth date *', 'date'], ['kode_domisili', 'Domicile province kode *', 'text'],
   ['pendidikan_terakhir', 'Education *', 'sel', EDU.map(x => [x, x])], ['tahun_pengalaman', 'Years of experience *', 'num'],
   ['is_fresh_graduate', 'Fresh graduate', 'yn'], ['posisi_pengalaman', 'Last position (typed)', 'text'],
   ['kode_posisi', 'Last position kode', 'text'], ['perusahaan_terakhir', 'Last company', 'text'], ['cv', 'CV (PDF, max 2 MB) *', 'file'],
  ].map(([k, l, t, o]) => candField('cm-' + k, l, t, '', o)).join('');
  return ph('Candidate manual input', 'Enter a candidate from their application form. The candidate skips Applicants and Prescreen and starts at screening.',
   B('Back to candidates', 'candBack', { sm: 1 })) +
   '<section class="card" style="padding:16px"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' + fields + '</div>' +
   '<div class="row" style="gap:8px;margin-top:12px">' + B('Save candidate', 'candManualSave', { p: 1 }) + B('Cancel', 'candBack', { sm: 1 }) + '</div></section>';
 };
 ACT.candManualSave = () => {
  const REQ = ['kode_talent_request', 'kode_sumber_kandidat', 'nama_depan', 'no_hp', 'email', 'tanggal_lahir', 'kode_domisili', 'pendidikan_terakhir', 'tahun_pengalaman'];
  const TXT = REQ.concat(['nama_belakang', 'posisi_pengalaman', 'kode_posisi', 'perusahaan_terakhir']);
  const file = fileId('cm-cv');
  const miss = REQ.filter(k => !fvId('cm-' + k)).concat(file ? [] : ['CV']);
  if (miss.length) return toast('Fill in: ' + miss.join(', '), 'err');
  const fd = new FormData();
  TXT.forEach(k => { const v = fvId('cm-' + k); if (v) fd.append(k, v) });
  fd.append('is_fresh_graduate', fvId('cm-is_fresh_graduate') === 'Yes' ? '1' : '0');
  fd.append('cv', file);
  api('POST', 'candidates/manual', fd)
   .then(async r => {
    await apiLoad(CANDR, true);
    go(CANDR);
    toast(esc(r.message || 'Candidate entered.'));
    if (r.data && r.data.account) candShowPw('Candidate entered', r.data.account);
   })
   .catch(e => toast(esc(candErrMsg(e)), 'err'));
 };
}
