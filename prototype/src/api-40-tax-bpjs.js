/* ===== api: PPh 21 + BPJS (masters, employee tax/BPJS records, PPh 21 process, BPJS premium, PPh correction) =====
 * Backend: existing payroll endpoints + routes/web-hris/tax_bpjs.php (TaxBpjsController) for what has no endpoint:
 *   GET  tax_bpjs/pph21_monthly, tax_bpjs/pph21_annual, tax_bpjs/bpjs_premium   (period = YYYY-MM)
 *   POST tax_bpjs/employee_assign      new PTKP / KPP / PPh template / BPJS (NPP) row from a date
 *   POST tax_bpjs/employee_membership  BPJS Kesehatan / TK membership (number, dates)
 * Not connected (no table): /policy_pph, /policy_bpjs, /bpjs_kes_reason, BPJS premium payment record. */
if (API_ON) {
 const TB = {
  /* active = no end date or ends today or later */
  act: (end) => (end && AK.d(end) && AK.d(end) < TODAY ? 'Inactive' : 'Active'),
  idOf: (r, k) => (r.__api && r.__api[k] !== undefined ? r.__api[k] : r[k]),
  num: (v) => (v === '' || v == null ? 0 : +v),
  emp: (nik) => (typeof empBy === 'function' && empBy(nik)) || {},
  empCols: (x) => { const e = TB.emp(x.nik);
   return { nik: x.nik, name: x.nama || e.nama || '', join_date: AK.d(x.tanggal_bergabung), resign_date: AK.d(x.tanggal_resign),
    company: e.nama_perusahaan || x.kode_perusahaan || '', payroll_location: e.lokasi_payroll || x.kode_lokasi_payroll || '', location: e.lokasi_payroll || x.kode_lokasi_payroll || '',
    job_level: e.tingkat_jabatan || x.kode_tingkat_jabatan || '', employment_type: e.tipe_karyawan || x.kode_tipe_karyawan || '' } },
  map: (ok, has) => (!has ? 'Not Set' : ok ? 'Matched' : 'Not Matched'),
  member: (x) => (x.tanggal_membership_bpjs && !(AK.d(x.tanggal_akhir_bpjs) && AK.d(x.tanggal_akhir_bpjs) < TODAY) ? 'Active' : 'Inactive'),
  /* the same date as the current row: change its code with the existing PATCH; otherwise a new history row */
  sameRow: (old, idKey, dateKey, date) => !!(old && old.__api && old.__api[idKey] && AK.d(old.__api[dateKey]) === date),
  assign: (o) => api('POST', 'tax_bpjs/employee_assign', o),
  /* membership: written only when one of its fields changed */
  membership: async (type, r, old) => { const a = (old && old.__api) || {};
   if ((r.member_no || '') === (a.nomor_member || '') && (r.membership_date || '') === AK.d(a.tanggal_membership_bpjs) && (r.end_of_membership || '') === AK.d(a.tanggal_akhir_bpjs)) return null;
   if (!r.membership_date) throw new Error('Membership Date is required to save the membership.');
   return api('POST', 'tax_bpjs/employee_membership', { type, nik: r.nik, nomor_member: r.member_no || '', tanggal_membership: r.membership_date, tanggal_akhir: r.end_of_membership || '' }) },
  b64: (s) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u },
 };

 /* ---------- small screen fixes so a save can succeed (the column is an enum / has no table column) ---------- */
 const fSet = (route, k, o) => { const f = ((CFG[route] || {}).F || []).find((x) => x.k === k); if (f) Object.assign(f, o) };
 fSet('/ptkp', 'jenis_ptkp', { type: 'sel', arg: 'Wajib Pajak Sendiri,Wajib Pajak Menikah,Jumlah Pajak per Tanggungan', opts: ['Wajib Pajak Sendiri', 'Wajib Pajak Menikah', 'Jumlah Pajak per Tanggungan'] });
 fSet('/bpjs_kesehatan', 'tipe_bpjs', { arg: 'by Current Salary,by Actual Salary', opts: ['by Current Salary', 'by Actual Salary'] });
 fSet('/bpjs_tk', 'formula', { type: 'sel', req: true, arg: 'Highest UMP vs Salary,Salary Template,Job Level', opts: ['Highest UMP vs Salary', 'Salary Template', 'Job Level'] });
 fSet('/npp_bpjs_kes', 'kode_provider', { req: false });   /* no column in mst_npp_bpjs_kes */
 fSet('/npp_bpjs_tk', 'kode_provider', { req: false });    /* no column in mst_npp_bpjs_tk */
 fSet('/pph_template', 'metode', { req: false });          /* derived from the template detail (Netto / Gross Up), not stored */
 /* employee PTKP picks a PTKP type (TK/0, K/1, ...: hr master mst_tipe_ptkp), not a PTKP amount row of /ptkp */
 fSet('/employee_ptkp', 'mapped_ptkp_type', { arg: '/tipe_ptkp' });
 if (CFG['/employee_ptkp']) CFG['/employee_ptkp'].flt = 'PTKP Type#mapped_ptkp_type@/tipe_ptkp';
 if (!CFG['/tipe_ptkp']) CFG['/tipe_ptkp'] = { ti: 'PTKP Type', t: 'none', C: [], F: [], rk: 'kode', rn: 'kode', apiNone: true };
 apiMap('/tipe_ptkp', { list: 'tipe_ptkp', key: 'kode', row: (x) => ({ kode: x.kode, nama: x.kode, keterangan: x.nama, aktif: AK.toS(x.aktif) }) });

 /* ---------- PPh 21 masters ---------- */
 const dated = (extra) => (x) => Object.assign({ id: x.id, start_date: AK.d(x.tanggal_awal), end_date: AK.d(x.tanggal_akhir), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }, extra(x));
 const withId = (b, r, isNew) => (isNew ? b : Object.assign({ id: TB.idOf(r, 'id') }, b));
 apiMap('/ptkp', { list: 'ptkp', key: 'id', create: 'POST ptkp', update: 'PUT ptkp',
  row: dated((x) => ({ jenis_ptkp: x.jenis_ptkp, ptkp: +x.ptkp, aktif: AK.toS(x.aktif) })),
  body: (r, isNew) => withId({ tanggal_awal: r.start_date, jenis_ptkp: r.jenis_ptkp, ptkp: TB.num(r.ptkp), aktif: AK.toN(r.aktif) }, r, isNew) });
 /* mst_pph_pajak / mst_pph_pesangon / mst_pph_ter have no aktif column: status follows the end date */
 apiMap('/pph_pajak', { list: 'pph_pajak', key: 'id', create: 'POST pph_pajak', update: 'PUT pph_pajak',
  row: dated((x) => ({ pendapatan_mulai: +x.pendapatan_mulai, pendapatan_akhir: +x.pendapatan_akhir, persentase: +x.persentase, status: TB.act(x.tanggal_akhir) })),
  body: (r, isNew) => withId({ tanggal_awal: r.start_date, pendapatan_mulai: TB.num(r.pendapatan_mulai), pendapatan_akhir: TB.num(r.pendapatan_akhir), persentase: TB.num(r.persentase) }, r, isNew) });
 apiMap('/pph_pesangon', { list: 'pph_pesangon', key: 'id', create: 'POST pph_pesangon', update: 'PUT pph_pesangon',
  row: dated((x) => ({ pendapatan_mulai: +x.pendapatan_mulai, pendapatan_akhir: +x.pendapatan_akhir, persentase: +x.persentase, aktif: TB.act(x.tanggal_akhir) })),
  body: (r, isNew) => withId({ tanggal_awal: r.start_date, pendapatan_mulai: TB.num(r.pendapatan_mulai), pendapatan_akhir: TB.num(r.pendapatan_akhir), persentase: TB.num(r.persentase) }, r, isNew) });
 apiMap('/pph_ter', { list: 'pph_ter', key: 'id', create: 'POST pph_ter', update: 'PUT pph_ter',
  row: dated((x) => ({ kode_ter: x.kode_ter, pendapatan_mulai: +x.pendapatan_mulai, pendapatan_akhir: +x.pendapatan_akhir, persentase: +x.persentase, aktif: TB.act(x.tanggal_akhir) })),
  body: (r, isNew) => withId({ tanggal_awal: r.start_date, kode_ter: r.kode_ter, pendapatan_mulai: TB.num(r.pendapatan_mulai), pendapatan_akhir: TB.num(r.pendapatan_akhir), persentase: TB.num(r.persentase) }, r, isNew) });
 apiMap('/biaya_jabatan', { list: 'biaya_jabatan', key: 'id', create: 'POST biaya_jabatan', update: 'PUT biaya_jabatan',
  row: dated((x) => ({ persentase: +x.persentase, maximum_biaya: +x.maximum_biaya, aktif: AK.toS(x.aktif) })),
  body: (r, isNew) => withId({ tanggal_awal: r.start_date, persentase: TB.num(r.persentase), maximum_biaya: TB.num(r.maximum_biaya), aktif: AK.toN(r.aktif) }, r, isNew) });
 /* PPh template: the method is read from its detail rows (all Netto = PPh Gross, all Gross Up = PPh Gross Up, both = PPh Mix) */
 apiMap('/pph_template', { key: 'id', create: 'POST pph_template', update: 'PUT pph_template',
  list: async () => { const [T, D] = await Promise.all([apiAll('pph_template'), apiAll('pph_template_detail').catch(() => [])]);const M = {};
   D.filter((d) => d.aktif != 0).forEach((d) => { (M[d.id_pph_template] = M[d.id_pph_template] || new Set()).add(d.tipe) });
   return T.map((x) => Object.assign({}, x, { __metode: M[x.id] ? (M[x.id].size > 1 ? 'PPh Mix' : M[x.id].has('Gross Up') ? 'PPh Gross Up' : 'PPh Gross') : '' })) },
  row: dated((x) => ({ nama: x.nama, metode: x.__metode, gu_comp: '', aktif: AK.toS(x.aktif) })),
  body: (r, isNew) => withId({ nama: r.nama, tanggal_awal: r.start_date, aktif: AK.toN(r.aktif) }, r, isNew) });
 apiMap('/komponen_pph', { list: 'komponen_pph', key: 'kode', create: 'POST komponen_pph', update: 'PUT komponen_pph', del: (r) => TB.delInactive('komponen_pph', { kode: TB.idOf(r, 'kode'), nama: r.nama }),
  body: (r) => ({ kode: r.kode, nama: r.nama, aktif: AK.toN(r.aktif) }) });
 apiMap('/kpp', { list: 'kpp', key: 'kode', create: 'POST kpp', update: 'PUT kpp', del: (r) => TB.delInactive('kpp', { kode: TB.idOf(r, 'kode'), nama: r.nama, alamat: r.alamat || '' }),
  row: (x) => ({ kode: x.kode, nama: x.nama, alamat: x.alamat || '', aktif: AK.toS(x.aktif), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }),
  body: (r) => ({ kode: r.kode, nama: r.nama, alamat: r.alamat || '', aktif: AK.toN(r.aktif) }) });
 /* the API deletes only an inactive row: Delete = inactivate, then delete */
 TB.delInactive = async (path, b) => { if (b.aktif !== 0) await api('PUT', path, Object.assign({}, b, { aktif: 0 }));return api('DELETE', path, { kode: b.kode }) };
 apiMap('/npwp_perusahaan', { list: 'npwp_perusahaan', key: 'id', create: 'POST npwp_perusahaan', update: 'PUT npwp_perusahaan',
  row: (x) => ({ id: x.id, kode_kpp: x.kode_kpp, nama_kpp: x.nama_kpp || '', id_npwp: '', npwp: x.npwp || '', npwp_coretax: x.npwp_coretax || '', registration_date: AK.d(x.tanggal_registrasi),
   nik_penganggung_jawab: x.nik_penanggung_jawab || '', nama_penganggung_jawab: x.nama_penanggung_jawab || '', aktif: AK.toS(x.aktif), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }),
  body: (r, isNew) => withId({ kode_kpp: r.kode_kpp, npwp: r.npwp, npwp_coretax: r.npwp_coretax || '', tanggal_registrasi: r.registration_date || '',
   nik_penanggung_jawab: r.nik_penganggung_jawab || '', nama_penanggung_jawab: r.nama_penganggung_jawab || '', aktif: AK.toN(r.aktif) }, r, isNew) });

 /* ---------- BPJS masters: header (mst_bpjs_kes / mst_bpjs_tk) + the rate row of the start / effective date (…_detail_date) ---------- */
 apiMap('/bpjs_kesehatan', { list: 'bpjs_kesehatan', key: 'kode',
  row: (x) => ({ kode: x.kode, nama: x.nama, tipe_bpjs: x.tipe_bpjs, start_date: AK.d(x.tanggal_efektif), end_date: AK.d(x.tanggal_akhir), premi_maks: AK.n(x.premi_maks), min_gaji: AK.n(x.min_gaji),
   perusahaan: AK.n(x.perusahaan), karyawan: AK.n(x.karyawan), aktif: AK.toS(x.aktif), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }),
  create: (r) => TB.kesSave(r, null), update: (r, v, old) => TB.kesSave(r, old) });
 TB.kesSave = async (r, old) => { const a = (old && old.__api) || {};
  await api(old ? 'PUT' : 'POST', 'bpjs_kes', { kode: old ? a.kode : r.kode, nama: r.nama, tipe_bpjs: r.tipe_bpjs, aktif: AK.toN(r.aktif) });
  const rate = { premi_maks: TB.num(r.premi_maks), perusahaan: TB.num(r.perusahaan), karyawan: TB.num(r.karyawan), min_gaji: TB.num(r.min_gaji) };
  if (a.id_detail_date && AK.d(a.tanggal_efektif) === r.start_date) return api('PUT', 'bpjs_kes_detail_date', Object.assign({ id: a.id_detail_date }, rate));
  return api('POST', 'bpjs_kes_detail_date', Object.assign({ kode_bpjs: old ? a.kode : r.kode, tanggal_efektif: r.start_date }, rate)) };
 apiMap('/bpjs_tk', { list: 'bpjs_tk', key: 'kode',
  row: (x) => ({ kode: x.kode, start_date: AK.d(x.tanggal_awal), end_date: AK.d(x.tanggal_akhir), effective_date: AK.d(x.tanggal_efektif), maks_umur_jp: AK.n(x.maks_umur_jp), min_gaji: AK.n(x.min_gaji), maks_gaji_jp: AK.n(x.maks_gaji_jp),
   jkk: AK.n(x.jkk), jk: AK.n(x.jk), jpk: AK.n(x.jpk), jht_p: AK.n(x.jht_p), jht_tk: AK.n(x.jht_tk), jp_p: AK.n(x.jp_p), jp_tk: AK.n(x.jp_tk), formula: x.formula, aktif: AK.toS(x.aktif), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) }),
  create: (r) => TB.tkSave(r, null), update: (r, v, old) => TB.tkSave(r, old) });
 TB.tkSave = async (r, old) => { const a = (old && old.__api) || {}, kode = old ? a.kode : r.kode, h = { kode, formula: r.formula || a.formula || 'Highest UMP vs Salary', tanggal_awal: r.start_date, aktif: AK.toN(r.aktif) };
  if (a.tipe_bpjs) h.tipe_bpjs = a.tipe_bpjs;
  await api(old ? 'PUT' : 'POST', 'bpjs_tk', h);
  const rate = { jkk: TB.num(r.jkk), jk: TB.num(r.jk), jpk: TB.num(r.jpk), jht_p: TB.num(r.jht_p), jht_tk: TB.num(r.jht_tk), jp_p: TB.num(r.jp_p), jp_tk: TB.num(r.jp_tk),
   min_gaji: TB.num(r.min_gaji), maks_gaji_jp: TB.num(r.maks_gaji_jp), maks_umur_jp: r.maks_umur_jp === '' || r.maks_umur_jp == null ? 60 : +r.maks_umur_jp };
  if (a.id_detail_date && AK.d(a.tanggal_efektif) === r.effective_date) return api('PUT', 'bpjs_tk_detail_date', Object.assign({ id: a.id_detail_date }, rate));
  return api('POST', 'bpjs_tk_detail_date', Object.assign({ kode_bpjs_tk: kode, tanggal_efektif: r.effective_date }, rate)) };
 const nppRow = (x) => ({ kode: x.kode, nama: x.nama || '', kode_perusahaan: x.kode_perusahaan, nama_perusahaan: x.nama_perusahaan || '', kode_provider: '', aktif: AK.toS(x.aktif), created_at: AK.dt(x.created_at), updated_at: AK.dt(x.updated_at) });
 const nppBody = (r) => ({ kode: r.kode, nama: r.nama, kode_perusahaan: r.kode_perusahaan, aktif: AK.toN(r.aktif) });
 apiMap('/npp_bpjs_kes', { list: 'npp_bpjs_kesehatan', key: 'kode', create: 'POST npp_bpjs_kes', update: 'PUT npp_bpjs_kes', row: nppRow, body: nppBody });
 apiMap('/npp_bpjs_tk', { list: 'npp_bpjs_tk', key: 'kode', create: 'POST npp_bpjs_tk', update: 'PUT npp_bpjs_tk', row: nppRow, body: nppBody });

 /* ---------- employee tax records (one row per active employee, latest record on today) ---------- */
 const byNik = (rows) => rows.map((r) => Object.assign(r, { id: r.nik }));
 apiMap('/employee_ptkp', { list: 'employee_ptkp', key: 'nik', deps: ['/tipe_ptkp'],
  row: (x) => ({ id: x.nik, nik: x.nik, name: x.nama, marital: (x.status_pernikahan || '-') + ' / ' + (x.jumlah_tanggungan || 0) + ' dependents', start_date: AK.d(x.tanggal_awal),
   mapped_ptkp_type: x.kode_tipe_ptkp || '', mapping: TB.map(x.sesuai_mapping, x.kode_tipe_ptkp), suggested: x.kode_tipe_ptkp_mapping || '' }),
  update: (r, v, old) => TB.sameRow(old, 'id_trn_ptkp', 'tanggal_awal', r.start_date)
   ? api('PATCH', 'update_employee_ptkp', { id: old.__api.id_trn_ptkp, kode_tipe_ptkp: r.mapped_ptkp_type })
   : TB.assign({ type: 'ptkp', nik: r.nik, kode: r.mapped_ptkp_type, tanggal: r.start_date }), after: byNik });
 apiMap('/employee_template_pph', { list: 'employee_template_pph', key: 'nik',
  row: (x) => Object.assign(TB.empCols(x), { id: x.nik, effective_date: AK.d(x.tanggal_efektif), mapped_pph_template: x.nama_template_pph || '', mapping: TB.map(x.sesuai_mapping, x.id_template_pph) }),
  update: (r, v, old) => { const t = (DB['/pph_template'] || []).find((x) => x.nama === r.mapped_pph_template);if (!t) throw new Error('PPh template not found: ' + r.mapped_pph_template);const id = TB.idOf(t, 'id');
   return TB.sameRow(old, 'id_trn_template_pph', 'tanggal_efektif', r.effective_date) ? api('PATCH', 'update_employee_template_pph', { id: old.__api.id_trn_template_pph, id_template_pph: id })
    : TB.assign({ type: 'template_pph', nik: r.nik, kode: id, tanggal: r.effective_date }) }, after: byNik });
 apiMap('/employee_kpp', { list: 'employee_kpp', key: 'nik',
  row: (x) => Object.assign(TB.empCols(x), { id: x.nik, start_date: AK.d(x.tanggal_awal), mapped_kpp: x.kode_kpp || '', mapping: TB.map(x.sesuai_mapping, x.kode_kpp) }),
  update: (r, v, old) => TB.sameRow(old, 'id_trn_kpp', 'tanggal_awal', r.start_date) ? api('PATCH', 'update_employee_kpp', { id: old.__api.id_trn_kpp, kode_kpp: r.mapped_kpp })
   : TB.assign({ type: 'kpp', nik: r.nik, kode: r.mapped_kpp, tanggal: r.start_date }), after: byNik });

 /* ---------- Last SPT (trn_last_spt): pending -> Open ---------- */
 const sptSt = { pending: 'Open', approved: 'Approved', canceled: 'Canceled' }, nm = (nik) => (nik ? TB.emp(nik).nama || nik : '');
 apiMap('/employee_last_spt', { list: 'last_spt', key: 'id', create: 'POST last_spt', del: 'DELETE last_spt',
  row: (x) => ({ id: x.id, nik: x.nik, name: x.nama || '', spt_process_date: AK.d(x.spt_process), spt_13: +x.spt13, spt_18: +x.spt18, status: sptSt[x.status] || x.status, aktif: 'Active',
   created_by: nm(x.created_by), approved_by: nm(x.approved_by), canceled_by: nm(x.canceled_by), cancel_reason: x.canceled_reason || '', created_at: AK.dt(x.created_at) }),
  body: (r) => ({ nik: r.nik, spt_process: r.spt_process_date || TODAY, spt13: TB.num(r.spt_13), spt18: TB.num(r.spt_18) }),
  update: (r) => api('PATCH', 'update_last_spt', { id: TB.idOf(r, 'id'), spt_process: r.spt_process_date || TODAY, spt13: TB.num(r.spt_13), spt18: TB.num(r.spt_18) }),
  delBody: (r) => ({ id: TB.idOf(r, 'id') }),
  bulk: { Approve: async (R) => { for (const r of R) await api('PATCH', 'approve_last_spt', { id: TB.idOf(r, 'id') }) },
   Cancel: async (R, reason) => { for (const r of R) await api('PATCH', 'cancel_last_spt', { id: TB.idOf(r, 'id'), canceled_reason: reason }) } } });

 /* ---------- PPh Income Master (previous employer income, trn_pph_income_non_staff): one screen row per employee and month ---------- */
 const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
 const sumUpah = (v) => (v && typeof v === 'object' ? Object.values(v).reduce((a, x) => a + (+x || 0), 0) : +v || 0);
 apiMap('/pph_income_master', { key: 'id',
  list: async () => { const y = +TODAY.slice(0, 4), out = [];
   for (const t of [y - 1, y]) (await apiAll('pph_income_master_non_staff', { tahun: t })).forEach((h) => Object.entries(h.detail || {}).forEach(([m, d]) => {
    out.push(Object.assign({}, h, { __id: h.id, __bulan: t + '-' + String(MONTHS.indexOf(m) + 1).padStart(2, '0'), __d: d })) }));
   return out },
  row: (x) => ({ id: x.__id + '-' + x.__bulan, nik: x.nik, nama: x.nama || '', bulan: x.__bulan, status: x.status === 'Pending' ? 'Open' : x.status, reason: x.canceled_reason || '',
   penghasilan_bruto: ['01', '02', '03', '04', '05', '06', '07'].reduce((a, k) => a + sumUpah(x.__d[k]), 0), pph_21: sumUpah(x.__d['21']), created_at: AK.dt(x.created_at), created_by: nm(x.created_by) }),
  /* upload (one row = one employee and month): KPP from the employee's KPP record; the server recalculates PPh 21 */
  create: async (r) => { const m = String(r.bulan || '').match(/^(\d{4})-(\d{2})$/);if (!m) throw new Error('Bulan must be YYYY-MM');
   const k = (DB['/employee_kpp'] || []).find((x) => x.nik === r.nik), kpp = (k && (k.mapped_kpp || (k.__api || {}).kode_kpp_mapping)) || '';
   if (!kpp) throw new Error('Employee ' + r.nik + ' has no KPP');
   return api('POST', 'pph_income_master_non_staff', { tahun: +m[1], data: [{ nik: r.nik, [MONTHS[+m[2] - 1]]: { kpp, '01': TB.num(r.penghasilan_bruto), '21': TB.num(r.pph_21) } }] }) },
  deps: ['/employee_kpp'],
  bulk: { Approve: (R) => api('POST', 'approved_pph_income_master_non_staff', { id: [...new Set(R.map((r) => r.__api.__id))] }),
   Cancel: (R, reason) => api('POST', 'cancel_pph_income_master_non_staff', { id: [...new Set(R.map((r) => r.__api.__id))], reason }) } });

 /* ---------- employee BPJS records ---------- */
 const kesRow = (x) => Object.assign(TB.empCols(x), { id: x.nik, bu: x.kode_npp || '', start_date: AK.d(x.tanggal_awal), end_date: AK.d(x.tanggal_akhir),
  member_no: x.nomor_member || '', membership_date: AK.d(x.tanggal_membership_bpjs), end_of_membership: AK.d(x.tanggal_akhir_bpjs),
  mapped_bpjs_kesehatan_template: x.kode_bpjs || '', bpjs_kesehatan_template: x.kode_bpjs || '', bpjs_kesehatan_template_mapping: TB.map(x.sesuai_mapping, x.kode_bpjs), membership: TB.member(x) });
 const tkRow = (x) => Object.assign(TB.empCols(x), { id: x.nik, npp: x.kode_npp || '', bpjs_tk: x.kode_bpjs || '', start_date: AK.d(x.tanggal_awal), end_date: AK.d(x.tanggal_akhir),
  member_no: x.nomor_member || '', membership_date: AK.d(x.tanggal_membership_bpjs), end_of_membership: AK.d(x.tanggal_akhir_bpjs),
  mapped_bpjs_tk: x.kode_bpjs || '', bpjs_tk_mapping: TB.map(x.sesuai_mapping_bpjs, x.kode_bpjs), mapped_npp: x.kode_npp || '', npp_mapping: TB.map(x.sesuai_mapping_npp, x.kode_npp), membership: TB.member(x) });
 /* template / NPP: existing row -> PATCH (code only); no row yet -> new row from today */
 const nppWrite = async (kes, r, old, codes, date, end) => { const a = (old && old.__api) || {}, id = kes ? a.id_trn_npp_kes : a.id_trn_npp_tk, ch = {};
  Object.keys(codes).forEach((k) => { if ((codes[k] || '') !== (a[k] || '')) ch[k] = codes[k] });
  if (id && (!date || date === AK.d(a.tanggal_awal))) return Object.keys(ch).length ? api('PATCH', kes ? 'update_employee_bpjs_kes' : 'update_employee_bpjs_tk', Object.assign({ id }, ch)) : null;
  return TB.assign(Object.assign({ type: kes ? 'npp_kes' : 'npp_tk', nik: r.nik, tanggal: date || TODAY, tanggal_akhir: end || '' }, codes)) };
 apiMap('/employee_bpjs_kesehatan', { list: { path: 'employee_bpjs_kes', q: { status: 'all' } }, key: 'nik', row: kesRow,
  update: async (r, v, old) => { const m = await TB.membership('kes', r, old), n = await nppWrite(true, r, old, { kode_bpjs: r.mapped_bpjs_kesehatan_template });return n || m || { message: 'No change' } } });
 apiMap('/employee_npp_bpjs_kesehatan', { list: { path: 'employee_bpjs_kes', q: { status: 'all' } }, key: 'nik', row: kesRow,
  update: async (r, v, old) => (await nppWrite(true, r, old, { kode_npp: r.bu }, r.start_date, r.end_date)) || { message: 'No change' } });
 apiMap('/employee_bpjs_tk', { list: { path: 'employee_bpjs_tk', q: { status: 'all' } }, key: 'nik', row: tkRow,
  update: async (r, v, old) => { const m = await TB.membership('tk', r, old), n = await nppWrite(false, r, old, { kode_bpjs: r.mapped_bpjs_tk, kode_npp: r.mapped_npp });return n || m || { message: 'No change' } } });
 apiMap('/employee_npp_bpjs_tk', { list: { path: 'employee_bpjs_tk', q: { status: 'all' } }, key: 'nik', row: tkRow,
  update: async (r, v, old) => (await nppWrite(false, r, old, { kode_npp: r.mapped_npp }, r.start_date, r.end_date)) || { message: 'No change' } });

 /* ---------- period data of the custom screens (cached per period, read again on Process / navigation) ---------- */
 const PER = { m: {}, a: {}, b: {}, busy: {} };
 TB.per = (kind, path, p, force) => { const k = kind + p;if (PER[kind][p] && !force) return Promise.resolve(PER[kind][p]);if (PER.busy[k]) return PER.busy[k];
  PER.busy[k] = api('GET', path, { period: p }).then((j) => (PER[kind][p] = { rows: apiRows(j), at: typeof nowS === 'function' ? nowS() : TODAY })).catch((e) => (PER[kind][p] = { rows: [], err: e.message, at: TODAY })).finally(() => { delete PER.busy[k]; render() });
  return PER.busy[k] };
 const loading = (t) => ph(t, '') + '<div class="card empty" style="padding:40px">Loading data from the server…</div>';
 const errBan = (e) => (e ? '<div class="banner" role="alert" style="border-color:#F3C7C7;background:var(--bab);color:var(--ba);margin-bottom:14px">' + ic('alert', 18) + '<span>Could not read data from the server: ' + esc(e) + '</span></div>' : '');
 /* run the design code with a payroll "run" and PPh final result built from the API for that period only */
 TB.swap = (p, fn) => { const keepR = DB.payruns, keepF = DB.pph21, M = PER.m[p], A = PER.a[p];
  const run = M && M.rows.length ? { period: p, status: M.rows.every((x) => x.posted) ? 'Posted' : 'Generated',
   rows: M.rows.map((x) => ({ nik: x.nik, nama: x.nama || '', is_posted: x.posted ? 'Yes' : 'No', tanggal_periode: x.tanggal_periode,
    calc: { bruto: x.bruto, gross: x.bruto, pph: x.pph_21, cat: String(x.kode_ter || '-').replace(/^TER\s*/i, ''), rate: x.persentase_ter == null ? 0 : +x.persentase_ter, ptkp: x.kode_tipe_ptkp || '-', dt: x.tunjangan_pph_21 > 0 } })) } : null;
  DB.payruns = run ? [run] : [];
  DB.pph21 = A ? { [p]: { at: A.at, rows: A.rows.map((x) => ({ nik: x.nik, nama: x.nama || '', ptkp: x.kode_tipe_ptkp || '', mos: x.bulan, bruto: x.bruto, bj: x.biaya_jabatan, iur: x.iuran_pensiun,
   neto: x.neto_disetahunkan, pt: x.ptkp, pkp: x.pkp, tax: x.pph_terutang, paid: x.pph_dipotong + x.pph_masa_sebelumnya, diff: x.kurang_lebih_bayar })) } } : {};
  try { return fn() } finally { DB.payruns = keepR; DB.pph21 = keepF } };

 /* PPh 21 Process: Monthly (TER) from trn_gaji_final + trn_pph_monthly, Annual / 1721-A1 from the final calculation stored at posting */
 const _v21 = V.pph21;
 V.pph21 = function (route) { const P = pst(route);P.per = P.per || PERIOD;const p = P.per;
  if (!PER.m[p] || !PER.a[p]) { TB.per('m', 'tax_bpjs/pph21_monthly', p);TB.per('a', 'tax_bpjs/pph21_annual', p);return loading('PPh 21 Process') }
  return errBan(PER.m[p].err || PER.a[p].err) + TB.swap(p, () => _v21.apply(this, arguments)) };
 CFG['/pph_21'] && (CFG['/pph_21'].apiNone = true);
 ['pphmexp', 'a1csv', 'p21exp'].forEach((k) => { const f = ACT[k];if (f) ACT[k] = function () { return TB.swap(pst('/pph_21').per || PERIOD, () => f.apply(this, arguments)) } });
 /* "Process Annual (Final)": the final calculation is made when payroll is posted; this reads it again */
 ACT.p21 = () => { const p = pst('/pph_21').per || PERIOD;Promise.all([TB.per('m', 'tax_bpjs/pph21_monthly', p, true), TB.per('a', 'tax_bpjs/pph21_annual', p, true)])
  .then(() => toast('PPh 21 ' + pfmt(p) + ': ' + PER.m[p].rows.length + ' monthly, ' + PER.a[p].rows.length + ' final calculation(s) read from payroll.')) };

 /* BPJS Premium: from the BPJS salary components of trn_gaji_final (posted or generated) */
 bpjsRows = function (p) { const B = PER.b[p];if (!B) return [];
  return B.rows.map((x) => ({ nik: x.nik, nama: x.nama || '', org: '', base: x.total_income, jkk: x.jkk, jkm: x.jkm, jhtC: x.jht_perusahaan, jhtE: x.jht_karyawan, jpC: x.jp_perusahaan, jpE: x.jp_karyawan, kesC: x.kesehatan_perusahaan, kesE: x.kesehatan_karyawan })) };
 const _vbp = V.bpjsprem;
 V.bpjsprem = function (route) { const P = pst(route);P.per = P.per || PERIOD;const p = P.per;
  if (!PER.b[p]) { TB.per('b', 'tax_bpjs/bpjs_premium', p);return loading('BPJS Premium') }
  const keep = DB.payruns, B = PER.b[p];DB.payruns = B.rows.length ? [{ period: p, rows: B.rows.map((x) => ({ nik: x.nik, nama: x.nama, is_posted: x.posted ? 'Yes' : 'No' })) }] : [];
  try { return errBan(B.err) + _vbp.apply(this, arguments) } finally { DB.payruns = keep } };
 CFG['/bpjs_premium'] && (CFG['/bpjs_premium'].apiNone = true);

 /* PPh Correction (late termination): trn_pph_21_final; Calculate = generate + save_pph_21_final for the period */
 apiMap('/pph_correction', { list: 'pph_21_final', deps: ['/employee_ptkp', '/employee_template_pph', '/employee_kpp'], row: (x) => Object.assign({}, x) });
 pphFixRows = function () { return (DB['/pph_correction'] || []).map((x) => { const e = Object.assign({ nik: x.nik, nama: x.nama }, TB.emp(x.nik));
  return { e, p: String(x.tanggal_periode).slice(0, 7), posted: !!x.posted_at, b: { bruto: +x.bruto_sebelum_pembetulan, pph: +x.pph_21_sebelum_pembetulan, tunjPph: +x.tunjangan_pph_sebelum_pembetulan },
   a: { bruto: +x.bruto_setelah_pembetulan, pph: +x.pph_21_setelah_pembetulan, tunjPph: +x.tunjangan_pph_setelah_pembetulan } } }) };
 const _vfix = V.pphfix;
 V.pphfix = function (route) { const P = pst(route);P.per = P.per || PERIOD;
  const bar = '<div class="card tbar" style="gap:10px;margin-bottom:16px">' + perPicker(route, P) + '<span style="flex:1"></span><button class="btn p" data-act="tbfixrun"' + (P.busy ? ' disabled' : '') + '>' + ic('play', 15) + (P.busy ? 'Calculating…' : 'Calculate & Save ' + esc(pfmt(P.per))) + '</button></div>';
  return _vfix.apply(this, arguments).replace(/(<\/p>\s*<\/div>)?(<section class="card")/, (m0, a, b) => (a || '') + bar + b) };
 ACT.tbfixrun = async () => { const P = pst('/pph_correction'), date = (P.per || PERIOD) + '-01';P.busy = true;render();
  try { const g = await api('POST', 'generate_pph21_final', { date }), nik = (g.data || []).map((x) => x.nik);
   if (!nik.length) { toast('No employee needs a correction in ' + pfmt(P.per) + '.' + ((g.failed || []).length ? ' ' + g.failed.length + ' skipped.' : ''));return }
   const s = await api('POST', 'save_pph_21_final', { date, nik });await apiLoad('/pph_correction', true);toast(esc(s.message || 'Saved') + ' (' + nik.length + ')' + ((s.failed || []).length ? ', ' + s.failed.length + ' skipped' : ''), (s.failed || []).length ? 'err' : undefined) }
  catch (e) { toast(esc(e.message), 'err') } finally { P.busy = false;render() } };

 /* BPJS TK Upload Files: the preview stays as designed; the file is built by the server from the real tables */
 const _vtk = V.bpjstk;
 V.bpjstk = function () { if (!API_LOADED['/employee_bpjs_tk']) { apiEnsure('/employee_bpjs_tk').then(render);return loading('BPJS TK Upload Files') } return _vtk.apply(this, arguments) };
 ACT.bptkxl = async () => { const P = pst('/bpjs_tk_report'), { t, R } = tkRows(P);if (!R.length) { toast('No employee for this file in the selected period.', 'err');return }
  try { const j = await api('POST', 'export_bpjs_tk_' + ({ baru: 'baru', lanj: 'lanjutan', na: 'na' })[t.k], { data: R.map((e) => ({ nik: e.nik })) });
   if (!j.file) throw new Error('The server returned no file');saveXlsx(t.file, TB.b64(j.file)) }
  catch (e) { toast(esc(e.message), 'err') } };
 CFG['/bpjs_tk_report'] && (CFG['/bpjs_tk_report'].apiNone = true);

 /* Tax Simulation: calculator, nothing stored; it reads the real tax masters and the employee PTKP / PPh template */
 const SIMDEPS = ['/biaya_jabatan', '/pph_pajak', '/ptkp', '/pph_ter', '/pph_pesangon', '/pph_template', '/employee_ptkp', '/employee_template_pph'];
 const _vsim = V.taxsim;
 V.taxsim = function () { const todo = SIMDEPS.filter((r) => !API_LOADED[r]);if (todo.length) { Promise.all(todo.map((r) => apiLoad(r))).then(render);return loading('Tax Simulation') } return _vsim.apply(this, arguments) };
 CFG['/tax_simulation'] && (CFG['/tax_simulation'].apiNone = true);

 /* navigating to a period screen reads it again */
 const _goTB = go;go = function (r) { const x = _goTB.apply(this, arguments);const p = (pst(r) || {}).per;
  if (p && r === '/pph_21') { delete PER.m[p];delete PER.a[p] } if (p && r === '/bpjs_premium') delete PER.b[p];return x };
}
