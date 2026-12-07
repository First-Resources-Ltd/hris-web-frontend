
/* ===== index ===== */
const IDX={},IDX_R={},LEAVES=[];
(function walk(list,path){list.forEach(n=>{if(n.sec)return;if(!n.k){n.top=path[0]||n;IDX[n.r]=path.concat([n]);IDX_R[n.r]=n;LEAVES.push(n);return}IDX['g:'+n.g]=path.concat([n]);walk(n.k,path.concat([n]))})})(NAV,[]);
const leafCount=n=>n.k?n.k.reduce((a,c)=>a+leafCount(c),0):(n.hid?0:1);
const liveCount=n=>n.k?n.k.reduce((a,c)=>a+liveCount(c),0):(LIVE.has(n.r)?1:0);
LEAVES.forEach(l=>LIVE.add(l.r));
function openPath(r){(IDX[r]||[]).forEach(p=>{if(p.g)S.open.add('g:'+p.g)})}

/* ===== sidebar ===== */
function sideNode(n,d){
 if(n.sec){const grp=NAV.slice(NAV.indexOf(n)+1),end=grp.findIndex(x=>x.sec),cnt=(end<0?grp:grp.slice(0,end)).reduce((a,x)=>a+leafCount(x),0);return '<div class="sepc"></div><div class="sec">'+n.sec+'<span class="cnt">'+cnt+' menu</span></div>'}
 const key=n.k?'g:'+n.g:n.r,path=IDX[S.v]||[],anc=path.includes(n)&&key!==S.v,on=key===S.v,open=S.open.has(key);
 const tag=!n.k&&!LIVE.has(n.r)?'<span class="tag" title="Phase '+phaseOf(n.r)+'">T'+phaseOf(n.r)+'</span>':'';
 const gtag=n.k&&d===0&&liveCount(n)===0?'<span class="tag" style="margin-left:0" title="Phase '+phaseOf(LEAVES.find(l=>IDX[l.r].includes(n)).r)+'">T'+phaseOf(LEAVES.find(l=>IDX[l.r].includes(n)).r)+'</span>':'';
 if(d===0){if(!n.k)return '<button class="ni grp'+(on?' on':'')+'" data-act="nav" data-id="'+key+'" data-tip="'+n.l+'"'+(on?' aria-current="page"':'')+'><span class="ic">'+ic(n.i)+'</span><span class="lb">'+n.l+'</span>'+(n.neu?'<span class="tag">NEW</span>':tag)+'</button>';
  return '<button class="ni grp'+(anc?' anc':'')+'" data-act="tog" data-id="'+key+'" data-tip="'+n.l+'" aria-expanded="'+open+'"><span class="ic">'+ic(n.i)+'</span><span class="lb">'+n.l+'</span>'+gtag+'<span class="ch" style="margin-left:'+(gtag?'6px':'auto')+'">'+ic(open?'down':'right',16)+'</span></button>'+(open?'<div class="subm">'+n.k.map(c=>sideNode(c,1)).join('')+'</div>':'')}
 if(n.k)return '<button class="ni l2 hd'+(anc?' anc':'')+'" data-act="tog" data-id="'+key+'" aria-expanded="'+open+'"><span class="lb">'+n.l+'</span><span class="ch">'+ic(open?'down':'right',14)+'</span></button>'+(open?'<div class="subm">'+n.k.map(c=>sideNode(c,d+1)).join('')+'</div>':'');
 return '<button class="ni l2'+(on?' on':'')+'" data-act="nav" data-id="'+key+'"'+(on?' aria-current="page"':'')+(LIVE.has(n.r)?'':' style="opacity:.72"')+'><span class="lb">'+n.l+'</span>'+(n.neu?'<span class="tag">NEW</span>':tag)+'</button>'}
function side(){return '<nav class="side'+(S.mob?' open':'')+'" id="sb" aria-label="Main menu"><div class="brand"><b>i</b><div><div style="font-weight:700;font-size:15px">Informance HRIS</div><div class="sub2">Human Capital Suite</div></div><button class="collapse-btn" data-act="col" aria-label="'+(S.col?'Expand':'Collapse')+' sidebar">'+ic('panel',17)+'</button></div>'+
 '<button class="sfind" data-act="cmd" aria-label="Search menu (Ctrl K)">'+ic('srch',16)+'<span>Search menu…</span><kbd>Ctrl K</kbd></button>'+NAV.map(n=>sideNode(n,0)).join('')+'<div class="sfoot">'+ic('rocket',14)+'Version 1.0.3 · prototype</div></nav>'}

/* ===== top bar ===== */
function topBar(){const path=IDX[S.v]||[],me=empBy(ME_NIK())||{nama:'User'};
 return '<header class="top"><div class="row" style="gap:12px"><button class="ib hbg" data-act="mob" aria-label="Open menu">'+ic('menu')+'</button><nav class="crumb" aria-label="Breadcrumb">'+path.map((n,i)=>i===path.length-1?'<b>'+n.l+'</b>':'<span>'+n.l+'</span><span class="s">/</span>').join('')+'</nav></div>'+
 '<div class="row" style="gap:12px;flex-wrap:nowrap"><button class="gs" data-act="cmd" aria-label="Search menu and employees (Ctrl K)">'+ic('srch',16)+'<span style="flex:1;text-align:left;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Search menu or employee</span><kbd>Ctrl K</kbd></button>'+
 '<div style="position:relative"><button class="pbtn" data-act="dd" data-id="prof" aria-expanded="'+(S.dd==='prof')+'" aria-label="Profile menu"><span class="av" style="width:36px;height:36px;font-size:13px">'+me.nama.split(' ').map(x=>x[0]).join('').slice(0,2)+'</span><span style="text-align:left"><span style="display:block;font-size:13.5px;font-weight:600">'+esc(me.nama)+'</span><span class="mut" style="display:block;font-size:12px">'+esc(me.posisi||'')+'</span></span><span class="mut" style="display:flex">'+ic('down',16)+'</span></button>'+(S.dd==='prof'?profDD(me):'')+'</div></div></header>'}
function profDD(me){return '<div class="dd" role="menu"><div style="padding:16px;background:var(--bg);border-bottom:1px solid var(--line)"><div style="font-weight:700">'+esc(me.nama)+'</div><div class="mut small">'+esc(me.posisi)+' · '+me.nik+'</div></div><div style="padding:6px"><button class="mi" data-act="myprof"><span class="mut" style="display:flex">'+ic('users',17)+'</span>My profile</button><button class="mi" data-act="pwd"><span class="mut" style="display:flex">'+ic('key',17)+'</span>Change Password</button><button class="mi" data-act="reset"><span class="mut" style="display:flex">'+ic('refresh',17)+'</span>Reset sample data</button></div><div style="padding:6px;border-top:1px solid var(--line)"><button class="mi" data-act="logout" style="color:var(--ba);font-weight:600"><span style="display:flex">'+ic('out',17)+'</span>Logout</button></div></div>'}
function login(){const E=S.lerr||{};return '<div class="login"><section class="lg-l"><div class="row" style="gap:12px"><span style="display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#6366F1,#A855F7);font-weight:800;font-size:18px">i</span><div><div style="font-size:17px;font-weight:700">Informance HRIS</div><div style="font-size:12.5px;color:#94A3B8">Human Capital Suite</div></div></div><div style="display:flex;flex-direction:column;gap:20px;max-width:480px"><h1 style="font-size:40px;font-weight:800;line-height:1.15;letter-spacing:-.03em">One system for the entire employee journey.</h1></div><div style="font-size:12.5px;color:#94A3B8">Prototype for review · sample data</div></section>'+
 '<section class="lg-r"><form class="lg-f" data-sub="login" novalidate><div><h2 style="font-size:28px;font-weight:800;letter-spacing:-.02em">Welcome back</h2><p class="mut" style="margin:8px 0 0">In this prototype any value is accepted.</p></div><label class="lbl" for="lu">User ID<input id="lu" autocomplete="username" value="'+esc(S.lu||'')+'"'+(E.u?' aria-invalid="true"':'')+'>'+(E.u?'<span class="err">'+E.u+'</span>':'')+'</label><label class="lbl" for="lp">Password<input id="lp" type="password" autocomplete="current-password"'+(E.p?' aria-invalid="true"':'')+'>'+(E.p?'<span class="err">'+E.p+'</span>':'')+'</label><button class="btn p" type="submit" style="height:46px;font-size:15px">Sign in</button></form></section></div>'}

/* ===== command palette ===== */
function cmdList(q){q=(q||'').toLowerCase();const m=LEAVES.filter(x=>!q||(IDX[x.r].map(p=>p.l).join(' ')+' '+x.r).toLowerCase().includes(q)).slice(0,q?8:12).map(x=>({k:'m',x}));const e=q.length>1?EMP().filter(x=>(x.nama+' '+x.nik).toLowerCase().includes(q)).slice(0,5).map(x=>({k:'e',x})):[];return m.concat(e)}
function cmdHtml(){const L=cmdList(S.cmd.q);S.cmd.i=Math.min(S.cmd.i,Math.max(0,L.length-1));return '<div class="ov" data-close="1"><div class="cmd" role="dialog" aria-modal="true" aria-label="Search menu and employees"><input id="cmdq" value="'+esc(S.cmd.q)+'" placeholder="Type a menu or employee name…" aria-label="Search" autocomplete="off"><div style="max-height:52vh;overflow:auto;padding:6px 0">'+(L.map((o,i)=>o.k==='m'?'<button class="it '+(i===S.cmd.i?'on':'')+'" data-act="cmdgo" data-id="'+o.x.r+'"><span class="mut" style="display:flex">'+ic(o.x.top.i||'right',16)+'</span><span style="flex:1;min-width:0"><b style="font-weight:600">'+o.x.l+'</b><span class="mut" style="font-size:12.5px;margin-left:8px">'+IDX[o.x.r].slice(0,-1).map(p=>p.l).join(' › ')+'</span></span>'+(LIVE.has(o.x.r)?'':'<span class="chip">T'+phaseOf(o.x.r)+'</span>')+'</button>':'<button class="it '+(i===S.cmd.i?'on':'')+'" data-act="cmdgo" data-id="emp:'+o.x.nik+'"><span class="av" style="width:24px;height:24px;font-size:10px">'+o.x.nama.split(' ').map(x=>x[0]).join('').slice(0,2)+'</span><span style="flex:1"><b style="font-weight:600">'+esc(o.x.nama)+'</b><span class="mut" style="font-size:12.5px;margin-left:8px">'+o.x.nik+' · '+esc(o.x.posisi)+'</span></span></button>').join('')||'<p class="mut" style="padding:14px 18px;margin:0">No menu found</p>')+'</div></div></div>'}

/* ===== render ===== */
const $=s=>document.querySelector(s);
function page(){const r=S.v,c=CFG[r];if(!c||!LIVE.has(r))return vSoon(r);return c.t==='list'?vList(r):V[c.t]?V[c.t](r):vSoon(r)}
function render(){const a=document.activeElement,fid=a&&a.id,pos=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&['text','search','email',''].includes(a.type||'')?a.selectionStart:null;
 if(!S.auth){$('#root').innerHTML=login();$('#ov').innerHTML='';return}
 $('#root').innerHTML='<div class="app'+(S.col?' collapsed':'')+'">'+side()+'<div class="main">'+topBar()+'<main class="wrap" id="main" tabindex="-1">'+page()+'</main></div></div>';
 $('#ov').innerHTML=(S.drawer?drawerHtml():'')+(S.modal?modalHtml():'')+(S.cmd?cmdHtml():'');
 const el=fid&&document.getElementById(fid);
 if(S._fresh){const t=$('#ov .md input,#ov .md textarea,#ov .md select,#ov .md .btn.p')||$('#ov .drw input,#ov .drw select,#ov .drw textarea,#ov .drw .btn')||$('#cmdq');t&&t.focus()}
 else if(el){el.focus();if(pos!=null&&el.setSelectionRange)try{el.setSelectionRange(pos,pos)}catch(e){}}
 S._fresh=false}
function go(r){if(!CFG[r]&&!IDX[r])return;S.v=r;openPath(r);S.mob=false;S.dd=null;S.drawer=null;render();window.scrollTo(0,0)}
function openDrawer(r,id,extra){S.drawer=Object.assign({r,id:id||null},extra||{});S.dd=null;S._fresh=true;render()}
function openModal(m){S.modal=m;S.dd=null;S._fresh=true;render()}
function closeTop(){if(S.modal)S.modal=null;else if(S.drawer)S.drawer=null;else if(S.cmd)S.cmd=null;else if(S.dd)S.dd=null;else if(S.mob)S.mob=false;render()}

/* ===== actions ===== */
const ACT={
 nav:id=>go(id),tog:id=>{if(S.col){S.col=false;S.open.add(id)}else S.open.has(id)?S.open.delete(id):S.open.add(id);render()},
 col:()=>{S.col=!S.col;render()},mob:()=>{S.mob=!S.mob;render()},dd:id=>{S.dd=S.dd===id?null:id;render()},
 cmd:()=>{S.cmd={q:'',i:0};S.dd=null;S._fresh=true;render()},
 cmdgo:id=>{S.cmd=null;if(id.startsWith('emp:'))ACT.openemp(id.slice(4));else go(id)},
 goto:id=>go(id),
 open:(id,b)=>openDrawer(b.dataset.r,id),
 openemp:id=>{const e=empBy(id);if(e)openDrawer('/personal_data_center',e.id)},
 myprof:()=>ACT.openemp(ME_NIK()),
 vtab:id=>{S.drawer.vt=+id;render()},pdcedit:()=>{S.drawer.edit=true;S._fresh=true;render()},
 new:(id,b)=>openDrawer(b.dataset.r,null),
 close:()=>{S.drawer=null;render()},mclose:()=>{S.modal=null;render()},save:()=>doSave(),
 del:(id,b)=>openModal({k:'del',r:b.dataset.r,id}),
 delok:()=>{const M=S.modal,ds=dsOf(M.r);DB[ds]=DB[ds].filter(x=>String(x.id)!==String(M.id));S.modal=null;S.drawer=null;save();render();toast('Data deleted successfully')},
 tbtn:(id,b)=>{const r=b.dataset.r,c=CFG[r];if(/Template/.test(id))offerCsv(c.ti+' template',toCsv(c.F.map(f=>f.l),[]));else if(/Upload|Import/.test(id))openModal({k:'import',r});else if(/Export/.test(id))exportRoute(r)},
 advf:(id,b)=>openModal({k:'advf',r:b.dataset.r}),
 advok:()=>{const P=pst(S.modal.r);P.adv={};document.querySelectorAll('[data-af]').forEach(s=>{P.adv[s.dataset.af]=s.value});P.pg=1;S.modal=null;render()},
 advreset:()=>{pst(S.modal.r).adv={};S.modal=null;render()},
 imptpl:()=>{const c=CFG[S.modal.r];offerCsv(c.ti+' template',toCsv(c.F.map(f=>f.l),[]))},impok:()=>doImport(),
 copy:()=>{const t=$('#csvx');t.select();try{navigator.clipboard.writeText(t.value).then(()=>toast('CSV copied.'),()=>{document.execCommand('copy');toast('CSV copied.')})}catch(e){document.execCommand('copy');toast('CSV copied.')}},
 pg:(id,b)=>{pst(b.dataset.r).pg=Math.max(1,+id);render()},
 tab:(id,b)=>{const P=pst(b.dataset.r);P.tab=+id;P.pg=1;P.sel=new Set();render()},
 perclr:(id,b)=>{const P=pst(b.dataset.r);delete P.f.__per;delete P.f.__per2;render()},
 bulk:(id,b)=>{const P=pst(b.dataset.r);openModal({k:'bulk',r:b.dataset.r,a:id,n:P.sel.size})},
 bulkok:()=>{const M=S.modal;if(['Reject','Cancel'].includes(M.a)){const v=($('#bres')||{}).value||'';if(!v.trim()){M.err='Reason is required';M.v=v;render();return}doBulk(M.r,M.a,v.trim())}else doBulk(M.r,M.a)},
 rowx:(id,b)=>{const r=b.dataset.r,x=b.dataset.x,row=rowOf(r,id);
  if(x==='Reset PTK Rule'){Object.assign(row,{approvers_needed:1,levels_above_requester:1,is_default:'Yes'});save();render();toast('PTK Rule '+row.perusahaan+' reset to default.')}
  else toast(x+' will be available in the next phase.')},
 pwd:()=>openModal({k:'pwd'}),
 pwdok:()=>{const f=$('#pwf'),c=f.cur.value,n=f.nw.value,k=f.cf.value,E={};if(!c)E.cur='Required';if(n.length<8)E.nw='At least 8 characters';if(k!==n)E.cf='Does not match the new password';if(Object.keys(E).length){S.modal.err=E;render();return}S.modal=null;render();toast('Password changed successfully.')},
 logout:()=>{S.auth=false;S.dd=null;S.drawer=null;S.modal=null;render()},
 reset:()=>openModal({k:'confirm',t:'Reset sample data?',b:'All changes in this prototype will be discarded and the sample data restored.',ok:'Reset data',act:'resetok',d:1,i:'refresh'}),
 resetok:()=>{seedAll();save();S.modal=null;S.P={};render();toast('Sample data restored.')},
 otog:id=>{const P=pst('/organization_structure');P.open=P.open.includes(id)?P.open.filter(x=>x!==id):P.open.concat(id);render()},
 oall:()=>{pst('/organization_structure').open=DB['/department'].map(d=>d.kode);render()},
 sosel:id=>{pst('/so_setup').soid=+id;render()},sob:()=>{pst('/so_setup').soid=null;render()},
 sosub:()=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid);s.status='Submitted';save();render();toast('SO '+s.department+' submitted for approval.')},
 soaddpos:()=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid);openModal({k:'confirm',t:'Add Position',b:'Select a position for '+esc(s.department)+'.',input:'Position',sel:refRows('/posisi').filter(p=>!s.pos.some(x=>x.kode_posisi===p.kode)).map(p=>[p.kode,p.kode+' - '+p.nama]),ok:'Add',act:'soaddok',i:'plus'})},
 soaddok:()=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid),k=$('#cfin').value,p=refFind('/posisi',k);if(!p){S.modal=null;render();return}const pp=POS.find(x=>x[0]===k);s.pos.push({kode_posisi:k,nama:p.nama,kode_group_tingkat_posisi:pp?GRADE[pp[3]]:'',budget:1,changed:true});if(s.status!=='Draft'){s.status='Draft';s.version=s.version.replace(/v(\d+)/,(m,n)=>'v'+(+n+1))}S.modal=null;save();render();toast('Position '+p.nama+' added. SO version set to Draft.')},
 soasg:id=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid),p=s.pos[+id];openModal({k:'confirm',t:'Assign Employee',b:'Select an employee for position '+esc(p.nama)+'. The employee position will be updated.',input:'Employee',sel:activeEmps().filter(e=>e.kode_posisi!==p.kode_posisi).map(e=>[e.nik,e.nik+' - '+e.nama+' ('+e.posisi+')']),ok:'Assign',act:'soasgok',id,i:'check'})},
 soasgok:id=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid),p=s.pos[+id],e=empBy($('#cfin').value);if(e){e.kode_posisi=p.kode_posisi;e.posisi=p.nama;e.kode_department=s.kode_department;e.department=s.department;e.updated_at=nowS();p.changed=true}S.modal=null;save();render();toast(e?e.nama+' assigned to '+p.nama+'.':'')},
 sorem:id=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid),p=s.pos[+id],H=activeEmps().filter(e=>e.kode_posisi===p.kode_posisi&&e.kode_department===s.kode_department);openModal({k:'confirm',t:'Remove Employee',b:'Remove employee from position '+esc(p.nama)+'? The position will become vacant.',input:'Employee',sel:H.map(e=>[e.nik,e.nik+' - '+e.nama]),ok:'Remove',act:'soremok',id,d:1,i:'x'})},
 soremok:id=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid),p=s.pos[+id],e=empBy($('#cfin').value);if(e){e.kode_posisi='';e.posisi='(Unassigned)';p.changed=true}S.modal=null;save();render();toast(e?e.nama+' removed from '+p.nama+'.':'')}
};
const SUB={save:()=>doSave(),pwdok:()=>ACT.pwdok(),
 login:()=>{const u=$('#lu').value.trim(),p=$('#lp').value,E={};if(!u)E.u='User ID is required';if(!p)E.p='Password is required';S.lu=u;if(Object.keys(E).length){S.lerr=E;render();return}S.lerr=null;S.auth=true;render();toast('Welcome back.')}};
const CHG={fst:el=>{const P=pst(el.dataset.r);P.f.__st=el.value;P.pg=1},fk:el=>{const P=pst(el.dataset.r);P.f[el.dataset.id]=el.value;P.pg=1},fper:el=>{const P=pst(el.dataset.r);P.f.__per=el.value;P.pg=1},fper2:el=>{const P=pst(el.dataset.r);P.f.__per2=el.value;P.pg=1},
 sel:el=>{const P=pst(el.dataset.r);el.checked?P.sel.add(el.dataset.id):P.sel.delete(el.dataset.id)},
 selall:el=>{const r=el.dataset.r,P=pst(r),R=rowsOf(r),pg=pager(r,R.length);R.slice(pg.s,pg.s+pg.n).forEach(x=>el.checked?P.sel.add(String(x.id)):P.sel.delete(String(x.id)))},
 sobud:el=>{const s=DB.so.find(x=>x.id===pst('/so_setup').soid),p=s.pos[+el.dataset.id];p.budget=Math.max(0,+el.value||0);p.changed=true;save()}};

/* ===== events ===== */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');
 if(!b){const ov=e.target.closest('[data-close]');if(ov&&e.target===ov){closeTop();return}if(S.dd&&!e.target.closest('.dd')){S.dd=null;render()}return}
 if(b.disabled)return;const a=b.dataset.act;if(!ACT[a])return;e.preventDefault();if(S.dd&&a!=='dd'&&!b.closest('.dd'))S.dd=null;ACT[a](b.dataset.id,b)});
document.addEventListener('submit',e=>{const f=e.target.closest('[data-sub]');if(!f)return;e.preventDefault();const s=SUB[f.dataset.sub];s&&s()});
document.addEventListener('change',e=>{const el=e.target;
 if(el.id==='impf'){const file=el.files&&el.files[0];if(!file)return;const rd=new FileReader();rd.onload=()=>{S.modal.txt=rd.result;S.modal.err=null;render()};rd.readAsText(file);return}
 const k=el.dataset&&el.dataset.chg;if(k&&CHG[k]){CHG[k](el);render()}});
document.addEventListener('input',e=>{const el=e.target;if(el.id==='pq'){const P=pst(el.dataset.r);P.q=el.value;P.pg=1;render()}else if(el.id==='cmdq'){S.cmd.q=el.value;S.cmd.i=0;render()}else if(el.id==='impt'&&S.modal){S.modal.txt=el.value}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&S.auth){e.preventDefault();ACT.cmd();return}
 if(e.key==='Escape'&&(S.modal||S.drawer||S.cmd||S.dd||S.mob)){e.preventDefault();closeTop();return}
 if(S.cmd&&e.target.id==='cmdq'){const L=cmdList(S.cmd.q);if(e.key==='ArrowDown'){S.cmd.i=Math.min(S.cmd.i+1,L.length-1);render();e.preventDefault()}else if(e.key==='ArrowUp'){S.cmd.i=Math.max(S.cmd.i-1,0);render();e.preventDefault()}else if(e.key==='Enter'&&L[S.cmd.i]){e.preventDefault();const o=L[S.cmd.i];ACT.cmdgo(o.k==='m'?o.x.r:'emp:'+o.x.nik)}}});

