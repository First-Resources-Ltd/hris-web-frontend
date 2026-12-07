/* ===== Unpost (Posted > Approved) and Unapprove (Approved > In Progress) in every module with Approve and Post =====
 * Posting writes down what it changed in the employee data (r.__undo). Unpost puts back only those values, so anything
 * changed later by another transaction stays. When a later transaction changed the same value, that one is unposted first.
 * Payroll calculated here and posted for a month the record affects must be unposted first. */
Object.keys(TRX).forEach(r=>{if(!UNP37.includes(r))UNP37.push(r)});

/* ---------- what one posting changes ---------- */
const UNSKIP37=new Set(['/personal_data_center','payruns','thr','audit','users','__loanBak']);
const unJ37=o=>JSON.stringify(o,(k,v)=>k==='updated_at'||k==='updated_by'?undefined:v);
const unEmp37=nik=>(DB['/personal_data_center']||[]).find(e=>String(e.nik)===String(nik));
function unCap37(nik,route){nik=String(nik);const e=unEmp37(nik);if(!e)return null;const X=pmX(e.nik)||{},o={e:JSON.parse(unJ37(e)),rows:{},x:{}};
 Object.keys(DB).forEach(k=>{const A=DB[k];if(!Array.isArray(A)||k===route||UNSKIP37.has(k))return;const L=A.filter(x=>x&&typeof x==='object'&&String(x.nik)===nik);if(L.length)o.rows[k]=L.map(unJ37)});
 Object.keys(X).forEach(k=>{if(k!=='leave'&&Array.isArray(X[k]))o.x[k]=X[k].map(unJ37)});return o}
function unDelta37(b,a){const c=new Map();(b||[]).forEach(j=>c.set(j,(c.get(j)||0)+1));const add=[];(a||[]).forEach(j=>{const n=c.get(j)||0;if(n)c.set(j,n-1);else add.push(j)});const rem=[];c.forEach((n,j)=>{while(n-->0)rem.push(j)});return add.length||rem.length?{add,rem}:null}
function unDiff37(b,a){if(!b||!a)return null;const o={e:{},rows:{},x:{}};
 new Set([...Object.keys(b.e),...Object.keys(a.e)]).forEach(k=>{const x=JSON.stringify(b.e[k]),y=JSON.stringify(a.e[k]);if(x!==y)o.e[k]=[x===undefined?null:x,y===undefined?null:y]});
 ['rows','x'].forEach(g=>new Set([...Object.keys(b[g]),...Object.keys(a[g])]).forEach(k=>{const d=unDelta37(b[g][k],a[g][k]);if(d)o[g][k]=d}));return o}
const unRun37=(nik,route,r,fn)=>{const b=unCap37(nik,route),out=fn(),d=b&&unDiff37(b,unCap37(nik,route));if(d)r.__undo=d;else delete r.__undo;return out};

/* put back; returns a message when a later change is in the way (then nothing is changed) */
function unBack37(r,nik){const U=r.__undo,e=unEmp37(nik);if(!U)return 'no undo';if(!e)return 'the employee is not found';const later=new Set(),jobs=[];
 Object.keys(U.e).forEach(k=>{const [b,a]=U.e[k],c=JSON.stringify(e[k]),cur=c===undefined?null:c;if(cur===a)jobs.push(()=>{if(b===null)delete e[k];else e[k]=JSON.parse(b)});else if(cur!==b)later.add(k.replace(/_/g,' '))});
 const list=(get,set,d,byId)=>{const A=get()||[],used=new Set(),rem=d.rem.map(j=>({j,o:JSON.parse(j)})),del=new Set(),rep=new Map();
  d.add.forEach(j=>{const o=JSON.parse(j),old=byId&&o.id!=null?rem.find(x=>!used.has(x)&&x.o.id===o.id):null;let cur=A.find(x=>!del.has(x)&&!rep.has(x)&&unJ37(x)===j);
   if(old){used.add(old);if(cur)rep.set(cur,old.o);else if(!A.some(x=>unJ37(x)===old.j))later.add('linked data')}
   else{if(!cur&&byId&&o.id!=null)cur=A.find(x=>x.id===o.id&&String(x.nik)===String(nik));if(cur)del.add(cur)}});
  const back=rem.filter(x=>!used.has(x)).map(x=>x.o);jobs.push(()=>set((get()||[]).filter(x=>!del.has(x)).map(x=>rep.get(x)||x).concat(back)))};
 Object.keys(U.rows).forEach(k=>list(()=>DB[k],v=>{DB[k]=v},U.rows[k],true));const X=pmX(e.nik);Object.keys(U.x).forEach(k=>list(()=>X[k],v=>{X[k]=v},U.x[k],false));
 if(later.size)return 'changed again by a later transaction ('+[...later].slice(0,4).join(', ')+'): unpost the later transaction first';
 jobs.forEach(f=>f());e.updated_at=nowS();return ''}

/* leave: the balance is a running total, so the days are given back */
const UNLV37=['/leave_schedule','/leave_adjust'];
function unLeave37(route,r){const b=lvBal(r.nik,route==='/leave_adjust'?r.tahun:String(r.mulai).slice(0,4));
 if(route==='/leave_schedule'){if(r.jenis!=='Annual Leave')return '';if(b)b.taken=Math.max(0,(+b.taken||0)-(+r.jumlah||0));return ''}
 if(!b)return 'the leave balance is not found';b.ent=(+b.ent||0)-(+r.adj||0);b.adj=(+b.adj||0)-(+r.adj||0);if(!b.adj)delete b.adj;const t='Adj '+(r.adj>0?'+':'')+r.adj,i=String(b.note||'').lastIndexOf(t);if(i>=0)b.note=(b.note.slice(0,i)+b.note.slice(i+t.length)).replace(/;\s*;/,';').replace(/^;\s*|;\s*$/g,'').trim();return ''}
Object.keys(TRX).forEach(route=>{const c=CFG[route];if(!c||route==='/new_employee'||UNLV37.includes(route)||typeof c.onPost!=='function')return;const op=c.onPost;c.onPost=r=>unRun37(r.nik,route,r,()=>op(r))});

/* ---------- payroll posted here for a month the record affects (recorded history is not calculated from these records) ---------- */
const unPaid37=(nik,a,z)=>(DB.payruns||[]).filter(p=>p.period>=a&&(!z||p.period<=z)&&p.rows.some(x=>String(x.nik)===String(nik)&&x.is_posted==='Yes'&&!isHist37(x))).map(p=>p.period).sort();
function unBlock37(route,r){const ym=v=>String(v||'').slice(0,7);let m=[];
 if(route==='/employee_movement'||route==='/employee_termination')m=r.tanggal_efektif?payrollPostedFor37(r.nik,ym(r.tanggal_efektif)):[];
 else if(route===OID)m=unPaid37(r.nik,ym(r.periode),ym(r.periode));
 else if(route===SBS)m=unPaid37(r.nik,ym(r.tanggal_awal),ym(r.tanggal_akhir));
 else if(route===SKR){if(['Migration','System'].includes(r.created_by))return 'opening salary data cannot be unposted: change it with a new SK';m=unPaid37(r.nik,ym(r.tanggal_efektif))}
 else if(route==='/employee_loan'){if(r.eliminated)return 'the loan is eliminated: unpost it in Loan Elimination first';m=unPaid37(r.nik,ym(r.effective_date))}
 else if(route==='/trn_pelanggaran'){const w=refFind('/tingkat_peringatan',r.kode_peringatan)||{},a=spFrom37(r.tanggal_mulai),z=ym(r.tanggal_akhir||r.tanggal_mulai),n=+w.potongan_bulan||0;if(+w.potongan_tp>0&&a)m=unPaid37(r.nik,a,n>0?PRD.add(a,n-1):prPol().spWhole&&z>a?z:a)}
 return m.length?'payroll '+m.map(pfmt).join(', ')+' is posted: unpost that payroll first':''}

/* records posted before this version have no __undo */
const UNJOB37=['kode_posisi','posisi','kode_department','department','kode_tingkat_jabatan','tingkat_jabatan','kode_tipe_karyawan','tipe_karyawan','kode_lokasi_fisik','lokasi_fisik','kode_lokasi_payroll','lokasi_payroll','kode_perusahaan','nama_perusahaan','kontrak_awal','kontrak_akhir','kontrak_ke'];
function unOld37(route,r){const e=unEmp37(r.nik);
 if(route==='/employee_termination'){if(!e)return 'the employee is not found';e.status='Active';e.tanggal_resign='';e.kode_terminasi='';return ''}
 if(route==='/employee_movement'){if(!e||!r.__snap)return 'posted in an older version without the previous data: correct it with a new PCN';
  if((DB[route]||[]).some(x=>x!==r&&x.nik===r.nik&&x.status==='Posted'&&(String(x.posted_at||'')>String(r.posted_at||'')||(x.posted_at===r.posted_at&&+x.id>+r.id))))return 'there is a later posted PCN of this employee: unpost it first';
  const o=JSON.parse(r.__snap);UNJOB37.forEach(k=>{if(o[k]===undefined)delete e[k];else e[k]=o[k]});return ''}
 if(route===SKR&&+r.upah_baru>0){if(!e)return 'the employee is not found';if(+e.upah!==+r.upah_baru)return 'the basic salary was changed by a later SK: unpost that SK first';if(r.upah_lama==null||r.upah_lama==='')return 'the previous basic salary is not known: correct it with a new SK';e.upah=+r.upah_lama;return ''}
 return ''}
const _unpost37zi=unpost37;unpost37=function(route,ids){if(route==='/new_employee')return _unpost37zi.apply(this,arguments);
 if(!canBtn(route,'Unpost')){toast('Your user group may not unpost here (User Manager › button "Unpost").','err');S.modal=null;return render()}
 let n=0;const bad=[],nm=r=>r.nama||r.name||r.nama_lengkap||r.nik;
 /* the latest posting first, so several postings of one employee can be unposted together */
 ids.map(id=>rowOf(route,id)).filter(r=>r&&r.status==='Posted').sort((a,b)=>String(b.posted_at||'').localeCompare(String(a.posted_at||''))||(+b.id||0)-(+a.id||0)).forEach(r=>{
  const m=unBlock37(route,r)||(UNLV37.includes(route)?unLeave37(route,r):r.__undo?unBack37(r,r.nik):unOld37(route,r));if(m){bad.push(nm(r)+' ('+m+')');return}
  r.status='Approved';r.posted_at='';r.posted_by='';r.unposted_at=nowS();r.unposted_by=meName();delete r.__snap;delete r.__undo;n++;
  audit({action:'Unposting',route,record:(TRX[route]&&TRX[route].no?TRX[route].no(r):route)+' '+nm(r),detail:'Back to Approved'})});
 const P=pst(route);P.sel=new Set();S.modal=null;save();render();toast((n?n+' record(s) unposted and back in Approved.':'Nothing unposted.')+(bad.length?' Not unposted: '+bad.slice(0,3).join('; ')+(bad.length>3?' … +'+(bad.length-3):''):''),bad.length?'err':undefined)};
const _trxAsk37zi=trxAsk;trxAsk=function(route,ids,act){if(act!=='Unpost'||route==='/new_employee')return _trxAsk37zi.apply(this,arguments);const L_=ids.filter(i=>(rowOf(route,i)||{}).status==='Posted');
 if(!L_.length){toast('Select a posted record.','err');return}
 openModal({k:'confirm',t:'Unpost '+L_.length+' record(s)?',b:'What this posting changed is put back and it no longer counts in payroll that is not posted yet. The record goes back to <b>Approved</b>: post it again, or use Unapprove to edit or cancel it.',ok:'Unpost',act:'trxok',r:route,id:'Unpost|'+L_.join(','),d:1,i:'undo'})};

/* ---------- Salary by Schedule: per record, or all records shown ---------- */
ACT.sbsun37=id=>{const [act,w]=String(id).split('|'),P=pst(SBS),st=act==='Unpost'?'Posted':'Approved',ids=w==='all'?(P.__sbR||[]):[w];trxAsk(SBS,ids.filter(i=>(rowOf(SBS,i)||{}).status===st).map(String),act)};
const sbsBtn37=s=>s.status==='Posted'&&canBtn(SBS,'Unpost')?B('Unpost','sbsun37',{sm:1,i:'undo',id:'Unpost|'+s.id}):s.status==='Approved'?B('Unapprove','sbsun37',{sm:1,i:'undo',id:'Unapprove|'+s.id}):'';
const sbsHead37=R=>{const n=R.filter(s=>s.status==='Posted').length,a=R.filter(s=>s.status==='Approved').length;pst(SBS).__sbR=R.map(s=>s.id);
 return (n&&canBtn(SBS,'Unpost')?B('Unpost '+n+' shown','sbsun37',{i:'undo',id:'Unpost|all'}):'')+(a?B('Unapprove '+a+' shown','sbsun37',{i:'undo',id:'Unapprove|all'}):'')};

/* ---------- Personal Data Change ---------- */
const PDR37='/personal_data_change';
const _pdrpost37zi=ACT.pdrpost;ACT.pdrpost=function(id){const r=pdr(id);if(!r||r.status!=='Approved')return;const a=arguments,out=unRun37(r.nik,PDR37,r,()=>_pdrpost37zi.apply(this,a));save();return out};
const pdrBtn37=r=>r.status==='Approved'?B('Unapprove','pdrun37',{sm:1,i:'undo',id:'Unapprove|'+r.id}):r.status==='Posted'&&canBtn(PDR37,'Unpost')?B('Unpost','pdrun37',{sm:1,i:'undo',id:'Unpost|'+r.id}):'';
ACT.pdrun37=id=>{const [act,k]=id.split('|'),r=pdr(k);if(!r)return;openModal({k:'confirm',t:act+' '+esc(r.no)+'?',b:act==='Unpost'?'The employee data goes back to the values before this posting. The request goes back to <b>Approved</b>.':'The request goes back to <b>Open</b>.',ok:act,act:'pdrunok37',id,d:1,i:'undo'})};
ACT.pdrunok37=id=>{const [act,k]=id.split('|'),r=pdr(k);S.modal=null;if(!r)return render();let m='';
 if(act==='Unapprove'){if(r.status!=='Approved')return render();r.status='Open';r.approved_at='';r.approved_by=''}
 else{if(r.status!=='Posted'||!canBtn(PDR37,'Unpost'))return render();m=r.__undo?unBack37(r,r.nik):'posted in an older version without the previous data: make a new request';if(!m){r.status='Approved';r.posted_at='';r.posted_by='';delete r.__undo}}
 if(!m){r.updated_at=nowS();r.updated_by=meName();audit({action:act==='Unpost'?'Unposting':act,route:PDR37,record:r.no+' '+r.nama,detail:'Back to '+r.status});save()}render();toast(m?r.no+' is not unposted: '+m+'.':r.no+(act==='Unpost'?' unposted and back in Approved.':' is back in Open.'),m?'err':undefined)};

/* ---------- Performance Allowance Rate: Posted > Draft while no payroll of that year is posted here ---------- */
function tpaUnBlock37(r){if(tpaDraft(r.tahun,tpaSc(r)))return 'There is already a Draft for this rate. Delete it first.';
 const m=(DB.payruns||[]).filter(p=>p.period.startsWith(String(r.tahun))&&p.rows.some(x=>x.is_posted==='Yes'&&!isHist37(x))).map(p=>p.period).sort();return m.length?'Payroll '+m.map(pfmt).join(', ')+' is posted. Unpost that payroll first, or use Revise.':''}
const tpaBtn37=r=>canBtn(TPA,'Unpost')?B('Unpost','tpaun37',{sm:1,i:'undo',id:r.id}):'';
ACT.tpaun37=id=>{const r=tpaRows().find(x=>String(x.id)===String(id));if(!r||r.status!=='Posted')return;const m=tpaUnBlock37(r);if(m){toast(m,'err');return}
 openModal({k:'confirm',t:'Unpost the rate '+r.tahun+'?',b:'The rate goes back to <b>Draft</b> and is not used (0% or the previous posted version) until it is posted again.',ok:'Unpost',act:'tpaunok37',id:r.id,d:1,i:'undo'})};
ACT.tpaunok37=id=>{const r=tpaRows().find(x=>String(x.id)===String(id));S.modal=null;if(!r||r.status!=='Posted'||!canBtn(TPA,'Unpost'))return render();const m=tpaUnBlock37(r);if(m){render();toast(m,'err');return}
 r.status='Draft';r.posted_at='';r.posted_by='';audit({action:'Unposting',route:TPA,record:'Performance Allowance Rate '+r.tahun+' · '+tpaScName(r)+' v'+r.ver,detail:'Back to Draft'});save();render();toast('Rate '+r.tahun+' is back in Draft.')};

/* ---------- lists that only have Approve: back to Open ---------- */
['/pph_income_master','/employee_last_spt'].forEach(r=>{const c=CFG[r];if(c&&c.acts&&!/Unapprove/.test(c.acts)){c.acts=Array.isArray(c.acts)?c.acts.concat('Unapprove'):c.acts+'|Unapprove'}});ACTI.Unapprove='undo';
