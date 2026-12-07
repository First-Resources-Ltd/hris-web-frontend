/* ===== api: Recruitment + Development + System administration =====
 * Recruitment reads and writes the talent_recruitment tables through GET/POST/PUT/DELETE rds/* (backend
 * routes/web-hris/recruit_dev_sys.php); the PTK rule uses talent_request_rule; IDP and Talent Development use the
 * existing IDP endpoints; PDR reads talent_development.trn_pdr (GET rds/pdr).
 * Not connected (sample data): Appraisal Rating and Performance Appraisal Result (no table), Security Policy, User
 * Access, Roles, User Manager (users, roles and password rules live in api-users-new), Audit Trail (no log table),
 * UAT & Data Migration (works on the browser's demo data).
 */
if (API_ON) {
 const nm = (...a) => a.filter(Boolean).join(' ');
 const setOpts = (route, k, opts, type) => { const f = ((CFG[route] || {}).F || []).find(x => x.k === k); if (f) { f.opts = opts; if (type) f.type = type } };
 /* code of a reference value: the select gives the code; an untouched edit form can give the name. '' when unknown. */
 const refCode = (route, v) => { if (v == null || v === '') return ''; const R = DB[route] || [], k = rk(route), n = rn(route);
  const o = R.find(x => String(x[k]) === String(v)) || R.find(x => String(x[n]) === String(v)); return o ? String(o[k]) : '' };
 const clean = o => { Object.keys(o).forEach(k => { if (o[k] === undefined) delete o[k] }); return o };
 const flip = o => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a]));
 /* a row action on the server, then reload the given screens */
 const run = (p, reload, msg) => Promise.resolve(p).then(async res => { S.modal = null; for (const r of reload) await apiLoad(r, true); render(); toast((res && res.message) || msg) })
  .catch(e => { S.modal = null; render(); toast(esc(e.message), 'err') });
 const refuse = msg => async () => { throw new Error(msg) };
 const wrapRowx = (name, routes, fn) => { const prev = ROWX[name]; ROWX[name] = function (r, row) { return routes.includes(r) && APIMAP[r] ? fn(r, row) : prev && prev.apply(this, arguments) } };

 /* ---------- Recruitment configuration masters: rds/master/{name} ---------- */
 const M = 'rds/master/';
 const mst = (route, name, key, row, body, extra) => apiMap(route, Object.assign({
  list: M + name, key,
  row: x => Object.assign(apiDefRow(x), row(x)),
  create: r => api('POST', M + name, body(r, true)),
  update: (r, v, old) => api('PUT', M + name, Object.assign(body(r, false, old), { [key]: old.__api[key] })),
  del: r => api('DELETE', M + name, { [key]: r.__api[key] }),
 }, extra || {}));
 const ak = r => AK.toN(r.aktif);

 mst('/recruitment_config/interview_competency', 'interview_competency', 'id',
  x => ({ id: x.id, competency: x.header, sub_competency: x.subheader || '', description: x.deskripsi || '' }),
  r => ({ header: r.competency, subheader: r.sub_competency, deskripsi: r.description, aktif: ak(r) }));

 const KAT = { umum: 'General', offering: 'Offering' };
 setOpts('/recruitment_config/rejection_reason', 'category', Object.values(KAT));
 mst('/recruitment_config/rejection_reason', 'rejection_reason', 'kode',
  x => ({ code: x.kode, category: KAT[x.kategori] || x.kategori || '', reason: x.nama }),
  (r, isNew) => clean({ kode: isNew ? r.code : undefined, nama: r.reason, kategori: flip(KAT)[r.category] || r.category, aktif: ak(r) }));

 mst('/recruitment_config/mcu_lab', 'mcu_lab', 'kode',
  x => ({ code: x.kode, laboratory_name: x.nama, address: x.alamat || '', phone: x.telp || '' }),
  r => ({ nama: r.laboratory_name, alamat: r.address, telp: r.phone, aktif: ak(r) }));

 const SY = { selalu: 'All candidates', berpengalaman: 'Experienced', menikah: 'Married', manual: 'Requested manually' };
 setOpts('/recruitment_config/document', 'applies_to', Object.values(SY));
 mst('/recruitment_config/document', 'document', 'kode',
  x => ({ code: x.kode, document: x.nama, applies_to: SY[x.syarat] || x.syarat || '', instructions: x.deskripsi || '' }),
  (r, isNew) => clean({ kode: isNew ? r.code : undefined, nama: r.document, syarat: flip(SY)[r.applies_to] || r.applies_to, deskripsi: r.instructions, aktif: ak(r) }));

 mst('/recruitment_config/relationship', 'relationship', 'kode',
  x => ({ code: x.kode, relationship: x.nama }),
  (r, isNew) => clean({ kode: isNew ? r.code : undefined, nama: r.relationship, aktif: ak(r) }));

 mst('/recruitment_config/candidate_source', 'candidate_source', 'kode',
  x => ({ code: x.kode, source_name: x.nama }),
  (r, isNew) => clean({ kode: isNew ? r.code : undefined, nama: r.source_name, aktif: ak(r) }));

 const TIPE = { alat_kerja: 'Fixed', kandidat: 'Per Candidate' };
 const STEP = { screening: 'Screening', interview: 'Interview', technical_test: 'Technical Test', psychotest: 'Psychotest', document_administration: 'Document Administration', offering: 'Offering', mcu: 'MCU', onboarding: 'Onboarding' };
 const COST_AT = Object.assign({}, STEP); delete COST_AT.document_administration;
 setOpts('/recruitment_config/recruitment_cost', 'filled_in_at', Object.values(COST_AT));
 mst('/recruitment_config/recruitment_cost', 'recruitment_cost', 'kode',
  x => ({ code: x.kode, cost_item: x.nama, type: TIPE[x.tipe] || x.tipe, required: AK.yn(x.is_wajib), filled_in_at: STEP[x.input_proses] || x.input_proses || '' }),
  r => ({ nama: r.cost_item, tipe: flip(TIPE)[r.type] || r.type, is_wajib: AK.ynApi(r.required), input_proses: flip(STEP)[r.filled_in_at] || '', aktif: ak(r) }));

 mst('/recruitment_form_template', 'form_template', 'kode',
  x => ({ code: x.kode, template: x.nama, description: x.deskripsi || '', default: AK.yn(x.is_default), forms: +x.jumlah_form || 0, recruitment_templates: +x.jumlah_recruitment_template || 0, frozen: AK.yn(x.is_frozen) }),
  r => ({ nama: r.template, deskripsi: r.description, aktif: ak(r) }));
 wrapRowx('Duplicate', ['/recruitment_form_template'], () => toast('Duplicating a form template (with its forms, sections and fields) is not connected to the server yet.', 'err'));
 wrapRowx('Open Forms', ['/recruitment_form_template'], (r, row) => openModal({ k: 'info', t: esc(row.template) + ' · Forms', b: '<p class="mut">' + row.forms + ' form(s) in this template. The forms, sections and fields are maintained in the recruitment form builder.</p>' }));

 mst('/recruitment_config/recruitment_template', 'recruitment_template', 'kode',
  x => ({ code: x.kode, template: x.nama, default: AK.yn(x.is_default), form_template: x.nama_form_template || '', kode_form_template: x.kode_form_template || '',
   recruiters: +x.jumlah_recruiter || 0, process: String(x.tahapan || '').split(',').filter(Boolean).map(s => STEP[s] || s).join(' → '), ptks: +x.jumlah_ptk || 0 }),
  (r, isNew, old) => { const ft = (DB['/recruitment_form_template'] || []).find(t => t.template === r.form_template);
   return { nama: r.template, kode_form_template: ft ? ft.__api.kode : ((old && old.__api.kode_form_template) || ''), aktif: ak(r) } },
  { deps: ['/recruitment_form_template'] });

 mst('/recruitment_config/process_template', 'interview_template', 'id',
  x => ({ id: x.id, template: x.nama, scale: x.skor_min + '–' + x.skor_max, lowest_score: x.skor_min, highest_score: x.skor_max, pass_above: AK.n(x.batas_lanjut), kiv_above: AK.n(x.batas_pertimbangkan),
   note_length: AK.n(x.min_karakter_catatan), ptk: +x.jumlah_ptk || 0, recruiters: +x.jumlah_recruiter || 0, criteria: +x.jumlah_kriteria || 0, default: AK.yn(x.is_default) }),
  r => ({ nama: r.template, skor_min: r.lowest_score, skor_max: r.highest_score, batas_lanjut: r.pass_above, batas_pertimbangkan: r.kiv_above, min_karakter_catatan: r.note_length }));

 mst('/recruitment_config/mcu_template', 'mcu_template', 'id',
  x => ({ id: x.id, template: x.nama, ptk: +x.jumlah_ptk || 0, recruiters: +x.jumlah_recruiter || 0, examinations: +x.jumlah_item || 0, default: AK.yn(x.is_default) }),
  r => ({ nama: r.template }));

 mst('/recruitment_config/recruitment_sla', 'recruitment_sla', 'id',
  x => ({ id: x.id, location: x.lokasi, location_name: x.nama_lokasi || x.lokasi, lead_time: x.lead_time_ptk }),
  r => ({ lead_time_ptk: r.lead_time }), { create: refuse('Every location already has a row; change its lead time.'), del: undefined });

 apiMap('/recruitment_config/company_letter', {
  list: M + 'company_letter', key: 'kode_perusahaan',
  row: x => ({ code: x.kode_perusahaan, company: x.nama_perusahaan, address: x.alamat || '', contact_no: x.no_kontak || '', recruitment_manager: x.nama_recruitment_manager || '',
   letterhead: +x.has_kop ? 'Uploaded' : 'Not uploaded', filled: AK.yn(!!(x.alamat && x.no_kontak && x.nama_recruitment_manager)), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }),
  update: (r, v, old) => api('PUT', M + 'company_letter', { kode_perusahaan: old.__api.kode_perusahaan, alamat: r.address, no_kontak: r.contact_no, nama_recruitment_manager: r.recruitment_manager }),
 });

 /* ---------- PTK rule: talent_request_rule (one rule per company, defaults when it has none) ---------- */
 const GRP = 'ABCDEFGHIJ'.split('');
 setOpts('/ptk_rule', 'lowest_requester_group', GRP.map(g => 'Group ' + g));
 const ruleBody = (r, kode) => ({ kode_perusahaan: kode, jumlah_approver: +r.approvers_needed, min_level_atas: +r.levels_above_requester, min_grup_requester: String(r.lowest_requester_group || '').replace(/^Group /, '') });
 apiMap('/ptk_rule', {
  list: 'talent_request_rule', key: 'kode_perusahaan',
  row: x => ({ kode: x.kode_perusahaan, perusahaan: x.nama, approvers_needed: x.jumlah_approver, levels_above_requester: x.min_level_atas, lowest_requester_group: 'Group ' + x.min_grup_requester, is_default: AK.yn(x.is_default) }),
  update: (r, v, old) => { const k = old.__api.kode_perusahaan;
   if (r.is_default === 'Yes' && !old.__api.is_default) return api('DELETE', 'talent_request_rule', { kode_perusahaan: k });
   return api(old.__api.is_default ? 'POST' : 'PUT', 'talent_request_rule', ruleBody(r, k)) },
  create: refuse('Every company already has a rule (the defaults when not set); edit the company row.'),
 });
 wrapRowx('Reset PTK Rule', ['/ptk_rule'], (r, row) => {
  if (row.__api.is_default) { toast(row.perusahaan + ' already uses the default rule.'); return }
  run(api('DELETE', 'talent_request_rule', { kode_perusahaan: row.__api.kode_perusahaan }), ['/ptk_rule'], 'PTK Rule reset to default.') });

 /* ---------- Employee Request (PTK) ---------- */
 const PTKST = { waiting: 'Waiting Approval', approved: 'Approved', posted: 'Posted', closed: 'Closed', cancelled: 'Cancelled', rejected: 'Rejected' };
 const ptkRow = x => ({ no_ptk: x.kode, created: AK.d(x.created_at), position: x.nama_posisi || '', kode_posisi: x.kode_posisi || '', kind_of_hire: x.alasan_kebutuhan === 'posisi_baru' ? 'New Position' : 'Replacement',
  department: x.nama_department || '', kode_department: x.kode_department || '', location: x.nama_lokasi || '', kode_lokasi: x.kode_lokasi || '', needed: AK.d(x.tanggal_dibutuhkan),
  category: x.nama_tipe_karyawan || x.kode_tipe_karyawan || '', headcount: x.jumlah_kebutuhan, approval: (+x.jumlah_approved || 0) + '/' + (+x.jumlah_approver_total || 0),
  status: PTKST[x.status] || x.status, recruiter: x.nama_recruiter || '', recruiter_nik: x.nik_recruiter || '', job_id: x.job_id || '', company: x.nama_perusahaan || '',
  created_at: AK.dt(x.created_at), created_by: x.created_by || '' });
 const PTK = '/recruitment_employee_request', JV = '/recruitment_job_vacancy';
 apiMap(PTK, {
  list: 'rds/ptk', key: 'kode', row: ptkRow, reload: [JV],
  create: refuse('A PTK is created by the requester in ESS (it needs the position in the organization structure and its approvers). It cannot be added here.'),
  update: (r, v, old) => api('PUT', 'rds/ptk', { kode: old.__api.kode, tanggal_dibutuhkan: r.needed, jumlah_kebutuhan: r.headcount }),
 });
 const ptkOf = id => rowOf(PTK, id);
 const _ptkok = ACT.ptkok, _ptkrej = ACT.ptkrej, _ptkrec = ACT.ptkrec;
 ACT.ptkok = function (id) { const r = ptkOf(id); if (!r || !r.__api) return _ptkok.apply(this, arguments); run(api('PATCH', 'rds/ptk/approve', { kode: r.__api.kode }), [PTK], r.no_ptk + ' approved.') };
 ACT.ptkrej = function (id) { const r = ptkOf(id); if (!r || !r.__api) return _ptkrej.apply(this, arguments); run(api('PATCH', 'rds/ptk/reject', { kode: r.__api.kode }), [PTK], r.no_ptk + ' rejected.') };
 ACT.ptkrec = function (id) { const r = ptkOf(id); if (!r || !r.__api) return _ptkrec.apply(this, arguments); run(api('PATCH', 'rds/ptk/recruiter', { kode: r.__api.kode, nik: $('#cfin').value }), [PTK, JV], 'Recruiter assigned.') };
 wrapRowx('Assign Recruiter', [PTK], (r, row) => { let E = activeEmps().filter(e => e.kode_department === MAPC('/department', 'CHR')); if (!E.length) E = activeEmps();
  openModal({ k: 'confirm', t: (row.recruiter ? 'Change' : 'Assign') + ' Recruiter', b: esc(row.no_ptk) + ' · ' + esc(row.position), input: 'Recruiter', sel: E.map(e => [e.nik, e.nama + ' (' + e.nik + ')']), ok: 'Save', act: 'ptkrec', id: row.id }) });
 wrapRowx('Post Job Vacancy', [PTK], (r, row) => run(api('PATCH', 'rds/ptk/post', { kode: row.__api.kode }), [PTK, JV], 'Job vacancy posted.'));
 wrapRowx('Cancel Request', [PTK], (r, row) => run(api('PATCH', 'rds/ptk/cancel', { kode: row.__api.kode }), [PTK, JV], row.no_ptk + ' cancelled.'));

 /* ---------- Job Vacancy ---------- */
 apiMap(JV, {
  list: 'rds/job_vacancy', key: 'id_job_vacancy', reload: [PTK],
  row: x => Object.assign(ptkRow(x), { ptk: x.kode, needed_by: AK.d(x.tanggal_dibutuhkan), open_period: (AK.d(x.tanggal_aktif) || '…') + ' – ' + (AK.d(x.tanggal_nonaktif) || '…'),
   applicants: +x.jumlah_pelamar || 0, in_process: +x.jumlah_proses || 0,
   status: ['cancelled', 'rejected'].includes(x.status) ? 'PTK cancelled' : (x.status === 'closed' || (x.tanggal_nonaktif && AK.d(x.tanggal_nonaktif) < TODAY)) ? 'Closed' : 'Open' }),
  update: (r, v, old) => { const d = String(r.open_period || '').match(/\d{4}-\d{2}-\d{2}/g) || [];
   return api('PUT', 'rds/job_vacancy', clean({ id: old.__api.id_job_vacancy, nik_recruiter: r.recruiter_nik || undefined, tanggal_aktif: d[0], tanggal_nonaktif: d[1] })) },
 });

 /* ---------- Candidates (Candidate Database, Candidate Personal Data Center, Recruitment Process) ---------- */
 const CD = '/recruitment_candidate_database', PDC = '/recruitment_candidate_personal_data_center', KB = '/recruitment_process', ONB = '/recruitment_onboarding', CNB = '/recruitment_cnb_approval';
 const TAHAP = { screening: '1. Screening', interview: '2. Interview', technical_test: '3. Technical Test', psychotest: '4. Psychotest', document_administration: '5. Offering', offering: '5. Offering', mcu: '6. MCU', onboarding: '7. Onboarding' };
 const candRow = x => {
  if (x.sumber_baris === 'pool') return { kode_candidate: x.kode_talent_pool, first_name: x.nama, last_name: '', email: x.email || '', phone_number: x.no_hp || '', source_name: '', education: '',
   applied_position: x.nama_jabatan_ptk || '', application_date: AK.d(x.created_at), pool: x.blacklisted_at ? 'Blacklist' : 'Candidate Pool', stage: '', birth_date: AK.d(x.tanggal_lahir), id_number: x.no_identitas || '',
   created_at: AK.dt(x.created_at), updated_at: '' };
  const inproc = x.kode_candidate && x.status_rekrutmen === 'in_process';
  const pool = inproc ? 'In Process' : x.blacklisted_at ? 'Blacklist' : x.kode_talent_pool ? 'Candidate Pool' : x.kode_candidate ? 'In Process' : x.status_lamaran === 'shortlisted' ? 'Shortlisted' : 'Applicants';
  const stage = !x.kode_candidate ? '' : ['failed', 'withdrawn'].includes(x.status_rekrutmen) ? 'Rejected' : x.status_rekrutmen === 'completed' ? '7. Onboarding' : (TAHAP[x.tahap] || x.tahap || '');
  return { kode_candidate: x.kode_candidate || x.kode, first_name: x.nama_depan, last_name: x.nama_belakang || '', email: x.email || '', phone_number: x.no_hp || '',
   source_name: x.nama_sumber_kandidat || '', kode_sumber_kandidat: x.kode_sumber_kandidat || '', education: x.nama_institusi_pendidikan || x.pendidikan_terakhir || '',
   applied_position: x.nama_posisi || '', application_date: AK.d(x.created_at), stage, pool, kode_domisili: x.kode_domisili || '',
   birth_date: AK.d(x.tanggal_lahir || x.tanggal_lahir_lamaran), place_of_birth: x.tempat_lahir || '', sex: AK.sex(x.jenis_kelamin), marital_status: x.nama_status_pernikahan || '',
   religion: x.nama_agama || '', nationality: x.nama_negara || x.kewarganegaraan || '', domicile: x.kode_domisili || '', current_address: x.alamat_saat_ini || '', id_number: x.no_identitas || '',
   social_media: x.media_sosial || '', height: AK.n(x.tinggi_badan), weight: AK.n(x.berat_badan), experience: AK.n(x.tahun_pengalaman != null ? x.tahun_pengalaman : x.tahun_pengalaman_lamaran),
   created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at_detail || x.updated_at_kandidat || x.created_at) } };
 const isPool = r => r.__api && r.__api.sumber_baris === 'pool';
 const candBase = (r, v) => clean({ nama_depan: r.first_name, nama_belakang: r.last_name, email: r.email, no_hp: r.phone_number,
  kode_sumber_kandidat: v && v.source_name !== undefined ? (refCode('/recruitment_config/candidate_source', v.source_name) || undefined) : undefined,
  kode_posisi: v && v.applied_position !== undefined ? (refCode('/posisi', v.applied_position) || undefined) : undefined,
  kode_domisili: v && v.kode_domisili !== undefined ? (refCode('/provinsi', v.kode_domisili) || undefined) : undefined });
 /* the table needs the domicile province of a new applicant (NOT NULL, foreign key to mst_provinsi): one extra form field */
 if (CFG[CD] && !CFG[CD].F.some(f => f.k === 'kode_domisili')) { const F = CFG[CD].F, at = F.findIndex(f => f.k === 'phone_number') + 1; F.splice(at, 0, ...pform('Domicile (province)*#kode_domisili:ref=/provinsi')) }
 const candSpec = {
  list: 'rds/candidate', key: 'kode', row: candRow, reload: [ONB],
  create: (r, v) => api('POST', 'rds/candidate', Object.assign(candBase(r, v), { proses: S.drawer && S.drawer.inproc ? 1 : 0 })),
  update: (r, v, old) => isPool(old) ? api('PUT', 'rds/candidate', Object.assign(candBase(r), { kode_talent_pool: old.__api.kode_talent_pool }))
   : api('PUT', 'rds/candidate', clean(Object.assign(candBase(r, v), { kode: old.__api.kode, kode_institusi_pendidikan: v && refCode('/institusi_pendidikan', v.education) || undefined }))),
  del: r => isPool(r) ? Promise.reject(new Error('A talent pool entry cannot be deleted here.')) : api('DELETE', 'rds/candidate', { kode: r.__api.kode }),
 };
 apiMap(CD, candSpec);
 apiMap(PDC, Object.assign({}, candSpec, {
  create: undefined, del: undefined, reload: [CD],
  update: (r, v, old) => { if (!old.__api.kode_candidate) throw new Error('Personal data is kept once the candidate is in the recruitment process (Start Process).');
   const ref = (route, k) => v && v[k] !== undefined && v[k] !== '' ? (refCode(route, v[k]) || undefined) : (v && v[k] === '' ? '' : undefined);
   return api('PUT', 'rds/candidate/personal', clean({ kode_candidate: old.__api.kode_candidate, nama_depan: r.first_name, nama_belakang: r.last_name, email: r.email, no_hp: r.phone_number,
    jenis_kelamin: AK.sexApi(r.sex) || '', tempat_lahir: r.place_of_birth, tanggal_lahir: r.birth_date, kode_status_pernikahan: ref('/status_pernikahan', 'marital_status'),
    kode_agama: ref('/agama', 'religion'), kewarganegaraan: ref('/negara', 'nationality'), alamat_saat_ini: r.current_address, no_identitas: r.id_number, media_sosial: r.social_media,
    tinggi_badan: r.height, berat_badan: r.weight, tahun_pengalaman: r.experience === '' ? '' : parseFloat(r.experience) })) },
 }));
 const candAct = (row, aksi, msg) => run(api('PATCH', 'rds/candidate/action', isPool(row) ? { kode_talent_pool: row.__api.kode_talent_pool, aksi } : { kode: row.__api.kode, aksi }), [CD], msg);
 wrapRowx('Shortlist', [CD], (r, row) => candAct(row, 'shortlist', candName(row) + ' shortlisted.'));
 wrapRowx('Start Process', [CD], (r, row) => candAct(row, 'start', candName(row) + ' moved to Recruitment Process.'));
 wrapRowx('Add to Pool', [CD], (r, row) => candAct(row, 'pool', candName(row) + ' added to Candidate Pool.'));
 wrapRowx('Blacklist', [CD], (r, row) => candAct(row, 'blacklist', candName(row) + ' blacklisted.'));

 /* Recruitment Process (kanban): the candidates in process, moved through rds/candidate/stage */
 apiMap(KB, { list: async () => [], deps: [CD] });
 const stage = (id, arah) => { const c = CANDS().find(x => x.id === +id); if (!c) return;
  if (!c.__api || !c.__api.kode_candidate) { toast('This candidate is not in the recruitment process.', 'err'); return }
  run(api('PATCH', 'rds/candidate/stage', { kode_candidate: c.__api.kode_candidate, arah }), [CD, ONB], candName(c) + ' updated.') };
 const _kmv = ACT.kmv, _krej = ACT.krej;
 ACT.kmv = function (id, b) { if (!APIMAP[CD]) return _kmv.apply(this, arguments); stage(id, b.dataset.r === '1' ? 'next' : 'back') };
 ACT.krej = function (id) { if (!APIMAP[CD]) return _krej.apply(this, arguments); stage(id, 'fail') };

 /* ---------- C&B Approval ---------- */
 const CNBST = { submitted: 'Waiting', approved: 'Approved', revision_requested: 'Returned' };
 apiMap(CNB, {
  list: 'rds/cnb', key: 'id',
  row: x => ({ id: x.id, candidate_code: x.kode_candidate, name: nm(x.nama_depan, x.nama_belakang), position: x.nama_posisi || '', ptk_no: x.kode_talent_request || '',
   basic_salary: x.gaji_pokok == null ? '' : +x.gaji_pokok, join_date: AK.d(x.tanggal_bergabung || x.tanggal_berlaku), status: CNBST[x.status] || x.status, versi: x.versi }),
 });
 const _cnbok = ACT.cnbok, _cnbret = ACT.cnbret;
 const cnbDo = (id, keputusan, msg) => { const x = (DB[CNB] || []).find(r => r.id === +id); if (!x) return; run(api('PATCH', 'rds/cnb/decide', { id: x.__api.id, keputusan }), [CNB], msg + ' ' + x.name + '.') };
 ACT.cnbok = function (id) { if (!APIMAP[CNB]) return _cnbok.apply(this, arguments); cnbDo(id, 'approve', 'C&B proposal approved for') };
 ACT.cnbret = function (id) { if (!APIMAP[CNB]) return _cnbret.apply(this, arguments); cnbDo(id, 'return', 'C&B proposal returned for') };

 /* ---------- Onboarding ---------- */
 const ONBST = { draft: 'draft', posted: 'accept', failed: 'failed', cancelled: 'failed' };
 apiMap(ONB, {
  list: 'rds/onboarding', key: 'id',
  row: x => ({ id: x.id, kode_candidate: x.kode_candidate, nama: nm(x.nama_depan, x.nama_belakang), ptk: x.kode_talent_request || '', jenis_kontrak: x.nama_tipe_karyawan || x.kode_tipe_karyawan || '',
   tanggal_bergabung: AK.d(x.tanggal_bergabung), nomor_surat: x.nomor_surat || '', status: ONBST[x.status] || x.status, created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }),
 });
 wrapRowx('Accept', [ONB], (r, row) => run(api('PATCH', 'rds/onboarding/accept', { id: row.__api.id }), [ONB, CD], row.nama + ' accepted.'));
 wrapRowx('Generate PKWTT', [ONB], (r, row) => run(api('PATCH', 'rds/onboarding/letter', { id: row.__api.id }), [ONB], 'Contract generated.'));

 /* ---------- Recruitment Dashboard: built from the connected lists ---------- */
 apiMap('/recruitment_dashboard', { list: async () => [], deps: [PTK, JV, CD, CNB, ONB, '/recruitment_config/recruitment_cost'] });

 /* ---------- Development: IDP (existing idp endpoints) ---------- */
 const IDP = '/idp', IDPK = {}, IDPD = {};
 setOpts(IDP, 'tipe_idp', ['Management Associate', 'Staff < 2y LOS', 'High Potential', 'Tidak Dibatasi', 'Acting', 'Training']);
 setOpts(IDP, 'periode', ['daily', 'weekly', 'monthly', 'adhoc'], 'sel');
 const idpLookups = async () => { if (Object.keys(IDPK).length) return;
  const [k, d] = await Promise.all([api('GET', 'kompetensi_mentoring'), api('GET', 'developmentType')]);
  (k.data || []).forEach(x => IDPK[x.nama_kompetensi] = x.kode_kompetensi); (d.data || []).forEach(x => IDPD[x.nama_development] = x.kode_development);
  setOpts(IDP, 'kompetensi', Object.keys(IDPK)); setOpts(IDP, 'development_type', Object.keys(IDPD)) };
 const tgtApi = t => ({ id: t.id, kode_kompetensi: t.kode_kompetensi, target: t.target, quantity: t.quantity, uom: t.uom, due_date: t.due_date, kode_development: t.kode_development,
  nik_pic: t.nik_pic, keterangan_target: t.keterangan_target, periode: t.periode, allow_mentor: t.allow_mentor ? 1 : 0, allow_mentee: t.allow_mentee ? 1 : 0, allow_pic: t.allow_pic ? 1 : 0 });
 const idpBody = (r, old) => { const T = old ? (old.__api.idp_targets || []).map(tgtApi) : [], t0 = T[0] || { allow_mentor: 1, allow_mentee: 1, allow_pic: 1 };
  T[0] = Object.assign({}, t0, { id: t0.id || '', target: r.target, quantity: r.quantity, uom: r.uom, due_date: r.due_date, nik_pic: r.pic_nik, keterangan_target: r.keterangan_target, periode: r.periode,
   kode_kompetensi: IDPK[r.kompetensi] || t0.kode_kompetensi || r.kompetensi, kode_development: IDPD[r.development_type] || t0.kode_development || r.development_type });
  return { nik_leader: r.mentor_nik, nik_staff: r.mentee_nik, tipe_idp: r.tipe_idp, tgl_mulai: r.start, tgl_selesai: r.end, keterangan_idp: r.keterangan || '', idp_targets: T } };
 apiMap(IDP, {
  list: async () => { await idpLookups(); return apiAll('idp') }, key: 'id', reload: ['/talent_development'],
  row: x => { const t = (x.idp_targets || [])[0] || {};
   return { idp_no: x.id, mentee: x.nama_staff, mentee_nik: x.nik_staff, jabatan_mentee: x.jabatan_staff, mentor: x.nama_leader, mentor_nik: x.nik_leader, tipe_idp: x.tipe_idp,
    start: AK.d(x.tgl_mulai), end: AK.d(x.tgl_selesai), keterangan: x.keterangan_idp || '', targets: (x.idp_targets || []).length, file: x.file_idp ? String(x.file_idp).split('/').pop() : '-',
    target: t.target || '', quantity: t.quantity || '', uom: t.uom || '', kompetensi: t.nama_kompetensi || '', development_type: t.nama_development || '', due_date: AK.d(t.due_date),
    periode: t.periode || '', pic_nik: t.nik_pic || '', pic: t.nama_pic || '', keterangan_target: t.keterangan_target || '', created_by: x.created_by_name || '' } },
  create: r => api('POST', 'idp', idpBody(r)),
  update: (r, v, old) => api('PUT', 'idp/' + encodeURIComponent(old.__api.id), idpBody(r, old)),
 });
 wrapRowx('Cancel IDP', [IDP], (r, row) => openModal({ k: 'confirm', t: 'Cancel IDP', b: esc(row.idp_no) + ' · ' + esc(row.mentee), input: 'Reason', ok: 'Cancel IDP', d: 1, act: 'rdsidpcancel', id: row.id }));
 ACT.rdsidpcancel = id => { const row = rowOf(IDP, id), why = ($('#cfin').value || '').trim(); if (!why) { toast('Please fill in the reason.', 'err'); return }
  run(api('PUT', 'cancel_idp/' + encodeURIComponent(row.__api.id), { cancel_reason: why }), [IDP, '/talent_development'], row.idp_no + ' cancelled.') };
 /* upload: pick a file (PDF/image, max 2 MB), send it as base64 */
 const idpUpload = (row, dataUrl) => run(api('PUT', 'upload_file_idp/' + encodeURIComponent(row.__api.id), { file_idp_base64: dataUrl }), [IDP], 'File uploaded for ' + row.idp_no + '.');
 window.__rdsIdpUpload = idpUpload;
 wrapRowx('Upload File', [IDP], (r, row) => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.pdf,image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) { toast('File size exceeds the 2MB limit.', 'err'); return }
   const fr = new FileReader(); fr.onload = () => idpUpload(row, fr.result); fr.readAsDataURL(f) }; inp.click() });

 /* Talent Development: read from the IDPs (GET talent_development); there is no table for the talent pool fields */
 apiMap('/talent_development', {
  list: 'talent_development', key: 'id',
  row: x => ({ nik: x.nik, nama_lengkap: x.nama_lengkap, posisi: x.posisi || '', talent_pool: x.talent_pool || '', potential: x.potential || '', performance: x.performance === 0 ? '' : String(x.performance), program: x.program || '', status: x.status || '', idp: x.id }),
  create: refuse('Talent Development is built from the IDPs (Development › IDP). Add an IDP for the employee instead.'),
  update: refuse('Talent Development is built from the IDPs (Development › IDP); talent pool, potential and performance have no table to be saved in yet.'),
 });

 /* PDR: read from talent_development.trn_pdr; it is filled by the leader (with leader, strengths, weaknesses and scores per competency) */
 apiMap('/pdr_result', {
  list: 'rds/pdr', key: 'id',
  row: x => ({ id: x.id, nik: x.nik_staff, name: x.nama_staff, year: x.year, result: x.hasil || x.predikat || '', created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at), created_by: x.created_by || '' }),
  create: refuse('A PDR is filled by the leader (leader, strengths, weaknesses and a score per competency); it cannot be added from this list.'),
  update: refuse('A PDR is filled by the leader; it cannot be changed from this list.'),
 });
}
