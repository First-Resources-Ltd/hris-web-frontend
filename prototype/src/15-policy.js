/* ===== Policy per module (Blue "Policy/Preference" + Crystal setup) — every setting drives a function ===== */
const POST2=['Approve then Post','Post on approval'];
const POLDEF={
 emp:{num:{empid:{method:'Automatic',fmt:'{YYYY}{MM}',dig:4,reset:'Never'},pcn:{fmt:'PCN/{YYYY}/',dig:4,reset:'Yearly'},vio:{fmt:'VIO/{YYYY}/',dig:4,reset:'Yearly'},awd:{fmt:'AWD/{YYYY}/',dig:4,reset:'Yearly'}},post_pcn:POST2[0],pcn_lim:'No',pcn_lim_day:0,pcn_appr_past:'No',pcn_post_date:'No',pcn_contract_start:'Yes',pcn_kpp:'Postponed 1 month',pcn_bpjstk:'Same as PCN effective date',jt_org:'No',post_ne:POST2[0],post_va:POST2[0],ne_exp:'Yes',remind:30},
 pay:{num:{sk:{fmt:'PS/{YYYY}/',dig:4,reset:'Yearly'}},prorate:'Calendar days',round:'None',payday:25,post_sk:POST2[0],post_oi:POST2[0]},
 pph:{def:'PPh Gross',per_emp:'Yes',a1:{fmt:'1.1-{YY}.12-',dig:7,reset:'Yearly'}},
 lv:{num:{lv:{fmt:'LV/{YYYY}/',dig:4,reset:'Yearly'}},days:12,elig:12,half:'Yes',notice:0,post_lv:POST2[0]},
 trm:{num:{trm:{fmt:'TRM/{YYYY}/',dig:4,reset:'Yearly'}},retire_age:56,clr_req:'No',notice:30,prop:'Yes',post_trm:POST2[0]},
 loan:{num:{loan:{fmt:'LN/{YYYY}/',dig:4,reset:'Yearly'}},multi:'Yes',post_loan:POST2[0]},
 sec:{min:8,complex:'Yes',lock:5,exp:90}};
const POLPAGES=[
 {k:'emp',r:'/policy_personnel',t:'Personnel Policy',d:'Numbering, approval & posting of personnel transactions and reminders.',tabs:[
  {l:'Numbering',num:[['empid','Employee ID','New Employee (on posting)',1],['pcn','PCN Number','Personnel Change (PCN)'],['vio','Violation Number','Violation'],['awd','Award Number','Award']]},
  {l:'Approval & Posting',f:'PCN posting#post_pcn:sel='+POST2+'|Job Title follows Organization (only the job titles of Job Title by Organization)#jt_org:sel=No,Yes|New Employee posting#post_ne:sel='+POST2+'|New Employee work experience required (not for a fresh graduate or rehire)#ne_exp:bool|Violation and Award posting#post_va:sel='+POST2,use:'Personnel Change (PCN), New Employee, Violation, Award'},
  {l:'Effective Date PCN',f:'Limitation PCN Effective Date#pcn_lim:sel=No,Yes|PCN Effective Date from day 1 to (day of the month)#pcn_lim_day:num|Not allow to approve PCN that already past the effective date#pcn_appr_past:sel=No,Yes|Enable to change Effective Date when Posting PCN#pcn_post_date:sel=No,Yes|Set PCN Effective Date as Contract Start Date (No = the day after the current contract)#pcn_contract_start:sel=Yes,No|If PPh 21 has been processed, effective date of KPP changes#pcn_kpp:sel=Same as PCN effective date,Postponed 1 month|If BPJS Ketenagakerjaan has been processed, effective date of BPJS TK changes#pcn_bpjstk:sel=Same as PCN effective date,Postponed 1 month',use:'Personnel Change (PCN): save, approve, post; KPP and BPJS TK registrations'},
  {l:'Other Setting',f:'Contract and warning reminder (days before due)#remind:num',use:'Dashboard › Due Tasks'}]},
 {k:'pay',r:'/policy_payroll',t:'Payroll Policy',d:'Proration, rounding, payment date, SK numbering and posting for payroll.',tabs:[
  {l:'Calculation',f:'Proration for joiners and leavers#prorate:sel=None (full month),Calendar days,Working days|Rounding of take home pay#round:sel=None,Rp 100,Rp 1.000|Default payment day#payday:num',use:'Monthly Salary (process and payment)'},
  {l:'Numbering',num:[['sk','Salary SK Number','Individual Salary Changes and Mass Salary Change']]},
  {l:'Approval & Posting',f:'Salary SK posting#post_sk:sel='+POST2+'|Other income, deduction and salary by schedule posting#post_oi:sel='+POST2,use:'Individual Salary Changes, Other Income & Deduction, Recurring Income'}]},
 {k:'pph',r:'/policy_pph',t:'PPh 21 Policy',d:'Follows the calculation of the current HRIS: TER (PMK 168/2023) every month, annual progressive true-up in PPh 21 Process › Annual (Final).',tabs:[
  {l:'Calculation',f:'DYN',use:'Monthly Salary, PPh 21 Process, Employee PPh Method'},
  {l:'Form 1721-A1',num:[['a1','1721-A1 Sequence Number','PPh 21 Process › Form 1721-A1']],sub:'a1'}]},
 {k:'lv',r:'/policy_leave',t:'Leave Policy',d:'Annual leave entitlement, eligibility, half-day leave, notice and posting.',tabs:[
  {l:'Annual Leave',f:'Annual leave entitlement (days)#days:num|Eligible after service (months)#elig:num|Allow half-day leave#half:bool|Minimum notice for annual leave (days, 0 = none)#notice:num',use:'Annual Leave Posting, Schedule Leave & Absence'},
  {l:'Numbering',num:[['lv','Leave Application Number','Schedule Leave & Absence']]},
  {l:'Approval & Posting',f:'Leave and adjustment posting#post_lv:sel='+POST2,use:'Schedule Leave & Absence, Adjust Leave Entitlement'}]},
 {k:'trm',r:'/policy_termination',t:'Termination Policy',d:'Retirement age, clearance, resignation notice, default proration and numbering.',tabs:[
  {l:'Termination',f:'Retirement age (years)#retire_age:num|Clearance must be complete before posting#clr_req:bool|Minimum resignation notice (days)#notice:num|Proportional payroll by default#prop:bool|Termination posting#post_trm:sel='+POST2,use:'Regular / Mass Termination, Personal Data Center, Due Tasks'},
  {l:'Numbering',num:[['trm','Termination Number','Regular and Mass Termination']]}]},
 {k:'loan',r:'/policy_loan',t:'Loan Policy',d:'Loan eligibility, numbering and disbursement.',tabs:[
  {l:'Eligibility',f:'Allow more than one active loan#multi:bool|Disbursement#post_loan:sel=Approve then Disburse,Disburse on approval',use:'Loan Application, Rescheduling'},
  {l:'Numbering',num:[['loan','Loan Application Number','Loan Application']]}]},
 {k:'sec',r:'/policy_security',t:'Security Policy',d:'Password rules for every user of the HRIS.',tabs:[
  {l:'Password',f:'Minimum password length#min:num|Require upper and lower case, number and symbol#complex:bool|Lock user after failed logins (0 = never)#lock:num|Password expires after (days, 0 = never)#exp:num',use:'Change Password, Login'}]}];
const pol=k=>{DB.policy=DB.policy||{};const d=JSON.parse(JSON.stringify(POLDEF[k]));DB.policy[k]=Object.assign(d,DB.policy[k]||{});if(POLDEF[k].num)DB.policy[k].num=Object.assign(JSON.parse(JSON.stringify(POLDEF[k].num)),(DB.policy[k]||{}).num||{});return DB.policy[k]};
const polNum=(k,key)=>{const p=pol(k);return (p.num&&p.num[key])||p[key]};
function fmtNo(n,date,cnt){const d=String(date||TODAY);let s=(n.fmt||'').replace('{YYYY}',d.slice(0,4)).replace('{YY}',d.slice(2,4)).replace('{MM}',d.slice(5,7));return s+String(cnt).padStart(+n.dig||4,'0')}
function nextNo(k,key,date,seed){DB.policy=DB.policy||{};const n=polNum(k,key),y=String(date||TODAY).slice(0,4),ck=k+'.'+key+(n.reset==='Yearly'?'.'+y:'');DB.policy.cnt=DB.policy.cnt||{};const c=(DB.policy.cnt[ck]||seed||0)+1;DB.policy.cnt[ck]=c;return fmtNo(n,date,c)}
/* the counters of the server (cntSrv) are exact: a counter that is not there yet starts at 0, not at the seed */
const peekNo=(k,key,date,seed)=>{const n=polNum(k,key),y=String(date||TODAY).slice(0,4),ck=k+'.'+key+(n.reset==='Yearly'?'.'+y:''),C=DB.policy.cnt||{};return fmtNo(n,date,(C[ck]!=null?C[ck]:DB.policy.cntSrv?0:seed||0)+1)};

/* ---------- page ---------- */
function pphFields(){const T=refRows('/pph_template').map(x=>x.nama);return 'Default PPh method#def:sel='+T.join(',')+'|Method can be changed per employee#per_emp:bool'}
V.policy=route=>{const P_=POLPAGES.find(x=>x.r===route),p=pol(P_.k),S0=pst(route),tab=S0.ptab||0,E=S0.err||{};
 const tabs='<div class="tabs" style="margin-bottom:16px"><button class="'+(tab===0?'on':'')+'" data-act="poltab" data-r="'+route+'" data-id="0">Summary</button>'+P_.tabs.map((t,i)=>'<button class="'+(tab===i+1?'on':'')+'" data-act="poltab" data-r="'+route+'" data-id="'+(i+1)+'">'+t.l+'</button>').join('')+'</div>';
 const vfmt=(f,v)=>f.type==='bool'?(v==='Yes'?'Yes':'No'):esc(v);
 let body;
 if(tab===0){body='<div class="grid g2">'+P_.tabs.map((t,i)=>{const F=t.f?pform(t.f==='DYN'?pphFields():t.f):[];return '<div class="card" style="padding:18px 20px"><div class="row jb" style="margin-bottom:12px"><div class="pch" style="margin:0">'+ic('sliders',16)+esc(t.l)+'</div>'+B('Edit','poltab',{sm:1,i:'edit',id:i+1,r:route})+'</div>'+
  (t.num?'<dl class="kv">'+t.num.map(n=>{const c=polNum(P_.k,n[0]);return '<dt>'+esc(n[1])+'</dt><dd>'+(n[3]&&c.method==='Manual'?'Manual entry':'<code class="pno">'+esc(peekNo(P_.k,n[0],TODAY,n[0]==='empid'?EMP().length+11:0))+'</code>')+'</dd>'}).join('')+'</dl>':'<dl class="kv">'+F.map(f=>'<dt>'+esc(f.l)+'</dt><dd>'+vfmt(f,p[f.k])+'</dd>').join('')+'</dl>')+
  '<p class="mut small" style="margin:12px 0 0">Used by: '+esc(t.use||(t.num?t.num.map(n=>n[2]).join(', '):''))+'</p></div>'}).join('')+'</div>'}
 else{const t=P_.tabs[tab-1];
  if(t.num)body='<div class="card" style="overflow:hidden"><div class="tbar"><b>'+esc(t.l)+'</b><span class="mut small">Tokens: {YYYY} {YY} {MM} · running number is added at the end</span></div><div class="tw"><table><thead><tr><th>Number</th><th>Method</th><th>Format</th><th class="r">Digits</th><th>Reset</th><th>Next number (preview)</th><th>Used by</th></tr></thead><tbody>'+
   t.num.map(n=>{const c=polNum(P_.k,n[0]);return '<tr><td><b style="font-weight:600">'+esc(n[1])+'</b></td><td>'+(n[3]?'<select data-chg="poln" data-r="'+route+'" data-k="'+n[0]+'" data-f="method" aria-label="Method"><option'+(c.method!=='Manual'?' selected':'')+'>Automatic</option><option'+(c.method==='Manual'?' selected':'')+'>Manual</option></select>':'<span class="chip">Automatic</span>')+'</td>'+
    '<td><input data-chg="poln" data-r="'+route+'" data-k="'+n[0]+'" data-f="fmt" value="'+esc(c.fmt)+'" aria-label="Format" style="width:170px"'+(n[3]&&c.method==='Manual'?' disabled':'')+'></td><td class="r"><input type="number" min="1" max="10" data-chg="poln" data-r="'+route+'" data-k="'+n[0]+'" data-f="dig" value="'+esc(c.dig)+'" aria-label="Digits" style="width:70px"></td>'+
    '<td><select data-chg="poln" data-r="'+route+'" data-k="'+n[0]+'" data-f="reset" aria-label="Reset"><option'+(c.reset==='Yearly'?' selected':'')+'>Yearly</option><option'+(c.reset!=='Yearly'?' selected':'')+'>Never</option></select></td><td>'+(n[3]&&c.method==='Manual'?'<span class="mut small">Typed in the form (Manual NIK)</span>':'<code class="pno">'+esc(peekNo(P_.k,n[0],TODAY,n[0]==='empid'?EMP().length+11:0))+'</code>')+'</td><td class="small mut">'+esc(n[2])+'</td></tr>'}).join('')+'</tbody></table></div><p class="mut small" style="padding:0 16px 14px;margin:0">Changes are saved immediately and apply to new records only; existing numbers stay as they are.</p></div>';
  else{const F=pform(t.f==='DYN'?pphFields():t.f),V_=S0.vals||p;body='<div class="card" style="padding:20px 24px"><form class="fg" id="polf" data-sub="polsave" novalidate>'+F.map(f=>inp(f,V_[f.k],E[f.k])).join('')+'<button type="submit" hidden></button></form>'+
   (P_.k==='pph'?'<div class="banner" style="margin-top:16px">'+ic('info',18)+'<span>Monthly PPh 21 uses the <b>TER</b> table (PPh TER master, category A / B / C from PTKP) on gross income incl. BPJS paid by the company. The annual true-up uses <b>Tax Bracket</b>, <b>Occupational Expense</b> and <b>PTKP</b> masters. “PPh Borne by Company” means the tax is not deducted from take home pay. Same rules as the current HRIS.</span></div>':'')+
   '<div class="row" style="justify-content:space-between;margin-top:18px;flex-wrap:wrap;gap:8px"><span class="mut small">Used by: '+esc(t.use||'')+'</span><div class="row" style="gap:8px">'+B('Restore default','poldef',{i:'undo',r:route})+B('Save Policy','polsave',{p:1,i:'check',r:route})+'</div></div></div>'}}
 return ph(P_.t,P_.d)+'<div class="lstat"><span class="lp">'+ic('sliders',14)+'Setup › Policy</span>'+(p.updated_at?'<span class="ls mut">Last changed '+esc(dfmt(p.updated_at))+' by '+esc(p.updated_by||'')+'</span>':'<span class="ls mut">Default settings</span>')+'</div>'+tabs+body};
POLPAGES.forEach(x=>L(x.r,{t:'policy',ti:x.t}));
Object.assign(ACT,{
 poltab:(id,b)=>{const P=pst(b.dataset.r);P.ptab=+id;P.err=null;P.vals=null;render()},
 polsave:(id,b)=>{const r=(b&&b.dataset.r)||S.v,P_=POLPAGES.find(x=>x.r===r),P=pst(r),t=P_.tabs[P.ptab-1],F=pform(t.f==='DYN'?pphFields():t.f),o={},E={};
  F.forEach(f=>{const el=document.getElementById('f_'+f.k);let v=el?String(el.value).trim():'';if(f.type==='num'){if(v===''||isNaN(+v)||+v<0)E[f.k]='Enter a number 0 or more';v=+v}o[f.k]=v});
  if(o.retire_age!==undefined&&(o.retire_age<40||o.retire_age>70))E.retire_age='Use 40–70';if(o.payday!==undefined&&(o.payday<1||o.payday>31))E.payday='Use 1–31';if(o.days!==undefined&&o.days>40)E.days='Use 0–40';if(o.min!==undefined&&o.min<6)E.min='At least 6';
  if(Object.keys(E).length){P.err=E;P.vals=o;render();return}const p=pol(P_.k);Object.assign(p,o,{updated_at:nowS(),updated_by:meName()});P.err=null;P.vals=null;save();render();toast(P_.t+' saved.')},
 poldef:(id,b)=>{const r=b.dataset.r,P_=POLPAGES.find(x=>x.r===r),t=P_.tabs[pst(r).ptab-1],F=pform(t.f==='DYN'?pphFields():t.f),p=pol(P_.k);F.forEach(f=>p[f.k]=POLDEF[P_.k][f.k]);p.updated_at=nowS();p.updated_by=meName();save();render();toast('Default settings restored.')}});
SUB.polsave=()=>ACT.polsave(null,{dataset:{r:S.v}});
Object.assign(CHG,{poln:el=>{const P_=POLPAGES.find(x=>x.r===el.dataset.r),p=pol(P_.k),n=polNum(P_.k,el.dataset.k);let v=el.value;if(el.dataset.f==='dig')v=Math.max(1,Math.min(10,+v||4));if(el.dataset.f==='fmt')v=v.slice(0,20);n[el.dataset.f]=v;if(p.num&&p.num[el.dataset.k])p.num[el.dataset.k]=n;else p[el.dataset.k]=n;p.updated_at=nowS();p.updated_by=meName();save()}});

/* ---------- wiring: numbering ---------- */
const NUMMAP={'/employee_movement':['emp','pcn','no_pcn'],'/trn_pelanggaran':['emp','vio','nomor_pelanggaran'],'/award_entry':['emp','awd','no_award'],'/trn_personal_salary':['pay','sk','no_surat'],'/employee_loan':['loan','loan','no_loan'],'/leave_schedule':['lv','lv','no_cuti'],'/employee_termination':['trm','trm','no_trm']};
const _addRow=addRow;addRow=function(route,o){const m=NUMMAP[route];if(m&&DB.policy&&!o.__seed){const dt=o.tanggal_efektif||o.tanggal_peringatan||o.tanggal_award||o.effective_date||o.mulai||TODAY;o[m[2]]=nextNo(m[0],m[1],dt,(DB[route]||[]).length)}return _addRow(route,o)};
TRX['/employee_loan'].no=r=>r.no_loan||('LN/'+String(r.effective_date||'2026').slice(0,4)+'/'+pad(r.id));
TRX['/employee_termination'].no=r=>r.no_trm||('TRM/'+String(r.created_at||TODAY).slice(0,4)+'/'+pad(r.id));
/* employee ID on New Employee posting */
(function(){const c=CFG['/new_employee'],op=c.onPost;c.onPost=r=>{const n=polNum('emp','empid');if(!r.nik_manual&&n.method!=='Manual'){const used=x=>EMP().some(e=>String(e.nik)===x)||(DB['/new_employee']||[]).some(y=>y!==r&&String(y.nik_manual||'')===x);do r.nik_manual=nextNo('emp','empid',r.tanggal_bergabung,EMP().length+11);while(used(String(r.nik_manual)))}return op(r)}})();
/* ---------- wiring: auto-post on approval ---------- */
const AUTOPOST={'/employee_movement':['emp','post_pcn'],'/new_employee':['emp','post_ne'],'/trn_pelanggaran':['emp','post_va'],'/award_entry':['emp','post_va'],'/trn_personal_salary':['pay','post_sk'],'/ScreenSalaryAdjustment':['pay','post_oi'],'/salary_by_schedule':['pay','post_oi'],'/leave_schedule':['lv','post_lv'],'/leave_adjust':['lv','post_lv'],'/employee_termination':['trm','post_trm'],'/employee_loan':['loan','post_loan']};
const _trxDo=trxDo;trxDo=function(route,ids,act,reason){const a=AUTOPOST[route];if(act==='Approve'&&a&&/on approval/.test(pol(a[0])[a[1]])){if(route==='/employee_termination'&&pol('trm').clr_req==='Yes'){const bad=ids.map(id=>rowOf(route,id)).filter(r=>r&&trmClr(r).done<4);if(bad.length){_trxDo(route,ids,'Approve');toast('Approved. Posting waits until the clearance sheet is complete.');return}}_trxDo(route,ids,'Approve');_trxDo(route,ids,'Post');return}_trxDo(route,ids,act,reason)};
/* termination: clearance required blocks posting */
const _trxAsk=trxAsk;trxAsk=function(route,ids,act){if(act==='Post'&&route==='/employee_termination'&&pol('trm').clr_req==='Yes'){const bad=ids.map(id=>rowOf(route,id)).filter(r=>r&&trmClr(r).done<4);if(bad.length){openModal({k:'info',t:'Clearance not complete',b:'<p>'+esc(bad.map(r=>r.nama_lengkap).join(', '))+' still have open clearance items. Termination Policy requires a complete clearance sheet before posting.</p>'});return}}_trxAsk(route,ids,act)};
/* ---------- wiring: validations from policy ---------- */
const _validate3=validate;validate=function(route,vals,id){const E=_validate3(route,vals,id);
 if(route==='/new_employee'&&polNum('emp','empid').method==='Manual'&&!vals.nik_manual)E.nik_manual='Employee ID is manual (Personnel Policy) — enter the ID';
 if(route==='/leave_schedule'){const p=pol('lv');if(p.half!=='Yes'&&vals.hari&&vals.hari!=='Full Day')E.hari='Half-day leave is not allowed (Leave Policy)';if(vals.jenis==='Annual Leave'&&+p.notice>0&&vals.mulai&&!id&&dDiff(TODAY,vals.mulai)<+p.notice)E.mulai='Annual leave needs '+p.notice+' day(s) notice (Leave Policy)'}
 /* a resignation = a reason of the category Voluntary; the example code RSG is not in the masters (QA, 08-12-2026) */
 if(route==='/employee_termination'&&vals.tanggal_pengajuan&&vals.tanggal_efektif&&((refRows('/__terminasi').find(x=>x.kode===vals.kode_terminasi)||{}).kategori==='Voluntary'||vals.kode_terminasi==='RSG')){const n=+pol('trm').notice;if(n&&dDiff(vals.tanggal_pengajuan,vals.tanggal_efektif)<n)E.tanggal_efektif='A resignation needs '+n+' days notice between the Applied Date and the Effective Date (Termination Policy)'}
 if(route==='/employee_loan'&&vals.nik){const p=pol('loan');if(p.multi!=='Yes'&&(DB['/employee_loan']||[]).some(l=>l.nik===vals.nik&&String(l.id)!==String(id)&&['Open','Approved','Posted'].includes(l.status)&&!l.eliminated))E.nik='Employee already has an active loan (Loan Policy)'}
 return E};
CFG['/employee_termination'].dflt=Object.assign({},CFG['/employee_termination'].dflt,{get proporsional_payroll(){return pol('trm').prop==='Yes'?'Yes':'No'}});
/* ---------- wiring: payroll proration, rounding, payment day ---------- */
const lastDay=p=>dstr(new Date(+p.slice(0,4),+p.slice(5,7),0));
const _calcPay=calcPay;calcPay=function(e,p){const pp=pol('pay'),s=p+'-01',l=lastDay(p),a=e.tanggal_bergabung>s?e.tanggal_bergabung:s,b=e.tanggal_resign&&e.tanggal_resign<l?e.tanggal_resign:l;let f=1;
 if(typeof payBasic30!=='function'&&!/^None/.test(pp.prorate)&&(a>s||b<l)){f=pp.prorate==='Working days'?workDays(a,b)/Math.max(1,workDays(s,l)):(dDiff(a,b)+1)/(dDiff(s,l)+1);f=Math.max(0,Math.min(1,f))}
 const x=_calcPay(f<1?Object.assign({},e,{upah:Math.round(e.upah*f)}):e,p);x.prorate=f;const rd=pp.round==='Rp 100'?100:pp.round==='Rp 1.000'?1000:1;if(rd>1)x.thp=Math.round(x.thp/rd)*rd;return x};
ACT.prpay=()=>{const p=pst('/payroll_process').per;openModal({k:'confirm',t:'Select Payment Date',b:'Confirm payment for '+esc(pfmt(p))+'?',input:'Payment date',ok:'Confirm',act:'prpayok',i:'check',date:1});const el=$('#cfin');if(el)el.value=p+'-'+p2(Math.min(+pol('pay').payday||25,+lastDay(p).slice(8)))};
/* ---------- wiring: PPh 21 default method ---------- */
const _pphTpl=pphTpl;pphTpl=function(nik){const p=pol('pph');if(p.per_emp!=='Yes')return p.def;const m=curRow('/employee_template_pph',nik).mapped_pph_template;return m||p.def};
/* 1721-A1 numbering from policy */
const _pph21b=V.pph21;V.pph21=route=>{let h=_pph21b(route);const per=pst(route).per||PERIOD,n=polNum('pph','a1');return h.replace(/1\.1-\d\d\.12-(\d{7})/g,(m,d)=>fmtNo(n,per.slice(0,4)+'-12-01',+d))};
/* ---------- wiring: leave entitlement ---------- */
doGenLeave=function(y,nik){const p=pol('lv');let gen=0,skip=0,inv=0;activeEmps().filter(e=>!nik||e.nik===nik).forEach(e=>{if(DB.leaveBal.some(b=>b.nik===e.nik&&+b.tahun===+y)){skip++;return}const mos=pmMonths(e.tanggal_bergabung,y+'-12-31');if(mos<+p.elig){inv++;DB.leaveBal.push({nik:e.nik,nama:e.nama,tahun:y,tahun_jatah:y,ent:0,taken:0,note:'Service < '+p.elig+' months'});return}DB.leaveBal.push({nik:e.nik,nama:e.nama,tahun:y,tahun_jatah:y,ent:+p.days,taken:y===2026?Math.floor(rnd()*7):0,note:''});gen++});return [gen,skip,inv]};
/* ---------- wiring: security policy ---------- */
ACT.pwdok=()=>{const f=$('#pwf'),c=f.cur.value,n=f.nw.value,k=f.cf.value,p=pol('sec'),E={};if(!c)E.cur='Required';if(n.length<+p.min)E.nw='At least '+p.min+' characters (Security Policy)';else if(p.complex==='Yes'&&!(/[a-z]/.test(n)&&/[A-Z]/.test(n)&&/\d/.test(n)&&/[^A-Za-z0-9]/.test(n)))E.nw='Use upper and lower case, a number and a symbol';else if(n===ME_NIK()||n.toLowerCase().includes(meName().split(' ')[0].toLowerCase()))E.nw='Do not use your employee ID or name';if(k!==n)E.cf='Does not match the new password';if(Object.keys(E).length){S.modal.err=E;render();return}S.modal=null;render();toast('Password changed.')};

/* ---------- data stays: no more resets on new versions ---------- */
load=function(){try{const s=JSON.parse(storeGet()||'null');if(s&&s.DB&&(IS_UAT||String(s.v||'').startsWith('inf-hris-v5'))){DB=s.DB;Object.keys(CFG).forEach(k=>{const c=CFG[k];if(c.ds||DB[k])return;const sd=c.seed||(c.seedFn&&c.seedFn());DB[k]=sd?sd.map((a,i)=>toRow(c,a,i)):[]});DB.policy=DB.policy||{};return true}}catch(e){}return false};
const _seedAll6=seedAll;seedAll=function(){_seedAll6();DB.policy={}};
/* re-entrancy guard: a blur/change fired while the page is being re-drawn waits for the current draw */
const _render3=render;let RENDERING=false;render=function(){if(RENDERING){setTimeout(render,0);return}RENDERING=true;try{_render3()}finally{RENDERING=false}};
