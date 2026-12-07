/* ===== api: Leave, Time, Medical, Business trip ===== */
if(API_ON){(()=>{
 const yn=AK.yn,ynN=AK.ynApi,num=v=>v===''||v==null?null:+v,str=v=>v==null?'':String(v);
 const today=()=>new Date().toISOString().slice(0,10),thisYear=()=>new Date().getFullYear();
 const noUpdate=msg=>async()=>{throw new Error(msg)};
 const actS=x=>AK.toS(x.active),actN=r=>'status' in r?AK.toN(r.status):1;
 const audit=x=>({created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),created_by:x.created_by||'',updated_by:x.updated_by||''});
 const refKode=(route,name)=>{const x=(DB[route]||[]).find(o=>o.nama===name||o.kode===name);return x?x.kode:name};

 /* ---------- Business trip masters (ESSInputController dinas masters: kode is the key, active 0/1) ---------- */
 const dm=(route,path,toRow,toBody,extra)=>apiMap(route,Object.assign({list:path,key:'kode',create:'POST '+path,update:'PUT '+path,del:'DELETE '+path,
  row:x=>Object.assign({kode:x.kode,nama:x.nama},toRow?toRow(x):{},'active' in x?{status:actS(x)}:{},audit(x)),
  body:r=>Object.assign({kode:r.kode,nama:r.nama},toBody?toBody(r):{},CFG[route].stc?{active:actN(r)}:{})},extra||{}));
 dm('/ess_dinas_trip_type','ess_dinas_trip_type',x=>({international:yn(x.is_international)}),r=>({is_international:ynN(r.international)}));
 dm('/ess_dinas_route_type','ess_dinas_route_type',x=>({round_trip:yn(x.is_round_trip),end_date_estimable:yn(x.end_date_estimable),min_legs:x.min_legs,must_return_to_origin:yn(x.must_return_to_origin)}),
  r=>({is_round_trip:ynN(r.round_trip),end_date_estimable:ynN(r.end_date_estimable),min_legs:num(r.min_legs),must_return_to_origin:ynN(r.must_return_to_origin)}));
 dm('/ess_dinas_request_type','ess_dinas_request_type',x=>({allow_hotel:yn(x.allow_hotel),allow_ticket:yn(x.allow_ticket)}),r=>({allow_hotel:ynN(r.allow_hotel),allow_ticket:ynN(r.allow_ticket)}));
 ['ess_dinas_room_type','ess_transport_location_type','ess_dinas_kelas_maskapai','ess_dinas_media','ess_dinas_metode_pembayaran'].forEach(p=>dm('/'+p,p));
 dm('/ess_hotel_stars','ess_hotel_stars',x=>({stars:x.bintang}),r=>({bintang:num(r.stars)}));
 dm('/ess_transport_type','ess_transport_type',x=>({intercity:yn(x.is_intercity),kode_location_type:x.kode_location_type||'',location_type:x.nama_location_type||''}),
  r=>({is_intercity:ynN(r.intercity),kode_location_type:r.kode_location_type||''}));
 dm('/ess_transport_operator','ess_transport_operator',x=>({kode_transport_type:x.kode_transport_type||'',transport_type:x.nama_transport_type||''}),r=>({kode_transport_type:r.kode_transport_type||''}));
 /* ~39 000 rows: read 2 000 per page (one request for all of them times out) */
 dm('/ess_transport_location','ess_transport_location',x=>({short_code:x.short_code||'',kode_location_type:x.kode_location_type||'',location_type:x.nama_location_type||'',kode_kota:x.kode_kota||'',kota:x.nama_kota||'',provinsi:''}),
  r=>({short_code:r.short_code||'',kode_location_type:r.kode_location_type,kode_kota:r.kode_kota}),
  {list:{path:'ess_transport_location',pageSize:2000},after:rows=>{const s=new Set();return rows.filter(r=>!s.has(r.kode)&&s.add(r.kode))}});
 apiMap('/ess_hotel',{list:'ess_hotel',key:'kode',create:'POST ess_hotel',update:'PUT ess_hotel',del:'DELETE ess_hotel',
  row:x=>Object.assign({kode:x.kode,nama:x.nama,kode_kota:x.kode_kota||'',nama_kota:x.nama_kota||'',from_job_level:x.from_job_level||'',nama_from_jabatan:x.nama_from_jabatan||'',
   to_job_level:x.to_job_level||'',nama_to_jabatan:x.nama_to_jabatan||'',status:actS(x)},audit(x)),
  /* stars and room types are not on this form: keep the stored ones */
  body:(r,isNew,old)=>{const a=(old&&old.__api)||{};const b={kode:r.kode,nama:r.nama,kode_kota:r.kode_kota,from_job_level:r.from_job_level||'',to_job_level:r.to_job_level||'',active:actN(r)};
   if(a.kode_hotel_stars)b.kode_hotel_stars=a.kode_hotel_stars;if(a.room_types)b.room_types=a.room_types.map(t=>t.kode||t.kode_room_type||t);return b}});

 /* Golden ticket / special access (DinasAccessController, permission checked against api-users-new) */
 const dacc=(route,path,toRow,toBody)=>apiMap(route,{list:{path,pageSize:100},key:'id',
  create:async r=>api('POST',path,toBody(r)),update:async r=>api('PUT',path+'/'+r.id,toBody(r)),del:async r=>api('DELETE',path+'/'+r.id),
  row:x=>Object.assign({id:x.id},toRow(x),{status:AK.toS(x.active)},audit(x))});
 dacc('/dinas_golden_ticket','dinas_golden_ticket',x=>({nik:x.nik,dinas:yn(x.for_dinas),leave:yn(x.for_leave),medical:yn(x.for_medical)}),
  r=>({nik:r.nik,for_dinas:!!ynN(r.dinas),for_leave:!!ynN(r.leave),for_medical:!!ynN(r.medical),active:!!actN(r)}));
 dacc('/dinas_target_access','dinas_target_access',x=>({requester_nik:x.requester_nik,target_nik:x.target_nik,requester:(empBy(x.requester_nik)||{}).nama||x.requester_nik,target:(empBy(x.target_nik)||{}).nama||x.target_nik}),
  r=>({requester_nik:r.requester_nik,target_nik:r.target_nik,active:!!actN(r)}));

 /* ---------- Time ---------- */
 apiMap('/trn_hari_libur',{list:'trn_hari_libur',key:'id',create:'POST trn_hari_libur',update:'PUT trn_hari_libur',del:'DELETE trn_hari_libur',
  row:x=>Object.assign({id:x.id,tanggal:AK.d(x.date),deskripsi:x.deskripsi||''},audit(x)),
  body:(r,isNew)=>Object.assign(isNew?{}:{id:r.__api?r.__api.id:r.id},{date:r.tanggal,deskripsi:r.deskripsi}),delBody:r=>({id:r.__api.id})});
 apiMap('/ess_shift',{list:'ess_shift',key:'kode',create:'POST ess_shift',update:'PUT ess_shift',del:'DELETE ess_shift',
  row:x=>Object.assign({kode:x.kode,nama:x.nama,kode_lokasi:x.kode_lokasi||'',nama_lokasi:x.nama_lokasi||''},audit(x)),body:r=>({kode:r.kode,nama:r.nama,kode_lokasi:r.kode_lokasi})});
 const hm=v=>v?String(v).slice(0,5):'';
 apiMap('/ess_shift_detail',{list:'ess_shift_detail',key:'id',create:'POST ess_shift_detail',update:'PUT ess_shift_detail',del:'DELETE ess_shift_detail',
  row:x=>Object.assign({id:x.id,kode_shift:x.kode_shift,nama_shift:x.nama_shift||'',hari:x.hari,waktu_masuk:hm(x.waktu_masuk),waktu_keluar:hm(x.waktu_keluar)},audit(x)),
  body:(r,isNew)=>Object.assign(isNew?{}:{id:r.__api.id},{kode_shift:r.kode_shift,hari:r.hari,waktu_masuk:r.waktu_masuk||null,waktu_keluar:r.waktu_keluar||null}),delBody:r=>({id:r.__api.id})});
 const jk={'P/L':'All',L:'Male',P:'Female'},jkApi={All:'P/L',Male:'L',Female:'P'};
 const ACTB=['is_married','is_plafon_cuti','is_cuti_tidak_dibayar','is_claim_dinas','is_late','is_izin_time','is_present'];
 apiMap('/ess_activity',{list:'ess_activity',key:'kode',create:'POST ess_activity',update:'PUT ess_activity',del:'DELETE ess_activity',
  row:x=>{const o=Object.assign({kode:x.kode,nama:x.nama,kategori:x.kategori||'',max_day:x.max_day==null?'':x.max_day,jenis_kelamin:jk[x.jekel]||x.jekel||'',kode_agama:x.kode_agama||'',nama_agama:x.nama_agama||''},audit(x));ACTB.forEach(k=>o[k]=yn(x[k]));return o},
  body:r=>{const o={kode:r.kode,nama:r.nama,kategori:r.kategori,max_day:num(r.max_day),jekel:jkApi[r.jenis_kelamin]||'P/L',kode_agama:r.kode_agama||null};ACTB.forEach(k=>o[k]=ynN(r[k]));return o}});
 /* Attendance correction: one row per company, saved through the two company settings */
 apiMap('/ess_attendance_correction_setting',{list:'perusahaan',key:'kode',
  row:x=>({kode:x.kode,perusahaan:x.nama,group_bisnis:x.nama_grup_bisnis||'',max_days_back:x.maks_hari_kerja_backdate_absen==null?'':x.maks_hari_kerja_backdate_absen,max_corrections:x.maks_koreksi_absen_per_bulan==null?'':x.maks_koreksi_absen_per_bulan}),
  create:noUpdate('A company is added in Company setup.'),
  update:async r=>{await api('PUT','perusahaan_backdate_absen',{kode:r.kode,maks_hari_kerja_backdate_absen:num(r.max_days_back)});return api('PUT','perusahaan_maks_koreksi_absen',{kode:r.kode,maks_koreksi_absen_per_bulan:num(r.max_corrections)})}});

 /* Upload attendance: rows of trn_activity (last 31 days) shown as taps; the upload converts the design's tap file
    (Employee ID, Date, Time) into the api template (sheet Attendance: nik, waktu_masuk, waktu_keluar; first tap = in, last = out) */
 apiMap('/upload_attendance',{list:async()=>(await api('GET','tmt/attendance',{})).data,key:'id',
  row:x=>({id:x.id,nik:x.nik,nama:x.nama||'',date:x.date,time_in:hm(x.time_in),time_out:hm(x.time_out),activity:x.activity||x.kode_activity||''}),
  after:rows=>{DB.att=[];rows.forEach(r=>{if(r.time_in)DB.att.push({nik:r.nik,date:r.date,time:r.time_in,src:r.activity+' · in'});if(r.time_out)DB.att.push({nik:r.nik,date:r.date,time:r.time_out,src:r.activity+' · out'})});return rows}});
 const b64=bytes=>{let s='';const u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
 window.addEventListener('change',async e=>{if(!e.target||e.target.id!=='attf'||S.v!=='/upload_attendance')return;e.stopImmediatePropagation();e.stopPropagation();
  const file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;
  if(!/\.xlsx$/i.test(file.name)){toast('Only Excel files (.xlsx) can be uploaded.','err');return}
  let rows;try{rows=await xlsxRead(await file.arrayBuffer())}catch(x){toast('This file cannot be read as an Excel workbook.','err');return}
  const bad=[],day={};rows.slice(1).forEach((r,i)=>{const nik=cellS(r[0]),date=upDate(r[1]),time=cellS(r[2]);if(!nik&&!r[1])return;
   if(!nik||!date||!/^\d{1,2}:\d{2}$/.test(time)){bad.push(i+2);return}const k=nik+'|'+date;(day[k]=day[k]||{nik,date,t:[],row:i+2}).t.push(time.padStart(5,'0'))});
  if(bad.length){toast('Fix the file and upload again. Rows with errors (Employee ID empty, date not dd-mm-yyyy or time not HH:MM): '+bad.slice(0,8).join(', '),'err');return}
  const one=Object.values(day).filter(d=>new Set(d.t).size<2);
  if(one.length){toast('Each employee needs an in and an out tap per day. Only one tap: row(s) '+one.slice(0,8).map(d=>d.row).join(', '),'err');return}
  const out=[['Catatan :'],['waktu_masuk dan waktu_keluar harus diisi dengan format YYYY-MM-DD HH:mm:ss dengan tipe cell text'],[],['nik','waktu_masuk','waktu_keluar']]
   .concat(Object.values(day).map(d=>{const t=d.t.slice().sort();return [d.nik,d.date+' '+t[0]+':00',d.date+' '+t[t.length-1]+':00']}));
  if(out.length<5){toast('No attendance rows in this file.','err');return}
  try{const j=await api('POST','upload_attendance',{file:b64(xlsxBuild([{name:'Attendance',rows:out,opt:{textCols:[0,1,2]}}]))});await apiLoad('/upload_attendance',true);render();
   toast((j.message||'Attendance uploaded')+': '+(j.inserted||0)+' added, '+(j.updated||0)+' updated.')}catch(x){toast(esc(x.message),'err')}},true);

 /* ---------- Leave ---------- */
 /* Annual leave balances of a year (trn_plafon_cuti); Generate = POST cron/generate_cuti (one employee or everyone) */
 const lvYear=()=>+(pst('/generate_cuti').yr)||thisYear();
 apiMap('/generate_cuti',{list:async()=>(await api('GET','tmt/leave_balance',{tahun:lvYear()})).data,key:'id',
  row:x=>({id:x.id,nik:x.nik,nama:x.nama||'',tahun:+String(x.date).slice(0,4),tahun_jatah:+String(x.date).slice(0,4)-1,ent:+x.amount,taken:+x.terpakai,
   note:'Valid until '+dfmt(x.exp_date)+(x.loan_amount?' · borrowed '+x.loan_amount:'')}),
  after:rows=>{DB.leaveBal=rows;return rows}});
 ACT.genleave=()=>{const y=+$('#gly').value||thisYear(),n=$('#gle').value;pst('/generate_cuti').yr=y;
  api('POST','cron/generate_cuti',Object.assign({tahun:y},n?{nik:n}:{})).then(async j=>{await apiLoad('/generate_cuti',true);render();
   const c=v=>Array.isArray(v)?v.length:(+v||0);toast('Leave '+y+': '+c(j.success_list)+' generated, '+c(j.skipped_existing)+' already existed, '+c(j.skipped_invalid)+' not eligible.')})
   .catch(e=>{render();toast(esc(e.message),'err')})};

 /* Schedule leave & absence: the ESS leave (trn_cuti) and permit (trn_izin) requests. Entering, approving and posting
    leave for an employee is not available on the server yet (the ESS app does it with the balance allocation);
    a pending request can be canceled here. */
 const LVST={Pending:'Open','Approved Leader':'Approved',Approved:'Posted',Rejected:'Rejected',Canceled:'Canceled','Cancel Requested':'Approved'};
 apiMap('/leave_schedule',{list:async()=>(await api('GET','tmt/leave_transactions',{tahun:thisYear()})).data,key:'id',
  row:x=>({id:x.type+'-'+x.id,no_cuti:(x.type==='cuti'?'CT/':'IZ/')+x.id,nik:x.nik,nama:x.nama||'',jenis:x.activity||x.kode_activity||'',hari:x.start_time?(x.start_time||'').slice(0,5)+'–'+(x.end_time||'').slice(0,5):'Full Day',
   mulai:x.start_date||'',akhir:x.end_date||'',jumlah:x.jumlah,ket:x.reason||'',status:LVST[x.status]||x.status,ess_status:x.status,canceled_reason:x.canceled_reason||'',rejected_reason:x.rejected_reason||'',
   created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),created_by:x.created_by||'',updated_by:x.updated_by||''}),
  create:noUpdate('Leave is entered by the employee in the ESS app. Entering leave for an employee here is not connected to the server yet.'),
  update:noUpdate('Leave requests are changed by the employee in the ESS app.')});
 const _trxDoTmt=trxDo;trxDo=function(route,ids,act,reason){
  if(route!=='/leave_schedule'||!APIMAP[route])return _trxDoTmt.apply(this,arguments);
  S.modal=null;const P=pst(route);P.sel=new Set();
  if(act!=='Cancel'){render();toast(act+' is done by the superior in the ESS / MSS app; it is not available here.','err');return}
  (async()=>{let ok=0;const err=[];for(const id of ids){const r=rowOf(route,id);if(!r)continue;const a=r.__api;
   try{await api('PATCH','tmt/leave_transactions/cancel',{type:a.type,id:a.id,reason:reason||'Canceled by HR'});ok++}catch(e){err.push(r.no_cuti+': '+e.message)}}
   await apiLoad(route,true);render();toast(ok+' record(s) cancelled.'+(err.length?' '+esc(err.slice(0,2).join('; ')):''),err.length?'err':undefined)})()};

 /* ---------- Medical ---------- */
 const gender={'P/L':'All',L:'Male',P:'Female'};
 const MTB=[['is_married','is_married'],['is_proporsional','is_propotional'],['is_spouse','is_spouse'],['is_trn_plafon','is_trn_plafon'],['limit_by_lifetime','limit_by_lifetime'],['is_waiting','is_waiting'],['is_many','is_many']];
 apiMap('/ess_medical_type',{list:'ess_medical_type',key:'kode',create:'POST ess_medical_type',update:'PUT ess_medical_type',del:'DELETE ess_medical_type',
  row:x=>{const o=Object.assign({kode:x.kode,medical_type:x.medical_type,kode_format:x.kode_format||'',gender:gender[x.gender]||x.gender||'',plafon_lifetime:x.plafon_lifetime,is_child:yn(+x.is_child>0)},audit(x));MTB.forEach(([s,a])=>o[s]=yn(x[a]));return o},
  /* is_child holds the number of children covered: Yes keeps the stored number (3 when there was none) */
  body:(r,isNew,old)=>{const prev=old&&old.__api?+old.__api.is_child:0;const o={kode:r.kode,medical_type:r.medical_type,kode_format:r.kode_format,gender:jkApi[r.gender]||'P/L',plafon_lifetime:num(r.plafon_lifetime),
   is_child:ynN(r.is_child)?(prev>0?prev:3):0};MTB.forEach(([s,a])=>o[a]=ynN(r[s]));return o}});
 /* Medical limit: the level is a job level group (mst_grup_tingkat_jabatan), offered from GET system_org/jl_group */
 let JLG=null;
 apiMap('/ess_medical_plafon',{list:async()=>{if(!JLG)try{JLG=apiRows(await api('GET','system_org/jl_group',{limit:1000}))}catch(e){JLG=[]}return apiAll('ess_medical_plafon')},key:'id',
  create:'POST ess_medical_plafon',update:'PUT ess_medical_plafon',del:'DELETE ess_medical_plafon',
  row:x=>Object.assign({id:x.id,kode_medical:x.kode_medical,nama_medical_type:x.nama_medical_type||'',level:x.level,nama_group_jabatan:x.nama_group_jabatan||((JLG||[]).find(g=>g.kode===x.level)||{}).nama||'',
   plafon:x.plafon,plafon_proporsional:yn(x.plafon_proporsional),start_date:AK.d(x.start_date),end_date:AK.d(x.end_date)},audit(x)),
  after:rows=>{const f=(CFG['/ess_medical_plafon'].F||[]).find(x=>x.k==='level');if(f&&JLG&&JLG.length){f.type='sel';f.opts=JLG.map(g=>g.kode);f.map=[]}return rows},
  body:(r,isNew)=>Object.assign(isNew?{}:{id:r.__api.id},{kode_medical:r.kode_medical,level:r.level,plafon:num(r.plafon),plafon_proporsional:ynN(r.plafon_proporsional),start_date:r.start_date}),delBody:r=>({id:r.__api.id})});
 apiMap('/ess_kelas_kamar',{list:'ess_kelas_kamar',key:'kode',create:'POST ess_kelas_kamar',update:'PUT ess_kelas_kamar',del:'DELETE ess_kelas_kamar',
  row:x=>Object.assign({kode:x.kode,nama:x.nama,rank:x.rank},audit(x)),body:r=>({kode:r.kode,nama:r.nama,rank:num(r.rank)})});
 apiMap('/ess_expense',{list:'ess_expense',key:'kode',create:'POST ess_expense',update:'PUT ess_expense',del:'DELETE ess_expense',
  row:x=>Object.assign({kode:x.kode,nama:x.nama,kode_medical_type:x.kode_medical_type,nama_medical_type:x.nama_medical_type||''},audit(x)),
  body:r=>({kode:r.kode,nama:r.nama,kode_medical_type:r.kode_medical_type})});
 /* Medical template: this form edits the header; lines, criteria and employees are kept from the stored version */
 apiMap('/ess_medical_template',{list:'ess_medical_template',key:'kode',
  row:x=>Object.assign({kode:x.kode,name:x.nama,effective_date:AK.d(x.tanggal_efektif),validity:x.masa_berlaku_tahun,lines:x.jumlah_detail,nik_count:x.jumlah_karyawan_nik,
   regen_pcn:yn(x.regenerate_pcn),regen_family:yn(x.regenerate_keluarga),status:AK.toS(x.aktif),updated_at:AK.dt(x.updated_at),updated_by:x.updated_by||''}),
  create:async r=>{try{return await api('POST','ess_medical_template',{kode:r.kode,nama:r.name,tanggal_efektif:r.effective_date,masa_berlaku_tahun:num(r.validity),regenerate_pcn:ynN(r.regen_pcn),regenerate_keluarga:ynN(r.regen_family),assignment:{},detail:[]})}
   catch(e){const er=e.body&&e.body.error;throw new Error(er&&er.length?er.join(' · '):e.message)}},
  update:async(r,vals,old)=>{const a=old.__api;let res;
   const head=['name','effective_date','validity','regen_pcn','regen_family'].some(k=>String(r[k])!==String(old[k]));
   if(head){const t=(await api('GET','ess_medical_template',{kode:a.kode})).data;
    const body={kode:t.kode,nama:r.name,tanggal_efektif:r.effective_date,masa_berlaku_tahun:num(r.validity),regenerate_pcn:ynN(r.regen_pcn),regenerate_keluarga:ynN(r.regen_family),assignment:t.assignment,
     detail:(t.detail||[]).map(d=>{const o=Object.assign({},d);['id','id_template_medical','created_at','updated_at','created_by','updated_by'].forEach(k=>delete o[k]);return o})};
    try{res=await api('POST','ess_medical_template',body)}catch(e){const er=e.body&&e.body.error;throw new Error(er&&er.length?er.join(' · '):e.message)}}
   if(r.status&&r.status!==old.status)res=await api('PUT','ess_medical_template_status',{kode:a.kode,aktif:AK.toN(r.status)});
   return res||{message:'Nothing changed'}},
  reload:['/ess_medical_template_assignment']});
 apiMap('/ess_medical_template_assignment',{list:'ess_medical_template_assignment',key:'id',
  row:x=>({id:x.id,nik:x.nik,employee:x.nama||'',template:x.kode,template_name:x.nama_template||'',effective_date:AK.d(x.tanggal_efektif),template_status:AK.toS(x.aktif),assigned_at:AK.dt(x.created_at),assigned_by:x.created_by||''}),
  create:async r=>api('POST','ess_medical_template_assignment',{kode:r.template,nik:[r.nik]}),
  update:async(r,v,old)=>{if(old.template===r.template&&old.nik===r.nik)return {message:'Nothing changed'};const j=await api('POST','ess_medical_template_assignment',{kode:r.template,nik:[r.nik]});
   await api('DELETE','ess_medical_template_assignment',{kode:old.template,nik:[old.nik]});return j},
  del:async r=>api('DELETE','ess_medical_template_assignment',{kode:r.__api.kode,nik:[r.__api.nik]}),reload:['/ess_medical_template']});
 /* Generate medical log; Unposting = un-post a re-generate run */
 apiMap('/log_generate_medical',{list:{path:'log_generate_medical',pageSize:200},key:'id',
  row:x=>({id:x.id,year:x.tahun,trigger:x.trigger==='regenerate'?'Re-generate':x.trigger==='manual'?'Manual':x.trigger,status:x.unposted_at?'Unposted':x.status==='success'?'Posted':x.status,
   reference:x.referensi||'',created_n:x.generated,already_had:x.skipped_existing,skipped:x.skipped_invalid,no_template:x.no_template,templates:(x.template||[]).map(t=>t.kode_template).join(', '),
   run_at:AK.dt(x.created_at),run_by:x.created_by||'',unposted_at:AK.dt(x.unposted_at),unposted_by:x.unposted_by||'',pesan:x.pesan||''})});
 const ROWAPI={'/log_generate_medical':{Unposting:r=>api('PATCH','tmt/log_generate_medical/unpost',{id:r.__api.id})},
  '/ess_medical_template_assignment':{Remove:r=>api('DELETE','ess_medical_template_assignment',{kode:r.__api.kode,nik:[r.__api.nik]})},
  '/dinas_golden_ticket':{Deactivate:r=>AK.toN(r.status)?api('DELETE','dinas_golden_ticket/'+r.id):api('PUT','dinas_golden_ticket/'+r.id,{active:true})},
  '/dinas_target_access':{Deactivate:r=>AK.toN(r.status)?api('DELETE','dinas_target_access/'+r.id):api('PUT','dinas_target_access/'+r.id,{active:true})}};
 Object.keys(ROWAPI).forEach(rt=>Object.keys(ROWAPI[rt]).forEach(x=>{const prev=ROWX[x];ROWX[x]=(r,row)=>{if(r!==rt||!APIMAP[r]||!row)return prev(r,row);
  ROWAPI[rt][x](row).then(async j=>{await apiLoad(r,true);await Promise.all(((APIMAP[r]||{}).reload||[]).map(z=>apiLoad(z,true)));render();toast((j&&j.message)||x+' done.')}).catch(e=>toast(esc(e.message),'err'))}}));

 /* Medical balance per employee and year (saldo_medical); Generate = POST cron/generate_medical */
 const medYear=()=>+(pst('/generate_medical').yr)||thisYear();
 apiMap('/generate_medical',{list:{path:'saldo_medical',pageSize:50,get q(){return {tahun:medYear()}}},key:'nik',
  row:x=>({id:x.nik,nik:x.nik,nama:x.nama||'',tahun:medYear(),template:(x.template||[]).map(t=>t.kode).join(', '),lim:x.total_amount,used:x.total_used,sisa:x.total_sisa,saldo:x.saldo||[]}),
  after:rows=>{DB.medBal=rows;return rows}});
 V.genmed=route=>{const P=pst(route),y=medYear(),q=(P.q||'').toLowerCase(),L=(DB.medBal||[]).filter(b=>!q||(b.nik+b.nama).toLowerCase().includes(q)),pg=pager(route,L.length);
  const T=[];L.forEach(b=>b.saldo.forEach(s=>{if(!T.includes(s.medical_type||s.kode_medical))T.push(s.medical_type||s.kode_medical)}));
  const cols=[['NIK'],['Employee'],['Template']].concat(T.map(t=>[t+' (Remaining / Limit)'])).concat([['Total Limit','',1],['Used','',1],['Remaining','',1]]);
  return ph('Generate Medical Balance','',B('Re-generate Employee','gmre',{i:'refresh'})+B('Generate','genmed',{p:1,i:'play'})+B('Export Excel','gmexp',{i:'dl'}))+'<section class="card" style="overflow:hidden"><div class="tbar"><div class="row">'+sbar(route,'Search NIK or name...')+'<label class="row small mut" for="gmy">Year<input id="gmy" type="number" data-chg="gmy" value="'+y+'" style="width:110px"></label></div><b>Balances ('+L.length+')</b></div>'+
  simpleTable(cols,L.slice(pg.s,pg.s+pg.n),(r,c)=>{const i=cols.indexOf(c);if(i===0)return r.nik;if(i===1)return esc(r.nama);if(i===2)return esc(r.template);
   if(i>=3&&i<3+T.length){const S_=r.saldo.filter(s=>(s.medical_type||s.kode_medical)===T[i-3]);if(!S_.length)return '<span class="mut">—</span>';const a=S_.reduce((t,s)=>t+ +s.amount,0),u=S_.reduce((t,s)=>t+ +s.used,0);return '<span class="num">'+rp(a-u)+' / '+rp(a)+'</span>'}
   const k=i-3-T.length;return rp(k===0?r.lim:k===1?r.used:r.sisa)})+pg.html+'</section>'};
 const _gmy=CHG.gmy;CHG.gmy=el=>{_gmy(el);apiLoad('/generate_medical',true).then(render)};
 const genMed=(nik)=>{const y=medYear();return api('POST','cron/generate_medical',Object.assign({tahun:y},nik?{nik}:{})).then(async j=>{S.modal=null;await Promise.all([apiLoad('/generate_medical',true),apiLoad('/log_generate_medical',true)]);render();
  const c=v=>Array.isArray(v)?v.length:(+v||0);toast(j.message||('Medical balance '+y+': '+c(j.generated)+' generated, '+c(j.skipped_existing)+' already had, '+c(j.no_template)+' without template.'))}).catch(e=>{S.modal=null;render();toast(esc(e.message),'err')})};
 ACT.genmed=()=>genMed('');
 ACT.gmreok=()=>{const n=$('#cfin').value;if(!n){toast('Select an employee.','err');return}genMed(n)};
 ACT.gmexp=()=>{const y=medYear();offerCsv('medical balance '+y,toCsv(['NIK','Employee','Template','Medical Type','Holder','Limit','Used','Remaining','Start','Expiry'],
  [].concat(...(DB.medBal||[]).map(b=>b.saldo.map(s=>[b.nik,b.nama,s.kode_template||'',s.medical_type||s.kode_medical,s.nama_keluarga||'Employee',s.amount,s.used,s.sisa,s.start_date,s.exp_date])))))};

 /* Medical request / process: every claim of the year (tmt/medical_claims). Waiting HR = Submitted (to process). */
 const HUB={Suami:'Husband',Istri:'Wife',Anak:'Child'},HUBAPI={Husband:'Suami',Wife:'Istri',Child:'Anak'},PENY={};
 const MEDST={'Waiting HR':'Submitted'};
 apiMap('/ess_medical_request',{list:async()=>(await api('GET','tmt/medical_claims',{tahun:thisYear()})).data,key:'id',deps:['/ess_expense','/ess_medical_type'],
  row:x=>({id:x.id,request_no:x.id,nik:x.nik,kode_medical_type:x.kode_medical_type,medical_type:x.medical_type||x.kode_medical_type,nama_pasien:x.nama_pasien||'',hubungan:x.hubungan_keluarga?(HUB[x.hubungan_keluarga]||x.hubungan_keluarga):'Employee',
   perusahaan:x.nama_perusahaan||'',level:x.tingkat_jabatan||'',jabatan:x.nama_jabatan||'',tgl_dokumen:AK.d(x.tgl_dokumen),diagnosa:x.diagnosa||'',hari:x.hari==null?'':x.hari,biaya_kamar:x.actual_biaya_kamar||0,
   klaim_total:x.klaim_total,klaim_penyesuaian:PENY[x.id]!=null?PENY[x.id]:(x.klaim_total_penyesuaian==null?'':x.klaim_total_penyesuaian),rejected_reason:x.rejected_reason||'',status:MEDST[x.status]||x.status,
   attachment:(x.image||[]).length?(x.image||[]).length+' file(s)':'',created_at:AK.dt(x.created_at),updated_at:AK.dt(x.updated_at),created_by:x.created_by||'',updated_by:x.updated_by||''}),
  /* one claim line on the first expense of the medical type; a family patient is matched by name */
  create:async r=>{const ex=(DB['/ess_expense']||[]).find(e=>e.kode_medical_type===r.kode_medical_type);if(!ex)throw new Error('No expense is set up for medical type '+r.kode_medical_type+' (ESS Expense).');
   let id_keluarga=null;if(r.hubungan&&r.hubungan!=='Employee'){const f=apiRows(await api('GET','family_member',{nik:r.nik}));const m=f.find(x=>String(x.nama_keluarga||x.nama||'').toLowerCase()===String(r.nama_pasien).toLowerCase())||f.find(x=>(x.relasi||'')===HUBAPI[r.hubungan]);
    if(!m)throw new Error('Family member '+r.nama_pasien+' not found for '+r.nik+'.');id_keluarga=m.id}
   return api('POST','medical',{nik:r.nik,kode_medical_type:r.kode_medical_type,tgl_dokumen:r.tgl_dokumen,pembayaran_muka:'Employee',diagnosa:r.diagnosa,id_keluarga,hari:num(r.hari),actual_biaya_kamar:num(r.biaya_kamar),
    detail:[{kode_expense:ex.kode,jumlah_klaim:num(r.klaim_total)}]})},
  update:noUpdate('A submitted claim is revised in Medical Process.'),reload:['/ess_medical_claim']});
 apiMap('/ess_medical_claim',{list:async()=>{await apiLoad('/ess_medical_request',true);return (DB['/ess_medical_request']||[]).map(r=>r.__api)},key:'id',
  row:x=>APIMAP['/ess_medical_request'].row(x),
  /* the adjusted amount is sent with Approve */
  update:async(r)=>{PENY[r.id]=num(r.klaim_penyesuaian);return {message:'Adjusted claim kept; it is saved when the claim is approved.'}},
  bulk:{Approve:async R=>{for(const r of R){await api('POST','approved_medical',{id:r.id,klaim_penyesuaian:r.klaim_penyesuaian===''||r.klaim_penyesuaian==null?r.klaim_total:r.klaim_penyesuaian});delete PENY[r.id]}return {message:R.length+' claim(s) approved.'}},
   Reject:async(R,reason)=>{for(const r of R)await api('POST','rejected_medical',{id:r.id,reason});return {message:R.length+' claim(s) rejected.'}},
   Revise:async()=>{throw new Error('Revising claim lines is done in the claim detail of the ESS app; set the adjusted amount with Edit, then Approve.')}}});

 /* ---------- Business trip ---------- */
 const TRIPST={'Pending Superior':'Waiting Leader','Pending OM':'Pending OM',Approved:'Approved by Manager',Rejected:'Rejected by Leader',Canceled:'Canceled by Employee',Finished:'Closed'};
 const book=s=>!s?'—':s.state==='not_booked'?'Not booked':s.state==='issued'?'Issued':s.state==='none'?'—':'Booked';
 apiMap('/ess_dinas_reservation',{list:{path:'trn_dinas',pageSize:100},key:'id',deps:['/ess_dinas_request_type','/ess_dinas_trip_type','/ess_dinas_route_type'],
  row:x=>({id:x.id,no:x.id,nik:x.nik||'',nama:x.nama_employee||x.nama_requester||'',request_type:x.nama_request_type||'',trip_type:x.nama_trip_type||'',route_type:x.nama_route_type||'',
   origin:x.nama_origin_city||x.origin_city||'',destination:String(x.route||'').split(' - ').slice(1).join(' - '),route:x.route||'',start_date:x.start_date,end_date:x.end_date,deskripsi:x.purpose||'',
   status:TRIPST[x.status]||x.status,transport:x.is_transport?book(x.transport_summary):'—',hotel:x.is_hotel?book(x.hotel_summary):'—',created_at:AK.dt(x.created_at),created_by:x.created_by||''}),
  create:async r=>{const k=(rt,v)=>refKode(rt,v),city=v=>{const c=(DB['/kota']||[]).find(o=>o.nama===v||o.kode===v);return c?c.kode:v};
   return api('POST','trn_dinas',{nik:r.nik,start_date:r.start_date,end_date:r.end_date,purpose:r.deskripsi,deskripsi:r.deskripsi,kode_request_type:k('/ess_dinas_request_type',r.request_type),
    kode_trip_type:k('/ess_dinas_trip_type',r.trip_type),kode_route_type:k('/ess_dinas_route_type',r.route_type),
    destinations:[{origin_city:city(r.origin),destination_city:city(r.destination),departure_date:r.start_date,return_date:r.end_date,passengers:['employee'],transports:[],hotels:[]}]})},
  update:noUpdate('A trip is changed in Accommodation & Transport.')});
 apiMap('/ess_transport_accommodation',{list:async()=>{await apiLoad('/ess_dinas_reservation',true);return []}});
 const tripErr=a=>()=>toast(a,'err');
 ACT.tripok=tripErr('The superior approves business trips in MSS; approving is not available here.');
 ACT.triprej=tripErr('The superior rejects business trips in MSS; rejecting is not available here.');
 ACT.rsch=()=>api('GET','dinas_request/reschedule/approvals',{}).then(j=>{const L=apiRows(j);openModal({k:'info',t:'Reschedule Approvals',b:L.length?'<p>'+L.length+' reschedule request(s) are waiting. They are decided in the trip detail of the ESS app.</p>':'<p class="mut">No reschedule request is waiting for approval.</p>'})}).catch(e=>toast(esc(e.message),'err'));
 const tripAct=(fn,msg)=>id=>{const t=rowOf('/ess_dinas_reservation',id);if(!t)return;fn(t).then(async j=>{await apiLoad('/ess_dinas_reservation',true);render();toast((j&&j.message)||t.no+' '+msg)}).catch(e=>toast(esc(e.message),'err'))};
 ACT.tripcan=tripAct(t=>api('PATCH','dinas_request/cancel',{id:t.id,reason:'Canceled from web HRIS'}),'canceled.');
 ACT.accclose=tripAct(t=>api('POST','finish_dinas',{id:t.id,actual_return_date:t.end_date&&t.end_date<today()?t.end_date:today()}),'closed.');
 ACT.accbook=ACT.accissue=tripErr('Booking and issuing need the operator, schedule and price of each ticket or room; this simplified screen cannot send them yet.');

 /* Leave policy and leave entitlement adjustments have no table yet: they stay on sample data */
})()}
