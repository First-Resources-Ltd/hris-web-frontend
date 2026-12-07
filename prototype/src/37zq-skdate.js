/* ===== Salary decisions (SK) follow their effective date (decided on 1 December 2026) =====
 * 1. Payroll and THR use the basic salary that is in force in their month, as the individual items already did: the last
 *    posted SK with an effective date up to the end of that month. Before the first SK: the salary before that SK.
 * 2. An SK can be entered and uploaded early, but it cannot be approved or posted before its effective date (the real
 *    date of this computer, not the fixed UAT date).
 * 3. Posted SKs of the basic salary are unposted in the opposite order.
 * Payroll that is already saved is not calculated again. */
const skToday37=()=>fileDay().split('-').reverse().join('-');
const skBasic37=nik=>(DB[SKR]||[]).filter(r=>r.status==='Posted'&&String(r.nik)===String(nik)&&+r.upah_baru>0);
const skOrd37=(a,b)=>String(a.tanggal_efektif).localeCompare(String(b.tanggal_efektif))||(+a.id||0)-(+b.id||0);
const skLater37=(a,b)=>String(a.posted_at||'').localeCompare(String(b.posted_at||''))||(+a.__pseq||0)-(+b.__pseq||0)||(+a.id||0)-(+b.id||0);
/* the basic salary on a date (yyyy-mm-dd), or at the end of a month (yyyy-mm) */
function basicAt37(e,p){const L_=skBasic37(e.nik);if(!L_.length)return +e.upah||0;const end=endOf37(p),A=L_.filter(r=>String(r.tanggal_efektif)<=end).sort(skOrd37);
 if(A.length)return +A[A.length-1].upah_baru;const f=L_.slice().sort(skLater37)[0];return f.upah_lama!=null&&f.upah_lama!==''?+f.upah_lama:+e.upah||0}
/* run something with the basic salary of that month; the employee always gets the own value back */
function withBasic37(E,p,fn){const ch=[];E.forEach(e=>{if(!e||!e.nik)return;const v=basicAt37(e,p);if(v!==(+e.upah||0)){ch.push([e,e.upah]);e.upah=v}});try{return fn()}finally{ch.forEach(([e,v])=>{e.upah=v})}}
const _calcPay37zq=calcPay;calcPay=function(e,p){const a=arguments;return withBasic37([e],p,()=>_calcPay37zq.apply(this,a))};
const _payRow37zq=payRow;payRow=function(e,p){const a=arguments;return withBasic37([e],p,()=>_payRow37zq.apply(this,a))};
const skEmps37=()=>{const S_=new Set((DB[SKR]||[]).filter(r=>r.status==='Posted'&&+r.upah_baru>0).map(r=>String(r.nik)));return (DB['/personal_data_center']||[]).filter(e=>S_.has(String(e.nik)))};
const _genThr37zq=genThr;genThr=function(p){const a=arguments;return withBasic37(skEmps37(),p,()=>_genThr37zq.apply(this,a))};
if(typeof genThr37==='function'){const f=genThr37;genThr37=function(p){const a=arguments;return withBasic37(skEmps37(),p,()=>f.apply(this,a))}}

/* posting: the employee shows the salary that is in force today, also after an SK with an earlier date is added later */
(function(){const c=CFG[SKR],op=c.onPost;c.onPost=r=>{if(+r.upah_baru>0)r.__pseq=skBasic37(r.nik).reduce((m,x)=>x===r?m:Math.max(m,+x.__pseq||0),0)+1;const out=op?op(r):undefined;
 if(+r.upah_baru>0){const e=unEmp37(r.nik);if(e)e.upah=basicAt37(e,skToday37())}return out}})();
const _unBlock37zq=unBlock37;unBlock37=function(route,r){if(route===SKR&&+r.upah_baru>0){const L_=skBasic37(r.nik).sort(skLater37),i=L_.indexOf(r);if(i>=0&&i<L_.length-1)return 'a basic salary SK was posted later: unpost '+(L_[L_.length-1].no_surat||'that SK')+' first'}return _unBlock37zq.apply(this,arguments)};

/* not due yet: the SK or PCN can be entered and uploaded, and stays Open */
const DUE37={[SKR]:'SK','/employee_movement':'PCN'};
const skWait37=r=>!!r&&String(r.tanggal_efektif||'')>skToday37();
const skWaitMsg37=(L_,act,nm)=>L_.length+' '+nm+' cannot be '+(act==='Post'?'posted':'approved')+' before the effective date: '+L_.slice(0,3).map(r=>(r.nama||r.nik)+' ('+dfmt(r.tanggal_efektif)+')').join(', ')+(L_.length>3?' …':'')+'.';
const _trxDo37zq=trxDo;trxDo=function(route,ids,act,reason){if(!DUE37[route]||!['Approve','Post'].includes(act))return _trxDo37zq.apply(this,arguments);
 const from=act==='Post'?'Approved':'Open',wait=ids.filter(id=>{const r=rowOf(route,id);return r&&r.status===from&&skWait37(r)});if(!wait.length)return _trxDo37zq.apply(this,arguments);
 const rows=wait.map(id=>rowOf(route,id)),rest=ids.filter(id=>!wait.includes(id));
 if(rest.length)_trxDo37zq.call(this,route,rest,act,reason);else{S.modal=null;render()}toast(skWaitMsg37(rows,act,DUE37[route]),'err')};
if(TRX[SKR])TRX[SKR].postNote='Approval and posting are possible from the effective date on. The new basic salary and salary items count from that date; earlier months keep the earlier salary.';
