/* ===== 37l · Performance Allowance Rate (27 Nov 2026)
 * The monthly Tunjangan Prestasi / Insentif Kinerja rate is set once per year (Jan–Dec) and applies automatically.
 * A rate can be set for all employees, a Business Unit, a Business Group (e.g. SGN) or a Company: the most specific
 * posted one is used. Performance Allowance Rate (Exceptions) keeps the exceptions per employee (upload), which win over the annual rate.
 * A year is entered as Draft and must be Posted; a posted year cannot be changed or deleted. A correction is a Revision
 * (new version): months whose payroll is already posted keep the posted rate, only later months can change.
 * Calculation (Payroll Policy › Performance Allowance › Calculation method), default as in "TP Calculation.xlsx" (TP 2026):
 *   month paid = TP of the month (prorated, less warning letter) × (1 + rate of the month);
 *   join month = TP of the join month − Σ TP × rate of the remaining months of the year (so the year adds up to the
 *   normal TP), paid in the join month or, joining on/after the cut-off day, the month after;
 *   termination month = Σ normal − Σ paid; warning letter deductions are not paid back. ===== */
const TPA='/tp_rate_annual',MON12=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const TPA_SCOPES=['All employees','Business Unit','Business Group','Company'];
const tpaRows=()=>DB[TPA]||(DB[TPA]=[]);
const tpaSc=r=>(r.scope||'All employees')+'|'+(r.scode||'');
const tpaPosted=(y,sc)=>tpaRows().filter(r=>+r.tahun===+y&&r.status==='Posted'&&(sc==null||tpaSc(r)===sc)).sort((a,b)=>b.ver-a.ver)[0]||null;
const tpaDraft=(y,sc)=>tpaRows().find(r=>+r.tahun===+y&&r.status==='Draft'&&tpaSc(r)===sc)||null;
const tpaScName=r=>{const s=r.scope||'All employees',c=r.scode||'';if(s==='All employees')return 'All employees';
 const n=s==='Business Unit'?nmOf('/unit_bisnis',c):s==='Business Group'?nmOf('/group_bisnis',c):nmOf('/perusahaan',c);return s+': '+c+(n&&n!==c?' — '+n:'')};
/* scope keys of an employee, most specific first */
function tpaKeys(nik){const e=empAny(nik)||{},co=refFind('/perusahaan',e.kode_perusahaan)||{},g=co.kode_grup_bisnis||'',gr=refFind('/group_bisnis',g)||{},bu=gr.kode_unit_bisnis||'';
 return [e.kode_perusahaan?'Company|'+e.kode_perusahaan:'',g?'Business Group|'+g:'',bu?'Business Unit|'+bu:'','All employees|'].filter(Boolean)}
const tpaFor=(nik,y)=>{for(const k of tpaKeys(nik)){const r=tpaPosted(y,k);if(r)return r}return null};
/* months that may no longer change: up to the last month with posted payroll */
const tpaLastLocked=()=>{let m='';(DB.payruns||[]).forEach(r=>{if(r.rows&&r.rows.some(x=>x.is_posted==='Yes')&&r.period>m)m=r.period});return m};
const tpaMonthLocked=(y,i)=>{const L_=tpaLastLocked();return !!L_&&(y+'-'+PRD.p2(i+1))<=L_};
/* rate of an employee for a month: exception (Performance Allowance Rate (Exceptions)) → posted annual rate of its scope → 0 */
tpRateOf=function(nik,p,k){const r=(DB['/tp_ik_rate']||[]).find(x=>x.nik===nik&&PRD.month(x.bulan)===p);if(r)return +r[k]||0;
 const A=tpaFor(nik,+p.slice(0,4));if(!A)return 0;return +((k==='ik_rate'?A.ik:A.tp)||[])[+p.slice(5,7)-1]||0};

/* ---------- calculation method ---------- */
Object.assign(POLDEF.pay,{tp_method:'Year-balanced'});
(function(){const pg=POLPAGES.find(x=>x.k==='pay');if(!pg)return;const t=pg.tabs.find(x=>x.l==='Performance Allowance');
 if(t&&!/tp_method/.test(t.f))t.f='Calculation method#tp_method:sel=Year-balanced,Monthly rate with December true-up|'+t.f})();
const tpYearBal=()=>pol('pay').tp_method!=='Monthly rate with December true-up';
const _tpSeries37l=tpSeries;tpSeries=function(o){if(!tpYearBal())return _tpSeries37l(o);
 const df=p=>prDefer37(o.join,o.res,p,o.cutoff),out=[];let sN=0,sP=0,carry=0;const resM=o.res?o.res.slice(0,7):'',endM=resM&&df(resM)?PRD.add(resM,1):resM;
 const joinM=o.join&&+o.join.slice(0,4)===+o.year?o.join.slice(0,7):'';
 /* rate effect of the months after m until December: Σ TP × rate */
 const ahead=m=>{let s=0;for(let k=m+1;k<=12;k++){const q=o.year+'-'+PRD.p2(k);s+=(o.base(q)||0)*(o.rate(q)||0)/100}return s};
 const prevDec=(o.year-1)+'-12';if(df(prevDec))carry=(o.base(prevDec)||0)*prOwn(o.join,o.res,prevDec,o.basis)*(1-(o.sp(prevDec)||0)/100);
 for(let mo=1;mo<=12;mo++){const p=o.year+'-'+PRD.p2(mo);if(endM&&p>endM)break;const share=prOwn(o.join,o.res,p,o.basis),base=o.base(p)||(carry&&p===endM?o.base(resM)||0:0),sp=Math.max(0,Math.min(100,o.sp(p)||0)),rate=o.rate(p)||0;
  const normal=base*share*(1-sp/100),isJoin=p===joinM,adj=isJoin?-ahead(mo):0;let paid=0,note='';
  if(!share&&!carry){out.push({p,share,base,sp,rate,normal:0,paid:0,note:''});continue}
  if(df(p)){note='Joined on/after day '+o.cutoff+' → paid next month';carry=normal+adj;sN+=normal;out.push({p,share,base,sp,rate,normal,paid:0,adj,note});continue}
  sN+=normal;
  if(p===endM){paid=sN-sP;note=p===resM?'Termination month: Σ normal − Σ paid':'Joined and left after the cut-off: paid this month'}
  else if(isJoin){paid=normal+adj+carry;note='Join month: TP − rate of the remaining months ('+Math.round(adj).toLocaleString('id-ID')+')'}
  else{paid=normal*(1+rate/100)+carry;note=(carry?'Incl. join month (joined after the cut-off) · ':'')+(rate?'Rate '+(rate>0?'+':'')+rate+'%':'')}
  if(sp)note=(note?note+' · ':'')+'Warning letter −'+sp+'%';
  carry=0;sP+=paid;out.push({p,share,base,sp,rate,normal,paid,adj,note})}
 return out};

/* ---------- screen ---------- */
L(TPA,{t:'tpann',ti:'Performance Allowance Rate',c:'',f:''});LIVE.add(TPA);
navAdd30('pay-set',I('Performance Allowance Rate',TPA,'PS','Salary'));
(function(){const c=CFG['/tp_ik_rate'];if(c){c.ti='Performance Allowance Rate (Exceptions)';c.su='Rate of one employee for one month. It replaces the annual rate for that employee and month. Upload the exceptions here. Warning letters (SP) are entered in Violation, not here.'}
 const n=IDX_R&&IDX_R['/tp_ik_rate'];if(n)n.l='Performance Allowance Rate (Exceptions)'})();
const pctTxt=v=>{v=+v||0;return (v>0?'+':'')+v.toLocaleString('id-ID',{maximumFractionDigits:2})+'%'};
const tpaScopeOpts=()=>[['All employees|','All employees']].concat(refRows('/unit_bisnis').map(x=>['Business Unit|'+x.kode,'Business Unit: '+x.kode+' — '+x.nama]),refRows('/group_bisnis').map(x=>['Business Group|'+x.kode,'Business Group: '+x.kode+' — '+x.nama]),refRows('/perusahaan').map(x=>['Company|'+x.kode,'Company: '+x.kode+' — '+x.nama]));
V.tpann=route=>{const R=tpaRows().slice().sort((a,b)=>b.tahun-a.tahun||tpaSc(a).localeCompare(tpaSc(b))||b.ver-a.ver),L_=tpaLastLocked();
 const cell=(r,k,i)=>{const v=(r[k]||[])[i];if(r.status!=='Draft'||tpaMonthLocked(r.tahun,i))return '<td class="r num'+(+v?'':' mut')+'">'+pctTxt(v)+'</td>';
  return '<td class="r"><input type="number" step="0.5" min="-100" max="100" class="tpa-in" value="'+(v==null?0:v)+'" data-chg="tpaset" data-id="'+r.id+'" data-k="'+k+'" data-m="'+i+'" aria-label="'+(k==='tp'?'TP':'IK')+' rate '+MON12[i]+' '+r.tahun+'"></td>'};
 const inUse=r=>tpaPosted(r.tahun,tpaSc(r))===r;
 const st=r=>r.status==='Posted'?(inUse(r)?'<span class="chip c-ok"><i></i>Posted · in use</span>':'<span class="chip c-pr"><i></i>Superseded</span>'):'<span class="chip c-wa"><i></i>Draft</span>';
 const acts=r=>r.status==='Draft'?B('Post','tpapost',{sm:1,p:1,i:'lock',id:r.id})+B('Delete','tpadel',{sm:1,d:1,i:'trash',id:r.id}):(inUse(r)&&!tpaDraft(r.tahun,tpaSc(r))?B('Revise','tparev',{sm:1,i:'edit',id:r.id})+tpaBtn37(r):'');
 const body=R.map(r=>'<tr class="tpa-r"><td rowspan="2"><b>'+r.tahun+'</b><div class="small" style="max-width:170px">'+esc(tpaScName(r))+'</div><div class="mut small">Version '+r.ver+'</div></td><td rowspan="2">'+st(r)+(r.posted_at?'<div class="mut small">'+esc(r.posted_by||'')+' · '+esc(r.posted_at)+'</div>':'')+'</td><td><b>TP</b></td>'+MON12.map((m,i)=>cell(r,'tp',i)).join('')+'<td rowspan="2"><div style="display:flex;flex-direction:column;gap:6px;align-items:stretch">'+acts(r)+'</div></td></tr>'+
  '<tr><td><b>IK</b></td>'+MON12.map((m,i)=>cell(r,'ik',i)).join('')+'</tr>').join('');
 const meth=tpYearBal()?'Year-balanced (as in TP Calculation): month paid = TP × (1 + rate), but a rate that turns back an earlier rate of the other sign (+5 % after −5 %) gives back the rupiah of that earlier rate, even if the TP changed in between; in the join month the rate of the remaining months is deducted so the year adds up to the normal TP; termination month = Σ normal − Σ paid.':'Monthly rate with December true-up.';
 return ph('Performance Allowance Rate','Monthly rate of Tunjangan Prestasi (TP) and Insentif Kinerja (IK), set per year for all employees, a Business Unit, a Business Group or a Company. Only a Posted rate is used; after posting it cannot be changed.',B('Add Rate','tpanew',{p:1,i:'plus'}))+
  '<div class="banner" style="margin-bottom:14px">'+ic('info',18)+'<span>Rate used for an employee and month: <b>1.</b> the exception in <button class="lnk" data-act="nav" data-id="/tp_ik_rate">Performance Allowance Rate (Exceptions)</button>, otherwise <b>2.</b> the Posted rate of the employee\'s Company, else Business Group, else Business Unit, else All employees, otherwise 0%. '+
  'Calculation: '+esc(meth)+' (Payroll Policy › Performance Allowance). To correct a posted rate use <b>Revise</b>: months with posted payroll'+(L_?' (up to '+esc(pfmt(L_))+')':'')+' keep their rate.</span></div>'+
  '<section class="card" style="overflow:hidden"><div class="tw"><table class="nogrid tpa-t"><thead><tr><th>Year · Applies to</th><th>Status</th><th></th>'+MON12.map(m=>'<th class="r">'+m+'</th>').join('')+'<th>Action</th></tr></thead><tbody>'+
  (body||'<tr><td colspan="16" class="empty">No annual rate yet. Click Add Rate.</td></tr>')+'</tbody></table></div></section>'};
CHG.tpaset=el=>{const r=tpaRows().find(x=>String(x.id)===el.dataset.id);if(!r||r.status!=='Draft')return;const i=+el.dataset.m;if(tpaMonthLocked(r.tahun,i)){toast('This month already has posted payroll.','err');return}
 let v=+el.value;if(isNaN(v)||v<-100||v>100){toast('Rate must be between -100 and 100.','err');return}r[el.dataset.k][i]=v;r.updated_at=nowS();r.updated_by=meName();save()};
const tpaNew=(y,sc,from)=>{const R=tpaRows(),id=R.reduce((a,r)=>Math.max(a,+r.id||0),0)+1,[scope,scode]=sc.split('|'),ver=R.filter(r=>+r.tahun===+y&&tpaSc(r)===sc).reduce((a,r)=>Math.max(a,r.ver),0)+1;
 const r={id,tahun:+y,scope,scode,ver,status:'Draft',tp:from?from.tp.slice():Array(12).fill(0),ik:from?from.ik.slice():Array(12).fill(0),created_at:nowS(),created_by:meName()};R.push(r);return r};
ACT.tpanew=()=>{const cur=+PERIOD.slice(0,4),ys=[cur,cur+1,cur-1];
 S.modal={k:'info',t:'Add Performance Allowance rate',w:520,b:'<p class="mut small" style="margin:0 0 12px">A Draft with all months 0%. Set the rates, then Post. The most specific posted rate applies (Company › Business Group › Business Unit › All employees).</p><div class="fg" style="grid-template-columns:1fr 2fr;gap:12px">'+
  '<label class="lbl" for="tpay">Year<select id="tpay">'+ys.map(y=>'<option>'+y+'</option>').join('')+'</select></label><label class="lbl" for="tpas">Applies to<select id="tpas">'+tpaScopeOpts().map(o=>'<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>').join('')+'</select></label></div>'+
  '<div class="row" style="justify-content:flex-end;margin-top:14px">'+B('Add','tpanewok',{p:1,i:'plus'})+'</div>'};render()};
ACT.tpanewok=()=>{const y=+(($('#tpay')||{}).value||0),sc=($('#tpas')||{}).value||'All employees|';S.modal=null;if(!y)return render();
 if(tpaRows().some(r=>+r.tahun===y&&tpaSc(r)===sc)){toast('This rate already exists — use Revise.','err');return render()}const r=tpaNew(y,sc);save();render();toast('Draft '+y+' · '+tpaScName(r)+' added. Set the rates, then Post.')};
ACT.tpapost=id=>{const r=tpaRows().find(x=>String(x.id)===String(id));if(!r)return;S.modal={k:'confirm',t:'Post the '+r.tahun+' rates?',b:esc(tpaScName(r))+' · version '+r.ver+'. After posting the rates are used for payroll and can no longer be changed or deleted. A later correction needs a Revision.',ok:'Post',act:'tpapostok',id:r.id,i:'lock'};render()};
ACT.tpapostok=id=>{const r=tpaRows().find(x=>String(x.id)===String(id));S.modal=null;if(!r||r.status!=='Draft')return render();const old=tpaPosted(r.tahun,tpaSc(r));
 if(old){/* months with posted payroll keep the rate that was used */for(let i=0;i<12;i++)if(tpaMonthLocked(r.tahun,i)){r.tp[i]=old.tp[i];r.ik[i]=old.ik[i]}old.status='Superseded';old.superseded_at=nowS()}
 r.status='Posted';r.posted_at=nowS();r.posted_by=meName();audit({action:'Posting',route:TPA,record:'Performance Allowance Rate '+r.tahun+' · '+tpaScName(r)+' v'+r.ver,detail:'TP '+r.tp.map(pctTxt).join(' ')+' · IK '+r.ik.map(pctTxt).join(' ')});save();render();toast('Rates '+r.tahun+' posted.')};
ACT.tpadel=id=>{const R=tpaRows(),i=R.findIndex(x=>String(x.id)===String(id));if(i<0||R[i].status!=='Draft'){toast('A posted rate cannot be deleted.','err');return}R.splice(i,1);save();render();toast('Draft deleted.')};
ACT.tparev=id=>{const r=tpaRows().find(x=>String(x.id)===String(id));if(!r||r.status!=='Posted')return;if(tpaDraft(r.tahun,tpaSc(r))){toast('There is already a Draft for this rate.','err');return}const d=tpaNew(r.tahun,tpaSc(r),r);d.rev_of=r.ver;save();render();toast('Revision '+r.tahun+' v'+d.ver+' created. Months with posted payroll are locked.')};

/* UAT data: the 2026 rates of "TP Calculation.xlsx" (TP 2026, Sugarcane) as a Draft for Business Group SGN to check and post */
const TPA_2026=[0,0,5,-5,0,-5,5,0,-5,0,5,0];
function tpa37Seed(){if(!(DB.__uat&&DB.__uat.by==='Migration'))return;const g=(refRows('/group_bisnis')[0]||{}).kode;if(!g)return;
 const old=tpaRows().find(r=>+r.tahun===2026&&r.status==='Draft'&&r.created_by==='Migration'&&!r.scope);
 if(old){old.scope='Business Group';old.scode=g;old.tp=TPA_2026.slice();old.note='From TP Calculation.xlsx (TP 2026)';return}
 if(tpaRows().some(r=>+r.tahun===2026))return;const r=tpaNew(2026,'Business Group|'+g);r.tp=TPA_2026.slice();r.created_by='Migration';r.note='From TP Calculation.xlsx (TP 2026)'}
const _load37l=load;load=function(){const r=_load37l.apply(this,arguments);try{if(r&&DB.__s37l!==2){tpa37Seed();DB.__s37l=2;save()}}catch(e){console.error(e)}return r};
if(typeof uatPkgApply==='function'){const _ua37l=uatPkgApply;uatPkgApply=function(){const r=_ua37l.apply(this,arguments);try{tpa37Seed();DB.__s37l=2;save()}catch(e){console.error(e)}return r}}

/* ---------- warning letter: number of months the TP / IK deduction applies (TP Calculation: SP1 50% 1 month,
 * SP2 100% 1 month, SP3 100% 2 months), counted from the warning start month ---------- */
(function(){const c=CFG['/tingkat_peringatan'];if(!c||c.F.some(f=>f.k==='potongan_bulan'))return;c.F=c.F.concat(pform('Allowance Deduction Months#potongan_bulan:num'));
 const i=c.C.findIndex(x=>/created/i.test(x.l));c.C.splice(i<0?c.C.length:i,0,{l:'Allowance Deduction Months',k:'potongan_bulan'});c._D=null})();
spDed=function(nik,p,o){let pct=0;(DB['/trn_pelanggaran']||[]).filter(v=>v.nik===nik&&v.status==='Posted'&&v.tanggal_mulai).forEach(v=>{const w=refFind('/tingkat_peringatan',v.kode_peringatan);if(!w)return;
  const a=spFrom37(v.tanggal_mulai,o),z=(v.tanggal_akhir||v.tanggal_mulai).slice(0,7),n=+w.potongan_bulan||0,hit=n>0?(p>=a&&p<=PRD.add(a,n-1)):(o.spWhole?(p>=a&&p<=(z>a?z:a)):p===a);
  if(hit)pct=Math.max(pct,+w.potongan_tp||0)});return pct};
function spMonths37Seed(){(DB['/tingkat_peringatan']||[]).forEach(w=>{if(w.potongan_bulan!==undefined||!(+w.potongan_tp>0))return;w.potongan_bulan=/PERINGATAN 3|SP ?3/i.test(w.nama||'')?2:1})}
const _load37l2=load;load=function(){const r=_load37l2.apply(this,arguments);try{if(r){spMonths37Seed()}}catch(e){console.error(e)}return r};
