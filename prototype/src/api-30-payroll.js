/* ===== api: Payroll Management, Loan Administration, Reports =====
 * Payroll results (DB.payruns, DB.thr) are read from GET web_hris/payroll/runs (trn_gaji_final / trn_tunjangan with their
 * components) and turned into the design's run objects, so the payroll process, THR and every payroll report show the
 * real numbers. Workflow buttons call the existing generate / posting / payment endpoints.
 * Not connected (no table, see the report): /tp_ik_rate, /bpc_rate, /report_category, /report_signatory,
 * /policy_payroll, /policy_loan, /report_settings, the templates of /report_builder. */
if(API_ON){
 const P30={};
 const ymd=v=>AK.d(v),endless=v=>{const d=ymd(v);return d>='2999'?'':d};
 const yn=v=>AK.yn(v);
 const errMsg=e=>{const b=e&&e.body;let m=(e&&e.message)||String(e);if(b&&Array.isArray(b.error)&&b.error.length)m+=': '+b.error.slice(0,3).join('; ');if(b&&Array.isArray(b.nik)&&b.nik.length)m+=' (NIK '+b.nik.slice(0,6).join(', ')+(b.nik.length>6?'…':'')+')';return m};
 const tErr=e=>toast(esc(errMsg(e)),'err');
 const lastDayOf=p=>p+'-'+String(new Date(+p.slice(0,4),+p.slice(5,7),0).getDate()).padStart(2,'0');

 /* ---------- Payroll setup lists ---------- */
 const UPAH_G=['FIN','BPJ','ITA','JAM','RPL','OIN','OIP','OSL','OTP','OVT','BPS','DTA','JSD','KOP','ODE','PER','PTS'],NONU_G=['I08','I10','I1101','I13','I14','I15','I1701','I21','I26','I27','I28','I29','I34','I35','I36','I32','I54','I61'];
 apiMap('/group_komponen_gaji',{list:'grup_komponen_gaji',key:'kode',create:'POST grup_komponen_gaji',update:'PUT grup_komponen_gaji',del:'DELETE grup_komponen_gaji',
  /* Payroll Report Column / Order have no column (see report): the design's default per group is shown */
  row:x=>{const r=apiDefRow(x),a=UPAH_G.indexOf(x.kode),b=NONU_G.indexOf(x.kode);r.rpt_type=a>=0?'Upah':b>=0?'Non Upah':'Not shown';r.rpt_order=a>=0?a+1:b>=0?b+1:'';return r},
  body:r=>({kode:r.kode,nama:r.nama,aktif:AK.toN(r.aktif)})});
 apiMap('/komponen_gaji',{list:'komponen_gaji',key:'kode',create:'POST komponen_gaji',update:'PUT komponen_gaji',del:'DELETE komponen_gaji',
  row:x=>Object.assign(apiDefRow(x),{iod:x.income_or_deduction||x.iod||''}),
  body:r=>({kode:r.kode,nama:r.nama,iod:r.iod,type:r.type,metode:r.metode,kode_grup_komponen_gaji:r.kode_grup_komponen_gaji||null,aktif:AK.toN(r.aktif)})});

 /* Salary template: header (mst_template_gaji) + its components and company (web_hris/payroll/template_gaji_items) */
 const tplItemsBody=(r,old)=>{const shown=new Set((DB['/komponen_gaji']||[]).filter(k=>k.aktif!=='Inactive'&&k.iod==='Income').map(k=>k.kode)),
   pick=String(r.tpl_items||'').split(',').filter(Boolean),keep=(old&&old.__items||[]).filter(k=>!shown.has(k));
   /* the form only lists active income components: the template's other components (deductions…) are kept */
   /* companies (37f-tplcompany): '' = all, one code as before, several as a list (needs the backend that accepts a list) */
   const cos=String(r.kode_perusahaan||'').split(',').map(s=>s.trim()).filter(Boolean);
   return {kode:r.kode,komponen:[...new Set(keep.concat(pick))],kode_perusahaan:cos.length>1?cos:(cos[0]||'')}};
 apiMap('/template_gaji',{key:'kode',deps:['/komponen_gaji'],
  list:async()=>{const [H,I]=await Promise.all([apiAll('template_gaji'),api('GET','web_hris/payroll/template_gaji_items').then(apiRows)]);const M={};I.forEach(x=>M[x.kode]=x);
   /* every company linked to the template (trn_template_gaji_perusahaan): "R01,R03", empty = all companies */
   return H.map(h=>{const it=M[h.kode]||{komponen:[],perusahaan:[]},co=it.perusahaan||[];return Object.assign({},h,{__items:it.komponen,tpl_items:it.komponen.join(','),kode_perusahaan:co.map(c=>c[0]).join(','),nama_perusahaan:co.map(c=>c[1]||c[0]).join(', ')})})},
  row:x=>{const r=apiDefRow(x);r.__items=x.__items;return r},
  after:rows=>{rows.forEach(r=>{if(!r.kode_perusahaan)r.nama_perusahaan='All companies';r.tpl_items_txt=String(r.tpl_items||'').split(',').filter(Boolean).map(k=>nmOf('/komponen_gaji',k)||k).join(', ')});return rows},
  create:async r=>{await api('POST','template_gaji',{kode:r.kode,nama:r.nama,aktif:AK.toN(r.aktif)});return api('PUT','web_hris/payroll/template_gaji_items',tplItemsBody(r,null))},
  update:async(r,v,old)=>{await api('PUT','template_gaji',{kode:old.kode,nama:r.nama,aktif:AK.toN(r.aktif)});return api('PUT','web_hris/payroll/template_gaji_items',tplItemsBody(Object.assign({},r,{kode:old.kode}),old))},
  /* the server refuses a template that still has components: they are removed first, and put back when the delete is refused */
  del:async r=>{const items=(r.__items||[]).slice();if(items.length)await api('PUT','web_hris/payroll/template_gaji_items',{kode:r.kode,komponen:[]});
   try{return await api('DELETE','template_gaji',{kode:r.kode})}catch(e){if(items.length)await api('PUT','web_hris/payroll/template_gaji_items',{kode:r.kode,komponen:items}).catch(()=>{});throw e}}});

 /* Employee salary template (trn_template_gaji): only the template of an existing row can be changed */
 apiMap('/employee_template_gaji',{list:'employee_template_gaji',key:'id_trn',
  row:x=>({id:x.id_trn_template_gaji||'n'+x.nik,id_trn:x.id_trn_template_gaji,nik:x.nik,name:x.nama,join_date:ymd(x.tanggal_bergabung),template_code:x.kode_template_gaji||'',salary_template:x.nama_template_gaji||'',effective_date:ymd(x.tanggal_efektif_template_gaji)}),
  update:async(r,v,old)=>{if(!old.id_trn)throw new Error('This employee has no salary template yet. It is set with the first salary (Personal Salary / New Employee).');
   if((r.effective_date||'')!==(old.effective_date||''))throw new Error('The effective date of a salary template cannot be changed here; only the template.');
   return api('PATCH','update_employee_template_gaji',{id:old.id_trn,kode_template_gaji:r.template_code})}});

 /* Salary by criteria (mst_kriteria_gaji header) */
 const KRIT=[['Job Level','kode_tingkat_jabatan','mst_tingkat_jabatan'],['Location','kode_lokasi_fisik','mst_lokasi'],['Employee Type','kode_tipe_karyawan','mst_tipe_karyawan'],['Department','kode_department','mst_department'],
  ['Company','kode_perusahaan','mst_perusahaan'],['Position','kode_posisi','mst_posisi'],['Location Group','kode_lokasi_grup','mst_lokasi_grup']];
 const kritLabel=x=>{const T=[].concat(x.tabel_referensi||[]),I=[].concat(x.input_referensi||[]);return I.map((k,i)=>{const m=KRIT.find(a=>a[1]===k&&a[2]===T[i]);return m?m[0]:(String(T[i]||'').includes('!=')?'Province (POH)':k)}).join(' + ')};
 /* several criteria (37g-kriteria.js): "Job Level + Location" -> {kode_tingkat_jabatan:'mst_tingkat_jabatan', kode_lokasi_fisik:'mst_lokasi'}
  * in the order of the ticks; that order is the order of the codes in mst_kriteria_gaji_detail.nilai ("C1;OF01-13") */
 const kritObj=label=>{const o={};String(label||'').split('+').map(s=>s.trim()).filter(Boolean).forEach(l=>{const m=KRIT.find(k=>k[0]===l);if(m)o[m[1]]=m[2]});return o};
 const kgDet=async id=>apiRows(await api('GET','kriteria_gaji_detail',{id_kriteria_gaji:id,limit:100000},{retry:true})).filter(d=>+d.aktif!==0);
 const kgJson=s=>{try{const a=JSON.parse(s||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};
 /* amount rows: new rows are added, changed rows updated, removed rows made inactive (there is no delete for a detail) */
 async function kgSyncDet(id,kobj,amounts,oldAmounts){const F=Object.keys(kobj),A=kgJson(amounts),O=kgJson(oldAmounts),keep=new Set();
  const nilai=v=>{const o={};F.forEach((f,i)=>{o[f]=(v||[])[i]||''});return o};
  for(const r of A){const o=r.id&&O.find(x=>String(x.id)===String(r.id));
   if(o){keep.add(String(o.id));if(+o.upah!==+r.upah||(o.v||[]).join(';')!==(r.v||[]).join(';'))await api('PUT','kriteria_gaji_detail',{id:o.id,nilai:nilai(r.v),upah:+r.upah})}
   else await api('POST','kriteria_gaji_detail',{id_kriteria_gaji:id,nilai:nilai(r.v),upah:+r.upah,aktif:1})}
  for(const o of O)if(o.id&&!keep.has(String(o.id)))await api('PUT','kriteria_gaji_detail',{id:o.id,aktif:0})}
 apiMap('/kriteria_gaji',{key:'id',
  list:async()=>{const H=await apiAll('kriteria_gaji');const D=await Promise.all(H.map(h=>kgDet(h.id).catch(()=>[])));return H.map((h,i)=>Object.assign({},h,{__det:D[i]}))},
  row:x=>({id:x.id,kode:x.kode_komponen_gaji,komponen_gaji:x.nama_komponen_gaji,start_date:ymd(x.tanggal_awal),end_date:endless(x.tanggal_akhir),kriteria:kritLabel(x),prorate:yn(x.prorate),aktif:AK.toS(x.aktif),
   amounts:JSON.stringify((x.__det||[]).map(d=>({v:String(d.nilai||'').split(';'),upah:+d.upah,id:d.id}))),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  after:rows=>{rows.forEach(r=>{if(CFG['/kriteria_gaji'].calc)CFG['/kriteria_gaji'].calc(r)});return rows},
  create:async r=>{const k=kritObj(r.kriteria);if(!Object.keys(k).length)throw new Error('Tick at least one criterion.');
   const res=await api('POST','kriteria_gaji',{kode_komponen_gaji:r.kode,tanggal_awal:r.start_date,kriteria:k,prorate:AK.ynApi(r.prorate),aktif:AK.toN(r.aktif)});
   if(kgJson(r.amounts).length){const h=(await apiAll('kriteria_gaji')).filter(x=>x.kode_komponen_gaji===r.kode&&ymd(x.tanggal_awal)===r.start_date).sort((a,b)=>b.id-a.id)[0];
    if(!h)throw new Error('The salary by criteria was saved, but it could not be read back to save the amounts. Open it again and save the amounts.');
    await kgSyncDet(h.id,k,r.amounts,'[]')}
   return res},
  /* only the changed header fields are sent: a header that has detail rows only accepts a new period */
  update:async(r,v,old)=>{const b={id:old.id},k=kritObj(r.kriteria);if(!Object.keys(k).length)throw new Error('Tick at least one criterion.');
   if(r.start_date!==old.start_date)b.tanggal_awal=r.start_date;if(r.kode!==old.kode)b.kode_komponen_gaji=r.kode;
   if(r.kriteria!==old.kriteria)b.kriteria=k;if(r.prorate!==old.prorate)b.prorate=AK.ynApi(r.prorate);if(r.aktif!==old.aktif)b.aktif=AK.toN(r.aktif);
   let res={message:'Data updated successfully'};if(Object.keys(b).length>1)res=await api('PUT','kriteria_gaji',b);
   await kgSyncDet(old.id,k,r.amounts,old.amounts);return res},
  del:r=>api('DELETE','web_hris/payroll/kriteria_gaji',{id:r.id})});

 apiMap('/umr',{list:'web_hris/payroll/umr',key:'id',
  row:x=>({id:x.id,upah:+x.upah,kode_kota:x.kode_kota,nama_kota:x.nama_kota,start_date:ymd(x.tanggal_efektif),end_date:endless(x.tanggal_akhir),aktif:AK.toS(x.aktif),created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at)}),
  create:r=>api('POST','umr',{upah:r.upah,kode_kota:r.kode_kota,tanggal_efektif:r.start_date,aktif:AK.toN(r.aktif)}),
  update:(r,v,old)=>api('PUT','umr',{id:old.id,upah:r.upah,kode_kota:r.kode_kota,tanggal_efektif:r.start_date,aktif:AK.toN(r.aktif)}),
  del:r=>api('DELETE','web_hris/payroll/umr',{id:r.id})});

 /* ---------- Loan setup ---------- */
 apiMap('/tipe_pinjaman',{list:'tipe_pinjaman',key:'kode',create:'POST tipe_pinjaman',update:'PUT tipe_pinjaman',del:'DELETE tipe_pinjaman',
  body:r=>({kode:r.kode,nama:r.nama,kode_grup_tipe_pinjaman:r.kode_grup_tipe_pinjaman,subsidi_perusahaan:+r.subsidi_perusahaan||0,porsi_karyawan:+r.porsi_karyawan||0,aktif:AK.toN(r.aktif)})});
 apiMap('/pinjaman_komponen_gaji',{list:'pinjaman_komponen_gaji',key:'id',
  row:x=>Object.assign(apiDefRow(x),{aktif:'Active'}),
  create:r=>api('POST','pinjaman_komponen_gaji',{kode_pinjaman:r.kode_tipe_pinjaman,kode_komponen_gaji:r.kode_komponen_gaji}),
  update:(r,v,old)=>api('PUT','pinjaman_komponen_gaji',{id:old.id,kode_pinjaman:r.kode_tipe_pinjaman,kode_komponen_gaji:r.kode_komponen_gaji}),
  del:r=>api('DELETE','web_hris/payroll/pinjaman_komponen_gaji',{id:r.id})});

 /* C&B diary (read only). GET trn_cnb_diary reads hr_transaksi.trn_cnb_diary, which is missing in the _ai clone (see report) */
 apiMap('/trn_cnb_diary',{list:'trn_cnb_diary',key:'id',row:x=>Object.assign({},x)});

 /* ---------- Transactions (trx screens). Server states → design states:
  * not approved = Open (In Progress), approved = Posted, rejected/canceled = Canceled/Rejected.
  * The server has one approval step, so Approve on an Open record posts it (see trxDo below). ---------- */
 const isBasic=d=>/basic salary|gaji pokok/i.test(d.nama_komponen_gaji||d.nama||'');
 apiMap('/trn_personal_salary',{list:'personal_current_salary',key:'id',deps:['/personal_data_center'],
  row:x=>{const D=x.detail||[],b=D.filter(isBasic);const sum=(k)=>b.reduce((a,d)=>a+ +(d[k]||0),0);
   return {id:x.id,no_surat:x.nomor_surat||'(draft #'+x.id+')',nik:x.nik,nama:x.nama,nama_jabatan:x.nama_jabatan||'',kode_tingkat_jabatan:x.kode_tingkat_jabatan||'',deskripsi:x.deskripsi||'',tanggal_efektif:ymd(x.tanggal_efektif),
    upah_baru:sum('upah'),upah_lama:sum('upah_before'),status:x.status==='Approved'?'Posted':x.status==='Rejected'?'Rejected':'Open',is_locked:!!x.is_locked,
    approved_at:AK.dt(x.approved_at),approved_by:x.approved_by||'',posted_at:AK.dt(x.approved_at),posted_by:x.approved_by||'',rejected_at:AK.dt(x.rejected_at),rejected_by:x.rejected_by||'',
    created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),created_by:x.created_by||'',updated_by:x.updated_by||'',aktif:'Active',__basic:b.map(d=>d.kode_komponen_gaji)}},
  create:async r=>{const j=await api('GET','personal_current_salary',{nik:r.nik}),K=((j.data||{}).komponen_gaji)||[],L=Array.isArray(K)?K:Object.values(K),b=L.find(isBasic);
   if(!b)throw new Error('The employee has no Basic Salary component in the current salary.');
   return api('POST','save_update_salary_form',{data:{nik:r.nik,tanggal_efektif:r.tanggal_efektif,deskripsi:r.deskripsi||null,detail:[{kode_komponen_gaji:b.kode_komponen_gaji,upah:+r.upah_baru,prorate:'yes'}]}})},
  update:(r,v,old)=>{const k=(old.__basic||[])[0];if(!k)throw new Error('This salary update has no Basic Salary line to change.');
   return api('PUT','edit_update_salary',{id:old.id,data:{tanggal_efektif:r.tanggal_efektif,deskripsi:r.deskripsi||null,detail:[{kode_komponen_gaji:k,upah:+r.upah_baru,prorate:'yes'}]}})},
  del:r=>api('DELETE','delete_update_salary',{id:r.id})});

 apiMap('/salary_by_schedule',{list:'web_hris/payroll/jadwal_gaji',key:'id',
  row:x=>({id:x.id,nomor:x.nomor||'',nik:x.nik,nama_lengkap:x.nama_lengkap||'',kode_komponen_gaji:x.kode_komponen_gaji,nama_komponen_gaji:x.nama_komponen_gaji||'',tanggal_awal:ymd(x.tanggal_awal),tanggal_akhir:ymd(x.tanggal_akhir),
   interval_per_periode:+x.interval_per_periode,upah_per_periode:+x.upah_per_periode,tanggal_eliminasi:ymd(x.tanggal_eliminasi),eliminated_reason:x.eliminated_reason||'',
   status:x.rejected_at?'Rejected':x.approved_at||x.eliminated_at?'Posted':'Open',approved_at:AK.dt(x.approved_at),approved_by:x.approved_by||'',posted_at:AK.dt(x.approved_at),posted_by:x.approved_by||'',
   canceled_reason:x.rejected_reason||'',aktif:'Active',created_at:AK.dt(x.created_at),created_by:x.created_by||'',updated_at:AK.dt(x.updated_at),updated_by:x.updated_by||''}),
  create:r=>api('POST','save_jadwal_gaji_form',{jadwal_gaji:[{nomor:r.nomor||null,nik:r.nik,kode_komponen_gaji:r.kode_komponen_gaji,tanggal_awal:r.tanggal_awal,tanggal_akhir:r.tanggal_akhir,interval_per_periode:+r.interval_per_periode,upah_per_periode:+r.upah_per_periode}]}),
  update:(r,v,old)=>api('PUT','web_hris/payroll/jadwal_gaji',{id:old.id,nomor:r.nomor||'',kode_komponen_gaji:r.kode_komponen_gaji,tanggal_awal:r.tanggal_awal,tanggal_akhir:r.tanggal_akhir,interval_per_periode:+r.interval_per_periode,upah_per_periode:+r.upah_per_periode}),
  del:r=>api('DELETE','delete_jadwal_gaji',{id:[r.id]})});

 /* Salary adjustment (trn_penyesuaian_gaji) has no approval on the server: a row is In Progress until the payroll
  * of its period is posted (is_locked), then Posted. */
 apiMap('/ScreenSalaryAdjustment',{list:'penyesuaian_gaji',key:'id',
  row:x=>({id:x.id,nik:x.nik,nama:x.nama_lengkap||'',periode:ymd(x.tanggal_period||x.tanggal_periode),kode_komponen_gaji:x.kode_komponen_gaji,nama_komponen_gaji:x.nama_komponen_gaji||'',upah:+x.upah,deskripsi:x.deskripsi||'',
   status:x.is_locked?'Posted':'Open',is_paid:!!x.is_paid,srv_status:x.status,aktif:'Active',created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),posted_at:'',posted_by:''}),
  create:r=>api('POST','save_penyesuaian_gaji_form',{nik:r.nik,tanggal_periode:r.periode,kode_komponen_gaji:r.kode_komponen_gaji,upah:+r.upah,deskripsi:r.deskripsi||null}),
  update:(r,v,old)=>api('PUT','penyesuaian_gaji',{id:old.id,tanggal_periode:r.periode,kode_komponen_gaji:r.kode_komponen_gaji,upah:+r.upah,deskripsi:r.deskripsi||null}),
  del:r=>api('DELETE','penyesuaian_gaji',{id:r.id})});

 const loanRow=x=>{const t=+x.tenor||1,amt=+x.max_amount||Math.round((+x.harga||0)/t);
  return {id:x.id,no:x.nomor_pinjaman||'',nik:x.nik,name:x.nama||'',loan_type:x.kode_tipe_pinjaman,nama_tipe_pinjaman:x.nama_tipe_pinjaman||'',handover_date:ymd(x.tanggal_diserahkan),effective_date:ymd(x.tanggal_efektif),total:+x.harga,tenor:t,amount_per_month:amt,
   paid:+x.paid||0,srv_status:x.status,status:x.status==='Approved'||x.status==='Eliminated'?'Posted':x.status==='Rejected'?'Rejected':x.status==='Canceled'?'Canceled':'Open',
   tanggal_eliminasi:ymd(x.tanggal_eliminasi),eliminated_reason:x.eliminated_reason||'',canceled_reason:x.canceled_reason||x.rejected_reason||'',
   approved_at:AK.dt(x.approved_at),approved_by:x.approved_by||'',posted_at:AK.dt(x.approved_at),posted_by:x.approved_by||'',aktif:'Active',
   created_at:AK.dt(x.created_at),created_by:x.created_by||'',updated_at:AK.dt(x.updated_at),updated_by:x.updated_by||''}};
 const loanBody=r=>{const b={nik:r.nik,kode_tipe_pinjaman:r.loan_type,harga:+r.total,tanggal_diserahkan:r.handover_date||r.effective_date,tanggal_efektif:r.effective_date};
  /* the server takes either a tenor or a maximum monthly installment */
  if(+r.tenor>0)b.tenor=+r.tenor;else if(+r.amount_per_month>0)b.max_amount=+r.amount_per_month;return b};
 apiMap('/employee_loan',{list:'web_hris/payroll/loans',key:'id',row:loanRow,
  create:r=>api('POST','save_loan_form',loanBody(r)),
  update:(r,v,old)=>api('PUT','update_loan',Object.assign(loanBody(r),{id:old.id,nik:undefined})),
  del:r=>api('DELETE','delete_loan',{id:r.id})});

 /* trx workflow actions for these routes. Approve (and Post of an Approved record) call the server's approve. */
 const TRX30={
  '/trn_personal_salary':{Approve:r=>api('POST','approve_update_salary',{id:r.id}),Unapprove:r=>api('POST','unapprove_update_salary',{id:r.id}),Delete:r=>api('DELETE','delete_update_salary',{id:r.id})},
  '/salary_by_schedule':{Approve:r=>api('POST','approve_jadwal_gaji',{id:[r.id]}),Cancel:(r,why)=>api('POST','reject_jadwal_gaji',{id:[r.id],reason:why||''}),Delete:r=>api('DELETE','delete_jadwal_gaji',{id:[r.id]})},
  '/ScreenSalaryAdjustment':{Delete:r=>api('DELETE','penyesuaian_gaji',{id:r.id})},
  '/employee_loan':{Approve:r=>api('POST','approve_loan',{id:r.id}),Cancel:(r,why)=>api('PATCH','cancel_loan',{id:r.id,canceled_reason:why||''}),Unapprove:r=>api('POST','unapprove_loan',{id:r.id}),Delete:r=>api('DELETE','delete_loan',{id:r.id})}};
 const _trxDo30=trxDo;trxDo=function(route,ids,act,reason){const T=TRX30[route];if(!T||!APIMAP[route])return _trxDo30.apply(this,arguments);
  const fn=T[act]||(act==='Post'?T.Approve:null),P=pst(route);S.modal=null;
  if(!fn){P.sel=new Set();render();toast(route==='/ScreenSalaryAdjustment'&&/Approve|Post/.test(act)?'Salary adjustments need no approval on the server: they are included in the payroll of their period and are locked when it is posted.':act+' is not available on the server for this screen.','err');return}
  const rows=ids.map(id=>rowOf(route,id)).filter(Boolean);
  (async()=>{let n=0;const bad=[];for(const r of rows){try{await fn(r,reason);n++}catch(e){bad.push((r.nik||r.no||r.id)+': '+errMsg(e))}}
   P.sel=new Set();await apiLoad(route,true);render();
   toast((n?n+' record(s) '+({Approve:'approved and posted',Post:'posted',Unapprove:'returned to In Progress',Cancel:'cancelled',Delete:'deleted'}[act]||act.toLowerCase())+'.':'Nothing done.')+(bad.length?' '+esc(bad.slice(0,2).join('; ')):''),bad.length?'err':undefined)})()};
 /* Mass salary change: one salary update per selected employee on the server */
 ACT.salmassok=()=>{const P=pst('/trn_personal_salary'),M=P.mass;if(!M.sel.length){M.err='Select at least one employee.';render();return}if(!M.ef||M.val===''||isNaN(+M.val)){M.err='Method value and Effective Date are required.';render();return}
  const L=M.sel.map(nik=>({nik,e:empBy(nik)})).filter(x=>x.e);M.busy=true;render();
  (async()=>{let ok=0;const bad=[];for(const x of L){try{await window.__apiWrite('create','/trn_personal_salary',{nik:x.nik,tanggal_efektif:M.ef,deskripsi:M.desc||'',upah_baru:salNew(x.e,M)});ok++}catch(e){bad.push(x.nik+': '+errMsg(e))}}
   P.mass=null;P.ttab='Open';await apiLoad('/trn_personal_salary',true);render();toast(ok+' salary update(s) created.'+(bad.length?' '+bad.length+' failed: '+esc(bad.slice(0,2).join('; ')):''),bad.length?'err':undefined)})()};

 /* ---------- Payroll results → DB.payruns / DB.thr ---------- */
 const KG={};
 const RUN_FROM='2025-01',RUN_TO='2027-12';
 const TRF=(()=>{try{return JSON.parse(localStorage.getItem('hris-api-trf')||'{}')}catch(e){return {}}})();
 const trfSave=()=>{try{localStorage.setItem('hris-api-trf',JSON.stringify(TRF))}catch(e){}};
 function payCalc(x){const c={basic:0,comp:[],kesE:0,kesC:0,tkE:0,tkC:0,pph:0,loan:0,dt:false,dtp:0},inc=[];let bruto=0,tinc=0,tded=0;
  (x.items||[]).forEach(([k,v])=>{const m=KG[k]||{kode:k,nama:k,iod:'Income',type:''},v_=+v||0,n=String(m.nama||''),t=String(m.type||''),I=m.iod!=='Deduction';
   if(I){tinc+=v_;bruto+=v_}else tded+=v_;
   if(I&&/basic salary|gaji pokok/i.test(n))c.basic+=v_;
   else if(I&&/BPJS Kesehatan.*by Company/i.test(t))c.kesC+=v_;
   else if(I&&t==='BPJS Ketenagakerjaan')c.tkC+=v_;
   else if(!I&&/BPJS Kesehatan.*by Employee/i.test(t))c.kesE+=v_;
   else if(!I&&/BPJS Kesehatan.*by Company/i.test(t)){/* company share booked back, counted in kesC */}
   else if(!I&&t==='BPJS Ketenagakerjaan')c.tkE+=v_;
   else if(!I&&/jkk|jkm/i.test(n)){/* JKK/JKM paid by the company, booked back */}
   else if(!I&&t==='PPh-21')c.pph+=v_;
   else if(!I&&t==='Loan Installment')c.loan+=v_;
   else if(v_)c.comp.push([n,I?v_:-v_,k])});
  c.allow=c.comp.filter(a=>a[1]>0).reduce((a,b)=>a+b[1],0);c.ded=-c.comp.filter(a=>a[1]<0).reduce((a,b)=>a+b[1],0);c.gross=c.basic+c.allow;c.bruto=bruto;
  c.thp=x.total_thp!=null?+x.total_thp:tinc-tded;c.ptkp=x.kode_ptkp||ptkpOf(x.nik);c.cat=terCat(c.ptkp);c.rate=bruto?Math.round(c.pph/bruto*10000)/100:0;c.kpp=x.kode_kpp||'';return c}
 const per7=d=>String(d||'').slice(0,7);
 function runRow(x,thr){const o={id:x.id,nik:x.nik,nama:x.nama||'',tanggal_posting:ymd(x.tanggal_posting),tanggal_periode:ymd(x.tanggal_periode),tanggal_bergabung:ymd(x.tanggal_bergabung),tanggal_resign:ymd(x.tanggal_resign),
   kode_perusahaan:x.kode_perusahaan||'',nama_perusahaan:x.nama_perusahaan||'',kode_lokasi_payroll:x.kode_lokasi_payroll||'',nama_lokasi_payroll:x.nama_lokasi_payroll||'',kode_posisi:x.kode_posisi||'',nama_posisi:x.nama_posisi||'',
   kode_department:x.kode_department||'',nama_department:x.nama_department||'',kode_lokasi_fisik:x.kode_lokasi_fisik||'',nama_lokasi_fisik:x.nama_lokasi_fisik||'',tingkat_jabatan:x.nama_tingkat_jabatan||'',kode_tingkat_jabatan:x.kode_tingkat_jabatan||'',
   tipe_karyawan:x.nama_tipe_karyawan||'',kode_tipe_karyawan:x.kode_tipe_karyawan||'',is_posted:x.tanggal_posting?'Yes':'No',paid:ymd(x.tanggal_payment),items:x.items||[]};
  if(!thr){o.calc=payCalc(x);o.upah=o.calc.basic;return o}
  let amt=0,pph=0;(x.items||[]).forEach(([k,v])=>{const m=KG[k]||{iod:'Income'};if(m.iod==='Deduction'){if(m.type==='PPh-21')pph+=+v}else amt+=+v});
  const ptkp=x.kode_ptkp||ptkpOf(x.nik);
  return Object.assign(o,{id_grup_tunjangan:x.id_grup_tunjangan,nama_grup_tunjangan:x.nama_grup_tunjangan||'',upah:amt,pph,base:amt,mos:o.tanggal_bergabung?Math.max(0,monthsBetween(o.tanggal_bergabung,per7(o.tanggal_periode))):0,cat:terCat(ptkp),rate:amt?Math.round(pph/amt*10000)/100:0,ptkp})}
 function toRuns(rows,pre){pre=pre||'';const M={};rows.forEach(x=>{const p=per7(x.tanggal_periode);(M[p]=M[p]||[]).push(x)});
  return Object.keys(M).sort().map(p=>{const R=M[p],posted=R.every(x=>x.is_posted==='Yes'),paidAll=R.every(x=>x.paid),paid=paidAll?R.map(x=>x.paid).sort().pop():'';
   return {period:p,status:paidAll?'Paid':posted?'Posted':'Processed',companies:[...new Set(R.map(x=>x.kode_perusahaan))],paid,transfer:paid||TRF[pre+p]||'',rows:R}})}
 let PR_P=null,PR_AT=0;
 function prLoad(force){if(PR_P)return PR_P;if(!force&&Date.now()-PR_AT<4000)return Promise.resolve();
  PR_P=(async()=>{try{const [s,t]=await Promise.all([api('GET','web_hris/payroll/runs',{from:RUN_FROM,to:RUN_TO},{retry:true}),api('GET','web_hris/payroll/runs',{from:RUN_FROM,to:RUN_TO,kind:'thr'},{retry:true})]);
    (s.komponen||[]).forEach(k=>KG[k.kode]=k);DB.payruns=toRuns((s.data||[]).map(x=>runRow(x,false)));DB.thr=toRuns((t.data||[]).map(x=>runRow(x,true)),'thr:');PR_AT=Date.now()}finally{PR_P=null}})();return PR_P}
 P30.prLoad=prLoad;
 const runsList=async()=>{await prLoad(true);return []};

 /* Payroll process (Monthly Salary) */
 const RUNDEPS=['/personal_data_center','/perusahaan'];
 apiMap('/payroll_process',{list:runsList,deps:RUNDEPS});
 apiMap('/bonus_thr',{list:runsList,deps:RUNDEPS.concat(['/grup_tunjangan'])});
 const prPer=()=>pst('/payroll_process').per||PERIOD,prDate=p=>p+'-01';
 const prDone=async(msg,route)=>{S.modal=null;await prLoad(true);render();if(msg)toast(msg)};
 const prBusy=t=>{S.modal=null;render();toast(t)};
 const runNow=()=>runOf(prPer());
 const payTypes=run=>[...new Set(run.rows.flatMap(x=>x.items.map(i=>(KG[i[0]]||{}).tipe_pembayaran).filter(Boolean)))];
 /* the server calls; ACT handlers below pick the employees from the run of the selected period */
 P30.gen=async(p,cos,niks)=>{const g=await api('POST','generate_gaji',{date:prDate(p),kode_perusahaan:cos});let data=g.data||[];if(niks)data=data.filter(x=>niks.includes(x.nik));
  if(data.length)await api('POST','save_gaji',{date:prDate(p),data});return data.length};
 P30.ungen=(p,niks)=>api('POST','ungenerate_gaji',{date:prDate(p),kode_perusahaan:[],nik:niks});
 P30.post=(p,niks)=>api('POST','posting_gaji',{date:prDate(p),kode_perusahaan:[],nik:niks});
 P30.unpost=(p,niks)=>api('POST','unposting_gaji',{date:prDate(p),kode_perusahaan:[],nik:niks});
 P30.pay=async(p,niks,d,types)=>{for(const t of types)await api('POST','payment_gaji',{date:prDate(p),payment_date:d,payment_type:t,kode_perusahaan:[],nik:niks})};
 P30.unpay=async(p,d,types,niks)=>{for(const t of types)await api('POST','unposting_payment_gaji',{date:prDate(p),payment_date:d,payment_type:t,kode_perusahaan:[],nik:niks||[]}).catch(e=>{if(!/not found|no /i.test(e.message))throw e})};
 const fail=async e=>{await prLoad(true);render();tErr(e)};
 ACT.prgenok=()=>{const s=psRead();if(!s)return;const p=prPer();prBusy('Generating payroll '+pfmt(p)+'…');
  P30.gen(p,s.cos,s.niks).then(n=>n?prDone('Payroll '+pfmt(p)+' generated for '+n+' employee(s).'):(render(),toast('Nothing to generate for the selected companies / employees in '+pfmt(p)+'.','err'))).catch(fail)};
 ACT.prungenok=()=>{const p=prPer(),r=runNow();const niks=r?r.rows.filter(x=>x.is_posted!=='Yes').map(x=>x.nik):[];S.modal=null;if(!niks.length){render();toast('Nothing to ungenerate.','err');return}
  P30.ungen(p,niks).then(()=>prDone('Payroll '+pfmt(p)+' ungenerated for '+niks.length+' employee(s).')).catch(fail)};
 ACT.prpost=()=>{const p=prPer(),r=runNow();if(!r)return;const niks=r.rows.filter(x=>x.is_posted!=='Yes').map(x=>x.nik);if(!niks.length){toast('All results are already posted.');return}prBusy('Posting payroll '+pfmt(p)+'…');
  P30.post(p,niks).then(j=>prDone('Payroll posted for '+niks.length+' employee(s).'+(j&&j.message?' '+esc(j.message):''))).catch(fail)};
 ACT.prunpost=()=>{const p=prPer(),r=runNow();if(!r)return;const niks=r.rows.filter(x=>x.is_posted==='Yes'&&!x.paid).map(x=>x.nik);if(!niks.length){toast('Nothing to unpost (paid results must be unpaid first).','err');return}prBusy('Cancelling posting…');
  P30.unpost(p,niks).then(()=>prDone('Posting canceled for '+niks.length+' employee(s).')).catch(fail)};
 ACT.prpayok=()=>{const p=prPer(),r=runNow(),d=($('#cfin')||{}).value||TODAY;if(!r)return;prBusy('Recording payment…');
  P30.pay(p,r.rows.filter(x=>x.is_posted==='Yes').map(x=>x.nik),d,payTypes(r)).then(()=>prDone('Payment recorded on '+dfmt(d)+'.')).catch(fail)};
 ACT.prunpay=()=>{const p=prPer(),r=runNow();if(!r||!r.paid)return;prBusy('Cancelling payment…');
  P30.unpay(p,r.paid,payTypes(r),r.rows.filter(x=>x.paid===r.paid).map(x=>x.nik)).then(()=>{delete TRF[p];trfSave();return prDone('Payment canceled.')}).catch(fail)};
 /* Prepare Transfer only prepares the bank file: nothing is stored on the server, the date is kept in this browser */
 const _paytrf30=ACT.paytrf;ACT.paytrf=(id,b)=>{const r=b.dataset.r,run=runFor(r);if(run){TRF[(r==='/bonus_thr'?'thr:':'')+run.period]=TODAY;trfSave()}return _paytrf30(id,b)};

 /* THR & Bonus: groups from mst_grup_tunjangan, amounts calculated by the server */
 apiMap('/grup_tunjangan',{list:'grup_tunjangan',key:'id'});
 const _modalHtml30=modalHtml;modalHtml=function(){const M=S.modal;let h=_modalHtml30.apply(this,arguments);
  if(M&&M.act==='tgenok'&&APIMAP['/bonus_thr']){const G=(DB['/grup_tunjangan']||[]).filter(g=>g.aktif!=='Inactive');
   h=h.replace(/<select id="thrg">[\s\S]*?<\/select>/,'<select id="thrg">'+G.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.nama)+'</option>').join('')+'</select>')
    .replace(/<label class="lbl" for="thrm">[\s\S]*?<\/label>/,'<p class="mut small" style="margin:0">Amounts follow the allowance setting of the group (Bonus/THR setup).</p>')}return h};
 const thrPer=()=>pst('/bonus_thr').per||PERIOD,thrNow=()=>(DB.thr||[]).find(r=>r.period===thrPer());
 P30.thrGen=async(p,gid,cos,niks)=>{const g=await api('GET','generate_bonus_thr',{id:gid,date:lastDayOf(p),kode_perusahaan:cos});let data=g.data||[];if(niks)data=data.filter(x=>niks.includes(x.nik));
  if(data.length)await api('POST','save_bonus_thr',{data});return data.length};
 P30.thrUngen=(p,gid,niks)=>api('POST','ungenerate_bonus_thr',{date:lastDayOf(p),tanggal_periode:lastDayOf(p),id_grup_tunjangan:gid,kode_perusahaan:[],nik:niks});
 P30.thrPost=(p,niks)=>api('POST','posting_bonus_thr',{date:lastDayOf(p),tanggal_periode:lastDayOf(p),kode_perusahaan:[],nik:niks});
 P30.thrUnpost=(p,niks)=>api('POST','unposting_bonus_thr',{date:lastDayOf(p),tanggal_periode:lastDayOf(p),kode_perusahaan:[],nik:niks});
 P30.thrPay=async(p,d,types)=>{for(const t of types)await api('POST','payment_bonus_thr',{date:lastDayOf(p),payment_date:d,payment_type:t}).catch(e=>{if(!/No Bonus/i.test(e.message))throw e})};
 ACT.tgenok=()=>{const s=psRead();if(!s)return;const gid=($('#thrg')||{}).value,p=thrPer();if(!gid){S.modal.err='Choose an allowance group.';render();return}prBusy('Generating Bonus/THR '+pfmt(p)+'…');
  P30.thrGen(p,gid,s.cos,s.niks).then(n=>n?prDone('Bonus/THR generated for '+n+' employee(s).'):(render(),toast('Nobody is eligible for this group in '+pfmt(p)+'.','err'))).catch(fail)};
 ACT.tungen=()=>{const p=thrPer(),r=thrNow();if(!r)return;const L=r.rows.filter(x=>x.is_posted!=='Yes');if(!L.length){toast('Nothing to ungenerate.','err');return}
  (async()=>{for(const gid of [...new Set(L.map(x=>x.id_grup_tunjangan))])await P30.thrUngen(p,gid,L.filter(x=>x.id_grup_tunjangan===gid).map(x=>x.nik));await prDone('Bonus/THR ungenerated.')})().catch(fail)};
 ACT.tpost=()=>{const p=thrPer(),r=thrNow();if(!r)return;const niks=[...new Set(r.rows.filter(x=>x.is_posted!=='Yes').map(x=>x.nik))];if(!niks.length)return;prBusy('Posting Bonus/THR…');
  P30.thrPost(p,niks).then(()=>prDone('Bonus/THR posted.')).catch(fail)};
 ACT.tunpost=()=>{const p=thrPer(),r=thrNow();if(!r)return;const niks=[...new Set(r.rows.filter(x=>x.is_posted==='Yes'&&!x.paid).map(x=>x.nik))];if(!niks.length)return;prBusy('Cancelling posting…');
  P30.thrUnpost(p,niks).then(()=>prDone('Posting canceled.')).catch(fail)};
 ACT.tpay=()=>{const p=thrPer(),r=thrNow();if(!r)return;prBusy('Recording payment…');P30.thrPay(p,TODAY,payTypes(r)).then(()=>prDone('Bonus/THR payment recorded.')).catch(fail)};

 /* ---------- Current Employee Salary: basic salary per employee from the salary in force today ---------- */
 apiMap('/current_salary',{deps:['/personal_data_center','/employee_template_gaji','/salary_by_schedule','/department','/tingkat_jabatan'],
  list:async()=>{const L=apiRows(await api('GET','web_hris/payroll/current_salary',null,{retry:true})),M={};L.forEach(x=>M[x.nik]=x);
   await apiEnsure('/personal_data_center');(DB['/personal_data_center']||[]).forEach(e=>{const x=M[e.nik];e.upah=x?x.basic:0});
   /* the last salary decisions are read in the background (slow list) */
   if(!API_LOADED['/trn_personal_salary'])apiLoad('/trn_personal_salary').then(()=>{if(S.v==='/current_salary')render()});return L}});

 /* ---------- Reports: all read DB.payruns / DB.thr (and the screens they name) ---------- */
 const rep=(r,deps)=>apiMap(r,{list:runsList,deps:RUNDEPS.concat(deps||[])});
 rep('/salary_analysis');rep('/report_ter',['/employee_kpp','/kpp']);rep('/report_final',['/employee_kpp','/kpp']);rep('/salary_slip');rep('/thr_analysis');
 rep('/bupot_bulanan',['/employee_kpp','/npwp_perusahaan']);rep('/bupot_a1',['/employee_kpp','/employee_termination','/npwp_perusahaan']);
 rep('/rpt_upah',['/group_komponen_gaji','/komponen_gaji','/lokasi','/lokasi_group']);rep('/rpt_nonupah',['/group_komponen_gaji','/komponen_gaji','/lokasi','/lokasi_group']);
 rep('/rpt_pph_rekap',['/employee_kpp','/npwp_perusahaan','/kpp','/lokasi','/lokasi_group']);rep('/rpt_jamsostek',['/npp_bpjs_tk','/employee_npp_bpjs_tk','/bpjs_tk','/lokasi','/lokasi_group']);
 rep('/rpt_astek',['/npp_bpjs_tk','/employee_npp_bpjs_tk','/bpjs_tk','/lokasi','/lokasi_group']);rep('/rpt_bpjs_kes',['/employee_npp_bpjs_kesehatan','/bpjs_kesehatan','/lokasi','/lokasi_group']);
 rep('/rpt_loan_monthly',['/employee_loan','/tipe_pinjaman']);rep('/rpt_loan_memo',['/employee_loan','/tipe_pinjaman','/employee_termination','/employee_movement']);
 rep('/rpt_facecard',['/performance_appraisal','/pdr_result','/employee_movement']);
 /* TP/IK, prorate & BPC check: employees, schedules and payroll are real; TP/IK and BPC rates are still sample data */
 rep('/payroll_rule_check',['/salary_by_schedule','/employee_movement']);
 /* PDC report builder reads the employee screens (real where those screens are connected); nothing is saved */
 apiMap('/pdc_report_builder',{list:async()=>[],deps:['/personal_data_center','/employee_template_gaji','/employee_ptkp','/employee_template_pph','/employee_kpp','/employee_bpjs_tk','/employee_bpjs_kesehatan','/employee_movement']});
 CFG['/report_center'].apiNone=true;   /* index of the reports */
 if(CFG['/tax_check'])CFG['/tax_check'].apiNone=true;       /* recomputes the client's fixed Excel cases, no data */
 APIMAP['/payroll_process'].p30=P30;   /* reached by the test harness */
}
