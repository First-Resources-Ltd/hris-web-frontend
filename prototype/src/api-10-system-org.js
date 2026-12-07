/* ===== api: System Manager + Organization Design =====
 * Masters (kode/nama lists) read from the existing endpoints, or from GET system_org/{name} where the older list
 * endpoint leaves out a column the screen needs (kota: all 32k rows, department parent, job level group, position
 * job level, company initial, position by department with its location, job level group).
 * Writes use the existing insert/update/delete endpoints; their payloads contain only real columns.
 * Screens whose table does not exist yet stay on sample data: /org_level /org_group /org_add_group /building /room
 * /org_room /indirect_command /so_setup.
 */
if (API_ON) {
 /* write that adds the server's error list (jsonFalse {message, error:[...]}) to the message */
 const soCall = async (spec, payload) => {
  try { return await apiCall(spec, payload) } catch (e) {
   const L = e.body && Array.isArray(e.body.error) ? e.body.error : [];
   if (L.length) e.message = e.message + ': ' + L.join(', ');
   throw e } };
 const nn = v => v === undefined || v === null ? '' : v;
 const simple = (r) => ({ kode: r.kode, nama: r.nama, aktif: AK.toN(r.aktif) });
 /* kode/nama master on the old endpoints: GET/POST/PUT/DELETE <path> */
 const master = (route, path, extra) => apiMap(route, Object.assign({
  list: path, key: 'kode',
  create: (r) => soCall('POST ' + path, (APIMAP[route].body)(r, true)),
  update: (r) => soCall('PUT ' + path, (APIMAP[route].body)(r, false)),
  del: (r) => soCall('DELETE ' + path, { kode: (r.__api && r.__api.kode) || r.kode }),
  body: simple,
 }, extra || {}));

 /* ----- System Manager ----- */
 master('/negara', 'negara');
 master('/provinsi', 'provinsi', { body: (r) => ({ kode: r.kode, nama: r.nama, kode_negara: r.kode_negara, aktif: AK.toN(r.aktif) }) });
 master('/agama', 'agama');
 master('/etnis', 'etnis');
 master('/status_pernikahan', 'status_pernikahan');
 master('/jurusan_pendidikan', 'jurusan_pendidikan');
 master('/bank', 'bank', { body: (r) => ({ kode: r.kode, nama: r.nama, kode_bi: nn(r.kode_bi), aktif: AK.toN(r.aktif) }) });
 master('/institusi_pendidikan', 'institusi_pendidikan', {
  body: (r) => ({ kode: r.kode, nama: r.nama, kode_kota: r.kode_kota, no_telp: nn(r.no_telp), website: nn(r.website), alamat: nn(r.alamat), aktif: AK.toN(r.aktif) }) });
 /* kota: every city (32k) from the cached compact list; the BPJS TK location code is read only (mst_kota_bpjs_map) */
 master('/kota', 'kota', {
  list: async () => { const j = await api('GET', 'system_org/kota', null, { retry: true }); const C = j.columns || [];
   return (j.data || []).map(a => { const o = {}; C.forEach((c, i) => o[c] = a[i]); return o }) },
  row: (x) => Object.assign(apiDefRow(x), { nama_provinsi: nn(x.nama_provinsi), kode_negara: nn(x.kode_negara), nama_negara: nn(x.nama_negara), kode_lokasi_bpjs: nn(x.kode_lokasi_bpjs) }),
  body: (r) => ({ kode: r.kode, nama: r.nama, kode_provinsi: r.kode_provinsi, aktif: AK.toN(r.aktif) }) });

 /* ----- Organization: company ----- */
 master('/unit_bisnis', 'unit_bisnis');
 /* GET grup_bisnis names the business unit's name "nama_grup_bisnis" */
 master('/group_bisnis', 'grup_bisnis', {
  row: (x) => Object.assign(apiDefRow(x), { nama_unit_bisnis: nn(x.nama_grup_bisnis) }),
  body: (r) => ({ kode: r.kode, nama: r.nama, kode_unit_bisnis: r.kode_unit_bisnis, aktif: AK.toN(r.aktif) }) });
 /* perusahaan: the table needs an initial (inisial, max 5) that the form does not have: kept on edit, the code on add.
  * NPWP, address, city, zip, phone, fax, e-mail and director have no column yet (not stored). */
 master('/perusahaan', 'perusahaan', {
  list: 'system_org/perusahaan',
  body: (r, isNew, old) => ({ kode: r.kode, nama: r.nama, inisial: (old && old.inisial) || r.inisial || String(r.kode || '').slice(0, 5),
   kode_grup_bisnis: r.kode_grup_bisnis, aktif: AK.toN(r.aktif) }),
  update: (r, vals, old) => soCall('PUT perusahaan', APIMAP['/perusahaan'].body(r, false, old || r)),
  reload: ['/detail_perusahaan'] });
 apiMap('/detail_perusahaan', {
  list: 'trn_detail_perusahaan', key: 'id',
  create: (r) => soCall('POST trn_detail_perusahaan_form', { kode_perusahaan: r.kode_perusahaan, kode_lokasi: r.kode_lokasi }),
  del: (r) => soCall('DELETE trn_detail_perusahaan', { id: [r.__api ? r.__api.id : r.id] }),
  reload: ['/perusahaan'] });

 /* ----- Organization: location ----- */
 master('/lokasi_group', 'lokasi_grup'); /* keterangan has no column */
 master('/tipe_lokasi', 'tipe_lokasi');
 master('/lokasi', 'lokasi', {
  /* province and country shown on the form come from the city */
  list: async () => { const [rows] = await Promise.all([apiAll('lokasi', null, 'GET'), apiLoad('/kota')]); return rows },
  after: (rows) => { const K = {}; (DB['/kota'] || []).forEach(k => K[k.kode] = k);
   rows.forEach(l => { const k = K[l.kode_kota] || {}; l.provinsi = nn(k.nama_provinsi); l.negara = nn(k.nama_negara) }); return rows },
  body: (r) => ({ kode: r.kode, nama: r.nama, kode_lokasi_grup: r.kode_lokasi_grup, kode_tipe_lokasi: r.kode_tipe_lokasi, kode_kota: r.kode_kota, aktif: AK.toN(r.aktif) }),
  reload: ['/detail_perusahaan'] });

 /* ----- Organization: organization (department) ----- */
 master('/tipe_organisasi', 'tipe_organisasi');
 apiMap('/department', {
  list: 'system_org/department', key: 'kode',
  row: (x) => Object.assign(apiDefRow(x), { parent_code: nn(x.parent), parent_department: nn(x.nama_parent) }),
  /* no level column: the level shown is the depth in the parent tree (0 = top), like the design's own seed */
  after: (rows) => { const by = {}; rows.forEach(d => by[d.kode] = d);
   rows.forEach(d => { let n = 0, x = d; const seen = new Set(); while (x && x.parent_code && by[x.parent_code] && !seen.has(x.kode)) { seen.add(x.kode); x = by[x.parent_code]; n++ } d.kode_org_level = String(Math.min(4, n)) });
   return rows },
  /* organization level, group, additional group, initiator and description have no column yet (not stored) */
  body: (r) => ({ kode: r.kode, nama: r.nama, kode_tipe_organisasi: r.kode_tipe_organisasi, parent: r.parent_code || '', aktif: AK.toN(r.aktif) }),
  create: (r) => soCall('POST department_form', APIMAP['/department'].body(r)),
  update: (r) => soCall('PUT department_form', APIMAP['/department'].body(r)),
  del: (r) => soCall('DELETE department_form', { kode: (r.__api && r.__api.kode) || r.kode }),
  reload: ['/trn_department'] });
 apiMap('/trn_department', {
  list: 'trn_department', key: 'id',
  row: (x) => Object.assign(apiDefRow(x), { id_trn_department: x.id }),
  create: (r) => soCall('POST trn_department', { kode_department: r.kode_department, kode_lokasi: r.kode_lokasi }),
  update: (r) => soCall('PUT trn_department', { id: r.__api ? r.__api.id : r.id, kode_department: r.kode_department, kode_lokasi: r.kode_lokasi }),
  del: (r) => soCall('DELETE trn_department', { id: r.__api ? r.__api.id : r.id }),
  reload: ['/trn_posisi'] });

 /* ----- Organization: job level ----- */
 apiMap('/jl_group', {
  list: 'system_org/jl_group', key: 'kode',
  row: (x) => Object.assign(apiDefRow(x), { aktif: 'Active' }), /* mst_grup_tingkat_jabatan has no aktif column */
  create: (r) => soCall('POST system_org/jl_group', { kode: r.kode, nama: r.nama }),
  update: (r) => soCall('PUT system_org/jl_group', { kode: (r.__api && r.__api.kode) || r.kode, nama: r.nama }),
  del: (r) => soCall('DELETE system_org/jl_group', { kode: (r.__api && r.__api.kode) || r.kode }),
  reload: ['/tingkat_jabatan'] });
 /* the group is written with PUT system_org/tingkat_jabatan_group: PUT tingkat_jabatan cannot clear it */
 const tjGroup = (r, old) => { const g = r.kode_jl_group || '', o = old ? (old.kode_jl_group || '') : '';
  return g === o ? null : soCall('PUT system_org/tingkat_jabatan_group', { kode: r.kode, kode_grup_tingkat_jabatan: g }) };
 master('/tingkat_jabatan', 'tingkat_jabatan', {
  list: 'system_org/tingkat_jabatan',
  row: (x) => Object.assign(apiDefRow(x), { kode_jl_group: nn(x.kode_grup_tingkat_jabatan) }),
  /* lower / upper / mid point have no column yet (not stored) */
  body: (r) => ({ kode: r.kode, nama: r.nama, aktif: AK.toN(r.aktif) }),
  create: async (r) => { const res = await soCall('POST tingkat_jabatan', APIMAP['/tingkat_jabatan'].body(r)); await tjGroup(r, null); return res },
  update: async (r, vals, old) => { const res = await soCall('PUT tingkat_jabatan', APIMAP['/tingkat_jabatan'].body(r)); await tjGroup(r, old || r); return res },
  reload: ['/jl_group'] });

 /* ----- Organization: job title (posisi) ----- */
 /* job profile <-> mst_posisi_detail (first row): purpose = main_desc, responsibilities = job_desc,
  * competencies & skills = job_req_core, certification = job_req_sertifikasi. Authority, education, major, experience,
  * age and gender have no column yet (not stored); neither have alias, organization, point, initiator, description. */
 const JP = { jd_purpose: 'main_desc', jd_resp: 'job_desc', js_skill: 'job_req_core', js_cert: 'job_req_sertifikasi' };
 const posRow = (x) => { const r = apiDefRow(x), d = x.detail || {};
  r.kode_tingkat_jabatan = nn(x.kode_tingkat_jabatan_awal);
  r.nama_tingkat_jabatan = x.kode_tingkat_jabatan_akhir && x.kode_tingkat_jabatan_akhir !== x.kode_tingkat_jabatan_awal
   ? nn(x.nama_tingkat_jabatan_awal) + ' – ' + nn(x.nama_tingkat_jabatan_akhir) + ' (' + nn(x.kode_tingkat_jabatan_awal) + '–' + nn(x.kode_tingkat_jabatan_akhir) + ')'
   : nn(x.nama_tingkat_jabatan_awal);
  Object.keys(JP).forEach(k => r[k] = nn(d[JP[k]])); r.id_posisi_detail = d.id || '';
  try { if (CFG['/posisi'].calc) CFG['/posisi'].calc(r) } catch (e) {}
  return r };
 const posBody = (r, old) => { const a = old && old.__api, same = a && r.kode_tingkat_jabatan === a.kode_tingkat_jabatan_awal;
  return { kode: r.kode, nama: r.nama, kode_tingkat_jabatan_awal: r.kode_tingkat_jabatan, kode_tingkat_jabatan_akhir: same && a.kode_tingkat_jabatan_akhir ? a.kode_tingkat_jabatan_akhir : r.kode_tingkat_jabatan, aktif: AK.toN(r.aktif) } };
 const posDetail = async (r, old) => { const d = {}; let changed = false;
  Object.keys(JP).forEach(k => { d[JP[k]] = nn(r[k]); if (String(nn(r[k])) !== String(old ? nn(old[k]) : '')) changed = true });
  if (!changed) return;
  const id = old && old.id_posisi_detail;
  if (id) return soCall('PUT posisi_detail', Object.assign({ id }, d));
  if (Object.values(d).some(v => v !== '')) return soCall('POST posisi_detail', Object.assign({ kode_posisi: r.kode }, d)) };
 apiMap('/posisi', {
  list: 'system_org/posisi', key: 'kode', row: posRow,
  create: async (r) => { const res = await soCall('POST posisi', posBody(r)); await posDetail(r, null); return res },
  update: async (r, vals, old) => { const res = await soCall('PUT posisi', posBody(r, old)); await posDetail(r, old); return res },
  /* its job profile row counts as "used": when that is the only use, the profile is deleted with the job title */
  del: async (r) => { const kode = (r.__api && r.__api.kode) || r.kode;
   try { return await soCall('DELETE posisi', { kode }) } catch (e) {
    if (!r.id_posisi_detail || !/mst_posisi_detail/.test(e.message)) throw e;
    await soCall('DELETE posisi_detail', { id: r.id_posisi_detail });
    try { return await soCall('DELETE posisi', { kode }) } catch (e2) {
     /* still used elsewhere: put the profile back */
     const d = Object.assign({}, (r.__api && r.__api.detail) || {}, { kode_posisi: kode }); delete d.id; await soCall('POST posisi_detail', d).catch(() => {}); throw e2 } } },
  body: (r, isNew, old) => posBody(r, old),
  reload: ['/trn_posisi'] });
 apiMap('/trn_posisi', {
  list: 'system_org/trn_posisi', key: 'id',
  create: (r) => soCall('POST trn_posisi_form', { id_trn_department: r.id_trn_department, kode_posisi: r.kode_posisi }),
  update: (r) => soCall('PUT trn_posisi_form', { id: r.__api ? r.__api.id : r.id, id_trn_department: r.id_trn_department, kode_posisi: r.kode_posisi }),
  del: (r) => soCall('DELETE trn_posisi_form', { id: r.__api ? r.__api.id : r.id }) });

 /* ----- custom screens: they show the lists above, nothing of their own to load ----- */
 const none = async () => [];
 apiMap('/organization_structure', { list: none, deps: ['/department', '/trn_posisi', '/personal_data_center'] });
 apiMap('/location_setup', { list: none, deps: ['/lokasi_group', '/lokasi', '/tipe_lokasi', '/personal_data_center'] });
 apiMap('/company_structure', { list: none, deps: ['/perusahaan', '/unit_bisnis', '/group_bisnis', '/detail_perusahaan', '/lokasi', '/npp_bpjs_kes', '/npp_bpjs_tk', '/ptk_rule', '/personal_data_center'] });
 Object.keys(BWS).forEach(r => { const W = BWS[r], s = new Set(['/personal_data_center', '/detail_perusahaan', '/trn_posisi', '/kota', '/department', '/tingkat_jabatan', '/jl_group', '/posisi', '/perusahaan', '/lokasi']);
  W.tasks.concat(W.disp).forEach(x => { if (x[1][0] === '/') { s.add(x[1]); ((APIMAP[x[1]] || {}).deps || []).forEach(d => s.add(d)) } });
  apiMap(r, { list: none, deps: [...s] }) });

 /* a workspace part that is not connected (its table does not exist yet) shows the sample-data banner */
 const BWS_SAMPLE = { brlist: 1, ogdetail: 1 };
 const _vbwsApi = V.bws; V.bws = function (route) { let h = _vbwsApi.apply(this, arguments); const P = pst(route), k = P.bt;
  const sample = k && (BWS_SAMPLE[k] || (k[0] === '/' && CFG[k] && !APIMAP[k] && !CFG[k].apiNone));
  if (sample) h = h.replace('<div class="bws-b">', '<div class="bws-b"><div class="banner" style="margin-bottom:14px">' + ic('info', 18) + '<span><b>Sample data.</b> This part is not connected to the server yet (no table for it); what you see and save here is not stored in the database.</span></div>');
  return h };

 /* Company Structure: link / unlink a location of the company */
 const reloadAll = async (routes) => { for (const r of routes) await apiLoad(r, true) };
 const _corm = ACT.coloc_rm; ACT.coloc_rm = function (id) { if (!APIMAP['/detail_perusahaan']) return _corm.apply(this, arguments);
  soCall('DELETE trn_detail_perusahaan', { id: [+id] }).then(async res => { await reloadAll(['/detail_perusahaan', '/perusahaan']); render(); toast((res && res.message) || 'Location removed from company.') })
   .catch(e => toast(esc(e.message), 'err')) };
 const _coadd = ACT.coloc_add; ACT.coloc_add = function () { if (!APIMAP['/detail_perusahaan']) return _coadd.apply(this, arguments);
  const v = (document.getElementById('coloc_new') || {}).value; if (!v) { toast('Choose a location first.'); return }
  const co = refFind('/perusahaan', pst('/company_structure').cosel), l = refFind('/lokasi', v); if (!co || !l) return;
  soCall('POST trn_detail_perusahaan_form', { kode_perusahaan: co.kode, kode_lokasi: l.kode }).then(async () => { await reloadAll(['/detail_perusahaan', '/perusahaan']); render(); toast(l.nama + ' linked to ' + co.nama + '.') })
   .catch(e => toast(esc(e.message), 'err')) };

 /* Job Level Group detail: put a job level in a group / take it out (mst_tingkat_jabatan.kode_grup_tingkat_jabatan).
  * Organization Group has no table yet, so it is refused instead of being kept only in the browser. */
 const setGroup = (route, kode, field, g) => { const x = refFind(route, kode); if (!x) return;
  if (route !== '/tingkat_jabatan' || field !== 'kode_jl_group') { toast('Organization groups are not stored on the server yet (no table for it).', 'err'); return }
  soCall('PUT system_org/tingkat_jabatan_group', { kode: x.kode, kode_grup_tingkat_jabatan: g }).then(async () => { await reloadAll(['/tingkat_jabatan', '/jl_group']); render(); toast(x.nama + (g ? ' added.' : ' removed from the group.')) })
   .catch(e => toast(esc(e.message), 'err')) };
 const _bgadd = ACT.bgadd; ACT.bgadd = function (id, b) { const r = b.dataset.r; if (!APIMAP[r]) return _bgadd.apply(this, arguments);
  const v = (document.getElementById('bg_add') || {}).value; if (!v) { toast('Choose one first.'); return }
  const [f, g] = id.split('|'), x = refFind(r, v); if (!x) return; if (x[f]) { toast('Already in another group. One item can be in one group only.'); return }
  setGroup(r, v, f, g) };
 const _bgrm = ACT.bgrm; ACT.bgrm = function (id, b) { const r = b.dataset.r; if (!APIMAP[r]) return _bgrm.apply(this, arguments);
  const [f, k] = id.split('|'); setGroup(r, k, f, '') };

 /* Non-Activate / Re-Activate of organization, job level, job title: PUT with aktif 0/1. Moving the active employees
  * (a posted mass change) is not connected, so a deactivation with active employees is refused with that reason. */
 const setAktif = async (route, codes, aktif) => { const m = APIMAP[route];
  for (const k of codes) { const x = refFind(route, k); if (!x || x.aktif === aktif) continue;
   const r = Object.assign({}, x, { aktif }); await m.update(r, {}, x) } };
 const _deactok = ACT.deactok; ACT.deactok = function (id, b) { const r = b.dataset.r, m = ACTMAP[r]; if (!APIMAP[r] || !m) return _deactok.apply(this, arguments);
  const x = refFind(r, id); if (!x) return; const codes = r === '/department' ? subTree(id) : [id];
  const act = EMP().filter(e => codes.includes(e[m[1]]) && e.status === 'Active');
  if (act.length) { S.modal = null; render(); toast(act.length + ' active employee(s) are still in ' + esc(x.nama) + '. Move them with Employee Movement first; moving them from here is not connected to the server yet.', 'err'); return }
  S.modal = null; render();
  setAktif(r, codes.slice().reverse(), 'Inactive').then(async () => { await reloadAll([r]); render(); toast(x.nama + ' deactivated.') })
   .catch(async e => { await reloadAll([r]); render(); toast(esc(e.message), 'err') }) };
 const _react = ACT.react; ACT.react = function (id, b) { const r = b.dataset.r; if (!APIMAP[r] || !ACTMAP[r]) return _react.apply(this, arguments);
  const x = refFind(r, id); if (!x) return;
  if (r === '/department' && x.parent_code) { const p = refFind('/department', x.parent_code); if (p && p.aktif === 'Inactive') { toast('Re-activate the parent ' + p.nama + ' first.'); return } }
  setAktif(r, [id], 'Active').then(async () => { await reloadAll([r]); render(); toast(x.nama + ' is active again.') })
   .catch(e => toast(esc(e.message), 'err')) };
}
