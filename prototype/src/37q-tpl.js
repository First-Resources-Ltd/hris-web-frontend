/* ---------- Salary Template Designer as in Blue (1043100000 Payroll - Salary Template Designer) ----------
 * A template is a name and the salary items employees on it get, in four groups: Income Template, Income Fixed Template,
 * Deduction Template, Deduction Fixed Template (Fixed = calculated by the system or another module). Status Draft →
 * Approved (usable) → Inactive (cannot be used again). Items can be deactivated and activated again.
 * Display: Current Employee Salary Template (employees grouped by their template).
 * The employee's template is set by New Employee and by Individual Salary Changes (SK); the separate
 * "Employee Salary Template" menu is removed (its records stay as the store of each employee's current template). */
const TPL='/template_gaji',ETG='/employee_template_gaji';
const FIX37=SYS37.concat(['D01','D02']);
const tplOff37=t=>String((t&&t.tpl_off)||'').split(',').filter(Boolean);
const tplSt37=t=>t?(t.tpl_status||(t.aktif==='Inactive'?'Inactive':'Approved')):'';
const tplCat37=k=>{const m=refFind('/komponen_gaji',k)||{},d=m.iod==='Deduction',f=FIX37.includes(k);return (d?'Deduction':'Income')+(f?' Fixed':'')+' Template'};
const TCATS37=['Income Template','Income Fixed Template','Deduction Template','Deduction Fixed Template'];
const tplType37=k=>{const m=refFind('/komponen_gaji',k)||{},me=String(m.metode||'');if(BASIC.includes(k))return ['I','Individual','Individual Salary Changes (SK)'];
 if(FIX37.includes(k))return ['F','Fixed',m.sistem?'Calculated by '+m.sistem:k==='D01'||k==='D02'?'Loan Administration':/^T0/.test(k)?'THR process':'Calculated by the system'];
 if(k===prPol().tp||k===prPol().ik)return ['I','Individual','SK base × TP % (TKA: Salary by Schedule)'];
 if(/^individual$/i.test(me))return ['I','Individual','Individual Salary Changes (SK)'];if(/criteria/i.test(me))return ['C','By Criteria','Salary by Criteria'];
 if(/schedule/i.test(me))return ['S','Schedule','Salary by Schedule'];if(/bonus/i.test(me))return ['B','Bonus','THR & Bonus'];return ['E','Editable','Other Income & Deduction (upload)']};
const tplEmps37=code=>activeEmps().filter(e=>{const t=tplOfEmp(e);return t&&t.kode===code});
const tplTouch37=t=>{t.updated_at=nowS();t.updated_by=meName();if(CFG[TPL].calc)CFG[TPL].calc(t)};
(function(){const c=CFG[TPL];if(!c)return;c.t='tpl37';c.ti='Salary Template Designer'})();
/* only approved templates can be chosen; company is no longer part of a template */
tplsForCompany=function(){return (DB[TPL]||[]).filter(t=>tplSt37(t)==='Approved')};
tplForCompany=function(){const T=tplsForCompany();return T.length===1?T[0]:null};
tplOfEmp=function(e){const m=(DB[ETG]||[]).find(x=>x.nik===e.nik);return (m&&refFind(TPL,m.template_code))||null};

V.tpl37=route=>{const P=pst(route);if(P.tpk&&refFind(TPL,P.tpk))return tplDetail37(route,refFind(TPL,P.tpk));P.tpk=null;const tab=P.tptab||'tpl';
 const head=ph('Salary Template Designer','A salary template is the list of salary items the employees on it get. If everyone gets the same items, one template is enough. The employee\'s template is set in New Employee and Individual Salary Changes (SK).',B('New','tplnew',{p:1,i:'plus'}))+
  '<div class="seg" style="margin-bottom:12px">'+[['tpl','Salary Template'],['list','Salary Template List'],['emp','Current Employee Salary Template']].map(t=>'<button class="'+(tab===t[0]?'on':'')+'" data-act="tptab" data-id="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>';
 const T=(DB[TPL]||[]).slice().sort((a,b)=>String(a.nama).localeCompare(String(b.nama)));
 if(tab==='emp'){const E=activeEmps(),G=new Map();E.forEach(e=>{const t=tplOfEmp(e),k=t?t.kode:'';if(!G.has(k))G.set(k,[]);G.get(k).push(e)});const O=pst(route).tpo||(pst(route).tpo={});
  return head+'<section class="card" style="overflow:hidden"><div class="tbar"><b>Active employees by salary template</b><span class="mut small">'+E.length+' employee(s) · display only; change an employee\'s template through Individual Salary Changes (SK)</span></div>'+
   [...G.entries()].sort((a,b)=>(a[0]?0:1)-(b[0]?0:1)||String(a[0]).localeCompare(b[0])).map(([k,L_])=>{const t=k&&refFind(TPL,k),op=!!O[k||'-'];
    return '<div style="border-top:1px solid var(--line)"><button class="row jb" style="width:100%;padding:12px 16px;background:none;border:0;cursor:pointer;text-align:left" data-act="tpotog" data-id="'+esc(k||'-')+'" aria-expanded="'+op+'"><span>'+ic(op?'down':'right',14)+' <b>Salary Template: '+esc(t?t.nama:'— none —')+'</b> <span class="chip">'+L_.length+'</span></span></button>'+
     (op?'<div class="tw"><table><thead><tr><th>Employee</th><th>Since</th><th>Job Level</th><th>Job Title</th><th>Organization</th><th>Company</th></tr></thead><tbody>'+L_.sort((a,b)=>String(a.nama).localeCompare(b.nama)).map(e=>{const m=(DB[ETG]||[]).find(x=>x.nik===e.nik)||{};return '<tr class="clk" data-act="openemp" data-id="'+esc(e.nik)+'"><td><b style="font-weight:600">'+esc(e.nik+' - '+e.nama)+'</b></td><td>'+dfmt(m.effective_date||e.tanggal_bergabung)+'</td><td>'+esc((e.kode_tingkat_jabatan||'')+' '+(e.tingkat_jabatan||''))+'</td><td>'+esc(e.posisi||'')+'</td><td>'+esc(e.department||'')+'</td><td>'+esc(e.kode_perusahaan||'')+'</td></tr>'}).join('')+'</tbody></table></div>':'')+'</div>'}).join('')+'</section>'}
 if(tab==='list')return head+'<section class="card" style="overflow:hidden"><div class="tbar"><b>All templates and their salary items</b><span class="mut small">display only</span></div><div class="tw"><table><thead><tr><th>Item Code</th><th>Item Name</th><th>Type</th><th>Amount comes from</th><th>Active</th></tr></thead><tbody>'+
  T.map(t=>{const I=tplItems(t).concat(tplOff37(t));return '<tr class="kg-g"><td colspan="5"><b>Salary Template: '+esc(t.nama)+'</b> '+chipFor(tplSt37(t))+' <span class="chip">'+I.length+' item(s)</span></td></tr>'+
   TCATS37.map(cat=>{const L_=I.filter(k=>tplCat37(k)===cat);return L_.length?'<tr><td colspan="5" class="mut small" style="padding-left:28px"><b>Item Type: '+cat+'</b></td></tr>'+L_.map(k=>{const y=tplType37(k);return '<tr><td style="padding-left:40px">'+esc(k)+'</td><td>'+esc(nmOf('/komponen_gaji',k)||k)+'</td><td>'+esc(y[0]+' - '+y[1])+'</td><td class="small">'+esc(y[2])+'</td><td>'+(tplOff37(t).includes(k)?'<span class="chip">Inactive</span>':'<span class="chip c-ok"><i></i>Active</span>')+'</td></tr>'}).join(''):''}).join('')}).join('')+'</tbody></table></div></section>';
 return head+'<section class="card" style="overflow:hidden"><div class="tbar"><b>Salary Template</b><span class="mut small">'+T.length+' template(s) · click a row for its salary items</span></div><div class="tw"><table><thead><tr><th>Salary Template</th><th>Payment</th><th>Status</th><th class="r">Salary Items</th><th class="r">Employees</th><th>Last Update</th><th>Updated by</th><th style="width:1%"></th></tr></thead><tbody>'+
  (T.map(t=>'<tr class="clk" data-act="tplopen" data-id="'+esc(t.kode)+'"><td><b style="font-weight:600">'+esc(t.nama)+'</b>'+(t.nama!==t.kode?' <span class="mut small">'+esc(t.kode)+'</span>':'')+'</td><td>Monthly</td><td>'+chipFor(tplSt37(t))+'</td><td class="r num">'+tplItems(t).length+(tplItems(t).length?'':' <span class="chip c-warn"><i></i>empty</span>')+'</td><td class="r num">'+tplEmps37(t.kode).length+'</td><td>'+esc(dfmt(String(t.updated_at||t.created_at||'').slice(0,10)))+'</td><td class="mut small">'+esc(t.updated_by||t.created_by||'')+'</td><td>'+ic('right',16)+'</td></tr>').join('')||'<tr><td colspan="8" class="empty">No salary template yet. Click New.</td></tr>')+'</tbody></table></div></section>'};
ACT.tptab=id=>{pst(TPL).tptab=id;render()};
ACT.tpotog=id=>{const O=pst(TPL).tpo||(pst(TPL).tpo={});O[id]=!O[id];render()};
ACT.tplopen=id=>{const P=pst(TPL);P.tpk=id;P.tpcat=P.tpcat||'Income Template';render();window.scrollTo(0,0)};
ACT.tplback=()=>{pst(TPL).tpk=null;render()};

function tplDetail37(route,t){const P=pst(route),cat=P.tpcat||'Income Template',st=tplSt37(t),on=tplItems(t),off=tplOff37(t),all=on.concat(off),nE=tplEmps37(t.kode).length,lock=st==='Inactive';
 const L_=all.filter(k=>tplCat37(k)===cat).sort();
 const cand=refRows('/komponen_gaji').filter(k=>k.aktif!=='Inactive'&&!all.includes(k.kode)&&tplCat37(k.kode)===cat);
 const btn=st==='Draft'?B('Approve Template','tplst',{p:1,i:'check',id:'Approved'}):st==='Approved'?B('Unapprove Template','tplst',{i:'undo',id:'Draft'})+B('Inactive Template','tplst',{d:1,i:'ban',id:'Inactive'}):'';
 return '<div class="row jb" style="margin-bottom:14px;gap:10px;flex-wrap:wrap"><button class="btn" data-act="tplback">'+ic('left',16)+'Back to list</button><div class="row" style="gap:8px">'+(lock?'':B('Rename','tplren',{i:'edit'}))+btn+'</div></div>'+
  '<section class="card" style="padding:16px 20px;margin-bottom:16px"><div class="row" style="gap:28px;flex-wrap:wrap"><div><div class="mut small">Salary Template</div><b style="font-size:16px">'+esc(t.nama)+'</b></div><div><div class="mut small">Payment</div><b>Monthly</b></div><div><div class="mut small">Status</div>'+chipFor(st)+'</div><div><div class="mut small">Salary Items</div><b>'+on.length+' active'+(off.length?' · '+off.length+' inactive':'')+'</b></div><div><div class="mut small">Employees</div><b>'+nE+'</b></div></div>'+
  (st==='Draft'?'<p class="mut small" style="margin:10px 0 0">Draft: approve the template to use it in New Employee and Individual Salary Changes.</p>':lock?'<p class="mut small" style="margin:10px 0 0">Inactive: the template cannot be used or activated again.</p>':'')+'</section>'+
  '<div class="seg" style="margin-bottom:12px">'+TCATS37.map(c=>'<button class="'+(cat===c?'on':'')+'" data-act="tpcat" data-id="'+c+'">'+c+' ('+all.filter(k=>tplCat37(k)===c).length+')</button>').join('')+'</div>'+
  '<section class="card" style="overflow:hidden"><div class="tw"><table class="nogrid kg-t"><thead><tr><th style="width:1%"></th><th>Item Code</th><th>Item Name</th><th>Type</th><th>Amount comes from</th><th>THP</th><th>Active</th><th style="width:1%"></th></tr></thead><tbody>'+
  (lock?'':'<tr class="kg-new"><td>'+ic('plus',14)+'</td><td colspan="4">'+pickAdd37('tpladd','Salary item to add',cand.map(k=>[k.kode,k.kode+' - '+k.nama]))+'</td><td colspan="3">'+B('Add Item','tpladd',{sm:1,p:1,i:'plus',dis:!cand.length})+'</td></tr>')+
  (L_.map(k=>{const y=tplType37(k),a=on.includes(k);return '<tr'+(a?'':' class="mut"')+'><td></td><td><b style="font-weight:600">'+esc(k)+'</b></td><td>'+esc(nmOf('/komponen_gaji',k)||k)+'</td><td>'+esc(y[0]+' - '+y[1])+'</td><td class="small">'+esc(y[2])+'</td><td>'+ic('check',15)+'</td><td>'+(a?'<span class="chip c-ok"><i></i>Active</span>':'<span class="chip">Inactive</span>')+'</td>'+
   '<td style="white-space:nowrap">'+(lock?'':(a?'<button class="icb" data-act="tplitem" data-id="off|'+esc(k)+'" title="Deactivate item (can be activated again)" aria-label="Deactivate '+esc(k)+'">'+ic('ban',16)+'</button>':'<button class="icb" data-act="tplitem" data-id="on|'+esc(k)+'" title="Activate item" aria-label="Activate '+esc(k)+'">'+ic('check',16)+'</button>')+
   '<button class="icb del" data-act="tplitem" data-id="del|'+esc(k)+'" title="Remove item from the template" aria-label="Remove '+esc(k)+'">'+ic('trash',16)+'</button>')+'</td></tr>'}).join('')||'<tr><td colspan="8" class="empty">No '+esc(cat.toLowerCase())+' item yet.'+(lock?'':' Choose one in the first row and click Add Item.')+'</td></tr>')+'</tbody></table></div></section>'+
  '<p class="mut small" style="margin-top:10px">Item type and where the amount comes from follow the Salary Item master. Fixed items are calculated by the system or another module (tax, BPJS, THR, loans).</p>'}
ACT.tpcat=id=>{pst(TPL).tpcat=id;render()};
const tplCur37=()=>refFind(TPL,pst(TPL).tpk);
ACT.tpladd=()=>{const t=tplCur37(),k=($('#f_tpladd')||{}).value;if(!t)return;if(!k){toast('Choose a salary item.','err');return}const on=tplItems(t);if(!on.includes(k))on.push(k);t.tpl_items=on.join(',');t.tpl_off=tplOff37(t).filter(x=>x!==k).join(',');tplTouch37(t);audit({action:'Edit',route:TPL,record:t.nama,detail:'Add item '+k});save();render();toast(k+' added to '+t.nama+'.')};
ACT.tplitem=id=>{const t=tplCur37();if(!t)return;const [op,k]=id.split('|');
 if(op==='del'){S.modal={k:'confirm',t:'Remove '+esc(k)+' from '+esc(t.nama)+'?',b:esc(nmOf('/komponen_gaji',k)||k)+' is no longer part of this template. To stop it for a while instead, deactivate it.',ok:'Remove',act:'tplitemdel',id:k,d:1,i:'trash'};render();return}
 const on=tplItems(t).filter(x=>x!==k),off=tplOff37(t).filter(x=>x!==k);(op==='on'?on:off).push(k);t.tpl_items=on.join(',');t.tpl_off=off.join(',');tplTouch37(t);audit({action:'Edit',route:TPL,record:t.nama,detail:(op==='on'?'Activate ':'Deactivate ')+k});save();render()};
ACT.tplitemdel=k=>{const t=tplCur37();S.modal=null;if(t){t.tpl_items=tplItems(t).filter(x=>x!==k).join(',');t.tpl_off=tplOff37(t).filter(x=>x!==k).join(',');tplTouch37(t);audit({action:'Edit',route:TPL,record:t.nama,detail:'Remove item '+k})}save();render()};
ACT.tplst=st=>{const t=tplCur37();if(!t)return;const n=tplEmps37(t.kode).length;
 if(st==='Approved'&&!tplItems(t).length){toast('Add at least one salary item before approving.','err');return}
 if(st!=='Approved'&&n){S.modal={k:'confirm',t:(st==='Inactive'?'Inactive':'Unapprove')+' '+esc(t.nama)+'?',b:n+' active employee(s) use this template. They keep it, but it can no longer be chosen for new employees or salary changes'+(st==='Inactive'?' and it cannot be activated again':' until it is approved again')+'.',ok:st==='Inactive'?'Inactive':'Unapprove',act:'tplstok',id:st,d:st==='Inactive',i:st==='Inactive'?'ban':'undo'};render();return}
 ACT.tplstok(st)};
ACT.tplstok=st=>{const t=tplCur37();S.modal=null;if(!t)return render();t.tpl_status=st;t.aktif=st==='Inactive'?'Inactive':'Active';tplTouch37(t);audit({action:st==='Approved'?'Approve':'Edit',route:TPL,record:t.nama,detail:'Status '+st});save();render();toast(t.nama+': '+st+'.')};
const tplModal37=(t)=>{S.modal={k:'info',t:t?'Rename Salary Template':'New Salary Template',w:520,b:'<div class="fg" style="grid-template-columns:1fr;gap:12px">'+
  (t?'':'<label class="lbl" for="tplc">Code<span class="req"> *</span><input id="tplc" maxlength="20" placeholder="e.g. STAFF"></label>')+'<label class="lbl" for="tpln">Salary Template Name<span class="req"> *</span><input id="tpln" value="'+esc(t?t.nama:'')+'"></label>'+
  (t?'':'<label class="lbl" for="tplf">Copy salary items from<select id="tplf"><option value="">— start empty (Basic Salary only) —</option>'+(DB[TPL]||[]).map(x=>'<option value="'+esc(x.kode)+'">'+esc(x.nama)+'</option>').join('')+'</select></label>')+'</div>'+
  '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:16px">'+B('Cancel','mclose')+B(t?'Save':'Create','tplsave',{p:1,i:'check',id:t?t.kode:''})+'</div>'};render()};
ACT.tplnew=()=>tplModal37(null);ACT.tplren=()=>tplModal37(tplCur37());
ACT.tplsave=id=>{const n=(($('#tpln')||{}).value||'').trim();if(!n){toast('Fill the template name.','err');return}
 if(id){const t=refFind(TPL,id);t.nama=n;tplTouch37(t);S.modal=null;save();render();return}
 const c=(($('#tplc')||{}).value||'').trim().toUpperCase();if(!c){toast('Fill the code.','err');return}if(refFind(TPL,c)){toast('Code '+c+' already exists.','err');return}
 const f=refFind(TPL,($('#tplf')||{}).value);const t=addRow(TPL,{kode:c,nama:n,kode_perusahaan:'',tpl_items:f?f.tpl_items:'I01',tpl_off:f?f.tpl_off||'':'',tpl_status:'Draft',aktif:'Active',created_at:nowS(),created_by:meName()});tplTouch37(t);
 audit({action:'Create',route:TPL,record:n});S.modal=null;pst(TPL).tpk=c;save();render();toast('Template '+n+' created as Draft.')};

/* Individual Salary Changes (SK): optional new salary template; posting moves the employee to it */
(function(){const c=CFG[SKR],T=TRX[SKR];if(!c||c.F.some(f=>f.k==='salary_tpl'))return;const i=c.F.findIndex(f=>f.k==='sk_items');c.F.splice(i<0?c.F.length:i,0,...pform('Salary Template (blank = unchanged)#salary_tpl'));c._D=null;
 const op=c.onPost;c.onPost=r=>{const out=op?op(r):undefined;if(r.salary_tpl){const t=refFind(TPL,r.salary_tpl),e=empBy(r.nik);if(t&&e){const A=DB[ETG]=DB[ETG]||[],m=A.find(x=>x.nik===e.nik),v={template_code:t.kode,salary_template:t.nama,effective_date:r.tanggal_efektif};if(m)Object.assign(m,v,{updated_at:nowS(),updated_by:meName()});else addRow(ETG,Object.assign({nik:e.nik,nama:e.nama,tanggal_bergabung:e.tanggal_bergabung},v))}}return out};
 const pre=T.pre;T.pre=r=>{if(pre)pre(r);const e=empBy(r.nik),t=e&&tplOfEmp(e);r.salary_tpl_lama=t?t.kode:''};
 const ch=T.changes;T.changes=r=>{const L_=ch(r);if(r.salary_tpl){const e=empBy(r.nik),b=r.status==='Posted'?r.salary_tpl_lama:((e&&tplOfEmp(e))||{}).kode;L_.unshift(['Salary Template',nmOf(TPL,b)||b||'—',nmOf(TPL,r.salary_tpl)||r.salary_tpl,true])}return L_};
 const su=T.sum;T.sum=r=>{const s=su(r);return r.salary_tpl?'Template → '+(nmOf(TPL,r.salary_tpl)||r.salary_tpl)+(s?' · '+s:''):s}})();
const _inp37tpl=inp;inp=function(f,v,err){if(f.k==='salary_tpl'&&S.drawer&&S.drawer.r===SKR){const r=S.drawer.id?rowOf(SKR,S.drawer.id):null,nik=(S.drawer.vals||{}).nik||(r&&r.nik),e=nik&&empBy(nik),cur=e&&tplOfEmp(e);
  return '<label class="lbl" for="f_salary_tpl"><span>Salary Template <span class="mut small" style="font-weight:500">— now: '+esc(cur?cur.nama:'none')+'</span></span><select id="f_salary_tpl" name="salary_tpl"><option value="">No change</option>'+tplsForCompany().filter(t=>!cur||t.kode!==cur.kode).map(t=>'<option value="'+esc(t.kode)+'"'+(v===t.kode?' selected':'')+'>'+esc(t.nama)+'</option>').join('')+'</select>'+(err?'<span class="err">'+esc(err)+'</span>':'')+'</label>'}
 return _inp37tpl.apply(this,arguments)};
const _validate37tpl=validate;validate=function(route,vals,id){const E=_validate37tpl.apply(this,arguments)||{};if(route===SKR&&vals){if(vals.salary_tpl&&E.upah_baru&&/at least one/.test(E.upah_baru))delete E.upah_baru}return E};
/* PDC Salary: the template the employee uses */
const _pdcSalary37tpl=pdcSalary37;pdcSalary37=function(route,e){const h=_pdcSalary37tpl.apply(this,arguments),t=e&&tplOfEmp(e),m=e&&(DB[ETG]||[]).find(x=>x.nik===e.nik);
 return '<section class="card" style="padding:14px 18px;margin-bottom:12px"><div class="row" style="gap:28px;flex-wrap:wrap"><div><div class="mut small">Salary Template</div><b style="font-size:15px">'+esc(t?t.nama:'— none —')+'</b></div><div><div class="mut small">Since</div><b>'+(m?dfmt(m.effective_date||e.tanggal_bergabung):'—')+'</b></div><div><div class="mut small">Salary items in the template</div><b>'+(t?tplItems(t).length:0)+'</b></div><div class="mut small" style="margin-left:auto;align-self:center">Changed through Individual Salary Changes (SK)</div></div></section>'+h};
/* Salary History records: template in force at the record */
const _secRows37tpl=secRows;secRows=function(s,nik){const R=_secRows37tpl.apply(this,arguments);if(s.id!=='salary')return R;const e=empBy(nik),cur=e&&tplOfEmp(e);
 R.forEach(x=>{if(!x.tpl||x.tpl==='—'){const sk=(DB[SKR]||[]).find(z=>z.no_surat===x.no&&z.nik===nik);x.tpl=sk&&sk.salary_tpl?(nmOf(TPL,sk.salary_tpl)||sk.salary_tpl):(cur?cur.nama:'—')}});return R};
/* existing templates: status from the old Active / Inactive */
(function(){const f=()=>{(DB[TPL]||[]).forEach(t=>{if(!t.tpl_status)t.tpl_status=t.aktif==='Inactive'?'Inactive':'Approved'})};const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)f();return ok};const S0=seedAll;seedAll=function(){const r=S0.apply(this,arguments);f();return r}})();

/* ---------- Payroll Management › Setup in three groups; Employee Salary Template menu removed ---------- */
(function(){const pay=IDX['g:pay'],P_=pay&&pay[pay.length-1];if(!P_||!P_.k)return;const i=P_.k.findIndex(g=>g.g==='pay-set');if(i<0)return;const old=P_.k[i],by=new Map();
 const take=r=>{const n=IDX_R[r];if(!n)return null;IDX[r]&&IDX[r].slice(0,-1).forEach(g=>{if(g.k)g.k=g.k.filter(x=>x!==n)});return n};
 const grp=(g,l,R)=>({g,l,k:R.map(take).filter(Boolean)});
 const A=grp('pay-set1','Setup · Policy & Structure',['/policy_payroll','/group_komponen_gaji','/komponen_gaji','/template_gaji']);
 const B_=grp('pay-set2','Setup · Allowance Amounts & Rates',['/kriteria_gaji','/tp_rate_annual','/tp_ik_rate','/bpc_rate','/thr_setup','/umr']);
 const C_=grp('pay-set3','Setup · Employee Payroll Data',['/employee_bank_account','/cnb_exception']);
 take(ETG);const rest=old.k.filter(n=>!n.k);if(rest.length)C_.k=C_.k.concat(rest);
 const NG=[A,B_,C_].filter(g=>g.k.length);P_.k.splice(i,1,...NG);delete IDX['g:pay-set'];
 (function walk(list,path){list.forEach(n=>{if(n.sec)return;if(!n.k){n.top=path[0]||n;IDX[n.r]=path.concat([n]);IDX_R[n.r]=n;return}IDX['g:'+n.g]=path.concat([n]);walk(n.k,path.concat([n]))})})(NG,pay);
 if(IDX_R[ETG])IDX_R[ETG].hid=1})();
/* one-time: an empty template used by employees gets the items they were paid in the latest payroll, plus the system items */
function tplFill37(){if(DB.__tplfill37)return 0;let n=0;(DB[TPL]||[]).forEach(t=>{if(tplItems(t).length||tplOff37(t).length)return;const E=new Set((DB[ETG]||[]).filter(x=>x.template_code===t.kode).map(x=>x.nik));if(!E.size)return;
  const run=(DB.payruns||[]).filter(r=>r.rows&&r.rows.length).sort((a,b)=>b.period.localeCompare(a.period))[0],K=new Set(['I01']);
  if(run)run.rows.filter(x=>E.has(x.nik)).forEach(x=>((x.calc||{}).comp||[]).forEach(c=>{if(c[2]&&refFind('/komponen_gaji',c[2]))K.add(c[2])}));
  [...indCodes37()].forEach(k=>K.add(k));FIX37.forEach(k=>{if(refFind('/komponen_gaji',k))K.add(k)});
  t.tpl_items=[...K].sort().join(',');tplTouch37(t);t.updated_by='System';n++});DB.__tplfill37=1;return n+1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(tplFill37())save()}catch(x){console.error(x)}return ok}})();

/* ---------- policy pages: after Save Policy / Restore default go back to the first page (Summary) ---------- */
['polsave','poldef'].forEach(a=>{const f=ACT[a];if(!f)return;ACT[a]=function(id,b){const r=(b&&b.dataset.r)||S.v,out=f.apply(this,arguments),P=pst(r);if(!P.err||!Object.keys(P.err).length){P.ptab=0;P.vals=null;render();window.scrollTo(0,0)}return out}});
