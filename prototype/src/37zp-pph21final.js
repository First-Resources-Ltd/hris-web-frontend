/* ===== PPh21 Final (Blue: PPh-21 > Activities > PPh-21 Final Process; it replaces "PPh Correction (Late Termination)") =====
 * A termination can be posted after the payroll of its month was posted. That payroll used the monthly TER, so the tax
 * is calculated again as the final month. The income is always the income that was paid: payroll, Salary Analysis and
 * THR never change. The result is a separate record (DB.pph21Final) with the figures of that month before and after.
 * Before = what the payroll withheld. After = tax of the year - tax withheld in the earlier months (can be negative).
 * Only months that were really paid are used; no month is simulated. Recorded history (from the old system) is left out. */
if(IS_UAT){
var P21F='/pph_correction',p21All=()=>(DB.pph21Final||[]).filter(r=>!r.canceled_at),p21Of=nik=>p21All().filter(r=>r.nik===String(nik));

/* payroll and posted THR of one employee in one month */
function p21Month(nik,p){const run=(DB.payruns||[]).find(r=>r.period===p),x=run&&run.rows.find(z=>String(z.nik)===nik&&z.is_posted==='Yes'),c=x?x.calc||{}:null;let tb=0,tw=0;
 (DB.thr||[]).filter(r=>r.period===p).forEach(r=>r.rows.filter(z=>String(z.nik)===nik&&z.is_posted==='Yes').forEach(z=>{tb+=+z.upah||0;tw+=+z.pph||0}));
 if(!c&&!tb&&!tw)return null;const g=c&&c.gu||null,X=g?+g.X||0:0,br=c?+c.bruto||0:0,iur=c?+c.tkE||0:0;
 /* b = income without the tax allowance, X = tax allowance, C = income whose tax the employee bears, w = tax withheld */
 return {p,x:x||null,b:br-X+tb,X,C:(g?+g.N||0:br)+tb,iur,iurC:g?0:iur,w:(c?+c.pph||0:0)+tw,thr:tb,gu:!!g}}

/* null = not for this menu; why = cannot be processed (yet) */
function p21Case(t){const nik=String(t.nik),e=unEmp37(nik),d=String(t.tanggal_efektif||''),y=d.slice(0,4),rp=d.slice(0,7);
 if(!e||e.status==='Active'||String(e.tanggal_resign||'')!==d||p21Of(nik).some(r=>r.resign===d))return null;
 const paid=(DB.payruns||[]).filter(r=>r.period.startsWith(y)&&r.period>=rp).map(r=>({p:r.period,x:r.rows.find(z=>String(z.nik)===nik&&z.is_posted==='Yes')})).filter(z=>z.x).sort((a,b)=>a.p.localeCompare(b.p)),C={t,e,nik,rp,p:rp};
 if(!paid.length){const run=(DB.payruns||[]).find(r=>r.period===rp);if(run&&run.rows.length&&run.rows.every(isHist37))return null;
  const row=run&&run.rows.find(z=>String(z.nik)===nik);return Object.assign(C,{why:!run?'Payroll '+pfmt(rp)+' is not generated yet. If it is generated after this termination, it is calculated as final.':row?'The salary of '+pfmt(rp)+' is not posted yet. Post it first.':'No salary in payroll '+pfmt(rp)+'. This employee can be processed after the remaining salary is paid and posted.'})}
 const L=paid[paid.length-1];C.p=L.p;C.x=L.x;if(paid.every(z=>isHist37(z.x)))return null;
 if(paid.length>1)return Object.assign(C,{why:'Paid in more than one month from the termination month on ('+paid.map(z=>pfmt(z.p)).join(', ')+'). Check the salary first.'});
 if(L.x.calc&&L.x.calc.final)return Object.assign(C,{why:'Already calculated as final in payroll '+pfmt(L.p)+'.'});
 return C}
var p21Cases=()=>(DB['/employee_termination']||[]).filter(t=>t.status==='Posted'&&t.tanggal_efektif).map(p21Case).filter(Boolean).sort((a,b)=>b.p.localeCompare(a.p)||a.nik.localeCompare(b.nik));

/* The first month of employment. Someone who joins after the cut-off is paid one month later. A longer gap means that the
 * employee came from another company or system: the months start with the first salary here, and the user is warned. */
function p21Start(c){const y=c.rp.slice(0,4),jn=String(c.e.tanggal_bergabung||''),j=jn.startsWith(y)?+jn.slice(5,7):1,A=(DB.payruns||[]).filter(r=>r.period.startsWith(y)&&r.period<=c.p&&r.rows.some(z=>String(z.nik)===c.nik&&z.is_posted==='Yes')).map(r=>+r.period.slice(5)),f=A.length?Math.min(...A):j,gap=jn.slice(0,4)<y?f>1:f-j>1;
 return {j,m1:gap?f:j,gap:gap?y+'-'+pad(f,2):''}}
/* only reads: nothing of the payroll is changed */
function p21Calc(c){const y=c.rp.slice(0,4),st=p21Start(c),m2=Math.max(st.j,+c.rp.slice(5,7)),m1=Math.min(m2,st.m1),n=m2-m1+1,M=[];
 for(let m=st.j;m<=+c.p.slice(5,7);m++){const z=p21Month(c.nik,y+'-'+pad(m,2));if(z)M.push(z)}
 const F=M[M.length-1];if(!F||!F.x||F.p!==c.p)throw new Error('The last paid month is not found.');
 const ptkp=F.x.calc.ptkp,reason=isDeath(c.t)?'Death':'Resign',method=methodAt(c.nik,c.p),S_=k=>M.reduce((a,z)=>a+z[k],0),before={bruto:F.b+F.X,pph:F.w,tunj:F.X},E_=M.slice(0,-1);
 let after,d;if(method==='Gross Up'||method==='Mix'||M.some(z=>z.gu)){
  const W=E_.reduce((a,z)=>a+z.w,0),paidX=E_.reduce((a,z)=>a+z.X,0),Y=guYear({B:S_('b'),C:S_('C'),iur:S_('iur'),iurC:S_('iurC'),n,ptkp,death:reason==='Death'}),X=Y.X-paidX;
  after={bruto:F.b+X,pph:Y.tax-W,tunj:X};d={bruto:S_('b')+Y.X,tunjYear:Y.X,bj:Math.round(Y.F.bj),iur:S_('iur'),neto:Math.round(Y.F.neto),netoTax:Math.round(Y.F.net),pkp:Y.F.pkp,layers:Y.F.layers,tax:Y.tax,terPaid:W}}
 else{const f=pphFinal({months:M.map(z=>({bruto:z.b,iur:z.iur,ter:z.w})),m1,m2,ptkp,reason});
  after={bruto:before.bruto,pph:f.last,tunj:0};d={bruto:f.bruto,tunjYear:0,bj:f.bj,iur:f.iur,neto:f.neto,netoTax:f.netoTax,pkp:f.pkp,layers:f.layers,tax:f.taxDue,terPaid:f.terPaid}}
 return {ptkp,reason,method,n,m1,m2,gap:st.gap,before,after,d:Object.assign(d,{pt:ptkpAmt(ptkp),months:M.map(z=>({p:z.p,bruto:z.b+z.X,thr:z.thr,tunj:z.X,iur:z.iur,w:z.w}))})}}

/* the paid figures a result was made from; when they change the result must be made again */
var p21Src=(nik,resign,p)=>{const y=p.slice(0,4),o=[];for(let m=1;m<=+p.slice(5,7);m++){const z=p21Month(String(nik),y+'-'+pad(m,2));if(z)o.push([z.p,z.b,z.X,z.C,z.iur,z.w,z.x?z.x.calc.ptkp:''])}return JSON.stringify([resign,o])};
var p21Old=r=>{const e=unEmp37(r.nik);return !e||e.status==='Active'||String(e.tanggal_resign||'')!==r.resign||p21Src(r.nik,r.resign,r.p)!==r.src};

/* ---------- process and cancel ---------- */
var p21Show=L_=>{const P=pst(P21F),q=(P.q||'').toLowerCase();return L_.filter(c=>(!P.fp||c.p===P.fp)&&(!q||(c.nik+' '+(c.nama||(c.e||{}).nama||'')).toLowerCase().includes(q)))};
ACT.p21go=id=>{if(!canBtn(P21F,'Post')){toast('Your user group may not process here (User Manager › button "Post").','err');return}
 const P=pst(P21F),s=P.fs instanceof Set?P.fs:new Set(),L_=p21Show(p21Cases()).filter(c=>!c.why&&(id==='all'||s.has(c.nik)));if(!L_.length){toast('Select an employee first.','err');return}
 openModal({k:'confirm',t:'Final PPh 21 of '+L_.length+' employee(s)?',b:'PPh 21 is calculated again as the final month of employment. The posted payroll, the payment and Salary Analysis <b>do not change</b>. The figures before and after are saved in Process Result.',ok:'Final',act:'p21ok',id:L_.map(c=>c.t.id+'~'+c.p).join(','),i:'check'})};
ACT.p21ok=id=>{S.modal=null;if(!canBtn(P21F,'Post'))return render();const want=new Set(String(id).split(',')),bad=[],out=[];
 p21Cases().filter(c=>want.has(c.t.id+'~'+c.p)).forEach(c=>{if(c.why){bad.push(c.e.nama);return}
  try{const r=p21Calc(c),e=c.e,x=c.x;if(![r.before,r.after].every(o=>[o.bruto,o.pph,o.tunj].every(Number.isFinite)))throw new Error('not a number');
   const k=(DB['/employee_kpp']||[]).filter(z=>String(z.nik)===c.nik&&(!z.start_date||z.start_date<=c.p+'-31')).sort((a,b)=>String(a.start_date||'').localeCompare(String(b.start_date||''))).pop()||{};
   out.push(Object.assign({nik:c.nik,nama:e.nama,p:c.p,resign:c.t.tanggal_efektif,term:c.t.id,term_name:c.t.nama_terminasi||nmOf('/__terminasi',c.t.kode_terminasi)||'',kpp:k.mapped_kpp||'',npwp:npwpOf37(e),tpl:(pphMapAt(c.nik,c.p)||{}).mapped_pph_template||'',
    level:x.tingkat_jabatan||e.kode_tingkat_jabatan||'',loc:x.kode_lokasi_payroll||e.kode_lokasi_payroll||'',co:x.kode_perusahaan||e.kode_perusahaan||'',src:p21Src(c.nik,c.t.tanggal_efektif,c.p),created_at:nowS(),created_by:meName()},r))}
  catch(err){console.error(err);bad.push(c.e.nama)}});
 if(out.length){const A=DB.pph21Final=DB.pph21Final||[];let n=A.reduce((a,r)=>Math.max(a,+r.id||0),0);
  out.forEach(r=>{r.id=++n;A.push(r);audit({action:'Posting',route:P21F,record:'PPh21 Final '+r.p+' '+r.nik,detail:'PPh 21 '+rpN(r.before.pph)+' → '+rpN(r.after.pph)})});save()}
 const P=pst(P21F);P.fs=new Set();if(out.length)P.ft='res';P.pg=1;render();toast(out.length+' employee(s) finalized.'+(bad.length?' Not processed: '+bad.slice(0,3).join('; ')+'. Check the list again.':''),bad.length?'err':undefined)};
ACT.p21x=id=>{const r=p21All().find(z=>String(z.id)===String(id));if(!r)return;if(!canBtn(P21F,'Unpost')){toast('Your user group may not cancel here (User Manager › button "Unpost").','err');return}
 openModal({k:'confirm',t:'Cancel PPh21 Final of '+esc(r.nama)+'?',b:'Only this result is canceled. The posted payroll and Salary Analysis do not change. The employee can be processed again.',ok:'Cancel Final',act:'p21xok',id:r.id,d:1,i:'undo'})};
ACT.p21xok=id=>{S.modal=null;const r=p21All().find(z=>String(z.id)===String(id));if(!r||!canBtn(P21F,'Unpost'))return render();r.canceled_at=nowS();r.canceled_by=meName();
 audit({action:'Unposting',route:P21F,record:'PPh21 Final '+r.p+' '+r.nik,detail:'Result canceled'});save();render();toast('PPh21 Final of '+esc(r.nama)+' is canceled.')};

/* a result must be canceled before its termination or payroll can be unposted */
const _unBlock37zp=unBlock37;unBlock37=function(route,r){if(route==='/employee_termination'&&p21Of(r.nik).some(x=>x.resign===r.tanggal_efektif))return 'PPh21 Final is already processed: cancel it in PPh21 Final first';return _unBlock37zp.apply(this,arguments)};
['pedunpost','pedunpostok'].forEach(a=>{const f=ACT[a];ACT[a]=function(id,b){const P=pst(b.dataset.r),run=runOf(P.per),sel=P.esel instanceof Set?P.esel:new Set(),bad=run?run.rows.filter(x=>x.is_posted==='Yes'&&(id==='all'||sel.has(x.nik))&&p21Of(x.nik).some(r=>r.p>=run.period&&r.p.slice(0,4)===run.period.slice(0,4))):[];
 if(bad.length){S.modal=null;render();toast('PPh21 Final is already processed for '+bad.slice(0,3).map(x=>x.nama).join(', ')+'. Cancel it in PPh21 Final first.','err');return}return f.apply(this,arguments)}});

/* ---------- screen ---------- */
CFG[P21F].ti='PPh21 Final';if(IDX_R[P21F])IDX_R[P21F].l='PPh21 Final';
pphFixRows=()=>p21All().map(r=>({e:unEmp37(r.nik)||{nik:r.nik,nama:r.nama},p:r.p,b:r.before,a:r.after}));
var p21Gap=g=>g?'<span class="chip c-wa">No salary here before '+esc(pfmt(g))+': check earlier income this year</span>':'';
ACT.p21tab=id=>{const P=pst(P21F);P.ft=id;P.pg=1;render()};
CHG.p21per=el=>{const P=pst(P21F);P.fp=el.value;P.fs=new Set();P.pg=1;render()};
CHG.p21sel=el=>{const P=pst(P21F),s=P.fs instanceof Set?P.fs:(P.fs=new Set());el.checked?s.add(el.dataset.id):s.delete(el.dataset.id);render()};
CHG.p21all=el=>{const P=pst(P21F);P.fs=new Set(el.checked?p21Show(p21Cases()).filter(c=>!c.why).map(c=>c.nik):[]);render()};
ACT.p21det=id=>{const r=p21All().find(z=>String(z.id)===String(id));if(!r)return;const d=r.d,row=(a,v,b)=>'<tr'+(b?' class="sa-tot"':'')+'><td>'+esc(a)+'</td><td class="r num">'+(typeof v==='number'?rpN(v):esc(v))+'</td></tr>';
 openModal({k:'info',t:'PPh21 Final · '+esc(r.nama),w:760,b:'<div class="mut small" style="margin-bottom:10px">'+esc(r.nik)+' · '+esc(r.reason)+' '+dfmt(r.resign)+' · PTKP '+esc(r.ptkp)+' · '+esc(r.method)+'</div><div style="max-height:min(560px,62vh);overflow:auto"><div class="tw"><table class="sa-t"><thead><tr><th>Paid month</th><th class="r">Gross (bruto)</th><th class="r">of which THR/Bonus</th><th class="r">of which tax allowance</th><th class="r">JHT + JP employee</th><th class="r">PPh 21 withheld</th></tr></thead><tbody>'+
  d.months.map(m=>'<tr><td>'+esc(pfmt(m.p))+'</td><td class="r num">'+rpN(m.bruto)+'</td><td class="r num">'+rpN(m.thr)+'</td><td class="r num">'+rpN(m.tunj)+'</td><td class="r num">'+rpN(m.iur)+'</td><td class="r num">'+rpN(m.w)+'</td></tr>').join('')+'</tbody></table></div><div class="tw" style="margin-top:14px"><table class="sa-t"><tbody>'+
  row('Months of employment in the year',String(r.n))+row('Gross income of the year (after)',d.bruto)+(d.tunjYear?row('of which tax allowance of the year',d.tunjYear):'')+row('Occupational expense',d.bj)+row('JHT + JP employee',d.iur)+row('Net income',d.neto)+(r.reason==='Death'?row('Net income for a full year',d.netoTax):'')+row('PTKP '+r.ptkp,d.pt)+row('PKP',d.pkp)+d.layers.map(l=>row('  '+l.rate+'% × '+rpN(l.w),Math.round(l.tax))).join('')+row('PPh 21 of the year',d.tax)+row('PPh 21 withheld before '+pfmt(r.p),d.terPaid)+row('PPh 21 '+pfmt(r.p)+' after',r.after.pph,1)+row('PPh 21 '+pfmt(r.p)+' before (payroll)',r.before.pph)+row('Difference (before − after)',r.before.pph-r.after.pph,1)+'</tbody></table></div></div>'})};
V.pphfix=route=>{const P=pst(route),A=p21Cases(),OK=A.filter(c=>!c.why),NO=A.filter(c=>c.why),RS=p21All().slice().sort((a,b)=>b.p.localeCompare(a.p)||b.id-a.id),tab=['ok','no','res'].includes(P.ft)?P.ft:'ok',base=tab==='ok'?OK:tab==='no'?NO:RS;
 const pers=[...new Set(A.concat(RS).map(c=>c.p))].sort().reverse();if(P.fp&&!pers.includes(P.fp))P.fp='';const R=p21Show(base),pg=pager(route,R.length),pageR=R.slice(pg.s,pg.s+pg.n),s=P.fs instanceof Set?P.fs:new Set(),n=p21Show(OK).filter(c=>s.has(c.nik)).length,nAll=p21Show(OK).length;
 const who=(nik,nama)=>'<b style="font-weight:600">'+esc(nama)+'</b><div class="mut small">'+esc(nik)+'</div>',num=(v,b)=>'<td class="r num">'+(b?'<b>':'')+rpN(v)+(b?'</b>':'')+'</td>',can=canBtn(P21F,'Post');
 const tabs='<div class="tabs" style="margin-bottom:16px">'+[['ok','Processable Employee',OK.length],['no','Un-Processable Employee',NO.length],['res','Process Result',RS.length]].map(x=>'<button class="'+(tab===x[0]?'on':'')+'" aria-selected="'+(tab===x[0])+'" data-act="p21tab" data-id="'+x[0]+'">'+x[1]+' ('+x[2]+')</button>').join('')+'</div>';
 const bar='<div class="tbar" style="flex-wrap:wrap;gap:10px"><label class="sin">'+ic('srch',16)+'<input id="pq" data-r="'+route+'" value="'+esc(P.q||'')+'" placeholder="Search employee…" aria-label="Search employee"></label><select data-chg="p21per" aria-label="Payroll period" style="width:auto"><option value="">All periods</option>'+pers.map(p=>'<option value="'+p+'"'+(P.fp===p?' selected':'')+'>'+esc(pfmt(p))+'</option>').join('')+'</select><span style="flex:1"></span>'+
  (tab==='ok'?B('Final selected ('+n+')','p21go',{p:1,i:'check',id:'sel',dis:!n||!can})+B('Final all ('+nAll+')','p21go',{i:'check',id:'all',dis:!nAll||!can}):tab==='res'?B('Export Excel','pphfixxl',{i:'dl',dis:!R.length}):'')+'</div>';
 const none=(k,t)=>'<tr><td colspan="'+k+'" class="empty">'+(base.length?'No matching data.':t)+'</td></tr>';let body;
 if(tab==='ok'){const all=R.length&&R.every(c=>s.has(c.nik));body='<table><thead><tr><th style="width:1%"><input type="checkbox" data-chg="p21all" aria-label="Select all"'+(all?' checked':'')+'></th><th>Employee</th><th>Company</th><th>Termination</th><th>Posted payroll</th><th>PTKP</th><th>Method</th><th class="r">Gross (bruto) paid</th><th class="r">PPh 21 withheld</th></tr></thead><tbody>'+
  (pageR.map(c=>{const z=p21Month(c.nik,c.p);return '<tr><td><input type="checkbox" data-chg="p21sel" data-id="'+esc(c.nik)+'" aria-label="Select '+esc(c.e.nama)+'"'+(s.has(c.nik)?' checked':'')+'></td><td>'+who(c.nik,c.e.nama)+p21Gap(p21Start(c).gap)+'</td><td>'+esc(nmOf('/perusahaan',c.x.kode_perusahaan)||c.x.kode_perusahaan||'')+'</td><td>'+dfmt(c.t.tanggal_efektif)+'<div class="mut small">'+esc(c.t.nama_terminasi||'')+'</div></td><td>'+esc(pfmt(c.p))+'</td><td>'+esc(c.x.calc.ptkp)+'</td><td>'+esc(methodAt(c.nik,c.p))+'</td>'+num(z.b+z.X)+num(z.w)+'</tr>'}).join('')||none(9,'No employee needs PPh21 Final: no termination was posted after the payroll of its month.'))+'</tbody></table>'}
 else if(tab==='no')body='<table><thead><tr><th>Employee</th><th>Termination</th><th>Period</th><th>Reason</th></tr></thead><tbody>'+(pageR.map(c=>'<tr><td>'+who(c.nik,c.e.nama)+'</td><td>'+dfmt(c.t.tanggal_efektif)+'<div class="mut small">'+esc(c.t.nama_terminasi||'')+'</div></td><td>'+esc(pfmt(c.p))+'</td><td>'+esc(c.why)+'</td></tr>').join('')||none(4,'No employee in this list.'))+'</tbody></table>';
 else{const T=(a,k)=>R.reduce((t,r)=>t+r[a][k],0),c3=(b,a,bold)=>num(b.bruto)+num(b.pph,bold)+num(b.tunj)+num(a.bruto)+num(a.pph,bold)+num(a.tunj)+num(b.bruto-a.bruto)+num(b.pph-a.pph,1)+num(b.tunj-a.tunj),sum=a=>({bruto:T(a,'bruto'),pph:T(a,'pph'),tunj:T(a,'tunj')});
  body='<table class="sa-t"><thead><tr><th rowspan="2">Employee</th><th rowspan="2">Period</th><th colspan="3" style="text-align:center">PPh21 Final Before</th><th colspan="3" style="text-align:center">PPh21 Final After</th><th colspan="3" style="text-align:center">Difference (before − after)</th><th rowspan="2">PTKP</th><th rowspan="2">Method</th><th rowspan="2">Processed</th><th rowspan="2"></th></tr><tr>'+'<th class="r">Gross</th><th class="r">PPh 21</th><th class="r">Tax allowance</th>'.repeat(3)+'</tr></thead><tbody>'+
  (pageR.map(r=>'<tr><td>'+who(r.nik,r.nama)+'<div class="mut small">'+esc(r.reason)+' '+dfmt(r.resign)+'</div>'+p21Gap(r.gap)+(p21Old(r)?'<span class="chip c-wa">Data changed: cancel and process again</span>':'')+'</td><td>'+esc(pfmt(r.p))+'</td>'+c3(r.before,r.after)+'<td>'+esc(r.ptkp)+'</td><td>'+esc(r.method)+'</td><td class="small">'+esc(dfmt(String(r.created_at).slice(0,10)))+'<div class="mut">'+esc(r.created_by)+'</div></td><td style="white-space:nowrap">'+B('Detail','p21det',{sm:1,i:'eye',id:r.id})+(canBtn(P21F,'Unpost')?' '+B('Cancel Final','p21x',{sm:1,i:'undo',id:r.id}):'')+'</td></tr>').join('')+
   (R.length?'<tr class="sa-tot"><td>Total ('+R.length+')</td><td></td>'+c3(sum('before'),sum('after'),1)+'<td></td><td></td><td></td><td></td></tr>':none(15,'Nothing is processed yet.')))+'</tbody></table>'}
 return ph('PPh21 Final','For a termination that was posted after the payroll of its month. PPh 21 is calculated again as the final month from the income that was paid. The payroll, the payment and Salary Analysis do not change. A positive difference means too much PPh 21 was withheld; a negative difference means too little.')+tabs+'<section class="card" style="overflow:hidden">'+bar+'<div class="tw">'+body+'</div>'+pg.html+'</section>'};
ACT.pphfixxl=()=>{const R=p21Show(p21All()),hd=v=>({v,s:XS.hd}),G=['Gross','PPh 21','Tax allowance'],K=['bruto','pph','tunj'],S3=['before','after'];if(!R.length)return;
 const rows=[['Employee ID','Employee Name','KPP Code','KPP Name','Period','PPh21 Final Before','','','PPh21 Final After','','','Difference (before − after)','','','PTKP','Method','Termination Date','NPWP','PPh Template','Job Level Code','Job Level Name','Location Code','Location Name','Company Code','Company Name','Status'].map(hd),['','','','',''].concat(G,G,G).map(hd)];
 R.forEach(r=>rows.push([xT(r.nik),r.nama,xT(r.kpp),nmOf('/kpp',r.kpp)||'',+r.p.replace('-','')].concat(S3.flatMap(a=>K.map(k=>xN(r[a][k]))),K.map(k=>xN(r.before[k]-r.after[k])),[r.ptkp,r.method,r.resign.split('-').reverse().join('-'),xT(String(r.npwp||'').replace(/\D/g,'')),r.tpl,r.level,nmOf('/tingkat_jabatan',r.level)||'',r.loc,nmOf('/lokasi',r.loc)||'',r.co,nmOf('/perusahaan',r.co)||'',p21Old(r)?'Data changed: cancel and process again':'Final'])));
 const t=(a,k)=>R.reduce((s,r)=>s+r[a][k],0),tn=v=>({v,s:XS.numtot});rows.push([{v:'Total',s:XS.tot},'','','',''].concat(S3.flatMap(a=>K.map(k=>tn(t(a,k)))),K.map(k=>tn(t('before',k)-t('after',k)))));
 saveXlsx('PPh21 Final',xlsxBook([{name:'PPh21 Final',rows,opt:{freezeRow:2,merges:['F1:H1','I1:K1','L1:N1','A1:A2','B1:B2','C1:C2','D1:D2','E1:E2'].concat('OPQRSTUVWXYZ'.split('').map(c=>c+'1:'+c+'2')),widths:[14,26,12,16,10,14,14,14,14,14,14,14,14,14,8,10,16,20,16,10,20,10,24,10,36,20]}}]));
 audit({action:'Export',route:P21F,record:'PPh21 Final',detail:R.length+' row(s)'})};
}
