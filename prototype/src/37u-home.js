/* ---------- UAT4-01..06: Home (was Dashboard) ----------
 * KPIs · To-do / Due Task recap per module (counts only, no names) · strategic sections shown only when the user can
 * open the related menu (an Administrator sees all): Workforce (per Organization Group, company, employment type,
 * gender, age, length of service), Turn Over (12 months, reasons), Contracts & retirement ahead, Payroll cost trend,
 * Discipline. No "Latest payroll" card. */
(function(){const n=IDX_R['/dashboard'];if(n)n.l='Home';if(CFG['/dashboard'])CFG['/dashboard'].ti='Home';NAV.forEach(x=>{if(x.r==='/dashboard')x.l='Home'})})();
const hmMod37=r=>{const p=IDX[r];return p&&p[0]?(p[0].l||'Other'):'Other'};
function hmTodo37(){const M=new Map(),add=(r,k)=>{const m=hmMod37(r);if(!M.has(m))M.set(m,{m,ap:0,po:0,due:0,r});M.get(m)[k]++};
 Object.keys(TRX).forEach(r=>{if(!canMenu(r))return;(DB[r]||[]).forEach(x=>{if(x.status==='Open')add(r,'ap');else if(x.status==='Approved')add(r,'po')})});
 try{dueTasks().forEach(t=>{const r=t[2]||'/dashboard';if(canMenu(r))add(r,'due')})}catch(x){}
 return [...M.values()].sort((a,b)=>(b.ap+b.po+b.due)-(a.ap+a.po+a.due))}
const hmBars37=(rows,opt)=>{opt=opt||{};const mx=Math.max(1,...rows.map(x=>x[1]));return '<div class="hm-bars">'+rows.map(x=>'<div class="hm-b"><span class="hm-bl" title="'+esc(x[0])+'">'+esc(x[0])+'</span><span class="hm-bt"><i style="width:'+Math.max(2,Math.round(x[1]/mx*100))+'%"></i></span><b class="num">'+(opt.money?rp(x[1]):fmtN(x[1]))+'</b></div>').join('')+'</div>'};
const hmCount37=(L_,f)=>{const m=new Map();L_.forEach(e=>{const k=f(e)||'—';m.set(k,(m.get(k)||0)+1)});return [...m.entries()].sort((a,b)=>b[1]-a[1])};
const hmCard37=(t,sub,body,act)=>'<section class="card hm-c"><div class="tbar"><b>'+t+'</b>'+(sub?'<span class="mut small">'+sub+'</span>':'')+(act||'')+'</div><div style="padding:12px 16px">'+body+'</div></section>';
/* Organization Group of the employee's organization; while no organization has a group yet, the top organization above it */
const orgHasGroup37=()=>(DB['/department']||[]).some(d=>d.kode_org_group);
const orgTop37=d=>{let x=d,n=0;while(x&&x.parent_code&&n<12){const p=refFind('/department',x.parent_code);if(!p)break;x=p;n++}return x};
const orgGroupOf37=e=>{const d=refFind('/department',e.kode_department)||{};if(orgHasGroup37()){const g=refFind('/org_group',d.kode_org_group);return g?g.nama:'Group not set'}const t=orgTop37(d);return t?(t.nama||t.kode):'—'};
V.dash=function(){const u=curU(),adm=isAdm(u),A=activeEmps().filter(e=>adm||typeof empAllowed!=='function'||empAllowed(e)),y=TODAY.slice(0,4);
 const all=EMP().filter(e=>adm||typeof empAllowed!=='function'||empAllowed(e)),hires=all.filter(e=>String(e.tanggal_bergabung||'').startsWith(y)),leav=all.filter(e=>e.tanggal_resign&&String(e.tanggal_resign).startsWith(y));
 const avg=(A.length+A.length-hires.length+leav.length)/2||1,to=leav.length/avg*100,T=hmTodo37(),tot=T.reduce((a,x)=>a+x.ap+x.po+x.due,0);
 const kpi=(l,v,s,i,r)=>'<button class="card hm-k"'+(r?' data-act="goto" data-id="'+r+'"':'')+'><span class="mut small">'+ic(i,15)+' '+l+'</span><b>'+v+'</b><span class="mut small">'+s+'</span></button>';
 let h=ph('Home',(new Date(TODAY+'T00:00:00')).toLocaleDateString('en-GB',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})+' · '+esc(u.nama||u.uid||''))+
  '<div class="grid g4 hm-ks">'+kpi('Active employees',fmtN(A.length),'of '+fmtN(all.length)+' total','users',canMenu('/personal_data_center')?'/personal_data_center':'')+kpi('New hires '+y,fmtN(hires.length),'joined since January','plus',canMenu('/new_employee')?'/new_employee':'')+
  kpi('Turn Over '+y,fmtN(leav.length),fmtN(to)+'% of average headcount','out',canMenu('/employee_termination')?'/employee_termination':'')+kpi('To-do',fmtN(tot),'approval, posting and due tasks','check','')+'</div>';
 h+=hmCard37('To-do / Due Task','per module · open the module to work on them','<div class="tw"><table><thead><tr><th>Module</th><th class="r">Waiting approval</th><th class="r">Ready to post</th><th class="r">Due tasks</th><th class="r">Total</th><th style="width:1%"></th></tr></thead><tbody>'+
  (T.map(x=>'<tr class="clk" data-act="goto" data-id="'+esc(x.r)+'"><td><b style="font-weight:600">'+esc(x.m)+'</b></td><td class="r num">'+(x.ap||'—')+'</td><td class="r num">'+(x.po||'—')+'</td><td class="r num">'+(x.due||'—')+'</td><td class="r num"><b>'+(x.ap+x.po+x.due)+'</b></td><td>'+ic('right',16)+'</td></tr>').join('')||'<tr><td colspan="6" class="empty">Nothing to do.</td></tr>')+'</tbody></table></div>');
 const S_=[];
 if(canMenu('/personal_data_center')){const ag=e=>{const a=ageAt37(e.tanggal_lahir,TODAY);return a==null?'—':a<25?'< 25':a<35?'25–34':a<45?'35–44':a<55?'45–54':'55+'},ten=e=>{const t=(new Date(TODAY)-new Date(e.tanggal_bergabung))/31557600000;return !(t>=0)?'—':t<1?'< 1 year':t<3?'1–3 years':t<5?'3–5 years':t<10?'5–10 years':'10+ years'};
  S_.push(hmCard37('Workforce per Organization Group',fmtN(A.length)+' active',(orgHasGroup37()?'':'<p class="mut small" style="margin:0 0 8px">No organization has an Organization Group yet, so the top organization is shown. Set the group in Organization Design › Organization.</p>')+hmBars37(hmCount37(A,orgGroupOf37).slice(0,15))));
  S_.push(hmCard37('Workforce per Company','',hmBars37(hmCount37(A,e=>e.nama_perusahaan||e.kode_perusahaan))));
  S_.push(hmCard37('Employment Type & Gender','',hmBars37(hmCount37(A,e=>e.tipe_karyawan||e.kode_tipe_karyawan))+'<div style="height:10px"></div>'+hmBars37(hmCount37(A,e=>e.jenis_kelamin||e.jekel))));
  S_.push(hmCard37('Age & Length of Service','',hmBars37(['< 25','25–34','35–44','45–54','55+'].map(k=>[k,A.filter(e=>ag(e)===k).length]))+'<div style="height:10px"></div>'+hmBars37(['< 1 year','1–3 years','3–5 years','5–10 years','10+ years'].map(k=>[k,A.filter(e=>ten(e)===k).length]))))}
 if(canMenu('/employee_termination')){const ms=[];for(let i=11;i>=0;i--)ms.push(mAdd(TODAY.slice(0,7)+'-01',-i).slice(0,7));
  const rows=ms.map(m=>[pfmt(m),all.filter(e=>String(e.tanggal_bergabung||'').startsWith(m)).length,all.filter(e=>String(e.tanggal_resign||'').startsWith(m)).length]),mx=Math.max(1,...rows.flatMap(r=>[r[1],r[2]]));
  const why=hmCount37(leav,e=>{const t=(DB['/employee_termination']||[]).find(x=>x.nik===e.nik);return t?(t.nama_terminasi||t.kode_terminasi):'Not recorded'});
  S_.push(hmCard37('Hires vs Turn Over','last 12 months','<div class="hm-tr">'+rows.map(r=>'<div class="hm-m"><div class="hm-cols"><i class="in" style="height:'+Math.round(r[1]/mx*100)+'%" title="'+r[1]+' hired"></i><i class="out" style="height:'+Math.round(r[2]/mx*100)+'%" title="'+r[2]+' left"></i></div><span>'+esc(r[0].split(' ')[0].slice(0,3))+'</span></div>').join('')+'</div><div class="mut small" style="margin-top:6px"><span class="hm-dot in"></span> hired · <span class="hm-dot out"></span> left</div>'));
  S_.push(hmCard37('Turn Over reasons '+y,fmtN(leav.length)+' leaver(s)',hmBars37(why.slice(0,10))))}
 if(canMenu('/employee_movement')||canMenu('/personal_data_center')){const d90=dAdd(TODAY,90),ra=+((pol('trm')||{}).retire_age||56),retY=A.filter(e=>{const a=ageAt37(e.tanggal_lahir,dAdd(TODAY,365));return a!=null&&a>=ra&&ageAt37(e.tanggal_lahir,TODAY)<ra}).length;
  const con=A.filter(e=>e.kontrak_akhir&&e.kontrak_akhir>=TODAY&&e.kontrak_akhir<=d90).length,prb=A.filter(e=>(e.kode_tipe_karyawan==='PRB')).length;
  S_.push(hmCard37('Ahead','contracts, probation and retirement','<div class="grid g3 hm-mini"><div><b>'+con+'</b><span class="mut small">contracts end in 90 days</span></div><div><b>'+prb+'</b><span class="mut small">on probation</span></div><div><b>'+retY+'</b><span class="mut small">reach retirement age ('+ra+') in 12 months</span></div></div>'))}
 if(canMenu('/payroll_process')){const R=(DB.payruns||[]).filter(r=>r.rows&&r.rows.length).sort((a,b)=>a.period.localeCompare(b.period)).slice(-6);
  if(R.length){const g=r=>r.rows.reduce((a,x)=>a+(+((x.calc||{}).gross)||0),0);S_.push(hmCard37('Payroll cost trend','gross per month, last '+R.length+' payroll(s)',hmBars37(R.map(r=>[pfmt(r.period),Math.round(g(r))]),{money:1})))}}
 if(canMenu('/trn_pelanggaran')){const V_=(DB['/trn_pelanggaran']||[]).filter(v=>v.status==='Posted'&&(!v.tanggal_akhir||v.tanggal_akhir>=TODAY)&&(!v.tanggal_mulai||v.tanggal_mulai<=TODAY));
  S_.push(hmCard37('Active warnings',fmtN(V_.length)+' running',V_.length?hmBars37(hmCount37(V_,v=>v.nama_peringatan||v.kode_peringatan)):'<p class="mut small" style="margin:0">No running warning letter.</p>'))}
 return h+(S_.length?'<div class="grid g2 hm-g">'+S_.join('')+'</div>':'')};
