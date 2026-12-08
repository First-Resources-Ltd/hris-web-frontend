/* ===== API · Recruitment portal bridge (api-82).
 * The routes the recruitment portal uses to send a candidate to New Employee in HRIS:
 *   api/hris-bridge/new_employee_form_validation_stage_{1|2} (POST), api/hris-bridge/new_employee_form (POST),
 *   api/hris-bridge/new_employee/{id} (GET) — routes/bridge.php, behind BridgeToken (the portal's login, api-users-new app hris_web).
 * And api/recruitment-recruiters (GET) — routes/hris.php, behind the HRIS login.
 * The bridge needs HRIS_BRIDGE=on. The body is the portal's flat candidate payload; its field names come from
 * app/Services/Hris/Bridge/RecruitmentNewEmployee.php (map()). ===== */
if (API_ON) {
 const PB = { defs: {}, keys: [], vals: {}, res: {} };
 const pbBridgeTok = () => { try { return sessionStorage.getItem('pb-bridge-token') || '' } catch (e) { return '' } };
 const pbBridgeTokSet = t => { try { t ? sessionStorage.setItem('pb-bridge-token', t) : sessionStorage.removeItem('pb-bridge-token') } catch (e) { /* storage blocked */ } };

 /* a sample body: the fields the mapper reads (the required ones are the minimum HRIS asks for) */
 const PB_SAMPLE = JSON.stringify({
  tipe_rekrut: 'new', nik_manual: '', nama: '', jekel: 'L', tanggal_lahir: 'YYYY-MM-DD', kode_kota: '', kode_agama: '', kode_status_pernikahan: '',
  kode_perusahaan: '', kode_lokasi_fisik: '', kode_lokasi_payroll: '', kode_department: '', kode_posisi: '', kode_tingkat_jabatan: '', kode_tipe_karyawan: '',
  tanggal_bergabung: 'YYYY-MM-DD', tanggal_awal: 'YYYY-MM-DD', tanggal_akhir: '',
  kontak: [{ tipe_kontak: 'email', kontak: '' }, { tipe_kontak: 'telepon', kontak: '' }],
  alamat: { alamat_ktp: '', alamat_domisili: '' }, poh: [], family: [], education: [], id_card: [], emergency: [],
 }, null, 2);

 const PB_CARDS = [
  ['stage1', 'Check stage 1 (candidate data)', 'POST', 'hris-bridge/new_employee_form_validation_stage_1', { body: 1, confirm: 0, def: PB_SAMPLE }, 'bridge'],
  ['stage2', 'Check stage 2 (family, education, IDs)', 'POST', 'hris-bridge/new_employee_form_validation_stage_2', { body: 1, confirm: 0, def: PB_SAMPLE }, 'bridge'],
  ['store', 'Save as New Employee draft', 'POST', 'hris-bridge/new_employee_form', { body: 1, confirm: 1, def: PB_SAMPLE }, 'bridge'],
  ['show', 'New Employee status by id', 'GET', 'hris-bridge/new_employee/{id}', { body: 0 }, 'bridge'],
  ['recruiters', 'Recruiters a PTK may get (HRIS login)', 'GET', 'recruitment-recruiters', { body: 0, def: '{"search":""}' }, 'hris'],
 ];
 PB_CARDS.forEach(([key, label, method, path, o, tok]) => { PB.defs['pb_' + key] = { label, method, path, body: o.body, confirm: o.confirm, def: o.def, tok, busy: false } });

 const pbSnap = () => { PB.keys.forEach(k => { const e = document.getElementById('pb-' + k); if (e) PB.vals[k] = e.value }); const t = document.getElementById('pb-tok-bridge'); if (t) PB.vals.tokb = t.value.trim(); const h = document.getElementById('pb-tok-hris'); if (h) PB.vals.tokh = h.value.trim() };
 const pbParams = path => (path.match(/\{(\w+)\}/g) || []).map(s => s.slice(1, -1));

 async function pbExec(key) {
  const d = PB.defs[key], v = PB.vals;
  const path = d.path.replace(/\{(\w+)\}/g, (_, p) => encodeURIComponent(v[key + '-p-' + p] || ''));
  const tok = d.tok === 'bridge' ? (v.tokb || pbBridgeTok()) : (apiTok.get() || '');
  if (!tok) { PB.res[key] = d.tok === 'bridge' ? 'Save the portal bridge token first.' : 'Sign in to HRIS first.'; render(); return }
  let payload = null;
  if (d.body) { try { payload = JSON.parse((v[key + '-b'] || '').trim() || '{}') } catch (e) { PB.res[key] = 'The body is not valid JSON: ' + e.message; render(); return } }
  try {
   const j = await rxApi(d.method, path, payload, tok);
   PB.res[key] = JSON.stringify(j, null, 2).slice(0, 30000);
  } catch (e) { PB.res[key] = 'The request did not complete: ' + e.message }
  render();
 }

 ACT.pbRun = key => {
  pbSnap();
  const d = PB.defs[key];
  if (!d) return;
  if (d.confirm) return rxConfirm('Send ' + d.method + ' ' + d.path + '?', 'This sends the candidate data to HRIS and creates or changes a New Employee draft. Continue?', 'Send', () => pbExec(key));
  pbExec(key);
 };
 ACT.pbTok = () => { pbSnap(); if (PB.vals.tokb !== undefined) pbBridgeTokSet(PB.vals.tokb); render(); toast('Portal bridge token saved for this tab.') };

 const pbCard = (key, def) => {
  const ps = pbParams(def.path);
  ps.forEach(p => { const id = key + '-p-' + p; if (!PB.keys.includes(id)) PB.keys.push(id) });
  if (def.body && !PB.keys.includes(key + '-b')) PB.keys.push(key + '-b');
  const v = k => (PB.vals[k] !== undefined ? PB.vals[k] : '');
  const fields = ps.map(p => '<label class="small mut" style="display:grid;gap:4px;max-width:420px">' + esc(p) + '<input id="pb-' + key + '-p-' + p + '" value="' + esc(v(key + '-p-' + p)) + '"></label>').join('');
  const body = def.body ? '<label class="small mut" style="display:grid;gap:4px">Body (JSON)<textarea id="pb-' + key + '-b" rows="' + (def.def && def.def.length > 300 ? 14 : 3) + '" style="width:100%;font-family:monospace">' + esc(PB.vals[key + '-b'] !== undefined ? PB.vals[key + '-b'] : (def.def || '{}')) + '</textarea></label>' : '';
  const r = PB.res[key];
  return '<section class="card" style="padding:12px 14px;margin-bottom:12px"><div class="row jb" style="flex-wrap:wrap;gap:8px"><div><b>' + esc(def.label) + '</b><div class="mut small">' + esc(def.method + ' /api/' + def.path) + '</div></div>' +
   B(def.method === 'GET' ? 'Send' : 'Send ' + def.method, 'pbRun', { p: 1, sm: 1, id: key }) + '</div>' +
   '<div style="display:grid;gap:10px;margin-top:10px">' + fields + body + '</div>' + (r ? '<pre style="white-space:pre-wrap;word-break:break-word;max-height:300px;overflow:auto;margin:10px 0 0;font-size:12px">' + esc(r) + '</pre>' : '') + '</section>';
 };

 L('/rx_portal_bridge', { t: 'pbridge', ti: 'API · Recruitment Portal Bridge' });
 LIVE.add('/rx_portal_bridge');
 navAdd30('rec', I('API · Recruitment Portal Bridge', '/rx_portal_bridge', 'R'));
 V.pbridge = () => {
  pbSnap();
  const tokB = pbBridgeTok();
  const boxes = '<section class="card" style="padding:12px 14px;margin-bottom:12px"><b>Tokens</b><div class="mut small" style="margin:4px 0 10px">Bridge: the portal login of api-users-new (app hris_web), "id|token". HRIS login: the one you signed in with (used by the recruiters list). Bridge needs HRIS_BRIDGE=on. Bridge token is kept for this tab only.</div>' +
   '<div class="row" style="gap:8px;flex-wrap:wrap"><input id="pb-tok-bridge" type="password" value="' + esc(PB.vals.tokb !== undefined ? PB.vals.tokb : tokB) + '" style="min-width:320px" placeholder="bridge token">' + B('Save bridge token', 'pbTok', { sm: 1 }) + '</div></section>';
  return ph('API · Recruitment Portal Bridge', 'Send a candidate from the recruitment portal to New Employee in HRIS. Check the stages, save the draft, read its status.') + boxes +
   PB_CARDS.map(([key]) => pbCard('pb_' + key, PB.defs['pb_' + key])).join('');
 };
}
