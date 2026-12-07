/* ===== Local UAT: load the migration package (scripts/uat-import.mjs -> prototype/uat/package.json) =====
 * Only in the UAT environment (dist-review/index-uat.html, `npm run uat`) and only when build.mjs put UAT_PKG in it.
 * On the first start with a new package: demo employees and transactions are cleared (startUAT, 36-uat), then every
 * master sheet that has rows replaces that master (stored with applyVals/addRow, as if saved on the screen), the
 * employees of E01 and the users of E18 are added. After that the data is the UAT's own: changes stay in this browser
 * until a new package is imported (another workbook) or "Reset sample data" is used. */
const uatPkgOn=()=>typeof UAT_PKG!=='undefined'&&!!UAT_PKG&&IS_UAT;
/* only when no package was ever loaded: another package version never replaces the data that is already in use */
const uatPkgNeeded=()=>uatPkgOn()&&!(DB.__uat&&DB.__uat.pkgVer);
function uatPkgApply(){const P=UAT_PKG,warn=[];startUAT();
 /* masters */
 (P.masters||[]).forEach(m=>{const c=CFG[m.route];if(!c||!m.rows.length)return;const ds=dsOf(m.route);DB[ds]=[];
  m.rows.forEach(v=>{const r={};applyVals(c,r,Object.assign({},v));if(m.route==='/komponen_gaji')['pph21','kode_komponen_pph'].forEach(k=>{if(v[k]!==undefined)r[k]=v[k]});/* now edited in the PPh 21 Template, not in the item form */if(v.__status){const k=c.stc||(c.C||[]).some(x=>x.k==='status')?'status':'aktif';r[k]=v.__status}addRow(ds,r);r.created_by='Migration'});
  DB[ds].reverse();DB[ds].forEach((r,i)=>{r.id=i+1})});
 (DB['/trn_department']||[]).forEach(r=>{r.id_trn_department=r.id});
 /* employees */
 const nm=(route,code)=>{if(code===''||code==null)return '';const x=refFind(route,code);return x?(x.nama||''):String(code)};
 DB['/personal_data_center']=(P.employees||[]).map((e,i)=>{const d=refFind('/department',e.kode_department)||{};return {
  id:i+1,nik:e.nik,nama:e.nama,status:e.status||'Active',
  posisi:nm('/posisi',e.kode_posisi),kode_posisi:e.kode_posisi||'',department:nm('/department',e.kode_department),kode_department:e.kode_department||'',
  tingkat_jabatan:nm('/tingkat_jabatan',e.kode_tingkat_jabatan),kode_tingkat_jabatan:e.kode_tingkat_jabatan||'',tipe_karyawan:nm('/tipe_karyawan',e.kode_tipe_karyawan),kode_tipe_karyawan:e.kode_tipe_karyawan||'',
  tipe_organisasi:d.nama_tipe_organisasi||'',kode_tipe_organisasi:d.kode_tipe_organisasi||'',
  lokasi_payroll:nm('/lokasi',e.kode_lokasi_payroll),kode_lokasi_payroll:e.kode_lokasi_payroll||'',lokasi_fisik:nm('/lokasi',e.kode_lokasi_fisik),kode_lokasi_fisik:e.kode_lokasi_fisik||'',
  kode_perusahaan:e.kode_perusahaan||'',nama_perusahaan:nm('/perusahaan',e.kode_perusahaan),
  tanggal_bergabung:e.tanggal_bergabung||'',tanggal_awal:e.tanggal_awal||e.tanggal_bergabung||'',tanggal_resign:e.tanggal_resign||'',kode_terminasi:e.kode_terminasi||'',
  jenis_kelamin:e.jenis_kelamin||'',tanggal_lahir:e.tanggal_lahir||'',tempat_lahir:nm('/kota',e.kode_kota_lahir),
  status_pernikahan:nm('/status_pernikahan',e.kode_status_pernikahan),kode_status_pernikahan:e.kode_status_pernikahan||'',agama:nm('/agama',e.kode_agama),kode_agama:e.kode_agama||'',
  etnis:nm('/etnis',e.kode_etnis),kode_etnis:e.kode_etnis||'',kewarganegaraan:nm('/negara',e.kode_negara),golongan_darah:e.golongan_darah||'',tenaga_asing:e.tenaga_asing||'No',
  nik_lama:e.nik_lama||'',email_kantor:e.email_kantor||'',email_pribadi:e.email_pribadi||'',no_telp_1:e.no_telp_1||'',no_telp_2:'',no_telp_rumah:e.no_telp_rumah||'',
  alamat_ktp:e.alamat_ktp||'',alamat_domisili:e.alamat_domisili||'',kode_pos:e.kode_pos||'',homebase:nm('/lokasi',e.kode_homebase),cost_center:e.cost_center||'',
  kontrak_awal:e.kontrak_awal||'',kontrak_akhir:e.kontrak_akhir||'',poh:e.poh||'',poh_name:nm('/kota',e.poh),atasan:e.atasan||'',npwp:'',upah:'',
  created_at:nowS(),created_by:'Migration',updated_at:''}});
 try{uatPkgMore(P,warn)}catch(err){console.error(err);warn.push('Employee details / salary history: '+err.message)}
 /* user groups (M43) and users (E18): a group code that is not in the list is matched by name (ADMIN -> Administrator) */
 umSeed();const G=DB.um.groups;
 (P.groups||[]).forEach(g=>{const x=G.find(y=>y.kode===g.kode);if(x){x.nama=g.nama||x.nama}else{const t=G.find(y=>y.type==='Ordinary')||G[0];const n=JSON.parse(JSON.stringify(t));n.kode=g.kode;n.nama=g.nama||g.kode;n.member=[];G.push(n);warn.push('User group '+g.kode+' added with the rights of '+t.nama)}});
 const grp=c=>{const s=String(c||'').toUpperCase();return G.find(y=>String(y.kode).toUpperCase()===s)||G.find(y=>String(y.nama).toUpperCase()===s)||G.find(y=>s&&(String(y.nama).toUpperCase().startsWith(s)||s.startsWith(String(y.kode).toUpperCase())))};
 const keep=DB.um.users.filter(u=>u.uid==='admin');
 DB.um.users=(P.users||[]).map(u=>{const g=grp(u.group);if(g&&g.kode!==u.group)warn.push('User '+u.uid+': group "'+u.group+'" read as '+g.kode+' ('+g.nama+')');if(!g)warn.push('User '+u.uid+': group "'+u.group+'" not found');
  return {uid:u.uid,nama:u.nama,nik:u.nik,group:g?g.kode:(G[0]||{}).kode,adminView:/all/i.test(u.adminView)?'All':'Own Group',email:u.email||'',initiator:'Migration',pwd:DEMO_PWD,status:'Active',failed:0,exMenu:[],exMenuRel:[],exData:{add:{loc:[],jl:[]},rem:{loc:[],jl:[]}},created_at:nowS()}})
  .concat(keep.filter(k=>!(P.users||[]).some(u=>u.uid===k.uid)));
 DB.__uat={started:nowS(),by:'Migration',pkg:P.source+' ('+P.ver+')',pkgVer:P.ver,warn};
 try{audit({action:'System',route:'/uat_data',record:'Migration package '+P.ver,detail:(P.employees||[]).length+' employee(s), '+(P.masters||[]).filter(m=>m.rows.length).length+' master list(s) from '+P.source})}catch(e){}
 save()}
/* E02–E16 and the salary history: profile sections, salary, recurring income, salary template, tax and BPJS mapping, leave,
 * work location history, Salary by Criteria, posted payroll / THR / bonus runs and the inputs of the month to process */
function uatPkgMore(P,warn){if(typeof paySetupSeed==='function')paySetupSeed();const E_=new Map(EMP().map(e=>[e.nik,e])),nm=(r,c)=>c===''||c==null?'':(nmOf(r,c)||String(c)),now=nowS(),ids=L_=>{L_.forEach((r,i)=>{r.id=i+1});return L_};
 const sec=['family','education','training','language','exorg','jobexp','idcard','skill','jobh','salary','benefit','med','leave','career','oattr','ostat','docs'];
 DB.__x={};E_.forEach((e,nik)=>{const X={};sec.forEach(k=>X[k]=[]);const p=(P.prof||{})[nik]||{};
  (p.family||[]).forEach(f=>X.family.push({rel:f.rel,nama:f.nama,jk:f.jk,tmp:f.tmp,tgl:f.tgl,hidup:f.hidup,kawin:f.kawin,kerja:f.kerja,pek:f.pek,pend:'',siswa:f.siswa,tanggungan:f.tanggungan,kes:f.kes,urut:f.urut}));
  (p.education||[]).forEach(o=>X.education.push({tipe:o.tipe,jenjang:nm('/jenjang_pendidikan',o.jenjang),jurusan:nm('/jurusan_pendidikan',o.jurusan),inst:nm('/institusi_pendidikan',o.inst),kota:o.kota,mulai:o.mulai,lulus:o.lulus,ipk:o.ipk,no:o.no,hasil:o.hasil,terakhir:o.terakhir}));
  (p.idcard||[]).forEach(o=>X.idcard.push({tipe:nm('/id_card_type',o.tipe),no:o.no,terbit:o.terbit,seumur:o.seumur,exp:o.seumur==='Yes'?'':o.exp,file:''}));
  (p.jobexp||[]).forEach(o=>X.jobexp.push(o));
  (p.jobh||[]).forEach(o=>X.jobh.push({pcn:o.pcn||('MIG/'+nik),tgl:o.efektif,efektif:o.efektif,tipe:nm('/pcn_type',o.tipe),jab:nm('/posisi',o.jab),lvl:nm('/tingkat_jabatan',o.lvl),org:nm('/department',o.org),lok:nm('/lokasi',o.lok),etype:nm('/tipe_karyawan',o.etype),ket:o.ket}));
  (p.ostat||[]).forEach(o=>{X.ostat.push({st:nm('/other_status_type',o.st),mulai:o.mulai,akhir:o.akhir,ket:[o.val,o.ket].filter(Boolean).join(' · ')});if(o.st==='POH'&&o.val&&!e.poh_name)e.poh_name=o.val});
  (p.oattr||[]).forEach(o=>X.oattr.push({kat:nm('/other_attribute_type',o.kat),attr:o.attr,qty:o.qty,uom:o.uom,ket:o.ket}));
  const S_=((P.salary||{})[nik]||[]).slice().sort((a,b)=>String(a.eff).localeCompare(String(b.eff)));
  S_.forEach((s,i)=>X.salary.push({no:'MIG/'+nik+'/'+(i+1),tgl:s.eff,efektif:s.eff,tpl:nm('/template_gaji',s.tpl),tipe:'Migration',gaji:s.basic,st:i===S_.length-1?'Current':'Not Active',ket:s.ket}));
  if(S_.length)e.upah=S_[S_.length-1].basic;
  const b=(P.bank||{})[nik];if(b){e.kode_bank=b.bank;e.bank=nm('/bank',b.bank);e.no_rekening=b.acc;e.nama_rekening=b.holder}
  const t=(P.tax||{})[nik];if(t&&t.npwp)e.npwp=t.npwp;
  DB.__x[nik]=X});
 const base=e=>({nik:e.nik,name:e.nama,join_date:e.tanggal_bergabung,resign_date:e.tanggal_resign||'',company:e.nama_perusahaan,location:e.lokasi_payroll,job_level:e.tingkat_jabatan,employment_type:e.tipe_karyawan,created_at:now,created_by:'Migration'});
 DB['/salary_by_schedule']=ids((P.sched||[]).filter(s=>E_.has(s.nik)&&s.amt).map((s,i)=>{const e=E_.get(s.nik);return {nomor:'MIG/SBS/'+String(i+1).padStart(4,'0'),nik:s.nik,nama_lengkap:e.nama,kode_komponen_gaji:s.kode,nama_komponen_gaji:nm('/komponen_gaji',s.kode),tanggal_awal:s.start||e.tanggal_bergabung,tanggal_akhir:s.end||'',interval_per_periode:s.interval||1,upah_per_periode:s.amt,tanggal_eliminasi:'',eliminated_reason:'',status:'Posted',aktif:'Active',created_at:now,created_by:'Migration',sumber:s.src||''}}));
 DB['/employee_template_gaji']=ids(Object.entries(P.tplMap||{}).filter(([n])=>E_.has(n)).map(([n,t])=>{const tp=refFind('/template_gaji',t.template_code)||(DB['/template_gaji']||[]).find(x=>String(x.nama).toUpperCase()===String(t.template_code).toUpperCase())||{};
  return Object.assign(base(E_.get(n)),{template_code:tp.kode||t.template_code,salary_template:tp.nama||t.template_code,effective_date:t.effective_date})}));
 const tx=Object.entries(P.tax||{}).filter(([n])=>E_.has(n));
 DB['/employee_ptkp']=ids(tx.filter(([,t])=>t.ptkp).map(([n,t])=>Object.assign(base(E_.get(n)),{start_date:t.eff||E_.get(n).tanggal_bergabung,mapped_ptkp_type:t.ptkp,mapping:'Matched'})));
 DB['/employee_template_pph']=ids(tx.filter(([,t])=>t.tpl).map(([n,t])=>Object.assign(base(E_.get(n)),{effective_date:t.eff||E_.get(n).tanggal_bergabung,mapped_pph_template:t.tpl,mapping:'Matched'})));
 DB['/employee_kpp']=ids(tx.filter(([,t])=>t.kpp).map(([n,t])=>Object.assign(base(E_.get(n)),{start_date:t.eff||E_.get(n).tanggal_bergabung,mapped_kpp:t.kpp,mapping:'Matched'})));
 const bp=Object.entries(P.bpjs||{}).filter(([n])=>E_.has(n));
 DB['/employee_bpjs_tk']=ids(bp.map(([n,b])=>Object.assign(base(E_.get(n)),{npp:b.npp,start_date:b.tk_date,end_date:'',member_no:b.tk_no,membership_date:b.tk_date,end_of_membership:'',mapped_bpjs_tk:b.tk_tpl,mapped_npp:b.npp,membership:b.tk_off?'Inactive':'Active',mapping:'Matched'})));
 DB['/employee_bpjs_kesehatan']=ids(bp.map(([n,b])=>Object.assign(base(E_.get(n)),{bu:b.bu,start_date:b.kes_date,end_date:'',member_no:b.kes_no,membership_date:b.kes_date,end_of_membership:'',mapped_bpjs_kesehatan_template:b.kes_tpl,membership:b.kes_off?'Inactive':'Active',mapping:'Matched'})));
 DB.leaveBal=(P.leave||[]).filter(l=>E_.has(l.nik)).map(l=>({nik:l.nik,nama:E_.get(l.nik).nama,tahun:l.tahun,tahun_jatah:l.tahun,ent:l.ent+l.carry,taken:l.taken,carry:l.carry,exp:l.exp,note:'Migration'+(l.carry?' (carry forward '+l.carry+')':'')}));
 DB['/employee_location_history']=ids((P.lochist||[]).filter(l=>E_.has(l.nik)).map(l=>({nik:l.nik,nama:E_.get(l.nik).nama,kode_lokasi_fisik:l.kode_lokasi_fisik,nama_lokasi:nm('/lokasi',l.kode_lokasi_fisik),tanggal_mulai:l.tanggal_mulai,sumber:'Migration',created_at:now,created_by:'Migration'})));
 DB['/employee_loan']=ids((P.loans||[]).filter(l=>E_.has(l.nik)).map(l=>({nik:l.nik,nama:E_.get(l.nik).nama,kode_tipe_pinjaman:l.kode,nomor:l.no,effective_date:l.start,total:l.total,tenor:l.tenor,amount_per_month:l.inst,sisa:l.rest,status:'Posted',created_at:now,created_by:'Migration'})));
 /* Salary by Criteria (replaces the list) */
 const kc=CFG['/kriteria_gaji'];DB['/kriteria_gaji']=ids((P.crit||[]).map(c=>{const r={kode:c.kode,komponen_gaji:nm('/komponen_gaji',c.kode),start_date:c.start_date,end_date:'',kriteria:c.kriteria,prorate:c.prorate,aktif:'Active',amounts:JSON.stringify(c.amounts.map(a=>({v:a.v,upah:a.upah}))),created_at:now,created_by:'Migration'};if(kc&&kc.calc)kc.calc(r);return r}));
 /* posted payroll runs, THR and bonus from the salary history */
 const H_=P.hist||{runs:[],thr:[],adj:[]};DB.payruns=[];DB.thr=[];DB.bpjsPay={};
 H_.runs.forEach(run=>{const rows=[];run.rows.forEach(h=>{const e=E_.get(h.nik);if(!e)return;
  const nonTax=h.comp.filter(c=>c[1]>0&&!isTaxable(c[2])).reduce((a,c)=>a+c[1],0),less=-h.comp.filter(c=>c[1]<0&&reducesTax(c[2])).reduce((a,c)=>a+c[1],0);
  const bruto=Math.max(0,h.gross-nonTax-less)+h.kesC+h.jkk,ptkp=h.ptkp||ptkpOf(e.nik),cat=terCat(ptkp);
  const calc={basic:h.basic,comp:h.comp,allow:h.allow,ded:h.ded,gross:h.gross,kesE:h.kesE,kesC:h.kesC,tkE:h.tkE,tkC:h.tkC,bruto,ptkp,cat,rate:bruto?Math.round(h.pph/bruto*10000)/100:0,pph:h.pph,dt:false,loan:h.loan,thp:h.thp,nonTax,
   tk:{base:h.basic,kb:0,jb:0,jkk:h.jkk,jkm:0,jhtC:h.jhtC,jhtE:h.tkE-h.jpE,jpC:h.jpC,jpE:h.jpE,kesC:h.kesC,kesE:h.kesE},hist:'Salary History',cur:h.cur||{}};
  const gu=h.comp.find(c=>c[2]==='I52');if(gu)calc.gu={m:'Gross Up',X:gu[1],tG:h.pph,N:0};
  const x=payRow(e,run.period,calc);Object.assign(x,{kode_perusahaan:h.co||e.kode_perusahaan,nama_perusahaan:nm('/perusahaan',h.co)||e.nama_perusahaan,kode_lokasi_payroll:h.loc||e.kode_lokasi_payroll,nama_lokasi_payroll:nm('/lokasi',h.loc)||e.lokasi_payroll,
   kode_posisi:h.jt||e.kode_posisi,nama_posisi:nm('/posisi',h.jt)||e.posisi,nama_department:nm('/department',h.org)||e.department,tingkat_jabatan:nm('/tingkat_jabatan',h.lvl)||e.tingkat_jabatan,is_posted:'Yes',tanggal_posting:run.period+'-25'});rows.push(x)});
  DB.payruns.push({period:run.period,status:'Paid',companies:[...new Set(rows.map(x=>x.kode_perusahaan))],paid:run.period+'-25',transfer:run.period+'-25',rows,source:'Salary History'});
  DB.bpjsPay[run.period]={date:run.period+'-15',ref:'MIG-'+run.period.replace('-',''),by:'Migration'}});
 H_.thr.forEach(run=>{const rows=run.rows.filter(h=>E_.has(h.nik)).map(h=>{const e=E_.get(h.nik),cat=terCat(h.ptkp||ptkpOf(h.nik)),mos=Math.max(0,monthsBetween(e.tanggal_bergabung,run.period));
   return {nik:e.nik,nama:e.nama,nama_grup_tunjangan:h.grup,tanggal_posting:run.period+'-25',tanggal_periode:perEnd(run.period),tanggal_bergabung:e.tanggal_bergabung,tanggal_resign:e.tanggal_resign,nama_perusahaan:e.nama_perusahaan,nama_lokasi_payroll:e.lokasi_payroll,nama_posisi:e.posisi,nama_department:e.department,
    nama_lokasi_fisik:e.lokasi_fisik,kode_tingkat_jabatan:e.kode_tingkat_jabatan,kode_tipe_karyawan:e.kode_tipe_karyawan,upah:h.upah,parts:h.parts,gu:h.gu,is_posted:'Yes',mos,base:+e.upah||0,cat,rate:h.upah?Math.round(h.pph/h.upah*10000)/100:0,pph:h.pph}});
  DB.thr.push({period:run.period,status:'Paid',rows,source:'Salary History'})});
 /* inputs of the month to process */
 DB['/ScreenSalaryAdjustment']=ids((H_.adj||[]).filter(a=>E_.has(a.nik)).map(a=>({nik:a.nik,nama:E_.get(a.nik).nama,periode:a.periode,kode_komponen_gaji:a.kode,nama_komponen_gaji:nm('/komponen_gaji',a.kode),upah:a.upah,deskripsi:a.src,status:'Posted',created_at:now,created_by:'Migration'})));
 /* payroll setup workbook: policy values and C&B Diary exceptions */
 const SU=P.setup||{};if(SU.policy&&Object.keys(SU.policy).length){const pp=pol('pay');Object.assign(pp,SU.policy)}
 DB['/cnb_exception']=ids((SU.excp||[]).filter(x=>E_.has(x.nik)).map(x=>({nik:x.nik,nama:E_.get(x.nik).nama,kode_komponen_gaji:x.kode,nama_komponen_gaji:nm('/komponen_gaji',x.kode),tipe:x.tipe,nominal:x.nominal,tanggal_awal:x.tanggal_awal,tanggal_akhir:x.tanggal_akhir,alasan:x.alasan,aktif:'Active',created_at:now,created_by:'Migration'})));
 if(H_.next){DB.__openPer=H_.next;try{const pp=pst('/payroll_process');pp.per=H_.next}catch(e){}}
 warn.push((P.employees||[]).length+' employee(s), '+DB.payruns.length+' posted payroll month(s), '+DB.thr.length+' THR/bonus run(s), '+DB['/ScreenSalaryAdjustment'].length+' salary adjustment(s) for '+(H_.next||'-'))}
if(uatPkgOn()){
 const _load37e=load;load=function(){const r=_load37e.apply(this,arguments);if(r&&uatPkgNeeded())uatPkgApply();return r};
 const _seedAll37e=seedAll;seedAll=function(){const r=_seedAll37e.apply(this,arguments);uatPkgApply();return r};
}
