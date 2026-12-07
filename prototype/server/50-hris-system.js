/* ===== The last menus of port 3100 that were not connected (the user, 03-12-2026) =====
 * User Access and Roles open the User Manager (users / user groups are kept there on the server).
 * C&B Diary lists the postings of salary and job changes from the audit trail.
 * Performance Allowance, Prorate & Leave Travel Check reads the calculated month from the server.
 * Backup & Environment shows this installation and makes a database backup on the server.
 * Migration Checklist uses the screen of port 3100 with the masters that are read from the server. */
['/user_access','/access_role'].forEach(r=>{SRVX[r]=p=>{xp(XADM).tab=p==='/access_role'?'groups':'users';setTimeout(()=>{if(S.v===p)go(XADM)},0);return srvWait(p)}});

/* ---------- C&B Diary ---------- */
const XDIARY={'/employee_movement':'Personnel Change (PCN)','/trn_personal_salary':'Personal Salary','/ScreenSalaryAdjustment':'Salary Adjustment','/new_employee':'New Employee'};
SRVX['/trn_cnb_diary']=r=>{if(!xLoad(r,async P=>{let out=[],before='';for(let i=0;i<10;i++){const d=await sapi('GET','audit-logs?limit=200&routes='+encodeURIComponent(Object.keys(XDIARY).join(','))+(before?'&before_id='+before:''));out=out.concat(d);if(d.length<200)break;before=d[d.length-1].id}
  P.rows=out.filter(x=>/^(Post|Unpost|Approve|Unapprove|Cancel|Reject|Add|Upload)/i.test(x.action||''))}))return xWait(r,'C&B Diary Log');
 const P=xp(r),q=(P.q||'').toLowerCase(),R=P.rows.filter(x=>!q||[x.record,x.detail,x.user_name,x.action,XDIARY[x.route]].join(' ').toLowerCase().includes(q));
 const PS=25,pg=Math.min(P.pg||1,Math.max(1,Math.ceil(R.length/PS))),show=R.slice((pg-1)*PS,pg*PS);
 const val=v=>v==null?'':typeof v==='object'?Object.entries(v).filter(([k])=>!/^(__|version)/.test(k)).slice(0,6).map(([k,x])=>k+': '+(typeof x==='object'?JSON.stringify(x):x)).join(' · '):String(v);
 return ph('C&B Diary Log','Postings of salary and job changes (PCN, Personal Salary, Salary Adjustment, New Employee), newest first')+'<section class="card" style="overflow:hidden"><div class="tbar"><div class="sin">'+ic('search',16)+'<input data-chg="xdq" placeholder="Search number, employee, user…" value="'+esc(P.q||'')+'"></div><span class="mut small">'+R.length+' record(s)</span>'+B('Download Excel','xdxl',{sm:1,i:'download'})+'</div>'+
  xTable([['Date'],['Model'],['Action'],['Record'],['Before'],['After'],['By']],show.map(x=>'<tr><td class="nowrap">'+esc(String(x.occurred_at||'').slice(0,16))+'</td><td>'+esc(XDIARY[x.route]||x.route)+'</td><td>'+esc(x.action)+'</td><td>'+esc(x.record||'')+(x.detail?'<div class="mut small">'+esc(x.detail)+'</div>':'')+'</td><td class="small">'+esc(val(x.before_value))+'</td><td class="small">'+esc(val(x.after_value))+'</td><td>'+esc(x.user_name||x.user_code||'')+'</td></tr>'),'No postings yet.')+
  '<div class="tbar">'+B('Previous','xdpg',{sm:1,id:pg-1,dis:pg<=1})+'<span class="mut small">Page '+pg+' of '+Math.max(1,Math.ceil(R.length/PS))+'</span>'+B('Next','xdpg',{sm:1,id:pg+1,dis:pg*PS>=R.length})+'</div></section>'};
CHG.xdq=el=>{const P=xp('/trn_cnb_diary');P.q=el.value;P.pg=1;render()};
ACT.xdpg=id=>{xp('/trn_cnb_diary').pg=+id;render()};
ACT.xdxl=()=>{const P=xp('/trn_cnb_diary');offerCsv('C&B Diary Log',toCsv(['Date','Model','Action','Record','Detail','By'],(P.rows||[]).map(x=>[String(x.occurred_at||'').slice(0,16),XDIARY[x.route]||x.route,x.action,x.record||'',x.detail||'',x.user_name||''])))};

/* ---------- Performance Allowance, Prorate & Leave Travel Check ---------- */
const XRC='/payroll_rule_check';
SRVX[XRC]=r=>{const P=xp(r);P.per=P.per||(SRV.lastPer||TODAY.slice(0,7));
 if(!xLoad(r,async p=>{p.d=await sapi('GET','payroll/rule-check?period='+p.per)}))return xWait(r,'Performance Allowance, Prorate & Leave Travel Check');
 const d=P.d||{rows:[]},q=(P.q||'').toLowerCase(),f=P.f||'',pc=v=>v==null?'–':(Math.round(+v*10000)/100)+'%';
 const R=d.rows.filter(x=>(!q||(x.employee_no+' '+x.full_name).toLowerCase().includes(q))&&(!f||(f==='pr'&&+x.share<1)||(f==='carry'&&+x.carry>0)||(f==='def'&&x.deferred)||(f==='sp'&&+x.warning>0)||(f==='bpc'&&+x.bpc>0)));
 const PS=25,pg=Math.min(P.pg||1,Math.max(1,Math.ceil(R.length/PS))),show=R.slice((pg-1)*PS,pg*PS);
 const F=[['','All'],['pr','Prorated'],['carry','Carried from last month'],['def','Paid next month'],['sp','Warning-letter deduction'],['bpc','Leave travel (BPC) paid']];
 return ph('Performance Allowance, Prorate & Leave Travel Check','The calculated month on the server: share of the month, TP / IK rate, warning-letter deduction and the amounts paid')+
  '<div class="card tbar" style="margin-bottom:16px"><label class="row small" style="gap:6px">Month<input type="month" data-chg="xrcper" value="'+esc(P.per)+'"></label><label class="row small" style="gap:6px">Show<select data-chg="xrcf">'+F.map(o=>'<option value="'+o[0]+'"'+(o[0]===f?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label><div class="sin">'+ic('search',16)+'<input data-chg="xrcq" placeholder="NIK or name" value="'+esc(P.q||'')+'"></div>'+
  '<span class="mut small">'+(d.run?'Run '+esc(d.run.code)+' · '+esc(d.run.status):'No salary run for this month yet')+' · '+R.length+' employee(s)</span>'+B('Download Excel','xrcxl',{sm:1,i:'download'})+'</div>'+
  '<section class="card" style="overflow:hidden">'+xTable([['Employee ID'],['Name'],['Join'],['Termination'],['Share of month',1],['Carried',1],['Next month'],['TP rate',1],['IK rate',1],['Warning',1],['TP paid',1],['IK paid',1],['BPC paid',1]],
   show.map(x=>'<tr><td>'+esc(x.employee_no)+'</td><td>'+esc(x.full_name)+'</td><td class="nowrap">'+esc(dfmt(x.join_date||''))+'</td><td class="nowrap">'+esc(x.resign_date?dfmt(x.resign_date):'')+'</td><td class="r">'+pc(x.share)+'</td><td class="r">'+(+x.carry?pc(x.carry):'')+'</td><td>'+(x.deferred?'Yes':'')+'</td><td class="r">'+pc(x.tp_rate)+'</td><td class="r">'+pc(x.ik_rate)+'</td><td class="r">'+(+x.warning?pc(x.warning):'')+'</td><td class="r">'+xAmt(x.tp)+'</td><td class="r">'+xAmt(x.ik)+'</td><td class="r">'+xAmt(x.bpc)+'</td></tr>'),d.run?'No employee matches.':'Generate the Monthly Salary of this month first.')+
  '<div class="tbar">'+B('Previous','xrcpg',{sm:1,id:pg-1,dis:pg<=1})+'<span class="mut small">Page '+pg+' of '+Math.max(1,Math.ceil(R.length/PS))+'</span>'+B('Next','xrcpg',{sm:1,id:pg+1,dis:pg*PS>=R.length})+'</div></section>'};
CHG.xrcper=el=>{const P=xp(XRC);if(!/^\d{4}-\d\d$/.test(el.value))return;P.per=el.value;P.st='';P.pg=1;render()};
CHG.xrcf=el=>{const P=xp(XRC);P.f=el.value;P.pg=1;render()};
CHG.xrcq=el=>{const P=xp(XRC);P.q=el.value;P.pg=1;render()};
ACT.xrcpg=id=>{xp(XRC).pg=+id;render()};
ACT.xrcxl=()=>{const P=xp(XRC),R=(P.d||{rows:[]}).rows;offerCsv('Payroll rule check '+P.per,toCsv(['Employee ID','Name','Join Date','Termination Date','Share of month','Carried','Paid next month','TP rate','IK rate','Warning deduction','TP paid','IK paid','BPC paid'],R.map(x=>[x.employee_no,x.full_name,x.join_date||'',x.resign_date||'',x.share,x.carry,x.deferred?'Yes':'',x.tp_rate,x.ik_rate,x.warning,x.tp,x.ik,x.bpc])))};

/* ---------- Backup & Environment ---------- */
const XBK='/uat_data';
SRVX[XBK]=r=>{if(!xAdm())return ph('Backup & Environment','')+'<div class="card empty">Only for the Administrator.</div>';
 if(!xLoad(r,async P=>{P.i=await sapi('GET','system/info')}))return xWait(r,'Backup & Environment');
 const i=xp(r).i,c=i.counts||{},kb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB',kv=(k,v)=>'<tr><td class="mut">'+k+'</td><td><b>'+esc(String(v??''))+'</b></td></tr>';
 return ph('Backup & Environment','This installation of HRIS and the backups of its database')+
  '<div class="grid g2" style="gap:16px"><section class="card"><div class="tbar"><b>Environment</b></div><div class="tw"><table>'+kv('Environment',i.environment)+kv('Database',i.database)+kv('Server time',i.time)+kv('PHP / Laravel',i.php+' / '+i.laravel)+kv('Employees (active)',fmtN(c.employees||0)+' ('+fmtN(c.active_employees||0)+')')+kv('Master records',fmtN(c.masters||0))+kv('Transactions',fmtN(c.transactions||0))+kv('Users',fmtN(c.users||0))+kv('Last salary month',i.last_payroll||'–')+'</table></div></section>'+
  /* on IT's server IT makes the backups: only the date of the last one (the user, 04-12-2026) */
  (i.can_backup===false?'<section class="card"><div class="tbar"><b>Database backups</b></div><div class="tw"><table>'+kv('Last backup',i.last_backup||'No backup found')+'</table></div><p class="mut small" style="margin:10px 16px">IT makes the backups of the database on the server, on a schedule, and keeps them outside this server. Ask IT when a backup is older than one day.</p></section></div>':
  '<section class="card"><div class="tbar"><b>Database backups</b>'+B('Make a backup now','xbkgo',{sm:1,p:1,i:'download'})+'</div><p class="mut small" style="margin:0 16px 10px">The backup is a copy of the whole database, kept in the backup folder of the server. Salary amounts stay encrypted in it, so it can only be restored together with the salary key of this installation. Only the local UAT installation has this button; on the server IT makes the backups.</p>'+
  xTable([['File'],['Made on'],['Size',1],['']],(i.backups||[]).map(b=>'<tr><td>'+esc(b.file)+'</td><td class="nowrap">'+esc(b.at)+'</td><td class="r">'+kb(b.size)+'</td><td><a class="btn sm" href="/hris-api/system/backups/'+encodeURIComponent(b.file)+'" download>Download</a></td></tr>'),'No backup yet.')+'</section></div>')};
ACT.xbkgo=()=>xDo(XBK,'Making the backup…',()=>sapi('POST','system/backup',{}),x=>'Backup '+x.file+' is made.');

/* ---------- Migration Checklist ---------- */
if(typeof MIG!=='undefined'&&CFG[MIG])SRVX[MIG]=r=>{const f=V[CFG[r].t];return f?f(r):srvLock(r)};

/* ---------- PPh21 Final in the way of Blue (the user, 03-12-2026) ----------
 * Tabs Processable / Un-Processable / Process Result. Only employees who really need it are listed: a termination posted
 * after the payroll of its month that is not final yet. Who is already final, or whose month is not generated yet (it is
 * calculated as final when it is generated), is not listed. Reload reads the server again. */
SRVX[XFIN]=r=>{const P=xp(r),sub='Final PPh 21 of employees whose termination was posted after the payroll of that month. Payroll, payments and THR do not change.';
 if(!xLoad(r,async p=>{p.cases=await sapi('GET','payroll/final/cases');p.done=await sapi('GET','payroll/final')}))return xWait(r,'PPh21 Final',sub);
 const skip=c=>/^Already calculated as final|is not generated yet/.test(c.why||''),C=P.cases.filter(c=>!skip(c)),ok=C.filter(c=>!c.why),bad=C.filter(c=>c.why),hid=P.cases.length-C.length,tab=P.ft||'ok';
 const tabs='<div class="row" style="gap:6px;margin-bottom:14px">'+[['ok','Processable ('+ok.length+')'],['bad','Un-Processable ('+bad.length+')'],['res','Process Result ('+P.done.length+')']].map(x=>B(x[1],'xftab',{sm:1,p:tab===x[0],id:x[0]})).join('')+B('Reload','xfrel',{sm:1,i:'refresh'})+'</div>';
 const note=hid?'<p class="mut small" style="margin:0 0 12px">'+hid+' termination(s) are not listed: they are already final, or their month is not generated yet (then the payroll calculates them as final).</p>':'';
 let h='';
 if(tab==='ok'){const all=ok.length&&ok.every(c=>P.sel.has(c.id));
  h='<section class="card" style="overflow:hidden"><div class="tbar"><b>Processable employees</b>'+B('Process selected','xfin',{sm:1,p:1,dis:!P.sel.size||!xBtn(r,'Post')})+B('Process all','xfall',{sm:1,dis:!ok.length||!xBtn(r,'Post')})+'</div>'+
   xTable([['<input type="checkbox" data-chg="xfsall" aria-label="Select all"'+(all?' checked':'')+'>'],['Employee ID'],['Name'],['Join date'],['Termination date'],['Last salary month']],ok.map(c=>'<tr><td><input type="checkbox" data-chg="xpsel" data-r="'+r+'" data-id="'+c.id+'" aria-label="Select '+esc(c.full_name)+'"'+(P.sel.has(c.id)?' checked':'')+'></td><td class="mut">'+esc(c.employee_no)+'</td><td>'+esc(c.full_name)+'</td><td>'+esc(dfmt(c.join_date||''))+'</td><td>'+esc(dfmt(c.resign_date))+'</td><td>'+esc(pfmt(c.period))+'</td></tr>'),'Nobody needs a PPh21 Final now.')+'</section>'}
 else if(tab==='bad')h='<section class="card" style="overflow:hidden"><div class="tbar"><b>Un-Processable employees</b><span class="mut small">Fix the reason first, then press Reload.</span></div>'+xTable([['Employee ID'],['Name'],['Termination date'],['Month'],['Reason']],bad.map(c=>'<tr><td class="mut">'+esc(c.employee_no)+'</td><td>'+esc(c.full_name)+'</td><td>'+esc(dfmt(c.resign_date))+'</td><td>'+esc(pfmt(c.period))+'</td><td class="small">'+esc(c.why)+'</td></tr>'),'None.')+'</section>';
 else h='<section class="card" style="overflow:hidden"><div class="tbar"><b>Process Result</b><span class="mut small">Cancel undoes one result; the employee can be processed again.</span></div>'+xTable([['Employee ID'],['Name'],['Month'],['Method'],['PPh 21 before',1],['PPh 21 final',1],['Difference',1],['Note'],['']],P.done.map(x=>'<tr><td class="mut">'+esc(x.employee_no)+'</td><td>'+esc(x.full_name)+'</td><td>'+esc(pfmt(x.period))+'</td><td>'+esc(x.method+' · '+x.reason)+'</td><td class="r">'+xAmt(x.before.pph)+'</td><td class="r">'+xAmt(x.after.pph)+'</td><td class="r">'+xAmt(x.after.pph-x.before.pph)+'</td><td class="small">'+esc([x.outdated?'The paid data changed: cancel and process again':'',x.gap?'Check income before '+x.gap:''].filter(Boolean).join('. '))+'</td><td>'+B('Cancel','xfinx',{sm:1,id:x.id+'|'+x.version,dis:!xBtn(r,'Unpost')})+'</td></tr>'),'No result yet.')+'</section>';
 return ph('PPh21 Final',sub)+tabs+note+h};
ACT.xftab=id=>{xp(XFIN).ft=id;render()};
ACT.xfrel=()=>{const P=xp(XFIN);P.st='';P.sel=new Set();render()};
CHG.xfsall=el=>{const P=xp(XFIN),ok=(P.cases||[]).filter(c=>!c.why);P.sel=el.checked?new Set(ok.map(c=>c.id)):new Set();render()};
ACT.xfall=()=>{const P=xp(XFIN);P.sel=new Set((P.cases||[]).filter(c=>!c.why).map(c=>c.id));ACT.xfin()};

/* ---------- PPh-21 Employee Define (concept of Blue, the user, 03-12-2026) ----------
 * One list of all employees with their tax data: PTKP, NPWP, PPh method (template) and KPP, in force today.
 * Tab "Not Define" shows who misses one of them. A click opens one form that saves the three records from a start date
 * (the record before ends the day before). The menus Employee PTKP, Employee PPh Method and Employee KPP open this list. */
const XED='/employee_ptkp',XEDK={PTKP:'/ptkp',PPH_TEMPLATE:'/pph_template',KPP:'/kpp'},XEDL={PTKP:'PTKP',PPH_TEMPLATE:'PPh Method (Template)',KPP:'KPP'};
['/employee_template_pph','/employee_kpp'].forEach(r=>{SRVX[r]=p=>{setTimeout(()=>{if(S.v===p)go(XED)},0);return srvWait(p)}});
const xEdName=(kind,c)=>{const m=(DB[XEDK[kind]]||[]).find(x=>String(x.kode)===String(c));return c?(c+(m&&m.nama?' - '+m.nama:'')):''};
SRVX[XED]=r=>{if(!SRV.loaded[SRVPDC]){srvLoad(SRVPDC).then(()=>{if(S.v===r)render()});return srvWait(r)}
 if(!xLoad(r,async P=>{P.cur=await sapi('GET','employees/assignments?kinds=PTKP,PPH_TEMPLATE,KPP')}))return xWait(r,'PPh-21 Employee Define');
 const P=xp(r),cur=P.cur||{},tab=P.et||'all',q=(P.q||'').toLowerCase(),st=P.es===undefined?'Active':P.es,co=P.ec||'';
 const rec=(k,e)=>(cur[k]||{})[e.nik],miss=e=>['PTKP','PPH_TEMPLATE','KPP'].filter(k=>!rec(k,e)).map(k=>XEDL[k]).concat(e.npwp?[]:['NPWP']);
 const all=(DB[SRVPDC]||[]).filter(e=>(!st||e.status===st)&&(!co||e.kode_perusahaan===co)&&(!q||(e.nik+' '+e.nama).toLowerCase().includes(q)));
 const nd=all.filter(e=>miss(e).length),R=tab==='nd'?nd:all,PS=pgSize(r),pg=Math.min(P.pg||1,Math.max(1,Math.ceil(R.length/PS))),show=R.slice((pg-1)*PS,pg*PS);
 const cos=[...new Set((DB[SRVPDC]||[]).map(e=>e.kode_perusahaan).filter(Boolean))].sort();
 const tabs='<div class="row" style="gap:6px;margin-bottom:14px">'+[['all','Status ('+all.length+')'],['nd','Not Define ('+nd.length+')']].map(x=>B(x[1],'xedtab',{sm:1,p:tab===x[0],id:x[0]})).join('')+B('Reload','xedrel',{sm:1})+'</div>';
 return ph('PPh-21 Employee Define','The tax data of each employee in force today: PTKP, NPWP, PPh method and KPP. Click an employee to change it from a start date.')+tabs+
  '<section class="card" style="overflow:hidden"><div class="tbar"><div class="sin">'+ic('srch',16)+'<input data-chg="xedq" placeholder="NIK or name" value="'+esc(P.q||'')+'"></div>'+
  '<label class="row small" style="gap:6px">Company<select data-chg="xedco"><option value="">All</option>'+cos.map(c=>'<option'+(c===co?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label>'+
  '<label class="row small" style="gap:6px">Employee<select data-chg="xedst">'+[['Active','Active'],['Inactive','Inactive'],['','All']].map(o=>'<option value="'+o[0]+'"'+(o[0]===st?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>'+B('Download Excel','xedxl',{sm:1,i:'download'})+'</div>'+
  xTable([['Employee ID'],['Name'],['Company'],['PTKP'],['NPWP'],['PPh Method'],['KPP'],['Start Date'],['Foreign'],['Gender'],tab==='nd'?['Not defined']:['']],show.map(e=>{const p=rec('PTKP',e),t=rec('PPH_TEMPLATE',e),k=rec('KPP',e);
   return '<tr class="click" data-act="xedopen" data-id="'+esc(e.nik)+'" style="cursor:pointer"><td class="mut">'+esc(e.nik)+'</td><td>'+esc(e.nama)+'</td><td>'+esc(e.kode_perusahaan||'')+'</td><td>'+esc(p?p.code:'')+'</td><td>'+esc(e.npwp||'')+'</td><td>'+esc(t?xEdName('PPH_TEMPLATE',t.code):'')+'</td><td>'+esc(k?xEdName('KPP',k.code):'')+'</td><td class="nowrap">'+esc(p&&p.effective_from?dfmt(p.effective_from):'')+'</td><td>'+(e.tenaga_asing?'Yes':'')+'</td><td>'+esc(e.jenis_kelamin||'')+'</td><td class="small">'+(tab==='nd'?'<span class="err">'+esc(miss(e).join(', '))+'</span>':'')+'</td></tr>'}),tab==='nd'?'Every employee is defined.':'No employee matches.')+
  pgBar37(r,R.length,PS,pg)+'</section>'};
const pgBar37=(r,n,PS,pg)=>'<div class="tbar"><label class="row small" style="gap:6px">Rows<select data-chg="xedps" data-r="'+r+'">'+PGSZ.map(v=>'<option'+(v===PS?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+B('Previous','xedpg',{sm:1,id:pg-1,dis:pg<=1})+'<span class="mut small">Page '+pg+' of '+Math.max(1,Math.ceil(n/PS))+' · '+n+' employee(s)</span>'+B('Next','xedpg',{sm:1,id:pg+1,dis:pg*PS>=n})+'</div>';
ACT.xedtab=id=>{const P=xp(XED);P.et=id;P.pg=1;render()};
ACT.xedrel=()=>{xp(XED).st='';render()};
ACT.xedpg=id=>{xp(XED).pg=+id;render()};
CHG.xedps=el=>{pst(XED).ps=+el.value;xp(XED).pg=1;render()};
CHG.xedq=el=>{const P=xp(XED);P.q=el.value;P.pg=1;render()};
CHG.xedco=el=>{const P=xp(XED);P.ec=el.value;P.pg=1;render()};
CHG.xedst=el=>{const P=xp(XED);P.es=el.value;P.pg=1;render()};
ACT.xedxl=()=>{const P=xp(XED),cur=P.cur||{},rec=(k,e)=>(cur[k]||{})[e.nik];offerCsv('PPh-21 Employee Define',toCsv(['Employee ID','Name','Company','Status','PTKP','NPWP','PPh Method','KPP','Start Date','Foreign','Gender'],(DB[SRVPDC]||[]).map(e=>{const p=rec('PTKP',e),t=rec('PPH_TEMPLATE',e),k=rec('KPP',e);return [e.nik,e.nama,e.kode_perusahaan||'',e.status,p?p.code:'',e.npwp||'',t?t.code:'',k?k.code:'',p?p.effective_from||'':'',e.tenaga_asing?'Yes':'',e.jenis_kelamin||'']})))};
const xEdOpts=kind=>(DB[XEDK[kind]]||[]).filter(x=>x.aktif!=='Inactive'&&x.status!=='Inactive').map(x=>String(x.kode!=null?x.kode:x.jenis_ptkp!=null?x.jenis_ptkp:'').replace(/[,|#]/g,' ')).filter((c,i,a)=>c&&a.indexOf(c)===i).join(',');
ACT.xedopen=nik=>{const e=empBy(nik),cur=xp(XED).cur||{},v={};if(!e)return;['PTKP','PPH_TEMPLATE','KPP'].forEach(k=>{const x=(cur[k]||{})[nik];v[k.toLowerCase()]=x?x.code:''});v.start=TODAY;
 openModal({k:'pmf',t:esc(e.nik+' - '+e.nama),fs:'PTKP*#ptkp:sel='+xEdOpts('PTKP')+'|PPh Method (Template)*#pph_template:sel='+xEdOpts('PPH_TEMPLATE')+'|KPP*#kpp:sel='+xEdOpts('KPP')+'|Start Date*#start:date',vals:v,act:'xedsave',ctx:{nik},ok:'Save',i:'check',
  b:'NPWP: '+(e.npwp||'not filled')+' (changed in Personal Data Center). A changed item starts on the Start Date; its record before ends the day before.'})};
PMOK.xedsave=(o,M)=>{const nik=M.ctx.nik,e=empBy(nik),cur=xp(XED).cur||{},jobs=[];
 [['PTKP','ptkp'],['PPH_TEMPLATE','pph_template'],['KPP','kpp']].forEach(([k,f])=>{const x=(cur[k]||{})[nik];if(x&&x.code===o[f])return;jobs.push([k,o[f],x])});
 if(!jobs.length){S.modal=null;render();toast('Nothing changed.');return}
 if(jobs.some(j=>j[2]&&j[2].effective_from&&j[2].effective_from>=o.start)){M.err={start:'The Start Date must be after the start of the record in force ('+jobs.filter(j=>j[2]).map(j=>dfmt(j[2].effective_from)).join(', ')+').'};M.vals=o;render();return}
 xDo(XED,'Saving…',async()=>{for(const [k,code,x] of jobs){if(x)await sapi('PUT','employees/'+e.id+'/records/'+k+'/'+x.id,{version:x.version,is_active:true,data:{effective_to:dAdd(o.start,-1)}});
   await sapi('POST','employees/'+e.id+'/records/'+k,{data:{code,effective_from:o.start}})}
  if(typeof XRECS!=='undefined')delete XRECS[nik]},()=>'Saved: '+jobs.map(j=>XEDL[j[0]]).join(', ')+'.')};
/* the menu: one "PPh-21 Employee Define" in place of Employee PTKP, Employee PPh Method and Employee KPP */
(function(){const walk=L=>{(L||[]).forEach(n=>{if(n.k){n.k=n.k.filter(x=>x.r!=='/employee_template_pph'&&x.r!=='/employee_kpp');walk(n.k)}if(n.r===XED)n.l='PPh-21 Employee Define'})};walk(NAV);if(IDX_R[XED])IDX_R[XED].l='PPh-21 Employee Define'})();

/* ---------- Display PPh-21 Monthly / Annual and Entry PTKP Changes (concept of Blue, the user, 03-12-2026) ---------- */
const XPM='/pph_display_monthly',XPA='/pph_display_annual',XPC='/pph_ptkp_changes';
L(XPM,{t:'xpm',ti:'Display PPh-21 Monthly',c:'',f:''});L(XPA,{t:'xpa',ti:'Display PPh-21 Annual',c:'',f:''});L(XPC,{t:'xpc',ti:'Entry PTKP Changes',c:'',f:''});
navAdd30('tax-a',N('Display PPh-21 Monthly',XPM));navAdd30('tax-a',N('Display PPh-21 Annual',XPA));navAdd30('tax-a',N('Entry PTKP Changes',XPC));
[XPM,XPA,XPC].forEach(r=>LIVE.add(r));
/* all results of the salary runs of some months, read once per month */
const XPRES={};
async function xpResults(per){if(XPRES[per])return XPRES[per];const runs=XPRES.__runs||(XPRES.__runs=await sapi('GET','payroll/runs?type=Salary'));const run=runs.find(x=>x.period===per);if(!run)return XPRES[per]={run:null,rows:[]};
 let rows=[];for(let p=1;p<50;p++){const d=await sapi('GET','payroll/runs/'+run.id+'/results?limit=500&page='+p);rows=rows.concat(d.rows);if(rows.length>=d.total||!d.rows.length)break}return XPRES[per]={run,rows}}
const xpN=v=>+v||0,xpPage=(r,R,P)=>{const PS=pgSize(r),pg=Math.min(P.pg||1,Math.max(1,Math.ceil(R.length/PS)));return {PS,pg,show:R.slice((pg-1)*PS,pg*PS),bar:'<div class="tbar">'+B('Previous','xppg',{sm:1,id:r+'|'+(pg-1),dis:pg<=1})+'<span class="mut small">Page '+pg+' of '+Math.max(1,Math.ceil(R.length/PS))+' · '+R.length+' row(s)</span>'+B('Next','xppg',{sm:1,id:r+'|'+(pg+1),dis:pg*PS>=R.length})+'</div>'}};
ACT.xppg=id=>{const [r,p]=String(id).split('|');xp(r).pg=+p;render()};
CHG.xpmper=el=>{const r=el.dataset.r,P=xp(r);if(!el.value)return;P[r===XPA?'y':'per']=el.value;P.st='';P.pg=1;render()};
CHG.xpmq=el=>{const r=el.dataset.r,P=xp(r);P.q=el.value;P.pg=1;render()};
ACT.xpmtab=id=>{const [r,t]=String(id).split('|'),P=xp(r);P.tab=t;P.pg=1;render()};
ACT.xpmrel=r=>{Object.keys(XPRES).forEach(k=>delete XPRES[k]);xp(r).st='';render()};
SRVX[XPM]=r=>{const P=xp(r);P.per=P.per||(SRV.lastPer||TODAY.slice(0,7));
 if(!xLoad(r,async p=>{p.d=await xpResults(p.per);p.cand=p.d.run?await sapi('GET','payroll/candidates?period='+p.per):null}))return xWait(r,'Display PPh-21 Monthly');
 const d=P.d,tab=P.tab||'list',q=(P.q||'').toLowerCase(),rows=d.rows.filter(x=>!q||(x.employee_no+' '+x.full_name).toLowerCase().includes(q));
 const head='<div class="card tbar" style="margin-bottom:12px"><label class="row small" style="gap:6px">Month<input type="month" data-chg="xpmper" data-r="'+r+'" value="'+esc(P.per)+'"></label><div class="sin">'+ic('srch',16)+'<input data-chg="xpmq" data-r="'+r+'" placeholder="NIK or name" value="'+esc(P.q||'')+'"></div><span class="mut small">'+(d.run?'Payroll '+esc(d.run.code)+' · '+esc(d.run.status):'Payroll of this month is not generated yet')+'</span>'+B('Refresh','xpmrel',{sm:1,id:r})+B('Download Excel','xpmxl',{sm:1,i:'download',id:r})+'</div>';
 const tabs='<div class="row" style="gap:6px;margin-bottom:12px">'+[['list','List ('+rows.length+')'],['sum','Summary'],['np','Not Process ('+((P.cand||[]).length)+')']].map(x=>B(x[1],'xpmtab',{sm:1,p:tab===x[0],id:r+'|'+x[0]})).join('')+'</div>';
 let h='';
 if(tab==='list'){const pg=xpPage(r,rows,P),tot=k=>rows.reduce((a,x)=>a+xpN(x[k]),0);
  h=xTable([['Employee ID'],['Name'],['Company'],['PTKP'],['TER'],['Gross (bruto)',1],['Rate',1],['PPh 21',1],['Method'],['Status']],pg.show.map(x=>'<tr class="click" data-act="xpmdet" data-id="'+x.id+'" style="cursor:pointer"><td class="mut">'+esc(x.employee_no)+'</td><td>'+esc(x.full_name)+'</td><td>'+esc(x.company_code||'')+'</td><td>'+esc(x.ptkp||'')+'</td><td>'+esc(x.cat||'')+'</td><td class="r">'+xAmt(x.bruto)+'</td><td class="r">'+esc(x.rate!=null?fmtN(+x.rate)+'%':'')+'</td><td class="r">'+xAmt(x.pph)+'</td><td>'+(x.final?'Final':x.dt?'Borne by company':'')+'</td><td>'+esc(x.status||'')+'</td></tr>').concat(rows.length?['<tr style="font-weight:700;background:#F8F9FC"><td colspan="5">Total</td><td class="r">'+xAmt(tot('bruto'))+'</td><td></td><td class="r">'+xAmt(tot('pph'))+'</td><td colspan="2"></td></tr>']:[]),d.run?'No employee matches.':'Generate the Monthly Salary of this month first.')+pg.bar}
 else if(tab==='sum'){const G={};d.rows.forEach(x=>{const g=G[x.company_code||'-']||(G[x.company_code||'-']={n:0,b:0,p:0});g.n++;g.b+=xpN(x.bruto);g.p+=xpN(x.pph)});
  h=xTable([['Company'],['Employees',1],['Gross (bruto)',1],['PPh 21',1]],Object.keys(G).sort().map(k=>'<tr><td>'+esc(k)+'</td><td class="r">'+G[k].n+'</td><td class="r">'+xAmt(G[k].b)+'</td><td class="r">'+xAmt(G[k].p)+'</td></tr>'),'No data.')}
 else h=xTable([['Employee ID'],['Name'],['Company'],['Join Date'],['Termination Date']],(P.cand||[]).filter(x=>!q||(x.employee_no+' '+x.full_name).toLowerCase().includes(q)).map(x=>'<tr><td class="mut">'+esc(x.employee_no)+'</td><td>'+esc(x.full_name)+'</td><td>'+esc(x.company_code||'')+'</td><td>'+esc(dfmt(x.join_date||''))+'</td><td>'+esc(x.resign_date?dfmt(x.resign_date):'')+'</td></tr>'),d.run?'Every employee of this month is processed.':'Generate the Monthly Salary of this month first.');
 return ph('Display PPh-21 Monthly','The PPh 21 of each employee as calculated in the Monthly Salary. Click an employee for the detail.')+head+tabs+'<section class="card" style="overflow:hidden">'+h+'</section>'};
ACT.xpmdet=id=>{const P=xp(XPM),x=(P.d.rows||[]).find(z=>String(z.id)===String(id));if(!x)return;
 const kv=(k,v)=>'<tr><td class="mut">'+k+'</td><td class="r">'+v+'</td></tr>';
 openModal({k:'info',t:esc(x.employee_no+' - '+x.full_name+' · '+pfmt(x.period)),b:'<div class="tw"><table>'+kv('PTKP',esc(x.ptkp||''))+kv('TER category',esc(x.cat||''))+kv('Basic salary',xAmt(x.basic))+kv('Allowances',xAmt(x.allow))+kv('Gross income',xAmt(x.gross))+kv('Gross for tax (bruto)',xAmt(x.bruto))+kv('Rate',esc(x.rate!=null?fmtN(+x.rate)+'%':''))+kv('PPh 21',xAmt(x.pph))+kv('Borne by company',x.dt?'Yes':'No')+kv('Take home pay',xAmt(x.thp))+'</table></div>'})};
ACT.xpmxl=r=>{const P=xp(r);if(r===XPA){const R=P.rows||[];offerCsv('Display PPh-21 Annual '+P.y,toCsv(['Employee ID','Name','Company','Months','Gross (bruto) year','PPh 21 withheld','Last month','Last month final'],R.map(x=>[x.no,x.name,x.co,x.m,x.b,x.p,x.last,x.fin?'Yes':''])));return}
 offerCsv('Display PPh-21 Monthly '+P.per,toCsv(['Employee ID','Name','Company','PTKP','TER','Gross (bruto)','Rate','PPh 21','Status'],(P.d.rows||[]).map(x=>[x.employee_no,x.full_name,x.company_code||'',x.ptkp||'',x.cat||'',x.bruto,x.rate,x.pph,x.status])))};
SRVX[XPA]=r=>{const P=xp(r);P.y=P.y||TODAY.slice(0,4);
 if(!xLoad(r,async p=>{const runs=XPRES.__runs||(XPRES.__runs=await sapi('GET','payroll/runs?type=Salary'));const M={};
   for(const run of runs.filter(x=>x.period.startsWith(p.y)).sort((a,b)=>a.period.localeCompare(b.period))){const d=await xpResults(run.period);
    d.rows.forEach(x=>{const m=M[x.employee_no]||(M[x.employee_no]={no:x.employee_no,name:x.full_name,co:x.company_code||'',m:0,b:0,p:0,last:'',fin:false});m.m++;m.b+=xpN(x.bruto);m.p+=xpN(x.pph);m.last=x.period;m.fin=!!x.final;m.co=x.company_code||m.co})}
   p.rows=Object.values(M).sort((a,b)=>a.no.localeCompare(b.no))}))return xWait(r,'Display PPh-21 Annual');
 const q=(P.q||'').toLowerCase(),R=P.rows.filter(x=>!q||(x.no+' '+x.name).toLowerCase().includes(q)),pg=xpPage(r,R,P);
 return ph('Display PPh-21 Annual','PPh 21 of the year per employee: gross and tax of all salary months. The last month of a leaver and December are calculated as final.')+
  '<div class="card tbar" style="margin-bottom:12px"><label class="row small" style="gap:6px">Year<select data-chg="xpmper" data-r="'+r+'">'+[+TODAY.slice(0,4)-1,+TODAY.slice(0,4)].map(y=>'<option'+(String(y)===P.y?' selected':'')+'>'+y+'</option>').join('')+'</select></label><div class="sin">'+ic('srch',16)+'<input data-chg="xpmq" data-r="'+r+'" placeholder="NIK or name" value="'+esc(P.q||'')+'"></div>'+B('Refresh','xpmrel',{sm:1,id:r})+B('Download Excel','xpmxl',{sm:1,i:'download',id:r})+'</div>'+
  '<section class="card" style="overflow:hidden">'+xTable([['Employee ID'],['Name'],['Company'],['Months',1],['Gross (bruto) year',1],['PPh 21 withheld',1],['Last month'],['Final']],pg.show.map(x=>'<tr><td class="mut">'+esc(x.no)+'</td><td>'+esc(x.name)+'</td><td>'+esc(x.co)+'</td><td class="r">'+x.m+'</td><td class="r">'+xAmt(x.b)+'</td><td class="r">'+xAmt(x.p)+'</td><td>'+esc(pfmt(x.last))+'</td><td>'+(x.fin?'Yes':'')+'</td></tr>'),'No salary in this year yet.')+pg.bar+'</section>'};
/* Entry PTKP Changes: PTKP changes are entered in PPh-21 Employee Define with a start date (for example 1 January) */
SRVX[XPC]=r=>{const P=xp(XED);P.et='all';setTimeout(()=>{if(S.v===r){go(XED);toast('Click an employee, choose the new PTKP and the Start Date (for example 1 January). It counts from that date in the PPh 21.')}},0);return srvWait(r)};

/* ---------- BPJS Membership in the way of Blue (the user, 03-12-2026) ----------
 * One list of all employees with their membership in force today: member or not, template, BU (provider), member number
 * and start of membership. A click opens the form (New when the employee has none). The BU menus open the same list. */
const XMB={'/employee_bpjs_kesehatan':{kind:'BPJS_HEALTH',ti:'BPJS Kesehatan Membership',tpl:'/bpjs_kesehatan',bu:'/npp_bpjs_kes',reason:'/bpjs_kes_reason'},'/employee_bpjs_tk':{kind:'BPJS_EMPLOYMENT',ti:'BPJS TK Membership',tpl:'/bpjs_tk',bu:'/npp_bpjs_tk'}};
Object.entries({'/employee_npp_bpjs_kesehatan':'/employee_bpjs_kesehatan','/employee_npp_bpjs_tk':'/employee_bpjs_tk'}).forEach(([a,b])=>{SRVX[a]=p=>{setTimeout(()=>{if(S.v===p)go(b)},0);return srvWait(p)}});
const xMbOpts=c=>(DB[c]||[]).filter(x=>x.aktif!=='Inactive'&&x.status!=='Inactive').map(x=>String(x.kode).replace(/[,|#]/g,' ')).join(',');
const xMbNm=(c,k)=>{const m=(DB[c]||[]).find(x=>String(x.kode)===String(k));return k?k+(m&&m.nama?' - '+m.nama:''):''};
Object.keys(XMB).forEach(r=>{const M=XMB[r];
 SRVX[r]=p=>{if(!SRV.loaded[SRVPDC]){srvLoad(SRVPDC).then(()=>{if(S.v===p)render()});return srvWait(p)}
  if(!xLoad(p,async P=>{P.cur=(await sapi('GET','employees/assignments?kinds='+M.kind))[M.kind]||{}}))return xWait(p,M.ti);
  const P=xp(p),q=(P.q||'').toLowerCase(),st=P.es===undefined?'Active':P.es,ms=P.ms||'',rec=e=>P.cur[e.nik];
  const R=(DB[SRVPDC]||[]).filter(e=>(!st||e.status===st)&&(!q||(e.nik+' '+e.nama).toLowerCase().includes(q))&&(!ms||(ms==='Yes'?rec(e)&&rec(e).is_member==='Yes':ms==='No'?rec(e)&&rec(e).is_member==='No':!rec(e))));
  const pg=xpPage(p,R,P);
  return ph(M.ti,'The membership of each employee in force today. Click an employee to add or change it.')+
   '<section class="card" style="overflow:hidden"><div class="tbar"><div class="sin">'+ic('srch',16)+'<input data-chg="xmbq" data-r="'+p+'" placeholder="NIK or name" value="'+esc(P.q||'')+'"></div>'+
   '<label class="row small" style="gap:6px">Employee<select data-chg="xmbst" data-r="'+p+'">'+[['Active','Active'],['Inactive','Inactive'],['','All']].map(o=>'<option value="'+o[0]+'"'+(o[0]===st?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>'+
   '<label class="row small" style="gap:6px">Status<select data-chg="xmbms" data-r="'+p+'">'+[['','All'],['Yes','Active Member'],['No','Not a member'],['none','Not defined']].map(o=>'<option value="'+o[0]+'"'+(o[0]===ms?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>'+B('Reload','xagain',{sm:1,id:p})+B('Download Excel','xmbxl',{sm:1,i:'download',id:p})+'</div>'+
   xTable([['Employee ID'],['Name'],['Company'],['Member'],['Template'],['Member No'],['BU (Provider)'],['Start of Membership'],['End of Membership']],pg.show.map(e=>{const x=rec(e)||{};return '<tr class="click" data-act="xmbopen" data-id="'+esc(p+'|'+e.nik)+'" style="cursor:pointer"><td class="mut">'+esc(e.nik)+'</td><td>'+esc(e.nama)+'</td><td>'+esc(e.kode_perusahaan||'')+'</td><td>'+(rec(e)?esc(x.is_member==='Yes'?'Yes':'No'):'<span class="err">Not defined</span>')+'</td><td>'+esc(xMbNm(M.tpl,x.code))+'</td><td>'+esc(x.member_no||'')+'</td><td>'+esc(xMbNm(M.bu,x.registration_code))+'</td><td class="nowrap">'+esc(x.effective_from?dfmt(x.effective_from):'')+'</td><td class="nowrap">'+esc(x.effective_to?dfmt(x.effective_to):'')+'</td></tr>'}),'No employee matches.')+pg.bar+'</section>'}});
CHG.xmbq=el=>{const P=xp(el.dataset.r);P.q=el.value;P.pg=1;render()};
CHG.xmbst=el=>{const P=xp(el.dataset.r);P.es=el.value;P.pg=1;render()};
CHG.xmbms=el=>{const P=xp(el.dataset.r);P.ms=el.value;P.pg=1;render()};
ACT.xmbxl=r=>{const M=XMB[r],P=xp(r);offerCsv(M.ti,toCsv(['Employee ID','Name','Company','Status','Member','Template','Member No','BU','Start of Membership','End of Membership'],(DB[SRVPDC]||[]).map(e=>{const x=(P.cur||{})[e.nik]||{};return [e.nik,e.nama,e.kode_perusahaan||'',e.status,x.is_member||'',x.code||'',x.member_no||'',x.registration_code||'',x.effective_from||'',x.effective_to||'']})))};
ACT.xmbopen=id=>{const [r,nik]=String(id).split('|'),M=XMB[r],e=empBy(nik),x=(xp(r).cur||{})[nik];if(!e)return;
 const v=x?{is_member:x.is_member||'Yes',code:x.code||'',registration_code:x.registration_code||'',member_no:x.member_no||'',start:x.effective_from||TODAY,reason_code:x.reason_code||''}:{is_member:'Yes',start:TODAY};
 openModal({k:'pmf',t:esc((x?'Edit':'New')+' · '+e.nik+' - '+e.nama),fs:'Member*#is_member:sel=Yes,No|Template#code:sel=,'+xMbOpts(M.tpl)+'|BU (Provider)#registration_code:sel=,'+xMbOpts(M.bu)+'|Member No#member_no|Start of Membership*#start:date'+(M.reason?'|Reason when not a member#reason_code:sel=,'+xMbOpts(M.reason):''),vals:v,act:'xmbsave',ctx:{r,nik},ok:'Save',i:'check'})};
PMOK.xmbsave=(o,Mo)=>{const {r,nik}=Mo.ctx,M=XMB[r],e=empBy(nik),x=(xp(r).cur||{})[nik];
 const data={is_member:o.is_member,code:o.code||'',registration_code:o.registration_code||'',member_no:o.member_no||''};if(M.reason)data.reason_code=o.reason_code||'';
 const newRec=!x||x.is_member!==o.is_member||(x.code||'')!==(o.code||'')||(x.effective_from||'')!==o.start;
 if(x&&newRec&&x.effective_from&&x.effective_from>=o.start&&x.effective_from!==o.start){Mo.err={start:'The Start of Membership must be after '+dfmt(x.effective_from)+' (the membership in force).'};Mo.vals=o;render();return}
 xDo(r,'Saving…',async()=>{if(!x)await sapi('POST','employees/'+e.id+'/records/'+M.kind,{data:Object.assign({effective_from:o.start},data)});
  else if(!newRec)await sapi('PUT','employees/'+e.id+'/records/'+M.kind+'/'+x.id,{version:x.version,is_active:true,data});
  else{await sapi('PUT','employees/'+e.id+'/records/'+M.kind+'/'+x.id,{version:x.version,is_active:true,data:{effective_to:dAdd(o.start,-1)}});await sapi('POST','employees/'+e.id+'/records/'+M.kind,{data:Object.assign({effective_from:o.start},data)})}
  if(typeof XRECS!=='undefined')delete XRECS[nik]},()=>'The membership is saved.')};
/* the BU menus are part of the membership list */
(function(){const walk=L=>{(L||[]).forEach(n=>{if(n.k){n.k=n.k.filter(x=>x.r!=='/employee_npp_bpjs_kesehatan'&&x.r!=='/employee_npp_bpjs_tk');walk(n.k)}if(n.r==='/employee_bpjs_kesehatan')n.l='BPJS Kesehatan Membership';if(n.r==='/employee_bpjs_tk')n.l='BPJS TK Membership'})};walk(NAV)})();
/* PPh 21 Policy: the months of the occupational expense (biaya jabatan) of the final tax (the user, 03-12-2026: as Blue) */
Object.assign(POLDEF.pph,{bj_months:'From the join month'});
(function(){const pg=POLPAGES.find(x=>x.k==='pph'),t=pg&&pg.tabs.find(t=>t.l==='Methods & Death');if(t&&!t.f.includes('#bj_months')){t.f+='|Biaya jabatan - months counted#bj_months:sel=From the join month,From the first salary month';t.use=(t.use||'')+'. Biaya jabatan: with "From the first salary month" only the months with salary count, as in Blue (a join after the cut-off day, paid the next month, or a month without income does not count)'}})();
/* Policies: a third posting option "No approval": a saved record is approved and posted at once (the user, 03-12-2026) */
(function(){(POLPAGES||[]).forEach(pg=>(pg.tabs||[]).forEach(t=>{if(typeof t.f!=='string')return;t.f=t.f.replace(/(#post_[a-z]+:sel=)([^|]*)/g,(m,a,o)=>{const x=/Disburse/.test(o)?'No approval (disburse on save)':'No approval (post on save)';return o.includes(x)?m:a+o+','+x});
 if(/#post_/.test(t.f)&&t.use&&!/No approval/.test(t.use))t.use+='. No approval: what is saved or uploaded is posted at once; a wrong record is taken back with Unpost and Cancel'}))})();
