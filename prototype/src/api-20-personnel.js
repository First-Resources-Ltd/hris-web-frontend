/* ===== api: Personnel Management, Termination, Dashboard =====
 * Workflow mapping (all trx screens): the backend has one approval step that applies the change (New Employee creates the
 * employee, PCN updates the job, Termination sets the resign date, Violation activates the letter). So an approved record
 * is shown as "Posted" and the screen's Approve (and Post) button calls that approval. Pending = "Open" (In Progress).
 */
if(API_ON){
 const P20={};
 const s0=v=>v==null?'':String(v);
 const nz=v=>v===''||v==null?null:v;
 const ok01=v=>v==='Yes'||v===1||v==='1'||v===true;
 const trxStatus=x=>x.canceled_at?'Canceled':x.rejected_at?'Rejected':x.approved_at?'Posted':'Open';
 const stampRow=(x,o)=>Object.assign(o,{created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),created_by:s0(x.created_by),
  approved_at:AK.dt(x.approved_at),approved_by:s0(x.approved_by),posted_at:AK.dt(x.approved_at),posted_by:s0(x.approved_by),
  canceled_reason:s0(x.canceled_reason),rejected_reason:s0(x.rejected_reason)});
 const ids=rows=>rows.map(r=>(r.__api&&r.__api.id)!=null?r.__api.id:r.id);
 const notStored=msg=>async()=>{throw new Error(msg)};
 const reloadEmp=()=>apiLoad('/personal_data_center',true);
 const withErr=p=>p.catch(e=>{throw new Error(errText(e))});

 /* ---------- masters ---------- */
 apiMap('/tipe_karyawan',{list:'tipe_karyawan',key:'kode',create:'POST tipe_karyawan',update:'PUT tipe_karyawan',del:'DELETE tipe_karyawan',
  row:x=>({kode:x.kode,nama:x.nama,bulan:+x.bulan||0,allow_ptk:AK.yn(x.is_ptk),check_so:AK.yn(x.check_so),pkwt:'No',aktif:AK.toS(x.aktif),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  body:r=>({kode:r.kode,nama:r.nama,bulan:+r.bulan||0,is_ptk:AK.ynApi(r.allow_ptk),check_so:AK.ynApi(r.check_so),aktif:AK.toN(r.aktif)})});
 apiMap('/pelanggaran',{list:'pelanggaran',key:'kode',create:'POST pelanggaran',update:'PUT pelanggaran',del:'DELETE pelanggaran',
  body:r=>({kode:r.kode,nama:r.nama,deskripsi:r.deskripsi||null,aktif:AK.toN(r.aktif)})});

 /* warning level x violation pairs (mst_tingkat_peringatan_detail); a pair must exist before a violation or a sanction can use it */
 const tpDetails=async()=>apiRows(await api('GET','personnel/tingkat_peringatan_detail'));
 async function ensureDetail(tp,pel){if(!tp||!pel)return;const D=await tpDetails();if(D.some(d=>d.kode_tingkat_peringatan===tp&&d.kode_pelanggaran===pel))return;
  await api('POST','tingkat_peringatan_detail',{kode_tingkat_peringatan:tp,kode_pelanggaran:pel})}
 apiMap('/tingkat_peringatan',{key:'kode',deps:['/pelanggaran'],
  list:async()=>{const [L,D]=await Promise.all([apiAll('tingkat_peringatan'),tpDetails()]);return L.map(x=>Object.assign({},x,{__det:D.filter(d=>d.kode_tingkat_peringatan===x.kode)}))},
  row:x=>({kode:x.kode,nama:x.nama,level:+x.level||0,period_month:+x.period_month||0,kode_pelanggaran:(x.__det[0]||{}).kode_pelanggaran||'',
   nama_pelanggaran:x.__det.map(d=>d.nama_pelanggaran).filter(Boolean).join(', '),potongan_tp:'',aktif:AK.toS(x.aktif),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  create:async r=>{const res=await api('POST','tingkat_peringatan',{kode:r.kode,nama:r.nama,level:+r.level||0,period_month:+r.period_month||0,aktif:AK.toN(r.aktif)});await ensureDetail(r.kode,r.kode_pelanggaran);return res},
  update:async r=>{const res=await api('PUT','tingkat_peringatan',{kode:r.kode,nama:r.nama,level:+r.level||0,period_month:+r.period_month||0,aktif:AK.toN(r.aktif)});await ensureDetail(r.kode,r.kode_pelanggaran);return res},
  del:'DELETE tingkat_peringatan',reload:['/tingkat_pelanggaran']});
 const tplBody=r=>({kode_grup_bisnis:r.business_group_code,kode_pelanggaran:r.violation_code,kode_tingkat_peringatan:r.warning_level_code,aktif:AK.toN(r.aktif)});
 apiMap('/tingkat_pelanggaran',{list:'tingkat_pelanggaran',key:'id',deps:['/pelanggaran','/tingkat_peringatan'],
  row:x=>({id:x.id,business_group_code:x.kode_grup_bisnis,business_group:x.nama_grup_bisnis||'',warning_level_code:x.kode_tingkat_peringatan,warning_level:x.nama_tingkat_peringatan||'',
   violation_code:x.kode_pelanggaran,violation:x.nama_pelanggaran||'',aktif:AK.toS(x.aktif),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  create:async r=>{await ensureDetail(r.warning_level_code,r.violation_code);return api('POST','tingkat_pelanggaran',tplBody(r))},
  update:async (r,v,old)=>{await ensureDetail(r.warning_level_code,r.violation_code);return api('PUT','tingkat_pelanggaran',Object.assign({id:old.__api.id},tplBody(r)))},
  del:'DELETE tingkat_pelanggaran',delBody:r=>({id:r.__api.id})});
 /* Disciplinary Setup = the three masters above; the sanction matrix cell writes rows of /tingkat_pelanggaran */
 apiMap('/discipline_setup',{list:async()=>[],deps:['/pelanggaran','/tingkat_peringatan','/tingkat_pelanggaran','/group_bisnis']});
 const _dmsave=ACT.dmsave;ACT.dmsave=function(id){const [v,g]=String(id).split('|'),sel=[...document.querySelectorAll('.dmck:checked')].map(x=>x.value);
  const M=(DB['/tingkat_pelanggaran']||[]).filter(m=>m.violation_code===v&&m.business_group_code===g);S.modal=null;render();
  (async()=>{for(const m of M){const want=sel.includes(m.warning_level_code);if(want===(m.aktif!=='Inactive'))continue;
    await api('PUT','tingkat_pelanggaran',{id:m.__api.id,kode_grup_bisnis:g,kode_pelanggaran:v,kode_tingkat_peringatan:m.warning_level_code,aktif:want?1:0})}
   for(const k of sel)if(!M.some(m=>m.warning_level_code===k)){await ensureDetail(k,v);await api('POST','tingkat_pelanggaran',{kode_grup_bisnis:g,kode_pelanggaran:v,kode_tingkat_peringatan:k,aktif:1})}})()
   .then(async()=>{await apiLoad('/tingkat_pelanggaran',true);render();toast('Sanction matrix updated.')}).catch(async e=>{await apiLoad('/tingkat_pelanggaran',true);render();toast(esc(e.message),'err')})};

 /* Termination reason (mst_terminasi). faktor / upmk / sev_ok have no column (see report); rehire_ok = rehiring */
 apiMap('/__terminasi',{list:'terminasi',key:'kode',create:'POST terminasi',update:'PUT terminasi',del:'DELETE terminasi',
  row:x=>({kode:x.kode,nama:x.nama,faktor:0,upmk:'No',sev_ok:'No',rehire_ok:AK.yn(x.rehiring),bpjs_na:'',alasan_terminasi_pph:x.alasan_terminasi_pph||'',
   aktif:AK.toS(x.aktif),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  body:(r,isNew,old)=>({kode:r.kode,nama:r.nama,rehiring:r.rehire_ok==='No'?0:1,alasan_terminasi_pph:(old&&old.__api&&old.__api.alasan_terminasi_pph)||'Berhenti Biasa',aktif:AK.toN(r.aktif)})});

 /* PCN types are the enum of trn_pcn.tipe_pcn: read only */
 apiMap('/pcn_type',{list:'personnel/pcn_type',key:'kode',row:x=>({kode:x.kode,nama:x.nama,deskripsi:'',req_changes:'',emp_types:'',aktif:'Active'}),
  create:notStored('PCN types are fixed by the database (trn_pcn.tipe_pcn); a new type needs a database change.'),
  update:notStored('PCN types are fixed by the database (trn_pcn.tipe_pcn) and cannot be edited here.'),
  del:notStored('PCN types are fixed by the database (trn_pcn.tipe_pcn) and cannot be deleted.')});

 /* Work location history: position history (trn_riwayat_posisi) -> department location. Maintained by New Employee / PCN */
 apiMap('/employee_location_history',{list:'personnel/location_history',key:'id',
  row:x=>({id:x.id,nik:x.nik,nama:x.nama||'',kode_lokasi_fisik:x.kode_lokasi_fisik||'',nama_lokasi:x.nama_lokasi||'',tanggal_mulai:AK.d(x.tanggal_mulai),sumber:'Position history',
   created_by:s0(x.created_by),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  create:notStored('Work location history is recorded by New Employee and PCN approval; it cannot be added here.'),
  update:notStored('Work location history is recorded by New Employee and PCN approval; change it with a PCN.'),
  del:notStored('Work location history is recorded by New Employee and PCN approval; it cannot be deleted here.')});

 /* ---------- Violation (trn_pelanggaran) ---------- */
 const vioBody=r=>({nik:r.nik,tanggal_peringatan:r.tanggal_peringatan,tanggal_mulai:r.tanggal_mulai,kode_pelanggaran:r.kode_pelanggaran,kode_tingkat_peringatan:r.kode_peringatan,catatan:nz(r.catatan)});
 apiMap('/trn_pelanggaran',{key:'id',deps:['/pelanggaran','/tingkat_peringatan','/tingkat_pelanggaran'],list:{path:'violation',pageSize:10},
  row:x=>stampRow(x,{id:x.id,nomor_pelanggaran:x.nomor_pelanggaran||'',nik:x.nik,nama:x.nama_lengkap||'',tanggal_peringatan:AK.d(x.tanggal_peringatan),tanggal_mulai:AK.d(x.tanggal_mulai),
   tanggal_akhir:AK.d(x.tanggal_akhir),periode_potongan:x.periode_potongan||'',catatan:x.catatan||'',kode_pelanggaran:x.kode_pelanggaran||'',nama_pelanggaran:x.nama_pelanggaran||'',
   kode_peringatan:x.kode_tingkat_peringatan||'',nama_peringatan:x.nama_tingkat_peringatan||'',status:trxStatus(x)}),
  create:async r=>withErr(api('POST','save_violation_form',vioBody(r))),
  update:async (r,v,old)=>api('PUT','update_violation',Object.assign({id:old.__api.id},vioBody(r))),
  del:async r=>api('DELETE','delete_violation',{id:[r.__api.id]})});
 P20['/trn_pelanggaran']={approve:I=>api('POST','approve_violation',{id:I}),cancel:(I,why)=>api('PATCH','cancel_violation',{id:I,canceled_reason:why||''}),
  reject:(I,why)=>api('POST','reject_violation',{id:I,reason:why||'Rejected'}),del:I=>api('DELETE','delete_violation',{id:I}),unpost:async I=>{for(const i of I)await api('POST','unposting_violation',{id:i})}};

 /* ---------- Termination (trn_terminasi) ---------- */
 const trmBody=r=>({nik:r.nik,tanggal_efektif:r.tanggal_efektif,proporsional_payroll:ok01(r.proporsional_payroll)?1:0,kode_terminasi:r.kode_terminasi,deskripsi:nz(r.deskripsi)});
 apiMap('/employee_termination',{key:'id',deps:['/__terminasi'],
  list:async()=>{const [a,b]=await Promise.all([apiAll('termination_open'),apiAll('termination_history')]);const seen=new Set();return a.concat(b).filter(x=>!seen.has(x.id)&&seen.add(x.id))},
  row:x=>stampRow(x,{id:x.id,nik:x.nik,nama_lengkap:x.nama_lengkap||'',tanggal_efektif:AK.d(x.tanggal_efektif),kode_terminasi:x.kode_terminasi||'',nama_terminasi:x.nama_terminasi||'',
   proporsional_payroll:AK.yn(x.proporsional_payroll),deskripsi:x.deskripsi||'',status:trxStatus(x),tanggal_pengajuan:AK.d(x.created_at),alasan_eksternal:x.kode_terminasi||'',
   tanggal_kerja_terakhir:AK.d(x.tanggal_efektif),hitung_pesangon:'No',bayar_pesangon:'',rehire:''}),
  create:async r=>withErr(api('POST','save_termination_form',trmBody(r))),
  update:async (r,v,old)=>api('PUT','update_termination',Object.assign({id:old.__api.id},trmBody(r))),
  del:async r=>api('DELETE','delete_termination',{id:[r.__api.id]}),reload:['/personal_data_center']});
 P20['/employee_termination']={approve:I=>api('POST','approve_termination',{id:I}),cancel:(I,why)=>api('PATCH','cancel_termination',{id:I,canceled_reason:why||''}),
  reject:(I,why)=>api('POST','reject_termination',{id:I,reason:why||'Rejected'}),del:I=>api('DELETE','delete_termination',{id:I}),unpost:async I=>{for(const i of I)await api('POST','unposting_termination',{id:i})},emp:1};
 /* Mass termination: one regular termination per selected employee */
 apiMap('/mass_termination',{list:async()=>[],deps:['/personal_data_center','/__terminasi','/department','/lokasi']});
 const _mtmok=ACT.mtmok;ACT.mtmok=function(){const M=pst('/mass_termination').m;if(!M||!M.sel.length||!M.reason||!M.ef)return _mtmok.apply(this,arguments);
  const sel=M.sel.slice();M.err='';M.busy=1;render();
  (async()=>{let n=0;const bad=[];for(const nik of sel){try{await api('POST','save_termination_form',{nik,tanggal_efektif:M.ef,proporsional_payroll:1,kode_terminasi:M.reason,deskripsi:nz(M.desc)});n++}catch(e){bad.push(nik+': '+e.message)}}
   await apiLoad('/employee_termination',true);if(!bad.length)pst('/mass_termination').m=null;else{M.busy=0;M.sel=M.sel.filter(k=>bad.some(b=>b.startsWith(k+':')));M.err=esc(bad.slice(0,3).join('; '))}
   pst('/employee_termination').ttab='Open';if(!bad.length)go('/employee_termination');else render();toast(n+' termination(s) created'+(bad.length?', '+bad.length+' failed.':'.'),bad.length?'err':undefined)})()};
 /* Terminated employees: inactive employees + their approved termination */
 apiMap('/terminated_employee',{list:async()=>[],deps:['/personal_data_center','/employee_termination']});

 /* ---------- PCN (trn_pcn) ---------- */
 let TRN_DEPT={};
 const pcnTypeCode=n=>{const t=(DB['/pcn_type']||[]).find(x=>x.__api&&(x.nama===n||x.kode===n));return t?t.kode:String(n||'').toUpperCase()};
 const pcnTypeName=k=>{const t=(DB['/pcn_type']||[]).find(x=>x.kode===k);return t?t.nama:(k?String(k).toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()):'')};
 apiMap('/employee_movement',{key:'id',deps:['/pcn_type','/personal_data_center'],
  list:async()=>{const [a,b,d]=await Promise.all([apiAll('pcn_open'),apiAll('pcn_history'),apiAll('trn_department')]);TRN_DEPT={};d.forEach(x=>TRN_DEPT[x.id]=x);
   const seen=new Set();return a.concat(b).filter(x=>!seen.has(x.id)&&seen.add(x.id))},
  row:x=>{const e=empBy(x.nik)||{},dp=TRN_DEPT[x.id_trn_department]||{},dif=(a,b)=>a&&a!==b?a:'';
   return stampRow(x,{id:x.id,no_pcn:x.no_pcn||'',nik:x.nik,nama:x.nama_lengkap||'',tipe_pcn:pcnTypeName(x.tipe_pcn),tanggal_efektif:AK.d(x.tanggal_efektif),tanggal_awal_lokasi_fisik:AK.d(x.tanggal_lokasi_fisik),
    after:x.kode_posisi||'',after_company:dif(x.kode_perusahaan,e.kode_perusahaan),after_department:dif(dp.kode_department,e.kode_department),after_location:dif(dp.kode_lokasi,e.kode_lokasi_fisik),
    after_level:dif(x.tingkat_jabatan,e.kode_tingkat_jabatan),after_type:dif(x.tipe_karyawan,e.kode_tipe_karyawan),deskripsi:x.deskripsi||'',status:trxStatus(x)})},
  create:async r=>withErr(pcnFull(r).then(b=>api('POST','save_pcn_form',b))),
  update:async (r,v,old)=>withErr(pcnFull(r,old).then(b=>api('PUT','update_pcn',Object.assign({id:old.__api.id},b)))),
  del:async r=>api('DELETE','delete_pcn',{id:r.__api.id}),reload:['/personal_data_center']});
 /* the backend needs the full proposed placement: what the form leaves empty stays as the employee has it now */
 function pcnBody(r,old){const e=empBy(r.nik)||{},a=(old&&old.__api)||{},dp=TRN_DEPT[a.id_trn_department]||{};
  const pick=(v,api_,cur)=>v||api_||cur||'';
  const tk=pick(r.after_type,a.tipe_karyawan,e.kode_tipe_karyawan),m=typeMonths(tk),ef=r.tanggal_efektif;
  const o={nik:r.nik,tanggal_efektif:ef,tipe_pcn:pcnTypeCode(r.tipe_pcn),deskripsi:nz(r.deskripsi),
   kode_perusahaan:pick(r.after_company,a.kode_perusahaan,e.kode_perusahaan),kode_lokasi_payroll:a.kode_lokasi_payroll||e.kode_lokasi_payroll||'',
   kode_department:pick(r.after_department,dp.kode_department,e.kode_department),kode_lokasi_fisik:pick(r.after_location,dp.kode_lokasi,e.kode_lokasi_fisik),
   kode_posisi:pick(r.after,a.kode_posisi,e.kode_posisi),tanggal_awal_fisik:r.tanggal_awal_lokasi_fisik||ef,
   kode_tingkat_jabatan:pick(r.after_level,a.tingkat_jabatan,e.kode_tingkat_jabatan),kode_tipe_karyawan:tk,acting:'no'};
  if(m>0&&ef){o.kontrak_awal=ef;o.kontrak_akhir=contractEndOf(ef,m)}
  return o}
 /* the PCN form has no salary part: the employee's current salary components are sent unchanged (the backend requires the salary sheet) */
 async function pcnFull(r,old){const b=pcnBody(r,old);let rows=[];
  try{const d=(await api('GET','current_salary_by_nik',{nik:r.nik,date:b.tanggal_efektif})).data||{};
   rows=(d.komponen_gaji||[]).filter(k=>['Individual','Editable','Tunjangan Prestasi'].includes(k.type)&&+k.upah>0)
    .map(k=>({kode_template_gaji:d.kode_template_gaji,kode_komponen_gaji:k.kode_komponen_gaji,prorate:k.prorate===0?'no':'yes',deskripsi:k.deskripsi||null,upah:String(+k.upah)}))}catch(e){}
  b.salary=rows;return b}
 P20['/employee_movement']={approve:I=>api('POST','approve_pcn',{id:I}),cancel:(I,why)=>api('POST','cancel_pcn',{id:I,canceled_reason:why||''}),
  del:async I=>{for(const i of I)await api('DELETE','delete_pcn',{id:i})},unpost:async I=>{for(const i of I)await api('POST','unposting_pcn',{id:i})},emp:1};
 /* PCN mass change: one PCN per selected employee */
 const _pcnmassok=ACT.pcnmassok;ACT.pcnmassok=function(){const P=pst('/employee_movement'),M=P.mass;
  if(!M||!M.sel.length||!M.tipe||!M.ef||!['after_department','after_level','after_type','after_location'].some(k=>M[k]))return _pcnmassok.apply(this,arguments);
  const sel=M.sel.slice();(async()=>{let n=0;const bad=[];for(const nik of sel){const r={nik,tipe_pcn:M.tipe,tanggal_efektif:M.ef,tanggal_awal_lokasi_fisik:M.ef,after:'',after_department:M.after_department||'',
    after_level:M.after_level||'',after_type:M.after_type||'',after_location:M.after_location||'',deskripsi:M.desc||''};try{await api('POST','save_pcn_form',await pcnFull(r));n++}catch(e){bad.push(nik+': '+errText(e))}}
   await apiLoad('/employee_movement',true);if(bad.length){M.err=esc(bad.slice(0,3).join('; '));M.sel=sel.filter(k=>bad.some(b=>b.startsWith(k+':')))}else{P.mass=null;P.ttab='Open'}
   render();toast(n+' PCN created'+(bad.length?', '+bad.length+' failed.':'.'),bad.length?'err':undefined)})()};

 /* ---------- New Employee (trn_new_employee + sections) ---------- */
 const NE_DRAFT_KEY='hris-api-ne-drafts';
 const neDrafts={get(){try{return JSON.parse(localStorage.getItem(NE_DRAFT_KEY)||'[]')}catch(e){return []}},set(L){try{localStorage.setItem(NE_DRAFT_KEY,JSON.stringify(L))}catch(e){}}};
 const SEX={L:'Male',P:'Female'},SEXAPI={Male:'L',Female:'P'};
 const neStatus=s=>s==='approved'?'Posted':s==='canceled'?'Canceled':'Open';
 apiMap('/new_employee',{key:'id',deps:['/tipe_karyawan','/personal_data_center','/status_pernikahan','/kota'],list:'new_employee',
  row:x=>({id:x.id,tipe_rekrut:x.tipe_rekrut==='rehire'?'Rehire':'New Hire',nik_manual:x.nik_manual||'',nik_rehire:x.nik_rehire||'',nama:x.nama||'',tanggal_bergabung:AK.d(x.tanggal_bergabung),
   jekel:SEX[x.jekel]||x.jekel||'',kode_status_pernikahan:x.kode_status_pernikahan||'',tanggal_lahir:AK.d(x.tanggal_lahir),kode_kota:x.kode_kota||'',kode_agama:x.kode_agama||'',kode_negara:x.kode_negara||'',
   kode_etnis:x.kode_etnis||'',kode_perusahaan:x.kode_perusahaan||'',kode_lokasi_payroll:x.kode_lokasi_payroll||'',kode_lokasi_fisik:x.kode_lokasi_fisik||'',kode_department:x.kode_department||'',
   kode_posisi:x.kode_posisi||'',kode_tingkat_jabatan:x.kode_tingkat_jabatan||'',kode_tipe_karyawan:x.kode_tipe_karyawan||'',tanggal_awal:AK.d(x.tanggal_awal),tanggal_akhir:AK.d(x.tanggal_akhir),
   kontrak_awal:x.tanggal_akhir?AK.d(x.tanggal_awal):'',is_fresh_graduate:AK.yn(x.is_fresh_graduate),approved_at:AK.dt(x.approved_at),approved_by:s0(x.approved_by),posted_at:AK.dt(x.approved_at),posted_by:s0(x.approved_by),
   canceled_reason:x.canceled_reason||'',created_by:s0(x.created_by),updated_by:s0(x.updated_by),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),status:neStatus(x.status),
   approve_block_reason:x.approve_block_reason||''}),
  after:rows=>rows.concat(neDrafts.get().map(d=>Object.assign({},d,{status:'Draft'}))),
  create:async(r,vals)=>neSubmit(r,null),
  update:async(r,vals,old)=>{if(!old||!old.__api)return neSubmit(r,null,old);return neSubmit(r,old.__api.id)},
  del:async r=>{if(!r.__api){neDrafts.set(neDrafts.get().filter(d=>String(d.id)!==String(r.id)));return {message:'Draft deleted'}}return api('DELETE','new_employee',{id:[r.__api.id]})},
  reload:['/personal_data_center']});
 P20['/new_employee']={approve:I=>api('PATCH','approve_employee',{id:I}),cancel:(I,why)=>api('PATCH','cancel_employee',{id:I,canceled_reason:why||''}),
  del:I=>api('DELETE','new_employee',{id:I}),unpost:async I=>{for(const i of I)await api('POST','unposting_employee',{id:i})},emp:1};

 /* screen values -> body of new_employee_form (same shape as the first web: employee_profile + one list per section) */
 const EDU2API={SD:'PRIMARY SCHOOL',SMP:'JUNIOR HIGH SCHOOL','SMA/SMK':'SENIOR HIGH SCHOOL',SMA:'SENIOR HIGH SCHOOL',D1:'DIPLOMA',D2:'DIPLOMA',D3:'DIPLOMA',D4:'BACHELOR',S1:'BACHELOR',S2:'MASTER',S3:'DOCTORAL'};
 const EDU2SCR={SD:'SD',SMP:'SMP','SMA/SMK':'SMA/SMK',D3:'D3','S1/D4':'S1',S2:'S2',S3:'S3',BACHELOR:'S1',MASTER:'S2',DOCTORAL:'S3',DIPLOMA:'D3','SENIOR HIGH SCHOOL':'SMA/SMK','JUNIOR HIGH SCHOOL':'SMP','PRIMARY SCHOOL':'SD'};
 const CARD2API={KTP:'KTP',Passport:'Paspor',KK:'KK','Family Card (KK)':'KK',SIM:'SIM'};
 const jrowsP=v=>{try{const a=JSON.parse(v||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};
 const kodeByName=(rt,v)=>{if(!v)return null;const R=DB[rt]||[];const x=R.find(o=>o.kode===v)||R.find(o=>String(o.nama).toLowerCase()===String(v).toLowerCase());return x?x.kode:v};
 const nameByKode=(rt,k,n)=>n||((DB[rt]||[]).find(o=>o.kode===k)||{}).nama||k||'';
 /* the family table needs a marital status: a child is single, the others married (codes from /status_pernikahan by name) */
 function famStatus(rel,own){const L=DB['/status_pernikahan']||[],single=L.find(x=>/belum|tidak|single|not/i.test(x.nama||'')),married=L.find(x=>/nikah|kawin|married/i.test(x.nama||'')&&!/belum|tidak|not|cerai/i.test(x.nama||''));
  return rel==='Child'?(single&&single.kode)||own||null:(married&&married.kode)||own||null}
 function neBody(r){const m=typeMonths(r.kode_tipe_karyawan),fam=jrowsP(r.family),edu=jrowsP(r.education),exp=jrowsP(r.experience).filter(x=>x.pers||x.jab);
  let A={};try{A=JSON.parse(r.allow||'{}')}catch(e){}
  const pv=refFind('/provinsi',r.poh),kota=(DB['/kota']||[]).find(k=>k.kode===r.poh)||(pv?{kode_provinsi:pv.kode,nama:pv.nama}:{});
  const b={is_fresh_graduate:r.is_fresh_graduate==='Yes'||!exp.length?1:0,
   employee_profile:{tipe_rekrut:r.tipe_rekrut==='Rehire'?'rehire':'new_hire',nik_manual:nz(String(r.nik_manual||'').trim()),nik_rehire:r.tipe_rekrut==='Rehire'?nz(r.nik_rehire):null,nama:nz(r.nama),
    tanggal_bergabung:nz(r.tanggal_bergabung),jekel:SEXAPI[r.jekel]||nz(r.jekel),kode_status_pernikahan:nz(r.kode_status_pernikahan),tanggal_lahir:nz(r.tanggal_lahir),kode_kota:nz(r.kode_kota),
    kode_agama:nz(r.kode_agama),kode_negara:nz(r.kode_negara),kode_etnis:nz(r.kode_etnis),kode_perusahaan:nz(r.kode_perusahaan),kode_lokasi_payroll:nz(r.kode_lokasi_payroll),
    kode_lokasi_fisik:nz(r.kode_lokasi_fisik),kode_department:nz(r.kode_department),kode_posisi:nz(r.kode_posisi),kode_tingkat_jabatan:nz(r.kode_tingkat_jabatan),
    kode_tipe_karyawan:nz(r.kode_tipe_karyawan),tanggal_awal:nz(r.tanggal_awal||r.tanggal_bergabung),tanggal_akhir:m?nz(r.tanggal_akhir):null},
   contact_information:[['telepon','pribadi',r.self_phone_number],['telepon','kerja',r.work_phone_number],['email','pribadi',r.personal_email],['email','kerja',r.work_email]]
    .filter(c=>c[2]).map(c=>({tipe_kontak:c[0],tipe:c[1],kontak:String(c[2]).trim(),primary:'yes'})),
   address:[{alamat_ktp:nz(r.ktp_address),alamat_domisili:r.same_addr==='Yes'?nz(r.ktp_address):nz(r.domicile_address),domisili:r.same_addr==='Yes'?'yes':'no'}],
   family:fam.filter(f=>f.nama).map(f=>({relasi:f.rel==='Spouse'?(f.jk==='Female'?'istri':'suami'):f.rel==='Child'?'anak':f.rel==='Father'?'ayah':f.rel==='Mother'?'ibu':String(f.rel||'').toLowerCase(),
    nama:String(f.nama).toUpperCase(),tanggal_lahir:nz(f.tgl),tanggal_nikah:null,kode_status_pernikahan:famStatus(f.rel,r.kode_status_pernikahan),masih_hidup:'yes',jekel:SEXAPI[f.jk]||null,nik_karyawan:null})),
   identity_card:r.no_ktp?[{tipe_kartu:CARD2API[r.id_type||'KTP']||r.id_type,nomor_kartu:String(r.no_ktp).trim(),tanggal_kadaluarsa:r.ktp_valid||'2999-12-31',file:null}]:[],
   emergency_contact:r.emg_name?[{nama_kontak:r.emg_name,relasi_kontak:r.emg_rel||'Other',nomor_kontak:nz(r.emg_phone)}]:[],
   formal_education:edu.filter(x=>x.jenjang||x.inst).map(x=>({edukasi_terakhir:x.terakhir?'yes':'no',kode_institusi:kodeByName('/institusi_pendidikan',x.inst),kode_jurusan_pendidikan:kodeByName('/jurusan_pendidikan',x.jurusan),
    tingkat_edukasi:EDU2API[x.jenjang]||x.jenjang||null,nama_fakultas:null,gpa_score:nz(x.ipk),tahun_mulai:nz(x.mulai),tahun_akhir:nz(x.lulus)})),
   job_experience:exp.map(x=>({nama_jabatan:nz(x.jab),nama_perusahaan:nz(x.pers),tanggal_awal:nz(x.mulai),tanggal_akhir:nz(x.akhir)})),
   poh:kota.kode_provinsi&&kota.kode_provinsi!=='(none)'?[{kode_provinsi:kota.kode_provinsi,tanggal_efektif:nz(r.tanggal_awal||r.tanggal_bergabung),deskripsi:'POH '+(kota.nama||'')}]:[],
   bank_account:[r.kode_bank?{kode_bank:r.kode_bank,nomor_akun:nz(r.no_rekening),atas_nama:nz(r.nama_rekening)||nz(String(r.nama||'').toUpperCase()),tipe_akun:'TAB',nomor_akun_bank:null}:{kode_bank:null,nomor_akun:null,atas_nama:null,tipe_akun:'CASH',nomor_akun_bank:null}],
   pph_status:[{kode_kpp:null,id_pph_template:null,kode_ptkp:nz(r.ptkp),tanggal_awal:null,ktp_as_npwp:r.npwp?'no':'yes',nomor_npwp:nz(r.npwp),alamat_npwp:null,link_to_payroll:'yes'}],
   salary:Object.keys(A).filter(k=>A[k]!==''&&A[k]!=null).map(k=>({nomor_surat:null,kode_template_gaji:nz(r.salary_tpl),kode_komponen_gaji:k,prorate:'yes',deskripsi:null,upah:String(+A[k]||0)})),
   bpjs_tk:[{kode_npp:null,nomor_member:null,kode_bpjs:nz(r.bpjs_tk_tpl),tanggal_membership:null}],
   bpjs_kes:r.bpjs_kes==='No'?[]:[{kode_npp:null,nomor_member:null,kode_bpjs:null,tanggal_membership:null,additional_employee:'no',additional_family:[]}],
   last_spt:[]};
  if(!b.salary.length&&r.salary_tpl)b.salary=[{nomor_surat:null,kode_template_gaji:r.salary_tpl,kode_komponen_gaji:null,prorate:'yes',deskripsi:null,upah:null}];
  return b}
 /* server errors are keyed by section.row.field: show them by name so the user sees which part to fix */
 function errText(e){const b=e.body||{},E=b.errors||b.error;if(!E)return e.message;const out=[];const walk=(v,p)=>{if(v==null)return;if(typeof v==='string')out.push((p?p+': ':'')+v);else if(Array.isArray(v))v.forEach((x,i)=>walk(x,p));else Object.keys(v).forEach(k=>walk(v[k],p?p+' '+k:k))};walk(E,'');
  return (b.message||e.message)+(out.length?' — '+out.slice(0,6).join('; ')+(out.length>6?' …':''):'')}
 async function neSubmit(r,id,draft){const body=neBody(r);
  /* company bank account (paying account): the one at the employee's bank, otherwise the company's only account (as the first web) */
  const bk=body.bank_account[0];if(bk&&!bk.nomor_akun_bank&&r.kode_perusahaan){try{const L=apiRows(await api('GET','bank_perusahaan',{kode_perusahaan:r.kode_perusahaan,limit:1000})).filter(x=>x.kode_perusahaan===r.kode_perusahaan);
   const a=L.find(x=>x.kode_bank===bk.kode_bank)||(L.length===1?L[0]:null);if(a)bk.nomor_akun_bank=a.nomor_akun}catch(e){}}
  try{for(const st of [1,2,3])await api('POST','new_employee_form_validation_stage_'+st,body);
   const res=id?await api('PUT','new_employee_form',Object.assign({id},body)):await api('POST','new_employee_form',body);
   if(draft)neDrafts.set(neDrafts.get().filter(d=>String(d.id)!==String(draft.id)));return res}
  catch(e){throw new Error(errText(e))}}
 /* drafts stay in this browser until submitted (no draft column on trn_new_employee, see report) */
 const _drPut=drPut;drPut=function(D,v){if(D.r!=='/new_employee')return _drPut.apply(this,arguments);const c=CFG[D.r],L=neDrafts.get(),cur=D.id?rowOf(D.r,D.id):null;
  if(cur&&cur.__api){const r=Object.assign({},cur);applyVals(c,r,v);toast('A submitted entry cannot go back to draft; use Save instead.','err');return}
  const r={};applyVals(c,r,v);r.id=cur?cur.id:'D'+Date.now();r.status='Draft';r.updated_at=nowS();r.created_at=(cur&&cur.created_at)||nowS();r.created_by=(cur&&cur.created_by)||meName();
  const i=L.findIndex(d=>String(d.id)===String(r.id));if(i>=0)L[i]=r;else L.unshift(r);neDrafts.set(L);
  DB['/new_employee']=(DB['/new_employee']||[]).filter(x=>String(x.id)!==String(r.id)).concat([r])};
 /* open an existing entry for edit: read every section first */
 const _openDrawer20=openDrawer;openDrawer=function(r,id,extra){const row=r==='/new_employee'&&id?rowOf(r,id):null;
  if(!row||!row.__api||row.__full)return _openDrawer20.apply(this,arguments);const args=arguments;
  api('GET','new_employee/'+row.__api.id).then(j=>{neFill(row,j.data||{});row.__full=1;_openDrawer20.apply(this,args)}).catch(e=>toast(esc(e.message),'err'))};
 function neFill(r,d){const ci=(t,u)=>((d.contact_information||[]).find(c=>c.tipe_kontak===t&&c.tipe===u)||{}).kontak||'';
  const ad=(d.address||[])[0]||{},id=(d.identity_card||[])[0]||{},em=(d.emergency_contact||[])[0]||{},bk=(d.bank_account||[])[0]||{},pp=(d.pph_status||[])[0]||{},bt=(d.bpjs_tk||[])[0]||{},ph=(d.poh||[])[0]||{};
  const A={};(d.salary||[]).forEach(s=>{if(s.kode_komponen_gaji)A[s.kode_komponen_gaji]=+s.upah||0});
  const kota=ph.kode_provinsi?(ltaBasis()!=='City'&&refFind('/provinsi',ph.kode_provinsi))||(DB['/kota']||[]).find(k=>k.kode_provinsi===ph.kode_provinsi):null;
  Object.assign(r,{self_phone_number:ci('telepon','pribadi'),work_phone_number:ci('telepon','kerja'),personal_email:ci('email','pribadi'),work_email:ci('email','kerja'),
   ktp_address:ad.alamat_ktp||'',domicile_address:ad.alamat_domisili||'',same_addr:ad.domisili==='yes'?'Yes':'No',
   id_type:id.tipe_kartu==='Paspor'?'Passport':(id.tipe_kartu||'KTP'),no_ktp:id.nomor_kartu||'',ktp_valid:id.tanggal_kadaluarsa&&id.tanggal_kadaluarsa<'2999'?AK.d(id.tanggal_kadaluarsa):'',
   emg_name:em.nama_kontak||'',emg_rel:em.relasi_kontak||'',emg_phone:em.nomor_kontak||'',
   family:JSON.stringify((d.family||[]).map(f=>({rel:{istri:'Spouse',suami:'Spouse',anak:'Child',ayah:'Father',ibu:'Mother'}[f.relasi]||'Child',nama:f.nama||'',jk:SEX[f.jekel]||'Male',tgl:AK.d(f.tanggal_lahir),tanggungan:'Yes'}))),
   education:JSON.stringify((d.formal_education||[]).map(x=>({jenjang:EDU2SCR[x.tingkat_edukasi]||x.tingkat_edukasi||'',inst:nameByKode('/institusi_pendidikan',x.kode_institusi,x.nama_institusi),
    jurusan:nameByKode('/jurusan_pendidikan',x.kode_jurusan_pendidikan,x.nama_jurusan_pendidikan),mulai:x.tahun_mulai||'',lulus:x.tahun_akhir||'',ipk:x.gpa_score||'',terakhir:x.edukasi_terakhir==='yes'}))),
   experience:JSON.stringify((d.job_experience||[]).map(x=>({pers:x.nama_perusahaan||'',jab:x.nama_jabatan||'',mulai:AK.d(x.tanggal_awal),akhir:AK.d(x.tanggal_akhir),alasan:''}))),
   poh:kota?kota.kode:'',kode_bank:bk.kode_bank||'',no_rekening:bk.nomor_akun||'',nama_rekening:bk.atas_nama||'',ptkp:pp.kode_ptkp||'',npwp:pp.nomor_npwp||'',
   salary_tpl:((d.salary||[])[0]||{}).kode_template_gaji||'',allow:JSON.stringify(A),bpjs_kes:(d.bpjs_kes||[]).length?'Yes':'No',bpjs_tk_tpl:bt.kode_bpjs||''})}
 /* NIK check while typing (backend: employees incl. resigned + other pending entries) */
 let nikT=null;
 if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('input',e=>{if(!e.target||e.target.id!=='f_nik_manual'||!S.drawer||S.drawer.r!=='/new_employee')return;
  const el=e.target,v=String(el.value||'').trim(),D=S.drawer,cur=D.id?rowOf(D.r,D.id):null;clearTimeout(nikT);if(!v)return;
  nikT=setTimeout(()=>api('GET','new_employee_nik_check',{nik:v,except_id:cur&&cur.__api?cur.__api.id:undefined}).then(j=>{if(String(el.value||'').trim()!==v)return;const d=j.data||{},lab=el.closest&&el.closest('.lbl');if(!lab)return;
   let s=lab.querySelector('.nikchk');if(!s){s=document.createElement('span');s.className='nikchk small';lab.appendChild(s)}
   const m=d.available?'':d.employee?'NIK '+v+' is already used by '+d.employee.nama+' ('+d.employee.status+')':d.draft?'NIK '+v+' is already reserved by new employee '+d.draft.nama+' ('+(d.draft.status==='open'?'In Progress':d.draft.status)+')':'NIK '+v+' is not available';
   s.textContent=m||'✓ NIK '+v+' is available';s.className='nikchk small '+(m?'err':'ok');el.setAttribute('aria-invalid',m?'true':'false')}).catch(()=>{}),350)});

 /* ---------- workflow buttons of the transaction screens ---------- */
 const _trxDo20=trxDo;trxDo=function(route,idsIn,act,reason){const T=P20[route];if(!T||!APIMAP[route])return _trxDo20.apply(this,arguments);
  const rows=idsIn.map(id=>rowOf(route,id)).filter(Boolean),P=pst(route);
  const pick=st=>rows.filter(r=>r.__api&&st.includes(r.status));
  let run,n=0;const drafts=rows.filter(r=>!r.__api);
  if(act==='Approve'||act==='Post'){const R=pick(['Open','Approved']);n=R.length;run=R.length&&(()=>T.approve(ids(R)))}
  else if(act==='Cancel'){const R=pick(['Open']);n=R.length;run=R.length&&(()=>T.cancel(ids(R),reason))}
  else if(act==='Reject'&&T.reject){const R=pick(['Open']);n=R.length;run=R.length&&(()=>T.reject(ids(R),reason))}
  else if(act==='Delete'){const R=pick(['Open','Canceled','Rejected']);n=R.length+drafts.length;
   run=()=>{if(drafts.length)neDrafts.set(neDrafts.get().filter(d=>!drafts.some(x=>String(x.id)===String(d.id))));return R.length?T.del(ids(R)):Promise.resolve({message:drafts.length+' draft(s) deleted.'})}}
  else if((act==='Unapprove'||act==='Unposting')&&T.unpost){const R=pick(['Posted']);n=R.length;run=R.length&&(()=>T.unpost(ids(R)))}
  P.sel=new Set();S.modal=null;
  if(!run||!n){render();toast('Nothing to '+String(act).toLowerCase()+' — check the status of the selected records.');return}
  render();Promise.resolve(run()).then(res=>{if(res&&typeof res==='object'&&res.success===undefined&&!res.message)throw new Error('The server returned an empty answer (it may have failed half-way). Check the record after reloading.');return res}).then(async res=>{await apiLoad(route,true);if(T.emp)await reloadEmp();render();toast((res&&res.message)||(n+' record(s) '+String(act).toLowerCase()+'d.'))})
   .catch(async e=>{await apiLoad(route,true);render();toast(esc(errText(e)),'err')})};

 /* ---------- Personal Data Center: contract fields, real sub-records, contact edit ---------- */
 const PDC=APIMAP['/personal_data_center'];
 if(PDC){const a0=PDC.after;PDC.after=rows=>{rows=(a0?a0(rows):rows)||rows;rows.forEach(e=>{const x=e.__api||{},end=AK.d(x.tanggal_akhir_kontrak);
   e.kontrak_awal=AK.d(x.tanggal_awal_tipe_karyawan)||e.tanggal_bergabung;e.kontrak_akhir=end&&end<'2999'?end:'';e.npwp=x.nomor_npwp||'';e.cost_center=(e.kode_department||'')+'-'+(e.kode_lokasi_fisik||'');e.homebase=e.lokasi_fisik;
   e.kewarganegaraan=x.nama_negara||x.kewarganegaraan||'';e.tempat_lahir=x.nama_kota||x.nama_tempat_lahir||''});return rows};
  /* Edit Contact & Address -> update_contact_information (+ emergency contact). Blood type, height, weight and home phone have no column. */
  const _pdccon=PMOK.pdccon;PMOK.pdccon=(o,M)=>{const e=empBy(M.ctx.nik);if(!e)return _pdccon(o,M);const X=PX[e.nik]||{},em=(X.__em||[])[0];
   (async()=>{await api('PUT','update_contact_information',{nik:e.nik,no_telp_01:o.no_telp_1||'',no_telp_02:o.no_telp_2||'',email_kantor:o.email_kantor||'',email_pribadi:o.email_pribadi||'',alamat_domisili:o.alamat_domisili||'',alamat_ktp:o.alamat_ktp||''});
    if(o.emg_name&&o.emg_phone){const b={nama:o.emg_name,relasi:o.emg_rel||'Other',nomor:o.emg_phone};if(em)await api('PUT','update_emergency_contact',Object.assign({id:em.id},b));else await api('POST','add_emergency_contact',Object.assign({nik:e.nik},b))}})()
    .then(async()=>{S.modal=null;delete PX[e.nik];await reloadEmp();render();toast('Contact & address updated.')}).catch(err=>{M.err={};M.gerr=err.message;S.modal=M;render();toast(esc(err.message),'err')})}}
 /* sub-records of one employee (family, identity, education, job experience, job history) read from user_profile_by_nik */
 const PX={};
 const emptyX=()=>{const X={};['family','education','training','language','exorg','jobexp','idcard','skill','jobh','salary','benefit','med','leave','career','oattr','ostat','docs','phist','__em'].forEach(k=>X[k]=[]);return X};
 const REL={Istri:'Spouse',Suami:'Spouse',Anak:'Child',Ayah:'Father',Ibu:'Mother'};
 async function pdcFetch(nik,X){try{const [p,w]=await Promise.all([api('GET','user_profile_by_nik/'+nik),api('GET','user_employee_data/'+nik).catch(()=>({data:{}}))]);const d=p.data||{},e=empBy(nik);
   X.family=(d.family||[]).map(f=>({id:f.id,rel:REL[f.relasi_asli]||f.relasi_asli||'',nama:f.nama||'',jk:f.jenis_kelamin||SEX[f.jekel]||'',tmp:'',tgl:AK.d(f.tanggal_lahir),hidup:f.masih_hidup==='no'?'No':'Yes',kawin:f.status_pernikahan||'',kerja:'',pend:'',siswa:'No',tanggungan:''}));
   X.idcard=(d.identity_information||[]).map(c=>({id:c.id,tipe:c.tipe_kartu==='Paspor'?'Passport':c.tipe_kartu==='Kartu Keluarga'?'Family Card (KK)':c.tipe_kartu,no:c.nomor_kartu||'',penerbit:'',exp:AK.d(c.tanggal_kadaluarsa)}));
   X.education=(d.education_information||[]).map(x=>({id:x.id,tipe:'Formal',jenjang:EDU2SCR[x.tingkat_edukasi]||x.tingkat_edukasi||'',jurusan:x.nama_jurusan||'',inst:x.nama_institusi||'',kota:'',lulus:x.tahun_akhir&&x.tahun_akhir!=='0000'?x.tahun_akhir:'',ipk:x.gpa_score||'',hasil:x.nilai==='LULUS'?'Graduated':'Not Graduated',terakhir:x.edukasi_terakhir?'Yes':'No'}));
   X.jobexp=(d.job_experience||[]).map(x=>({id:x.id,pers:x.nama_perusahaan||'',jab:x.nama_jabatan||'',mulai:AK.d(x.tanggal_awal),akhir:AK.d(x.tanggal_akhir),gaji_awal:'',gaji_akhir:'',alasan:'',kota:''}));
   X.__em=d.emergency_contact||[];
   X.jobh=(((w.data||{}).job_history)||[]).map(h=>({pcn:'',tgl:AK.d(h.tanggal_awal),efektif:AK.d(h.tanggal_awal),tipe:'',jab:h.nama_posisi||'',lvl:h.nama_tingkat_jabatan||'',org:h.nama_department||'',lok:h.nama_lokasi_fisik||'',etype:h.employee_type||''}));
   if(e){const em=X.__em[0]||{};e.emg_name=em.nama||'';e.emg_rel=em.relasi||'';e.emg_phone=em.nomor||'';const pd=d.personal_data||{};if(pd.birth_place)e.tempat_lahir=pd.birth_place;if(pd.citizenship)e.kewarganegaraan=pd.citizenship}
   X.__ok=1}catch(err){X.__err=err.message}
  if(['/personal_data_center','/search_employee'].includes(S.v))render()}
 /* real employees get their real sub-records (empty until read); the read starts when their profile is shown */
 const _pmX=pmX;pmX=function(nik){const e=nik&&empBy(nik);if(!e||!e.__api)return _pmX(nik);DB.__x=DB.__x||{};if(!PX[nik])PX[nik]=emptyX();return DB.__x[nik]=PX[nik]};
 const _pdcProfile=pdcProfile;pdcProfile=function(route,nik){const e=nik&&empBy(nik);if(e&&e.__api&&apiTok.get()){const X=pmX(nik);if(!X.__ok&&!X.__busy&&!X.__err){X.__busy=1;pdcFetch(nik,X).then(()=>{X.__busy=0})}}return _pdcProfile.apply(this,arguments)};
 /* family / identity card / job experience added or edited in the Data Center go to the server */
 const _pdcrec=PMOK.pdcrec;PMOK.pdcrec=(o,M)=>{const c=M.ctx||{},nik=pmProfNik(c.r),X=PX[nik],sid=c.sid,cur=c.idx!=null&&X?secRows(secById(sid),nik)[c.idx]:null;
  const call=sid==='family'?(()=>{const b={nama:o.nama,relasi:{Spouse:o.jk==='Male'?'Suami':'Istri',Child:'Anak',Father:'Ayah',Mother:'Ibu'}[o.rel]||o.rel,tanggal_lahir:nz(o.tgl),tanggal_nikah:null,kode_status_pernikahan:null,masih_hidup:o.hidup==='No'?'no':'yes',jekel:SEXAPI[o.jk]||null};
    return cur&&cur.id?api('PUT','update_family',Object.assign({id:cur.id},b)):api('POST','add_family',Object.assign({nik},b))})
   :sid==='idcard'?(()=>{const b={tipe_kartu:{Passport:'Paspor','Family Card (KK)':'Kartu Keluarga'}[o.tipe]||o.tipe,nomor_kartu:o.no,tanggal_kadaluarsa:o.exp||'2999-12-31'};
    return cur&&cur.id?api('PUT','update_identity_information',Object.assign({id:cur.id},b)):api('POST','add_identity_information',Object.assign({nik},b))})
   :sid==='jobexp'?(()=>{const b={nama_perusahaan:o.pers,nama_jabatan:o.jab,tanggal_awal:nz(o.mulai),tanggal_akhir:nz(o.akhir)};
    return cur&&cur.id?api('PUT','update_job_experience',Object.assign({id:cur.id},b)):api('POST','add_job_experience',Object.assign({nik},b))}):null;
  if(!call||!X)return _pdcrec(o,M);
  call().then(()=>{S.modal=null;delete PX[nik];render();toast(secById(sid).l+' saved.')}).catch(err=>{M.gerr=err.message;S.modal=M;render();toast(esc(err.message),'err')})};

 /* Personal Data Change: requests are kept in this browser (no request table); posting one writes the employee through update_personal_data */
 const _pdrpost=ACT.pdrpost;ACT.pdrpost=function(id){const r=(DB['/personal_data_change']||[]).find(x=>String(x.id)===String(id)),e=r&&empBy(r.nik);if(!e||!e.__api)return _pdrpost.apply(this,arguments);
  const v={nama:e.nama,tanggal_lahir:e.tanggal_lahir,tempat_lahir:e.tempat_lahir,kode_status_pernikahan:e.kode_status_pernikahan,jenis_kelamin:e.jenis_kelamin,kewarganegaraan:e.kewarganegaraan,kode_agama:e.kode_agama};
  (r.changes||[]).forEach(c=>{if(c.k in v)v[c.k]=c.code!=null?c.code:c.to});const args=arguments,self=this;
  api('PUT','update_personal_data',{nik:e.nik,first_name:v.nama,last_name:'',tanggal_lahir:v.tanggal_lahir,kode_kota:kodeByName('/kota',v.tempat_lahir)||'',kode_status_pernikahan:v.kode_status_pernikahan,
   jenis_kelamin:SEXAPI[v.jenis_kelamin]||v.jenis_kelamin,kode_negara:kodeByName('/negara',v.kewarganegaraan)||'',kode_agama:v.kode_agama})
   .then(async()=>{_pdrpost.apply(self,args);delete PX[e.nik];await reloadEmp();render()}).catch(err=>toast(esc(err.message),'err'))};

 /* ---------- screens that read the connected data ---------- */
 apiMap('/search_employee',{list:async()=>[],deps:['/personal_data_center']});
 apiMap('/temporary_employee',{list:async()=>[],deps:['/personal_data_center','/tipe_karyawan','/__terminasi']});
 /* End contract -> a real termination request (reason "end of contract"); evaluation / extension / permanent have no table or endpoint here */
 PMOK.tmpend=(o,M)=>{const e=empBy(M.ctx.nik),R=(DB['/__terminasi']||[]).find(x=>/kontrak|contract/i.test(x.nama||''))||{};
  api('POST','save_termination_form',{nik:e.nik,tanggal_efektif:o.tgl,proporsional_payroll:1,kode_terminasi:R.kode||'CONE',deskripsi:o.ket||'Contract not extended'})
   .then(async res=>{S.modal=null;await apiLoad('/employee_termination',true);render();toast((res&&res.message)||'Termination request created.')}).catch(err=>{M.gerr=err.message;render();toast(esc(err.message),'err')})};
 const tmpNo=w=>(o,M)=>{toast(w+' is not stored on the server yet: '+(w==='Evaluation'?'there is no evaluation table.':'use a PCN (Employee Movement) for the contract change.'),'err')};
 PMOK.tmpev=tmpNo('Evaluation');PMOK.tmpext=tmpNo('Contract extension');PMOK.tmpperm=tmpNo('Permanent appointment');
 apiMap('/dashboard',{list:async()=>[],deps:['/personal_data_center','/new_employee','/employee_movement','/employee_termination','/trn_pelanggaran']});
}
