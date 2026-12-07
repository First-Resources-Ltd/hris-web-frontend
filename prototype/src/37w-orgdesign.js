/* ---------- UAT4-23..29: Organization Design flow ----------
 * Company Design: Business Group → Business Unit → Company → Company Location; Company Structure as a tree
 * (group → unit → company → locations), company logo. Location Master: Location Group → Location Type → Location
 * (no building / room). Organization Design: Level → Organization Group → Organization (+ job titles per organization);
 * no room/building, organization by location, organization type or employee display. Job Level: Category → Group
 * (golongan) → Job Level; no employee display. Job Title: code, name, parent, job level start / end; then Main Job,
 * Job Description, Job Requirement and Authority per job title. One job title can be in many organizations. */
(function(){const W=BWS;
 W['/company_design'].tasks=[['Business Group','/group_bisnis'],['Business Unit','/unit_bisnis'],['Company','/perusahaan'],['Company Location','/detail_perusahaan']];
 W['/company_design'].d='Build in this order: Business Group, Business Unit, Company, then the locations of each company.';
 W['/location_master'].tasks=[['Location Group','/lokasi_group'],['Location Type','/tipe_lokasi'],['Location','/lokasi']];W['/location_master'].disp=W['/location_master'].disp.filter(x=>!/Building/i.test(x[0]));
 W['/location_master'].d='Build in this order: Location Group, Location Type, then Location. Codes cannot be changed after creation.';
 W['/organization_design'].tasks=[['Level','/org_level'],['Organization Group','ogdetail'],['Organization','/department'],['Job Titles per Organization','orgjt'],['Non-Activate / Re-Activate','orgact']];
 W['/organization_design'].disp=W['/organization_design'].disp.filter(x=>x[1]!=='orgemp');W['/organization_design'].d='Build in this order: Level, Organization Group, Organization; then choose the job titles of each organization.';
 W['/job_level_design'].tasks=[['Job Level Category','/jl_group'],['Job Level Group','/golongan'],['Job Level','/tingkat_jabatan'],['Non-Activate / Re-Activate','jlact']];W['/job_level_design'].disp=[['Job Level Structure','jlstruct']];
 W['/job_level_design'].d='Category (Non Staff, Staff …) → Job Level Group (e.g. A for A1–A3) → Job Level.';
 W['/job_title_design'].tasks=[['Job Title','jtlist37'],['Job Titles per Organization','orgjt'],['Indirect Command','/indirect_command'],['Non-Activate / Re-Activate','jtact']];
 W['/job_title_design'].disp=W['/job_title_design'].disp.filter(x=>x[1]!=='jtemp');
 if(CFG['/jl_group'])CFG['/jl_group'].ti='Job Level Category';if(CFG['/golongan'])CFG['/golongan'].ti='Job Level Group (Golongan)'})();
/* business hierarchy: unit belongs to a group, company to a unit */
(function(){const g=CFG['/group_bisnis'];if(g){g.F=g.F.filter(f=>f.k!=='kode_unit_bisnis');g.C=g.C.filter(c=>!/unit/i.test(c.k||''));g._D=null}
 const u=CFG['/unit_bisnis'];if(u&&!u.F.some(f=>f.k==='kode_grup_bisnis')){u.F=pform('Business Group*:ref=/group_bisnis>kode_grup_bisnis,nama_grup_bisnis').concat(u.F);u.C.splice(2,0,{l:'Business Group',k:'nama_grup_bisnis'});u._D=null}
 const c=CFG['/perusahaan'];if(c&&!c.F.some(f=>f.k==='kode_unit_bisnis')){const i=c.F.findIndex(f=>f.k==='kode_grup_bisnis');c.F.splice(i+1,0,...pform('Business Unit:ref=/unit_bisnis>kode_unit_bisnis,nama_unit_bisnis|Company Logo#logo'));c.F.forEach(f=>{if(f.k==='kode_unit_bisnis'||f.k==='logo')f.req=false});c._D=null}})();
function bizSeed37(){if(DB.__biz37)return 0;const G=DB['/group_bisnis']||[],U=DB['/unit_bisnis']||[];
 G.forEach(g=>{if(g.kode_unit_bisnis){const u=U.find(x=>x.kode===g.kode_unit_bisnis);if(u&&!u.kode_grup_bisnis){u.kode_grup_bisnis=g.kode;u.nama_grup_bisnis=g.nama}}});
 if(G.length===1)U.forEach(u=>{if(!u.kode_grup_bisnis){u.kode_grup_bisnis=G[0].kode;u.nama_grup_bisnis=G[0].nama}});
 (DB['/perusahaan']||[]).forEach(c=>{if(!c.kode_unit_bisnis){const us=U.filter(u=>u.kode_grup_bisnis===c.kode_grup_bisnis);if(us.length===1){c.kode_unit_bisnis=us[0].kode;c.nama_unit_bisnis=us[0].nama}}});
 /* job level group (golongan) → category, from the levels in it */
 (DB['/golongan']||[]).forEach(g=>{if(g.kode_jl_group)return;const m={};(DB['/tingkat_jabatan']||[]).filter(l=>golOf({kode_tingkat_jabatan:l.kode})===g.kode&&l.kode_jl_group).forEach(l=>{m[l.kode_jl_group]=(m[l.kode_jl_group]||0)+1});const k=Object.keys(m).sort((a,b)=>m[b]-m[a])[0];if(k){g.kode_jl_group=k;g.nama_jl_group=nmOf('/jl_group',k)}});
 (DB['/posisi']||[]).forEach(p=>{if(!p.level_start&&p.kode_tingkat_jabatan)p.level_start=p.kode_tingkat_jabatan});DB.__biz37=1;return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(bizSeed37())save()}catch(x){console.error(x)}return ok}})();
(function(){const g=CFG['/golongan'];if(g&&!g.F.some(f=>f.k==='kode_jl_group')){g.F=g.F.concat(pform('Job Level Category:ref=/jl_group>kode_jl_group,nama_jl_group'));g.F.forEach(f=>{if(f.k==='kode_jl_group')f.req=false});g.C.splice(2,0,{l:'Job Level Category',k:'nama_jl_group'});g._D=null}})();
/* company logo: picked image resized to 256 px, kept in the record */
const _inp37logo=inp;inp=function(f,v,err){if(f.k==='logo'&&S.drawer&&S.drawer.r==='/perusahaan'){
  return '<div class="lbl"><span>Company Logo</span><input type="hidden" id="f_logo" name="logo" value="'+esc(v||'')+'"><div class="row" style="gap:12px;align-items:center"><span class="co-logo">'+(v?'<img src="'+esc(v)+'" alt="Company logo">':ic('building',22))+'</span>'+
   '<label class="btn sm">'+ic('up',14)+' Choose image<input type="file" accept="image/*" style="display:none" onchange="logoPick37(this)"></label>'+(v?'<button type="button" class="lnk small" onclick="document.getElementById(\'f_logo\').value=\'\';this.parentNode.querySelector(\'.co-logo\').innerHTML=\'\'">Remove</button>':'')+'</div><span class="mut small">PNG or JPG; it is reduced to 256 px.</span></div>'}
 return _inp37logo.apply(this,arguments)};
function logoPick37(el){const f=el.files&&el.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,256/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const d=c.toDataURL('image/png');document.getElementById('f_logo').value=d;const b=el.closest('.lbl').querySelector('.co-logo');if(b)b.innerHTML='<img src="'+d+'" alt="Company logo">'};im.src=rd.result};rd.readAsDataURL(f)}
if(typeof window!=='undefined')window.logoPick37=logoPick37;
/* Company Structure: group → unit → company → locations (no detail panel) */
V.costruct=route=>{const P=pst(route),q=(P.q||'').toLowerCase(),G=refRows('/group_bisnis'),U=refRows('/unit_bisnis'),C=refRows('/perusahaan'),M=empCnt();
 const locs=co=>(DB['/detail_perusahaan']||[]).filter(x=>x.kode_perusahaan===co.kode),hit=co=>!q||(co.kode+' '+co.nama).toLowerCase().includes(q)||locs(co).some(l=>String(nmOf('/lokasi',l.kode_lokasi)||l.kode_lokasi).toLowerCase().includes(q));
 const coNode=co=>'<li><div class="cs-n co">'+(co.logo?'<img class="cs-logo" src="'+esc(co.logo)+'" alt="">':ic('building',15))+'<b>'+esc(co.nama)+'</b> <span class="mut small">'+esc(co.kode)+' · '+(M['c'+co.kode]||0)+' employees</span></div><ul>'+locs(co).map(l=>'<li><div class="cs-n">'+ic('pin',14)+esc(nmOf('/lokasi',l.kode_lokasi)||l.kode_lokasi)+' <span class="mut small">'+esc(l.kode_lokasi)+'</span></div></li>').join('')+(locs(co).length?'':'<li class="mut small">No location yet</li>')+'</ul></li>';
 const unitNode=(u,cs)=>'<li><div class="cs-n">'+ic('layers',15)+'<b>'+esc(u?u.nama:'No business unit')+'</b>'+(u?' <span class="mut small">'+esc(u.kode)+'</span>':'')+'</div><ul>'+cs.map(coNode).join('')+'</ul></li>';
 const tree=G.map(g=>{const us=U.filter(u=>u.kode_grup_bisnis===g.kode),cs=C.filter(c=>c.kode_grup_bisnis===g.kode&&hit(c));if(!cs.length&&q)return '';
  const inU=us.map(u=>unitNode(u,cs.filter(c=>c.kode_unit_bisnis===u.kode))).join(''),noU=cs.filter(c=>!us.some(u=>u.kode===c.kode_unit_bisnis));
  return '<li><div class="cs-n gr">'+ic('org',16)+'<b>'+esc(g.nama)+'</b> <span class="mut small">'+esc(g.kode)+' · '+cs.length+' compan'+(cs.length===1?'y':'ies')+'</span></div><ul>'+inU+(noU.length?unitNode(null,noU):'')+'</ul></li>'}).join('');
 return ph('Company Structure','Business group → business unit → company → company locations.')+'<section class="card" style="padding:14px 18px"><label class="sin" style="max-width:360px;margin-bottom:10px">'+ic('srch',16)+'<input id="pq" data-r="'+route+'" value="'+esc(P.q||'')+'" placeholder="Search company or location…" aria-label="Search"></label><ul class="cs-tree">'+(tree||'<li class="mut">No business group yet.</li>')+'</ul></section>'};
/* Job Level Structure display */
BWV.jlstruct=route=>{const C=refRows('/jl_group'),G=refRows('/golongan'),L_=refRows('/tingkat_jabatan'),M=empCnt();
 const grp=g=>'<li><div class="cs-n">'+ic('layers',15)+'<b>Group '+esc(g.kode)+'</b> <span class="mut small">'+esc(g.nama||'')+'</span></div><ul>'+L_.filter(l=>golOf({kode_tingkat_jabatan:l.kode})===g.kode).map(l=>'<li><div class="cs-n">'+esc(l.kode)+' · '+esc(l.nama||'')+' <span class="mut small">'+(M['l'+l.kode]||0)+' employees</span></div></li>').join('')+'</ul></li>';
 const tree=C.map(c=>'<li><div class="cs-n gr">'+ic('org',16)+'<b>'+esc(c.nama)+'</b> <span class="mut small">'+esc(c.kode)+'</span></div><ul>'+G.filter(g=>g.kode_jl_group===c.kode).map(grp).join('')+'</ul></li>').join('')+(G.some(g=>!g.kode_jl_group)?'<li><div class="cs-n gr"><b>No category</b></div><ul>'+G.filter(g=>!g.kode_jl_group).map(grp).join('')+'</ul></li>':'');
 return card('Job Level Structure','Category → Job Level Group → Job Level','<div style="padding:12px 18px"><ul class="cs-tree">'+tree+'</ul></div>')};
/* Job Title: list, then detail with Main Job, Job Description, Job Requirement, Authority */
(function(){const c=CFG['/posisi'];if(!c||c.F.some(f=>f.k==='kode_parent'))return;const at=c.F.findIndex(f=>f.k==='kode_tingkat_jabatan');
 c.F.splice(at,0,...pform('Parent Job Title#kode_parent:ref=/posisi|Job Level Start#level_start:ref=/tingkat_jabatan|Job Level End#level_end:ref=/tingkat_jabatan'));
 c.F.forEach(f=>{if(['kode_parent','level_start','level_end'].includes(f.k))f.req=false;const L={jd_purpose:'Main Job',jd_resp:'Job Description',jd_auth:'Authority',js_skill:'Job Requirement — skills'};if(L[f.k])f.l=L[f.k]});c._D=null})();
const lvlName37=k=>k?(k+' · '+(nmOf('/tingkat_jabatan',k)||'')):'—';
BWV.jtlist37=route=>{const P=pst(route);if(P.jt37&&refFind('/posisi',P.jt37))return jtDetail37(route,refFind('/posisi',P.jt37));const q=qf(route,'jt'),M=empCnt();
 const R=refRows('/posisi').filter(p=>!q||(p.kode+' '+p.nama+' '+(p.kode_parent||'')+' '+(nmOf('/posisi',p.kode_parent)||'')).toLowerCase().includes(q));
 return card('Job Title',R.length+' job title(s) · click a job title for its main job, description, requirement and authority',tbl(['Code','Job Title','Parent Code','Parent Job Title','Job Level Start','Job Level End',['Employees',1]],lim(R).map(p=>'<tr class="clk" data-act="jtopen37" data-r="'+route+'" data-id="'+esc(p.kode)+'"><td class="mut">'+esc(p.kode)+'</td><td><b style="font-weight:600">'+esc(p.nama)+'</b></td><td class="mut">'+esc(p.kode_parent||'—')+'</td><td>'+esc(nmOf('/posisi',p.kode_parent)||'—')+'</td><td>'+esc(lvlName37(p.level_start||p.kode_tingkat_jabatan))+'</td><td>'+esc(lvlName37(p.level_end))+'</td><td class="r num">'+(M['p'+p.kode]||0)+'</td></tr>'),'No job title yet.'),
  bq(route,'jt','Search job title or parent…')+B('New Job Title','jtnew37',{sm:1,p:1,i:'plus'}))};
function jtDetail37(route,p){const P=pst(route),tab=P.jtt||'main',orgs=[...new Set((DB['/trn_posisi']||[]).filter(x=>x.kode_posisi===p.kode).map(x=>x.kode_department))];
 const txt=v=>v?'<div style="white-space:pre-wrap">'+esc(v)+'</div>':'<p class="mut small" style="margin:0">Not filled yet.</p>';
 const req=[['Education',p.js_edu],['Major',p.js_major_name||nmOf('/jurusan_pendidikan',p.js_major)],['Experience (years)',p.js_exp],['Skills',p.js_skill],['Certification',p.js_cert],['Age',p.js_age],['Gender',p.js_gender]].filter(x=>x[1]!==undefined&&x[1]!==''&&x[1]!=null);
 const body=tab==='main'?txt(p.jd_purpose):tab==='desc'?txt(p.jd_resp):tab==='req'?(req.length?'<dl class="kv">'+req.map(x=>'<dt>'+x[0]+'</dt><dd>'+esc(String(x[1]))+'</dd>').join('')+'</dl>':txt('')):txt(p.jd_auth);
 return '<div class="row jb" style="margin-bottom:12px"><button class="btn" data-act="jtback37" data-r="'+route+'">'+ic('left',16)+'Back to list</button>'+B('Edit','bwsedit',{i:'edit',id:p.id,r:'/posisi'})+'</div>'+
  card(p.nama,p.kode+' · parent '+(nmOf('/posisi',p.kode_parent)||'—')+' · level '+lvlName37(p.level_start||p.kode_tingkat_jabatan)+(p.level_end?' to '+lvlName37(p.level_end):'')+' · in '+orgs.length+' organization(s)',
   '<div style="padding:12px 16px"><div class="seg" style="margin-bottom:12px">'+[['main','Main Job'],['desc','Job Description'],['req','Job Requirement'],['auth','Authority']].map(t=>'<button class="'+(tab===t[0]?'on':'')+'" data-act="jttab37" data-r="'+route+'" data-id="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>'+body+'</div>')}
ACT.jtopen37=(id,b)=>{const P=pst(b.dataset.r);P.jt37=id;P.jtt='main';render()};ACT.jtback37=(id,b)=>{pst(b.dataset.r).jt37=null;render()};ACT.jttab37=(id,b)=>{pst(b.dataset.r).jtt=id;render()};
ACT.jtnew37=()=>openDrawer('/posisi');
/* Job titles per organization (one job title can be in many organizations) */
BWV.orgjt=route=>{const P=pst(route),q=qf(route,'oj'),D=refRows('/department').filter(d=>d.aktif!=='Inactive'),T=DB['/trn_posisi']||[];const sel=P.oj&&refFind('/department',P.oj)?P.oj:(D[0]||{}).kode;P.oj=sel;
 const L_=D.filter(d=>!q||(d.kode+' '+d.nama).toLowerCase().includes(q)),cnt=d=>new Set(T.filter(x=>x.kode_department===d.kode).map(x=>x.kode_posisi)).size;
 const mine=[...new Set(T.filter(x=>x.kode_department===sel).map(x=>x.kode_posisi))],M=empCnt(),cand=refRows('/posisi').filter(p=>p.aktif!=='Inactive'&&!mine.includes(p.kode));
 const left='<div class="oj-l">'+bq(route,'oj','Search organization…')+'<div class="oj-list">'+lim(L_).map(d=>'<button class="oj-i'+(d.kode===sel?' on':'')+'" data-act="ojsel37" data-r="'+route+'" data-id="'+esc(d.kode)+'"><span>'+esc(d.nama)+'</span><span class="mut small">'+cnt(d)+'</span></button>').join('')+'</div></div>';
 const right='<div class="oj-r"><div class="tbar" style="padding:0 0 10px"><b>'+esc(nmOf('/department',sel)||'')+'</b><span class="mut small">'+mine.length+' job title(s)</span></div>'+
  '<div class="row" style="gap:8px;margin-bottom:10px">'+pickAdd37('ojadd','Job title to add',cand.map(p=>[p.kode,p.nama+' ('+p.kode+')']))+B('Add','ojadd37',{sm:1,p:1,i:'plus',r:route})+'</div>'+
  tbl(['Job Title','Code','Also in',['Employees',1],''],mine.map(k=>{const also=new Set(T.filter(x=>x.kode_posisi===k&&x.kode_department!==sel).map(x=>x.kode_department)).size;return '<tr><td><b style="font-weight:600">'+esc(nmOf('/posisi',k)||k)+'</b></td><td class="mut">'+esc(k)+'</td><td class="mut small">'+(also?also+' other organization(s)':'—')+'</td><td class="r num">'+(activeEmps().filter(e=>e.kode_posisi===k&&e.kode_department===sel).length)+'</td><td><button class="icb del" data-act="ojdel37" data-r="'+route+'" data-id="'+esc(k)+'" aria-label="Remove '+esc(k)+'">'+ic('trash',15)+'</button></td></tr>'}),'No job title in this organization yet.')+'</div>';
 return card('Job Titles per Organization','choose an organization, then add or remove its job titles','<div class="oj">'+left+right+'</div>')};
ACT.ojsel37=(id,b)=>{pst(b.dataset.r).oj=id;render()};
ACT.ojadd37=(id,b)=>{const P=pst(b.dataset.r),k=($('#f_ojadd')||{}).value;if(!k){toast('Choose a job title.','err');return}addRow('/trn_posisi',{kode_department:P.oj,kode_lokasi:'',kode_posisi:k,nama_posisi:nmOf('/posisi',k)});audit({action:'Create',route:'/trn_posisi',record:P.oj+' '+k});save();render();toast((nmOf('/posisi',k)||k)+' added.')};
ACT.ojdel37=(id,b)=>{const P=pst(b.dataset.r);DB['/trn_posisi']=(DB['/trn_posisi']||[]).filter(x=>!(x.kode_department===P.oj&&x.kode_posisi===id));audit({action:'Delete',route:'/trn_posisi',record:P.oj+' '+id});save();render();toast('Job title removed from the organization.')};
if(!IC.layers)IC.layers='<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>';if(!IC.pin)IC.pin='<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>';
