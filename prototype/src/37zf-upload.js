/* ===== Uploaded data (Point of Hire, employee loans) added once to the local UAT data, and Point of Hire by province =====
 * The data itself is in prototype/uat/update.json (not in git, only in index-uat.html): see scripts/uat-upload.mjs. */

/* ---------- Point of Hire: a province (Province basis) or a city ---------- */
const pohProv37=k=>!!k&&!!refFind('/provinsi',k);
const pohProvOf37=k=>pohProv37(k)?k:provOfCity37(k);
/* does the employee work away from the Point of Hire? Province PoH = compare provinces, city PoH = compare cities */
function pohAway37(poh,l){if(!l||!l.city||!poh)return false;if(!pohProv37(poh))return l.city!==poh;const p=provOfCity37(l.city);return !!p&&p!==poh}
const pohMaster37=()=>ltaBasis()==='City'?'/kota':'/provinsi';
const pohFind37=v=>{const n=String(v||'').trim().toLowerCase(),hit=r=>(DB[r]||[]).find(x=>String(x.nama||'').trim().toLowerCase()===n||String(x.kode).toLowerCase()===n);
 const m=pohMaster37();return n&&(hit(m)||hit(m==='/kota'?'/provinsi':'/kota'))||null};
const isPoh37=st=>/point of hire|^poh$/i.test(String(st||''));
/* New Employee: the list follows Payroll Policy > Leave Travel Allowance > Area basis */
(function(){const f=((CFG['/new_employee']||{}).F||[]).find(x=>x.k==='poh');if(f)Object.defineProperty(f,'arg',{configurable:true,enumerable:true,get:pohMaster37,set(){}})})();
/* PDC > Other Status: the PoH is chosen from the master and is the one used for the leave travel allowance */
const _secSpec37zf=secSpec;secSpec=function(sid,v){const s=_secSpec37zf.apply(this,arguments);if(sid!=='ostat'||typeof s!=='string')return s;
 const T=actNames('/other_status_type'),st=(v&&v.st)||'';if(!(isPoh37(st)||(!st&&T.length&&T.every(isPoh37))))return s;
 const cur=String((v&&v.nilai)||''),O=actNames(pohMaster37());if(cur&&!O.includes(cur))O.unshift(cur);
 return s.replace(/Value \([^|]*\)#nilai/,()=>'Point of Hire*#nilai:sel='+O.map(x=>String(x).replace(/,/g,' ')).join(','))};
function pohSync37(nik){const e=empAny(nik);if(!e||!e.nik)return;
 const P=(pmX(nik).ostat||[]).filter(o=>isPoh37(o.st)&&o.nilai&&(!o.akhir||o.akhir>=TODAY)).sort((a,b)=>String(b.mulai).localeCompare(String(a.mulai)));
 const o=P.find(x=>!x.mulai||x.mulai<=TODAY)||P[0],m=o&&pohFind37(o.nilai);e.poh=m?m.kode:'';e.poh_name=m?m.nama:''}
const _pdcv37zf=PMOK.pdcrec_v;PMOK.pdcrec_v=(o,M)=>{const E=_pdcv37zf?_pdcv37zf(o,M)||{}:{};
 if((M.ctx||{}).sid==='ostat'&&isPoh37(o.st)&&o.nilai&&!pohFind37(o.nilai))E.nilai='Not found in the '+(pohMaster37()==='/kota'?'City':'Province')+' master';return E};
const _pdcrec37zf=PMOK.pdcrec;PMOK.pdcrec=(o,M)=>{const c=M.ctx||{},nik=c.sid==='ostat'?pmProfNik(c.r):'',r=_pdcrec37zf(o,M);if(nik){pohSync37(nik);save();render()}return r};
/* New hire posted: keep the PoH in Other Status too */
(function(){const op=NE.onPost;NE.onPost=r=>{const out=op(r),e=r.nik_manual&&empBy(r.nik_manual);
 if(e&&r.poh&&e.poh===r.poh){const X=pmX(e.nik),t=(DB['/other_status_type']||[]).find(x=>isPoh37(x.nama)||isPoh37(x.kode));X.ostat=X.ostat||[];
  if(t&&!X.ostat.some(o=>isPoh37(o.st)))X.ostat.push({st:t.nama,nilai:pohName(e),mulai:e.tanggal_bergabung,akhir:'',ket:''})}return out}})();

/* ---------- one-time upload ---------- */
/* The loan file gives the installments charged up to a month (upTo), not the loan value:
   - amount = tenor x installment: the loan is complete;
   - amount = installments from the effective month to upTo: the loan runs on, so loan value = tenor x installment;
   - fewer installments: deductions stopped earlier (resigned, rescheduled), so the loan ends after its last installment. */
function updLoan37(l,upTo){const n=Math.round(l.total/l.amt),el=monthsBetween(l.ef,upTo)+1,o={total:l.total,tenor:l.tenor,amount_per_month:l.amt};
 if(n>=l.tenor)return o;if(n===el)return Object.assign(o,{total:l.tenor*l.amt,total_file:l.total});
 return Object.assign(o,{tenor:n,tenor_file:l.tenor,note:'Stopped after installment '+n+' of '+l.tenor})}
const updId37=r=>(DB[r]||[]).reduce((a,x)=>Math.max(a,+x.id||0),0)+1;
function updApply37(){const U=typeof UAT_UPD!=='undefined'&&IS_UAT?UAT_UPD:null;if(!U||(DB.__upd||{})[U.id]||!EMP().length)return 0;
 const by={},now=nowS(),R={poh:0,pohKept:0,pohNo:[],loans:0,loanSame:0,loanNo:[],types:[],cities:[]};(DB['/personal_data_center']||[]).forEach(e=>by[e.nik]=e);
 /* the City master has wrong provinces: correct only the cities of the work locations */
 [['JAKARTA','JATIM','DKI'],['MERAUKE','SUMUT','PAPUASEL']].forEach(([n,bad,ok])=>{const p=refFind('/provinsi',ok);
  if(p)(DB['/kota']||[]).filter(k=>String(k.nama).toUpperCase()===n&&k.kode_provinsi===bad).forEach(k=>{k.kode_provinsi=ok;if('nama_provinsi' in k)k.nama_provinsi=p.nama;R.cities.push(k.nama+' - '+p.nama)})});
 const AL={singapura:'singapore'},T=(DB['/other_status_type']||[]).find(x=>isPoh37(x.nama)||isPoh37(x.kode)),st=T?T.nama:'Point of Hire';
 U.poh.forEach(p=>{const e=by[p.nik],n=p.v.toLowerCase(),v=AL[n]||n,m=(DB['/provinsi']||[]).find(x=>String(x.nama).trim().toLowerCase()===v);
  if(!e||!m){R.pohNo.push(p.nik+' '+p.v);return}if(e.poh){R.pohKept++;return}
  e.poh=m.kode;e.poh_name=m.nama;const X=pmX(p.nik);X.ostat=(X.ostat||[]).filter(o=>!(isPoh37(o.st)&&!o.nilai));
  if(!X.ostat.some(o=>isPoh37(o.st)))X.ostat.push({st,nilai:m.nama,mulai:p.start,akhir:p.end,ket:''});R.poh++});
 [...new Set(U.loans.map(l=>l.t).concat(U.loanTypes||[]))].forEach(k=>{if(refFind('/tipe_pinjaman',k))return;const c=(DB['/pinjaman_komponen_gaji']||[]).find(x=>x.kode_tipe_pinjaman===k);if(!c||!c.nama_tipe_pinjaman)return;
  DB['/tipe_pinjaman'].push({id:updId37('/tipe_pinjaman'),kode:k,nama:c.nama_tipe_pinjaman,kode_grup_tipe_pinjaman:'',subsidi_perusahaan:0,porsi_karyawan:100,aktif:'Active',created_at:now,created_by:'Upload'});R.types.push(k+' '+c.nama_tipe_pinjaman)});
 const L_=DB['/employee_loan']=DB['/employee_loan']||[],key=x=>[x.nik,x.loan_type,x.effective_date,+x.amount_per_month,+(x.tenor_file||x.tenor)].join('|'),has=new Set(L_.map(key));
 U.loans.forEach(l=>{const e=by[l.nik];if(!e||!refFind('/tipe_pinjaman',l.t)||!(l.amt>0&&l.total>0&&l.tenor>0)){R.loanNo.push(l.nik+' '+l.t);return}
  const r=Object.assign({id:updId37('/employee_loan'),nik:l.nik,name:e.nama,nama:e.nama,loan_type:l.t,handover_date:l.hand,effective_date:l.ef},updLoan37(l,U.upTo+'-01'),{status:'Posted',posted_at:now,posted_by:'Upload',created_at:now,created_by:'Upload'});
  if(has.has(key(r))){R.loanSame++;return}L_.push(r);R.loans++});
 DB.__upd=Object.assign({},DB.__upd,{[U.id]:Object.assign({at:now},R)});
 audit({action:'Upload',route:'/employee_loan',record:'Uploaded files '+U.id,detail:R.poh+' Point of Hire, '+R.loans+' loans'});return 1}
/* one-time: remove the loans added by an earlier upload ({id} in update.json), before new ones are added. Loans entered in the
   application are kept. The removed loans, and the salary deductions made by their elimination, stay in DB.__loanBak. */
function updClearLoans37(){const C=typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.clearLoans;if(!C||(DB.__upd||{})[C.id])return 0;const A='/ScreenSalaryAdjustment',L_=DB['/employee_loan']||[],out=L_.filter(l=>l.created_by==='Upload');
 if(out.length){const ids=new Set(out.map(l=>l.id)),adj=(DB[A]||[]).filter(a=>a.elim_loan!=null&&ids.has(a.elim_loan));DB.__loanBak=(DB.__loanBak||[]).concat({id:C.id,at:nowS(),loans:out,adj});
  DB['/employee_loan']=L_.filter(l=>l.created_by!=='Upload');if(adj.length)DB[A]=DB[A].filter(a=>!adj.includes(a));audit({action:'Delete',route:'/employee_loan',record:'Uploaded loans',detail:out.length+' uploaded loans removed (a copy is kept), '+(L_.length-out.length)+' kept'})}
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:{at:nowS(),removed:out.length,kept:L_.length-out.length}});return 1}
/* policy values the user asked to change: set once, later changes in Payroll Policy are kept */
function updPolicy37(){let n=0;if(typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.policy)[].concat(UAT_UPD.policy).forEach(C=>{n+=updPolicyOne37(C)});return n}
function updPolicyOne37(C){if(!C||(DB.__upd||{})[C.id])return 0;const b={};
 Object.keys(C.set).forEach(k=>{const p=pol(k);Object.keys(C.set[k]).forEach(x=>{b[k+'.'+x]=p[x];p[x]=C.set[k][x]})});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:{at:nowS(),before:b}});audit({action:'Update',route:C.route||'/policy_payroll',record:C.route?'Policy':'Payroll Policy',detail:C.note});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{const c=updClearLoans37(),a=updApply37(),b=updPolicy37();if(a||b||c)save()}catch(x){console.error(x)}return ok}})();

/* ---------- upload: an employee who left but is still in the payroll of the open month ---------- */
const upLeaver37=(route,e)=>['/ScreenSalaryAdjustment','/trn_pelanggaran','/salary_by_schedule'].includes(route)&&eligible(e,PERIOD);
/* ---------- BPJS Kesehatan / TK Member: Template and Upload update the membership of existing members ---------- */
['/employee_bpjs_kesehatan','/employee_bpjs_tk'].forEach(route=>{const c=CFG[route];if(!c)return;const pick=k=>c.F.find(f=>f.k===k);
 const F=[pform('Employee*:emp>nik,name')[0],pick('member_no'),pick('membership_date'),pick('end_of_membership')];if(F.some(f=>!f))return;
 c.upF=F;c.btn='Template|Upload'+(c.btn?'|'+c.btn:'');c._D=null;
 c.upCheckRow=o=>{if(!(DB[route]||[]).some(r=>r.nik===o.nik))return 'This employee is not in the member list';
  if(!o.member_no&&!o.membership_date&&!o.end_of_membership)return 'Fill at least one column (an empty column keeps the current value)';return ''};
 c.upApply=o=>{const r=(DB[route]||[]).find(x=>x.nik===o.nik),b=[];['member_no','membership_date','end_of_membership'].forEach(k=>{if(o[k]&&o[k]!==r[k]){b.push(k+' '+(r[k]||'-')+' > '+o[k]);r[k]=o[k]}});
  if(b.length){r.updated_at=nowS();r.updated_by=meName();audit({action:'Upload',route,record:r.nik+' '+(r.name||''),detail:b.join(', ')})}}});
/* ---------- Period filter: Other Income & Deduction starts with the payroll month being processed; after an upload the uploaded rows are shown ---------- */
const _vtrx37zf=V.trx;V.trx=route=>{const P=pst(route);if(route==='/ScreenSalaryAdjustment'&&P.d1===undefined&&P.d2===undefined){P.d1=perStart(PERIOD);P.d2=perEnd(PERIOD)}return _vtrx37zf(route)};
const _impgo37zf=ACT.impgo;ACT.impgo=function(){const r=S.modal&&S.modal.r,isT=!!TRX[r],before=new Set(isT?(DB[r]||[]).map(x=>x.id):[]),out=_impgo37zf.apply(this,arguments);
 if(isT){const P=pst(r);let w=false;(DB[r]||[]).filter(x=>!before.has(x.id)).forEach(x=>{const v=String(TRX[r].date(x)||'').slice(0,10);if(!v)return;if(P.d1&&v<P.d1){P.d1=v;w=true}if(P.d2&&v>P.d2){P.d2=v;w=true}});if(w)render()}return out};
/* ---------- one-time repair: the first data lost the PPh 21 treatment and the 1721-A1 code of the salary items (every item became Taxable).
   Only items that still have the lost values (Taxable, no code) are corrected; anything the user changed is kept.
   Nothing is calculated again for payroll months processed here; only the taxable income of the recorded history is corrected. ---------- */
function taxRepair37(){if(DB.__taxfix37||!uatPkgOn()||!DB[PTI])return 0;const M=(UAT_PKG.masters||[]).find(x=>x.route==='/komponen_gaji'),fix=[];if(!M)return 0;
 const lost=(t,c)=>(t||'Taxable')==='Taxable'&&!c;
 M.rows.forEach(v=>{const t=v.pph21||'Taxable',c=v.kode_komponen_pph||'';if(lost(t,c))return;let hit=0;const k=refFind('/komponen_gaji',v.kode);
  (DB[PTI]||[]).filter(x=>String(x.item)===String(v.kode)&&lost(x.treat,x.pph)).forEach(x=>{x.treat=t;x.pph=c;hit=1});
  if(k&&lost(k.pph21,k.kode_komponen_pph)){k.pph21=t;k.kode_komponen_pph=c;hit=1}if(hit)fix.push(v.kode)});
 if(fix.length)(DB.payruns||[]).forEach(run=>run.rows.forEach(r=>{const x=r.calc;if(!x||x.hist!=='Salary History')return;const C=x.comp||[];
  const non=C.filter(c=>c[1]>0&&!isTaxable(c[2])).reduce((s,c)=>s+c[1],0),less=-C.filter(c=>c[1]<0&&reducesTax(c[2])).reduce((s,c)=>s+c[1],0);
  x.nonTax=non;x.bruto=Math.max(0,x.gross-non-less)+(+x.kesC||0)+((x.tk&&+x.tk.jkk)||0);x.rate=x.bruto?Math.round(x.pph/x.bruto*10000)/100:0}));
 DB.__taxfix37={at:nowS(),items:fix};if(fix.length)audit({action:'Update',route:'/pph_template',record:'PPh 21 treatment',detail:'Restored from the migration data: '+fix.join(', ')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(taxRepair37())save()}catch(x){console.error(x)}return ok}})();
/* ---------- one-time: employees without any PTKP record (they counted as TK/0) get the PTKP of their recorded payroll history ---------- */
function ptkpHist37(){if(DB.__ptkphist37||!uatPkgOn()||!(DB.payruns||[]).length)return 0;const R=DB[EPT]=DB[EPT]||[],has=new Set(R.map(x=>x.nik)),last={};let n=0;
 (DB.payruns||[]).slice().sort((a,b)=>a.period.localeCompare(b.period)).forEach(r=>r.rows.forEach(x=>{if(x.calc&&x.calc.hist==='Salary History'&&x.calc.ptkp&&!has.has(x.nik))last[x.nik]=[x.calc.ptkp,r.period.slice(0,4),x.nama]}));
 Object.keys(last).forEach(nik=>{const [p,y,nm]=last[nik];R.push({id:updId37(EPT),nik,name:nm,tahun:+y,start_date:y+'-01-01',mapped_ptkp_type:p,created_at:nowS(),created_by:'Payroll history'});n++});
 DB.__ptkphist37={at:nowS(),n};if(n)audit({action:'Update',route:EPT,record:'PTKP from payroll history',detail:n+' employee(s) without a PTKP record'});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(ptkpHist37())save()}catch(x){console.error(x)}return ok}})();
/* ---------- one-time: codes of the violation levels, found by name ({id, levels:[{name,to}], keep:[{nik,date,code}]} in update.json).
   All codes change together, also in the violations and the violation lists per level. "keep" = records from a file that already used the new codes. ---------- */
function updLevels37(){const C=typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.levels;if(!C||(DB.__upd||{})[C.id])return 0;const W='/tingkat_peringatan',R=DB[W]||[],nm=x=>String(x||'').trim().toUpperCase(),map={},main=new Map(),drop=[];
 if(!R.length)return 0;
 for(const l of C.levels){const rows=R.filter(r=>nm(r.nama)===nm(l.name)),r=rows.find(x=>x.kode!==l.to)||rows[0];if(!r)return 0;main.set(r,l);if(r.kode!==l.to)map[r.kode]=l.to}
 const to=new Set(C.levels.map(l=>l.to)),kept=x=>(C.keep||[]).some(k=>k.nik===String(x.nik)&&k.date===x.tanggal_mulai&&k.code===x.kode_peringatan);
 (DB['/trn_pelanggaran']||[]).forEach(v=>{if(map[v.kode_peringatan]&&!kept(v))v.kode_peringatan=map[v.kode_peringatan]});
 (DB[VLM]||[]).forEach(v=>{if(map[v.warning_level_code])v.warning_level_code=map[v.warning_level_code]});
 main.forEach((l,r)=>{r.kode=l.to;r.updated_at=nowS()});
 DB[W]=R.filter(r=>{if(main.has(r)||!to.has(r.kode))return true;drop.push(r.kode+' '+r.nama);return false});
 const seen=new Set();if(DB[VLM])DB[VLM]=DB[VLM].filter(v=>{const k=v.warning_level_code+'|'+v.violation_code;if(seen.has(k))return false;seen.add(k);return true});
 (DB['/trn_pelanggaran']||[]).forEach(v=>{if(to.has(v.kode_peringatan))v.nama_peringatan=nmOf(W,v.kode_peringatan)});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:{at:nowS(),map,drop}});
 audit({action:'Update',route:W,record:'Violation Level codes',detail:C.levels.map(l=>l.name+' = '+l.to).join(', ')+(drop.length?'; removed duplicate: '+drop.join(', '):'')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(updLevels37())save()}catch(x){console.error(x)}return ok}})();

/* ---------- one-time: the City table ({id, file, prov:[province], rows:[[code, name, province, status]]} in update.json).
   Found by code; cities that are not in the file and the BPJS location code stay as they are. Only /kota and /provinsi change. ---------- */
function updCity37(){const C=typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.city;if(!C||(DB.__upd||{})[C.id]||!(DB['/kota']||[]).length)return 0;
 const K=DB['/kota'],P=DB['/provinsi']||[],nm=x=>String(x||'').trim().toUpperCase(),nid=A=>Math.max(0,...A.map(x=>+x.id||0))+1,skip=[];let add=0,ch=0;
 (C.prov||[]).forEach(p=>{if(!P.some(x=>x.kode===p.kode))P.push(Object.assign({},p,{aktif:'Active',id:nid(P),created_at:nowS(),created_by:'Update'}))});
 C.rows.forEach(([kode,nama,prov,st])=>{const p=P.find(x=>x.kode===prov),r=K.find(x=>x.kode===kode),same=K.find(x=>nm(x.nama)===nm(nama));if(!p||(r&&nm(r.nama)!==nm(nama))||(!r&&same)){skip.push(kode+' '+nama);return}
  const v={nama,kode_provinsi:p.kode,nama_provinsi:p.nama,kode_negara:p.kode_negara,nama_negara:p.nama_negara,aktif:st};
  if(!r){K.push(Object.assign({kode},v,{kode_lokasi_bpjs:'',id:nid(K),created_at:nowS(),created_by:'Update'}));add++}else if(Object.keys(v).some(k=>r[k]!==v[k])){Object.assign(r,v,{updated_at:nowS(),updated_by:'Update'});ch++}});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:{at:nowS(),add,ch,skip}});
 audit({action:'Update',route:'/kota',record:C.file,detail:add+' cities added, '+ch+' changed'+(skip.length?'; not changed: '+skip.join(', '):'')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(updCity37())save()}catch(x){console.error(x)}return ok}})();

/* ---------- one-time: new organizations and job titles ({id, file, org:[…], jt:[…]} in update.json), with the link between
   them that New Employee and the other screens use. Rows that already exist stay as they are. ---------- */
function updOrgJt37(){const C=typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.orgjt;if(!C||(DB.__upd||{})[C.id]||!(DB['/department']||[]).length||!(DB['/posisi']||[]).length)return 0;
 const D=DB['/department'],P=DB['/posisi'],T=DB['/trn_posisi']=DB['/trn_posisi']||[],nid=A=>Math.max(0,...A.map(x=>+x.id||0))+1,by=()=>({created_at:nowS(),created_by:'Update'}),skip=[],done={org:0,jt:0,link:0};
 C.org.forEach(o=>{const t=refFind('/tipe_organisasi',o.kode_tipe_organisasi);if(D.some(x=>x.kode===o.kode)||!t||!refFind('/org_level',o.kode_org_level)||!(D.some(x=>x.kode===o.parent_code)||C.org.some(x=>x.kode===o.parent_code))){skip.push(o.kode+' '+o.nama);return}
  D.push(Object.assign({kode_tipe_organisasi:t.kode,nama_tipe_organisasi:t.nama,kode:o.kode,nama:o.nama,kode_org_level:o.kode_org_level,parent_code:o.parent_code,kode_org_group:'',kode_org_add_group:'',initiator:'',keterangan:'',aktif:o.aktif,id:nid(D)},by()));done.org++});
 C.jt.forEach(j=>{const l=refFind('/tingkat_jabatan',j.level);if(P.some(x=>x.kode===j.kode)||!l||!D.some(x=>x.kode===j.org)){skip.push(j.kode+' '+j.nama);return}
  const r=Object.assign({kode:j.kode,nama:j.nama,level_start:l.kode,kode_tingkat_jabatan:l.kode,nama_tingkat_jabatan:l.nama,alias:j.alias,kode_department:j.org,point:'',initiator:'',keterangan:'',js_edu:j.js_edu,js_major:'',js_major_name:'',js_exp:j.js_exp,js_cert:'',js_age:j.js_age,js_gender:j.js_gender,aktif:j.aktif,jp_status:'Partial',id:nid(P)},by(),{level_end:l.kode});P.push(r);done.jt++;
  if(!T.some(x=>x.kode_posisi===j.kode&&x.kode_department===j.org)){T.push(Object.assign({id:nid(T),kode_department:j.org,kode_lokasi:'',kode_posisi:j.kode,nama_posisi:j.nama},by()));done.link++}});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:Object.assign({at:nowS(),skip},done)});
 audit({action:'Update',route:'/department',record:C.file,detail:done.org+' organizations and '+done.jt+' job titles added, '+done.link+' linked'+(skip.length?'; not added: '+skip.join(', '):'')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(updOrgJt37())save()}catch(x){console.error(x)}return ok}})();

/* ---------- one-time: the level range of every job title covers whole groups of levels ({id} in update.json), from the first
   level of the group of Job Level Start to the last level of the group of Job Level End: C2-C2 = C1-C5, C2-D1 = C1-D4.
   The levels come from the master; only the start and end of the range change. ---------- */
function updLvlGroup37(){const C=typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.lvlgrp;if(!C||(DB.__upd||{})[C.id]||!(DB['/posisi']||[]).length)return 0;
 const L=lvlCodes37(),g=c=>String(c).replace(/\d+$/,''),skip=[],ch=[];if(!L.length)return 0;
 DB['/posisi'].forEach(p=>{const a=p.level_start||p.kode_tingkat_jabatan,z=p.level_end||a;if(!L.includes(a)||!L.includes(z)||L.indexOf(z)<L.indexOf(a)){skip.push(p.kode);return}
  const s=L.find(x=>g(x)===g(a)),e=L.filter(x=>g(x)===g(z)).pop();if(p.level_start!==s||p.level_end!==e){ch.push([p.kode,p.level_start||'',p.level_end||'']);Object.assign(p,{level_start:s,level_end:e,updated_at:nowS(),updated_by:'Update'})}});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:{at:nowS(),before:ch,skip}});
 audit({action:'Update',route:'/posisi',record:'Job level ranges',detail:ch.length+' job titles changed to whole groups of levels'+(skip.length?'; not changed: '+skip.join(', '):'')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(updLvlGroup37())save()}catch(x){console.error(x)}return ok}})();

/* ---------- one-time: job titles the user wants to use ({id, levels:[[title, level]], links:[[organization, title]]} in
   update.json). A range only becomes wider, by the whole group of the level; links are only added. ---------- */
function updJtFix37(){const C=typeof UAT_UPD!=='undefined'&&IS_UAT&&UAT_UPD.jtfix;if(!C||(DB.__upd||{})[C.id]||!(DB['/posisi']||[]).length)return 0;
 const P=DB['/posisi'],T=DB['/trn_posisi']=DB['/trn_posisi']||[],L=lvlCodes37(),g=c=>String(c).replace(/\d+$/,''),before=[],added=[],skip=[];
 C.levels.forEach(([k,l])=>{const p=P.find(x=>x.kode===k),a=p&&L.indexOf(p.level_start||p.kode_tingkat_jabatan),z=p&&L.indexOf(p.level_end||p.level_start||p.kode_tingkat_jabatan),G=L.filter(x=>g(x)===g(l));
  if(!p||!L.includes(l)||a<0||z<a){skip.push(k+' '+l);return}const s=L[Math.min(a,L.indexOf(G[0]))],e=L[Math.max(z,L.indexOf(G[G.length-1]))];
  if(p.level_start!==s||p.level_end!==e){before.push([k,p.level_start||'',p.level_end||'']);Object.assign(p,{level_start:s,level_end:e,updated_at:nowS(),updated_by:'Update'})}});
 C.links.forEach(([d,k])=>{const p=P.find(x=>x.kode===k);if(!p||!refFind('/department',d)){skip.push(d+' '+k);return}if(T.some(x=>x.kode_department===d&&x.kode_posisi===k))return;
  T.push({id:Math.max(0,...T.map(x=>+x.id||0))+1,kode_department:d,kode_lokasi:'',kode_posisi:k,nama_posisi:p.nama,created_at:nowS(),created_by:'Update'});added.push(d+' '+k)});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:{at:nowS(),before,added,skip}});
 audit({action:'Update',route:'/posisi',record:'Job titles for New Employee',detail:before.length+' level ranges made wider ('+before.map(x=>x[0]).join(', ')+'), '+added.length+' links to an organization added ('+added.join(', ')+')'+(skip.length?'; not changed: '+skip.join(', '):'')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(updJtFix37())save()}catch(x){console.error(x)}return ok}})();
