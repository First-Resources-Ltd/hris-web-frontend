/* ===== Audit Trail: append-only, hash-chained log of what happens in the system
   (sign-in, page access to sensitive data, create / update with field changes / delete, approve / post / cancel,
   uploads, exports & downloads, payroll & tax runs, policy and user-access changes) ===== */
const AUD_MAX=5000;
const audHash=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(16).padStart(14,'0')};
const audTs=()=>TODAY+' '+new Date().toTimeString().slice(0,8);
function audWho(){try{const u=curU();return {uid:u.uid,name:u.nama,group:(umGroup(u.group)||{}).nama||u.group}}catch(e){return {uid:'system',name:'System',group:''}}}
function audWhere(r){r=r===undefined?S.v:r;const p=IDX[r]||[],leaf=IDX_R[r];return {route:r||'',module:(p[0]&&p[0].l)||'',menu:leaf?leaf.l:((CFG[r]||{}).ti||r||'')}}
function audit(o){DB.audit=DB.audit||[];const prev=DB.audit[0],w=audWho(),loc=audWhere(o.route);
 const e=Object.assign({id:(prev?prev.id:0)+1,at:audTs(),uid:w.uid,user:w.name,group:w.group,device:'Web',result:'Success'},loc,o);delete e.h;
 e.h=audHash((prev?prev.h:'GENESIS')+'|'+JSON.stringify(e));DB.audit.unshift(e);if(DB.audit.length>AUD_MAX)DB.audit.length=AUD_MAX;return e}
const audRec=(route,r)=>{if(!r)return '';const c=CFG[route]||{};const k=r.kode||r.nik||r.no||r.no_sk||r.no_cuti||r.no_adj||r.id,n=r.nama||r.nama_lengkap||r[rn&&CFG[route]?rn(route):'nama']||'';return String(k)+(n&&n!==k?' – '+n:'')};
function audDiff(a,b){const out=[],keys=new Set(Object.keys(a||{}).concat(Object.keys(b||{})));keys.forEach(k=>{if(/^(updated_at|updated_by|created_at|created_by|h|calc)$/.test(k))return;const x=a?a[k]:undefined,y=b?b[k]:undefined;const sx=x==null?'':typeof x==='object'?JSON.stringify(x):String(x),sy=y==null?'':typeof y==='object'?JSON.stringify(y):String(y);if(sx!==sy)out.push([k,sx.slice(0,300),sy.slice(0,300)])});return out}
const fLabel=(route,k)=>{const f=((CFG[route]||{}).F||[]).find(x=>x.k===k);return f?en(f.l).replace(/\*$/,''):k};
/* write without logging the save itself */
const audSave=()=>{try{save()}catch(e){}};

/* ---------- sign-in ---------- */
const _login29=SUB.login;SUB.login=ACT.login=function(){const uid=(($('#lu')||{}).value||'').trim(),was=S.auth;const r=_login29.apply(this,arguments);
 const x=umUser(uid)||{};if(S.auth&&!was)audit({action:'Login',record:uid,detail:'Signed in',route:''});else if(uid)audit({action:'Login',record:uid,detail:Object.values(S.lerr||{}).join(' ')||'Failed',result:'Failed',route:'',uid:x.uid||uid,user:x.nama||'(unknown user)',group:(umGroup(x.group)||{}).nama||''});audSave();return r};
const _logout29=ACT.logout;ACT.logout=function(){audit({action:'Logout',record:curU().uid,detail:'Signed out',route:''});audSave();return _logout29.apply(this,arguments)};

/* ---------- create / update with field changes / delete ---------- */
const _doSave29=doSave;doSave=function(){const D=S.drawer;if(!D)return _doSave29();const route=D.r,ds=dsOf(route),before=D.id?JSON.parse(JSON.stringify(rowOf(route,D.id)||{})):null,ids=new Set((DB[ds]||[]).map(x=>String(x.id)));
 const r=_doSave29.apply(this,arguments);
 if(S.drawer&&S.drawer.err&&Object.keys(S.drawer.err).length){return r}
 let after=null;if(before){after=rowOf(route,before.id)}else{after=(DB[ds]||[]).find(x=>!ids.has(String(x.id)))}
 if(after){const ch=audDiff(before,after);if(before&&!ch.length)return r;audit({action:before?'Update':'Create',route,record:audRec(route,after),recId:String(after.id),detail:before?ch.length+' field(s) changed':'New record',changes:ch.map(c=>[fLabel(route,c[0]),c[1],c[2]])});audSave()}return r};
const _delok29=ACT.delok;ACT.delok=function(){const M=S.modal,row=M&&rowOf(M.r,M.id);const r=_delok29.apply(this,arguments);if(row){audit({action:'Delete',route:M.r,record:audRec(M.r,row),recId:String(row.id),detail:'Record deleted',changes:audDiff(row,null).map(c=>[fLabel(M.r,c[0]),c[1],''])});audSave()}return r};
const _trxDo29=trxDo;trxDo=function(route,ids,act,reason){const b=ids.map(id=>{const x=rowOf(route,id);return x?{id:String(x.id),st:x.status,rec:audRec(route,x)}:null}).filter(Boolean);const r=_trxDo29.apply(this,arguments);
 b.forEach(z=>{const x=rowOf(route,z.id);const st=x?x.status:'(deleted)';if(st!==z.st||act==='Delete')audit({action:act==='Delete'?'Delete':act,route,record:z.rec,recId:z.id,detail:(z.st||'')+' → '+st+(reason?' · Reason: '+reason:''),changes:[['Status',z.st||'',st]]})});audSave();return r};

/* ---------- every other action that changes something: captured through its confirmation message ---------- */
let AUDCUR=null;
const _toast29=toast;toast=function(m,kind){if(AUDCUR)AUDCUR.msgs.push([String(m||'').replace(/<[^>]+>/g,''),kind]);return _toast29.apply(this,arguments)};
const AUD_SKIP=/^(nav|go|zoom|otog|oall|onone|umexp|umexpall|umexpnone|umseg|umt|umgs|umgsel|umuopen|bwsgo|bwsgrp|satab|trxtab|trxpg|trxfclr|trxopen|sosel|slcur|pdrtab|actab|bst|lgpick|close|mclose|neback|nenext|impback|polndis|umdisc|audf|audopen|audpg|audhist|pdcnav|openemp|login|logout|delok|tbtn|imptpl|saxl|thrxl|bpmpxl|bpa1xl|slprint|slprintall|save|trxok|trxpostok|audver|audxl|audclr)$/;
const AUD_CLASS=[[/^(new|add)|add$|create|gen$|genok|tgenok|prgen/i,'Create'],[/del|remove|rel$|rm$/i,'Delete'],[/appr|ok$|pdrok/i,'Approve'],[/post|pay$|tpay/i,'Post'],[/cancel|inact|deact|block|pdrx/i,'Cancel'],[/react|unb|umuon/i,'Activate'],[/impgo|upload/i,'Upload'],[/save|edit|chg|set|rev|sorev|pwd|ok/i,'Update']];
function audClass(k,msg){if(/imported/i.test(msg))return 'Upload';if(/deleted|removed/i.test(msg))return 'Delete';if(/approved/i.test(msg))return 'Approve';if(/posted/i.test(msg))return 'Post';if(/cancel|inactive|blocked/i.test(msg))return 'Cancel';if(/unblocked|active again/i.test(msg))return 'Activate';if(/generated|created|submitted/i.test(msg))return 'Create';for(const [re,a] of AUD_CLASS)if(re.test(k))return a;return 'Update'}
setTimeout(()=>{Object.keys(ACT).forEach(k=>{if(AUD_SKIP.test(k)||ACT[k].__aud)return;const o=ACT[k];const w=function(id,b){const outer=!AUDCUR;if(outer)AUDCUR={k,msgs:[],route:S.v,top:((DB.audit||[])[0]||{}).id};try{return o.apply(this,arguments)}finally{if(outer){const c=AUDCUR;AUDCUR=null;const real=c.msgs.filter(([m,kind])=>!/first\.?$|^choose|nothing changed|no access|discarded|not available|cannot be read/i.test(m));
   if(real.length&&((DB.audit||[])[0]||{}).id===c.top){const [m,kind]=real[real.length-1];const bad=kind==='err'||/cannot|not allowed|refused|blocked after/i.test(m);audit({action:bad?'Rejected':audClass(k,m),route:c.route,record:(S.drawer&&S.drawer.id)?audRec(S.drawer.r,rowOf(S.drawer.r,S.drawer.id)):'',detail:m,result:bad?'Failed':'Success',op:k});audSave()}}}};w.__aud=1;ACT[k]=w})},0);
/* pmf dialogs (contact edit, change requests, user manager, family…) */
const _pmfok29=ACT.pmfok;

/* ---------- uploads, exports, downloads ---------- */
const _impgo29=ACT.impgo;ACT.impgo=function(){const M=S.modal,n=M&&M.res?M.res.ok.length:0,bad=M&&M.res?new Set(M.res.errs.map(e=>e[0])).size:0,fname=M&&M.fname,route=M&&M.r;const r=_impgo29.apply(this,arguments);audit({action:'Upload',route,record:fname||'',detail:n+' row(s) imported, '+bad+' row(s) rejected',file:fname});audSave();return r};ACT.impgo.__aud=1;
const _saveX29=saveXlsx;saveXlsx=function(name,bytes){audit({action:'Export',record:name,detail:'Excel downloaded ('+Math.round((bytes&&bytes.length||0)/1024)+' KB)'});audSave();return _saveX29.apply(this,arguments)};
const _expR29=exportRoute;exportRoute=function(r){audit({action:'Export',route:r,record:(CFG[r]||{}).ti||r,detail:'List exported'});audSave();return _expR29.apply(this,arguments)};
const _slp29=slPrint;slPrint=function(niks){audit({action:'Print',route:'/salary_slip',record:(niks||[]).length+' salary slip(s)',detail:'Period '+pst('/salary_slip').per+': '+(niks||[]).slice(0,10).join(', ')+((niks||[]).length>10?' …':'')});audSave();return _slp29.apply(this,arguments)};

/* ---------- access to sensitive pages ---------- */
const AUD_SENS=/personal_data_center|search_employee|salary|payroll|payrun|bonus_thr|pph|bupot|tax_sim|user_manager|audit_trail|policy/;
const _go29=go;go=function(r){const before=S.v,res=_go29.apply(this,arguments);if(S.v===r&&r!==before&&AUD_SENS.test(r)){audit({action:'View',route:r,record:'',detail:'Opened '+((IDX_R[r]||{}).l||r)});audSave()}return res};

/* ---------- existing change logs flow into the trail too ---------- */
const _polLog29=polLog;polLog=function(k,page,tab,ch){audit({action:'Update',route:(POLPAGES.find(x=>x.k===k)||{}).r||S.v,record:page+' · '+tab,detail:ch.length+' setting(s) changed',changes:ch.map(c=>[c[0],String(c[1]),String(c[2])])});return _polLog29.apply(this,arguments)};
const _umLog29=umLog;umLog=function(target,what,from,to){audit({action:/Deleted/.test(what)?'Delete':/Created/.test(what)?'Create':'Update',route:'/user_manager',record:target,detail:what,changes:[[what,from,to]]});return _umLog29.apply(this,arguments)};
const _pHist29=pHist;pHist=function(nik,ch,via){audit({action:'Update',route:'/personal_data_center',record:nik+' – '+(empAny(nik).nama||''),detail:via,changes:ch.map(c=>[c[0],String(c[1]==null?'':c[1]),String(c[2]==null?'':c[2])])});return _pHist29.apply(this,arguments)};

/* ---------- first run: start the trail with what is already recorded ---------- */
function audSeed(){if(DB.audit&&DB.audit.length)return;DB.audit=[];const add=(o,at,uid)=>{const e=audit(o);e.at=at||e.at;e.uid=uid||'migration';e.user=uid||'Migration';e.h=audHash(((DB.audit[1]||{}).h||'GENESIS')+'|'+JSON.stringify(Object.assign({},e,{h:undefined})))};
 audit({action:'System',route:'/audit_trail',record:'Audit trail',detail:'Audit trail started. Earlier changes are imported from the policy, user-access and personal-data logs.'});
 (DB.policyLog||[]).slice().reverse().forEach(x=>audit({action:'Update',route:(POLPAGES.find(p=>p.k===x.k)||{}).r||'',record:x.page+' · '+x.tab,detail:'Imported from policy change log',changes:x.ch}));audVerifyFix()}
function audVerify(){const A=DB.audit||[];for(let i=A.length-1;i>=0;i--){const e=A[i],prev=A[i+1];if(!prev&&A.length>=AUD_MAX)continue;const copy=Object.assign({},e);delete copy.h;if(audHash((prev?prev.h:'GENESIS')+'|'+JSON.stringify(copy))!==e.h)return {ok:false,at:e.id}}return {ok:true,n:A.length}}
function audVerifyFix(){const A=DB.audit||[];for(let i=A.length-1;i>=0;i--){const e=A[i],prev=A[i+1];delete e.h;e.h=audHash((prev?prev.h:'GENESIS')+'|'+JSON.stringify(e))}}
const _load29=load;load=function(){const r=_load29.apply(this,arguments);if(r){audSeed()}return r};
const _seedAll29=seedAll;seedAll=function(){const r=_seedAll29.apply(this,arguments);DB.audit=null;audSeed();return r};

/* ---------- screen: System Manager › Audit Trail ---------- */
L('/audit_trail',{t:'audit',ti:'Audit Trail',c:'',f:''});LIVE.add('/audit_trail');
(function(){const g=IDX['g:sys-u'];if(!g)return;const grp=g[g.length-1];if(grp.k.some(x=>x.r==='/audit_trail'))return;const n=I('Audit Trail','/audit_trail','UA');grp.k.push(n);n.top=g[0];IDX[n.r]=g.concat([n]);IDX_R[n.r]=n;LEAVES.push(n)})();
const AUD_ACTS=['Login','Logout','View','Create','Update','Delete','Approve','Post','Cancel','Activate','Upload','Export','Print','Rejected','System'];
const AUDCLR={Login:'',Logout:'',View:'',Create:'c-ok',Update:'c-pr',Delete:'c-ba',Approve:'c-ok',Post:'c-ok',Cancel:'c-wa',Activate:'c-ok',Upload:'c-pr',Export:'',Print:'',Rejected:'c-ba',System:''};
function audRows(P){const A=DB.audit||[],q=(P.q||'').toLowerCase(),d0=P.from||'',d1=P.to||'';
 return A.filter(e=>(!P.u||e.uid===P.u)&&(!P.m||e.module===P.m)&&(!P.a||e.action===P.a)&&(!P.res||e.result===P.res)&&(!d0||e.at.slice(0,10)>=d0)&&(!d1||e.at.slice(0,10)<=d1)&&(!q||(e.record+' '+e.detail+' '+e.menu+' '+e.uid+' '+(e.changes||[]).map(c=>c.join(' ')).join(' ')).toLowerCase().includes(q)))}
V.audit=route=>{const P=pst(route),A=DB.audit||[],R=audRows(P),pg=Math.max(0,+P.apg||0),PS=50,day=TODAY;
 const k=[['Events today',A.filter(e=>e.at.startsWith(day)).length,''],['Changes today',A.filter(e=>e.at.startsWith(day)&&/Create|Update|Delete/.test(e.action)).length,''],['Deletes (all)',A.filter(e=>e.action==='Delete').length,'ba'],['Failed sign-ins',A.filter(e=>e.action==='Login'&&e.result==='Failed').length,'ba'],['Exports & prints',A.filter(e=>/Export|Print/.test(e.action)).length,'']];
 const users=[...new Set(A.map(e=>e.uid))].sort(),mods=[...new Set(A.map(e=>e.module).filter(Boolean))].sort();
 const sel=(key,lab,opts)=>'<select data-chg="audf" data-k="'+key+'" aria-label="'+lab+'" style="width:auto;max-width:200px"><option value="">'+lab+': All</option>'+opts.map(o=>'<option'+(P[key]===o?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
 const dt=(key,lab)=>'<label class="small">'+lab+' <input data-chg="audf" data-k="'+key+'" value="'+esc(P[key]?P[key].split('-').reverse().join('-'):'')+'" placeholder="dd-mm-yyyy" inputmode="numeric" style="width:120px"></label>';
 const page=R.slice(pg*PS,pg*PS+PS);
 return ph('Audit Trail','Who did what, when and where in the HRIS. Entries cannot be edited or deleted, and each entry is chained to the previous one so tampering can be detected.',B('Verify integrity','audver',{i:'key'})+B('Export Excel','audxl',{p:1,i:'dl',dis:!R.length}))+
  '<div class="grid g5" style="margin-bottom:16px">'+k.map(x=>'<div class="card kpi"><span class="mut small">'+x[0]+'</span><b'+(x[2]&&x[1]?' style="color:var(--ba)"':'')+'>'+x[1]+'</b></div>').join('')+'</div>'+
  '<div class="card tbar" style="gap:8px;flex-wrap:wrap;margin-bottom:16px">'+dt('from','From')+dt('to','To')+sel('u','User',users)+sel('m','Module',mods)+sel('a','Action',AUD_ACTS)+sel('res','Result',['Success','Failed'])+'<label class="sin">'+ic('srch',16)+'<input id="audq" value="'+esc(P.q||'')+'" placeholder="Search record, detail, field…" aria-label="Search audit trail"></label>'+B('Clear','audclr',{sm:1})+'<span class="mut small">'+R.length+' of '+A.length+' event(s)</span></div>'+
  '<section class="card" style="overflow:hidden"><div class="tw"><table class="aud-t"><thead><tr><th>Date & time</th><th>User</th><th>Module · Menu</th><th>Action</th><th>Record</th><th>Detail</th><th>Result</th><th></th></tr></thead><tbody>'+
  (page.length?page.map(e=>'<tr><td class="num small">'+esc(e.at)+'</td><td><b style="font-weight:600">'+esc(e.uid)+'</b><div class="mut small">'+esc(e.group||'')+'</div></td><td class="small">'+esc(e.module||'—')+'<div class="mut">'+esc(e.menu||'')+'</div></td><td><span class="chip '+(AUDCLR[e.action]||'')+'">'+esc(e.action)+'</span></td><td class="small">'+esc(e.record||'—')+'</td><td class="small">'+esc(e.detail||'')+((e.changes||[]).length?'<div class="mut">'+e.changes.slice(0,2).map(c=>esc(c[0])+': '+esc(String(c[1]).slice(0,30))+' → '+esc(String(c[2]).slice(0,30))).join('<br>')+(e.changes.length>2?'<br>+'+(e.changes.length-2)+' more':'')+'</div>':'')+'</td><td>'+(e.result==='Failed'?'<span class="chip c-ba">Failed</span>':'<span class="mut small">OK</span>')+'</td><td><button class="icb" data-act="audopen" data-id="'+e.id+'" aria-label="Open event '+e.id+'">'+ic('eye',16)+'</button></td></tr>').join(''):'<tr><td colspan="8" class="empty">No event matches.</td></tr>')+'</tbody></table></div>'+
  (R.length>PS?'<div class="tbar"><span class="mut small">Page '+(pg+1)+' of '+Math.ceil(R.length/PS)+'</span><span style="flex:1"></span>'+B('Previous','audpg',{sm:1,id:pg-1,dis:pg===0})+B('Next','audpg',{sm:1,id:pg+1,dis:(pg+1)*PS>=R.length})+'</div>':'')+'</section>'};
CHG.audf=el=>{const P=pst('/audit_trail');let v=el.value;if(el.dataset.k==='from'||el.dataset.k==='to'){const m=v.trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);if(v&&!m){toast('Use dd-mm-yyyy','err');return}v=m?m[3]+'-'+m[2]+'-'+m[1]:''}P[el.dataset.k]=v;P.apg=0;render()};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='audq'){const P=pst('/audit_trail');P.q=e.target.value;P.apg=0;render();const n=document.getElementById('audq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}}},true);
ACT.audpg=id=>{pst('/audit_trail').apg=+id;render()};
ACT.audclr=()=>{const P=pst('/audit_trail');['from','to','u','m','a','res','q'].forEach(k=>P[k]='');P.apg=0;render()};
function audDetail(e){return '<dl class="kv"><dt>Event</dt><dd>#'+e.id+' · '+esc(e.at)+'</dd><dt>User</dt><dd>'+esc(e.uid+' – '+(e.user||''))+' <span class="mut">('+esc(e.group||'')+')</span></dd><dt>Where</dt><dd>'+esc((e.module?e.module+' › ':'')+(e.menu||''))+' <span class="mut small">'+esc(e.route||'')+'</span></dd><dt>Action</dt><dd>'+esc(e.action)+' · '+esc(e.result)+'</dd><dt>Record</dt><dd>'+esc(e.record||'—')+'</dd><dt>Detail</dt><dd>'+esc(e.detail||'')+'</dd><dt>Device</dt><dd>'+esc(e.device||'')+'</dd><dt>Chain hash</dt><dd class="num small">'+esc(e.h||'')+'</dd></dl>'+
 ((e.changes||[]).length?'<div class="tw" style="margin-top:12px;max-height:300px;overflow:auto"><table><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>'+e.changes.map(c=>'<tr><td><b style="font-weight:600">'+esc(c[0])+'</b></td><td class="mut small">'+esc(c[1]||'—')+'</td><td class="small">'+esc(c[2]||'—')+'</td></tr>').join('')+'</tbody></table></div>':'')}
ACT.audopen=id=>{const e=(DB.audit||[]).find(x=>String(x.id)===String(id));if(!e)return;openModal({k:'confirm',t:'Audit event #'+e.id,b:audDetail(e),ok:'Close',act:'mclose',i:'eye'})};
ACT.audver=()=>{const v=audVerify();openModal({k:'confirm',t:v.ok?'Integrity verified':'Integrity check failed',b:v.ok?'All '+v.n+' audit entries are intact: each entry matches its chain hash, so none was changed or removed in the middle.':'Entry #'+v.at+' does not match its chain hash. An entry was changed or removed outside the application.',ok:'OK',act:'mclose',i:v.ok?'check':'alert'})};
ACT.audxl=()=>{const R=audRows(pst('/audit_trail')),rows=[['Event #','Date & time','User ID','User name','User group','Module','Menu','Route','Action','Result','Record','Detail','Field','Before','After','Chain hash'].map(v=>({v,s:XS.hd}))];
 R.forEach(e=>{const ch=(e.changes||[]).length?e.changes:[['','','']];ch.forEach((c,i)=>rows.push([e.id,e.at,e.uid,e.user||'',e.group||'',e.module||'',e.menu||'',e.route||'',e.action,e.result,e.record||'',e.detail||'',c[0],c[1],c[2],i===0?e.h:'']))});
 saveXlsx('Audit Trail '+(pst('/audit_trail').from||'')+' '+(pst('/audit_trail').to||''),xlsxBook([{name:'Audit Trail',rows,opt:{freezeRow:1,widths:[8,18,14,20,18,18,22,22,10,9,30,40,20,28,28,16]}}]))};
ACT.audxl.__aud=1;
/* record history from any form */
const _render29=render;render=function(){_render29();const D=S.drawer;if(!D||!D.id)return;const dh=document.querySelector('#ov .drw .dh');if(!dh||typeof dh.querySelector!=='function'||dh.querySelector('[data-act="audhist"]'))return;const z=dh.querySelector('.zm');const html='<button class="btn sm" data-act="audhist" type="button" title="Change history of this record">'+ic('clock',14)+'History</button>';if(z)z.insertAdjacentHTML('beforebegin',html);else dh.insertAdjacentHTML('beforeend',html)};
ACT.audhist=()=>{const D=S.drawer,E=(DB.audit||[]).filter(e=>e.route===D.r&&String(e.recId)===String(D.id));
 openModal({k:'confirm',t:'History · '+esc(audRec(D.r,rowOf(D.r,D.id))),b:E.length?'<div class="tw" style="max-height:420px;overflow:auto"><table><thead><tr><th>Date & time</th><th>User</th><th>Action</th><th>Changes</th></tr></thead><tbody>'+E.map(e=>'<tr><td class="num small">'+esc(e.at)+'</td><td>'+esc(e.uid)+'</td><td><span class="chip '+(AUDCLR[e.action]||'')+'">'+esc(e.action)+'</span></td><td class="small">'+((e.changes||[]).map(c=>'<b style="font-weight:600">'+esc(c[0])+'</b>: '+esc(c[1]||'—')+' → '+esc(c[2]||'—')).join('<br>')||esc(e.detail||''))+'</td></tr>').join('')+'</tbody></table></div>':'<p>No change recorded for this record yet (the audit trail started on '+esc(((DB.audit||[]).slice(-1)[0]||{}).at||TODAY)+').</p>',ok:'Close',act:'mclose',i:'clock'})};
