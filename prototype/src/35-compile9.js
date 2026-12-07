/* ===== 35 Compile 9 (comments 25-11-2026, Personal Data Center):
   - Identity Card: "Issued By" removed; Scan File is a real upload (PDF/JPG/PNG, max size from Personnel Policy)
   - Valid for Life = Yes locks Expiry Date ("Valid for life"); No makes it required
   - Same upload rule for Documents and Education
   - Other Status: list from a master, adds "Point of Hire" with value + period (feeds report 01 POH)
   - Other Attributes: categories from a master
   - Documents: documents from transactions (PCN, violation, termination, personal data change, recruitment) listed read-only ===== */
Object.assign(POLDEF.emp,{doc_max_mb:2,doc_types:'PDF,JPG,PNG'});
(function(){const pg=POLPAGES.find(x=>x.k==='emp');if(pg&&!pg.tabs.some(t=>t.l==='Documents'))pg.tabs.push({l:'Documents',f:'Maximum upload size (MB)#doc_max_mb:num|Allowed file types (comma separated)#doc_types',use:'Personal Data Center › Identity Card, Education, Documents'})})();
const docRule=()=>{const p=pol('emp');return {mb:Math.max(0.1,+p.doc_max_mb||2),types:String(p.doc_types||'PDF,JPG,PNG').split(',').map(x=>x.trim().toUpperCase()).filter(Boolean)}};
const UPF={};/* object URLs of files picked in this session, for View */
/* upload field: hidden value "name · size" + file picker */
const _inp35=inp;inp=function(f,v,err){if(!f||f.type!=='upload')return _inp35.apply(this,arguments);const id='f_'+f.k,R=docRule();v=v||'';
 return '<label class="lbl" for="'+id+'_pick"><span>'+esc(en(f.l))+(f.req?' <span class="req" aria-hidden="true">*</span>':'')+'</span><input type="hidden" id="'+id+'_v" value="'+esc(v)+'"><input type="file" id="'+id+'_pick" data-up="'+f.k+'" accept="'+R.types.map(t=>t==='JPG'?'.jpg,.jpeg':'.'+t.toLowerCase()).join(',')+'">'+
  '<span class="mut small" id="'+id+'_info">'+(v?ic('check',13)+' '+esc(v):R.types.join(', ')+' · max '+R.mb+' MB')+'</span>'+(err?'<span class="err" id="'+id+'_e">'+err+'</span>':'')+'</label>'};
const fmtSize=b=>b>=1048576?(Math.round(b/104857.6)/10)+' MB':Math.max(1,Math.round(b/1024))+' KB';
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset||!el.dataset.up)return;const k=el.dataset.up,f=el.files&&el.files[0],R=docRule(),h=document.getElementById('f_'+k+'_v'),info=document.getElementById('f_'+k+'_info');if(!f)return;
 const ext=(f.name.split('.').pop()||'').toUpperCase().replace('JPEG','JPG');
 if(!R.types.includes(ext)){el.value='';toast('File type '+ext+' is not allowed. Use '+R.types.join(', ')+'.','err');return}
 if(f.size>R.mb*1048576){el.value='';toast('File is '+fmtSize(f.size)+'. Maximum is '+R.mb+' MB.','err');return}
 const v=f.name+' · '+fmtSize(f.size);try{UPF[v]=URL.createObjectURL(f)}catch(x){}if(h)h.value=v;if(info)info.innerHTML=ic('check',13)+' '+esc(v)},true);
window.__upView=v=>{const u=UPF[v];if(u)window.open(u,'_blank');else toast('In this demo the file content is kept only during the session that uploaded it.')};
ACT.upview=id=>__upView(id);
/* masters */
MS('/other_status_type','Other Status Type','Status with a validity period recorded per employee','Add Status Type','Search status type...','Needs Value#needs_value','Needs a value (e.g. PoH city)#needs_value:sel=No,Yes',[['POH','Point of Hire','Yes'],['UNION','Union Member','No'],['COOP','Cooperative Member','No'],['EXPAT','Expatriate Assignment','No'],['STUDY','Study Leave','No'],['SECOND','Secondment','No']]);
MS('/other_attribute_type','Other Attribute Category','Categories of other employee attributes (uniform, shoes, vehicle, locker …)','Add Category','Search category...','UOM#uom','Default UOM#uom',[['UNIF','Uniform Size','pcs'],['SHOE','Shoe Size','pair'],['VEH','Vehicle','unit'],['HOBBY','Hobby',''],['LOCK','Locker','unit']]);
['/other_status_type','/other_attribute_type'].forEach(r=>LIVE.add(r));
(function(){const g=IDX['/id_card_type'];if(!g)return;const grp=g[g.length-2];[['Other Status Type','/other_status_type'],['Other Attribute Category','/other_attribute_type']].forEach(([l,r])=>{if(!grp||!grp.k||grp.k.some(x=>x.r===r))return;const n=I(l,r,'HM');grp.k.push(n);n.top=g[0];IDX[r]=g.slice(0,-1).concat([n]);IDX_R[r]=n;LEAVES.push(n)})})();
/* section specs */
const _secSpec35=secSpec;secSpec=function(sid,v){v=v||{};
 if(sid==='idcard')return 'Card Type*#tipe:sel='+optList(actNames('/id_card_type'),v.tipe)+'|Card Number*#no|Issued Date#terbit:date|Valid for Life#seumur:bool|Expiry Date#exp:date|Scan File#file:upload';
 if(sid==='education')return _secSpec35(sid,v)+'|Certificate File#file:upload';
 if(sid==='docs')return 'Document Name*#nama|Document No.#no|Revision#rev|Issued Date#tgl:date|Expiry Date#exp:date|File#file:upload';
 if(sid==='ostat')return 'Status*#st:sel='+optList(actNames('/other_status_type'),v.st)+'|Value (e.g. PoH city)#nilai|Start Date*#mulai:date|End Date#akhir:date|Description#ket';
 if(sid==='oattr')return 'Category*#kat:sel='+optList(actNames('/other_attribute_type'),v.kat)+'|Attribute*#attr|Qty#qty:num|UOM#uom|Remark#ket';
 return _secSpec35(sid,v)};
(function(){[['idcard','tipe,no,exp,file'],['docs','nama,no,tgl,exp,file'],['ostat','st,nilai,mulai,akhir,ket'],['oattr','kat,attr,qty,uom,ket']].forEach(([id,cols])=>{const s=secById(id);if(!s)return;s.f=secSpec(id,{});s.F=pform(s.f);s.cols=cols;s.G=cols.split(',').map(k=>s.F.find(f=>f.k===k))})})();
const _pdcadd35=ACT.pdcadd;ACT.pdcadd=(id,b)=>{_pdcadd35(id,b);if(['docs','ostat','oattr'].includes(id)&&S.modal){S.modal.fs=secSpec(id,{});render()}};
const _pdcedit35=ACT.pdcedit2;ACT.pdcedit2=(id,b)=>{_pdcedit35(id,b);const M=S.modal;if(M&&M.ctx&&['docs','ostat','oattr'].includes(M.ctx.sid)){M.fs=secSpec(M.ctx.sid,M.vals);render()}};
/* validation: Valid for Life, Other Status value and dates */
const _pdcrecv35=PMOK.pdcrec_v;PMOK.pdcrec_v=(o,M)=>{const E=_pdcrecv35?_pdcrecv35(o,M):{},c=M.ctx||{};
 if(c.sid==='idcard'&&o.seumur==='Yes'){o.exp='';delete E.exp}
 if(c.sid==='ostat'){const t=refRows('/other_status_type').find(x=>x.nama===o.st);if(t&&t.needs_value==='Yes'&&!o.nilai)E.nilai='Enter the value (e.g. the PoH city)';if(o.akhir&&o.mulai&&o.akhir<o.mulai)E.akhir='End date is before the start date'}
 return E};
/* Valid for Life: lock or require Expiry Date in the dialog */
function idcardSync(){const M=S.modal;if(!M||M.k!=='pmf'||!M.ctx||M.ctx.sid!=='idcard')return;const s=document.getElementById('f_seumur'),ex=document.getElementById('f_exp'),hv=document.getElementById('f_exp_v');if(!s||!ex)return;
 const lab=ex.closest('label'),life=s.value==='Yes';ex.disabled=life;if(life){ex.value='';if(hv)hv.value='';ex.placeholder='Valid for life'}else ex.placeholder='dd-mm-yyyy';
 if(lab){lab.style.opacity=life?'.6':'';const sp=lab.querySelector('span');if(sp){const r=sp.querySelector('.req');if(life&&r)r.remove();if(!life&&!r)sp.insertAdjacentHTML('beforeend',' <span class="req" aria-hidden="true">*</span>')}let n=lab.querySelector('.lifenote');if(!n){lab.insertAdjacentHTML('beforeend','<span class="mut small lifenote"></span>');n=lab.querySelector('.lifenote')}n.textContent=life?'Valid for life — no expiry date, no expiry reminder':'Required: the card expires (expiry reminder at 60, 30 and 7 days)'}}
document.addEventListener('change',e=>{if(e.target&&(e.target.id==='f_seumur'||e.target.id==='f_tipe'))setTimeout(idcardSync,0)});
const _render35=render;render=function(){_render35();try{idcardSync()}catch(x){}};
/* file column: View link */
const _pdcSection35=pdcSection;pdcSection=function(route,e,sid,edit){let h=_pdcSection35(route,e,sid,edit);
 if(['idcard','docs','education'].includes(sid))h=h.replace(/<td>([^<]+ · \d+(?:\.\d)? (?:KB|MB))<\/td>/g,(m,v)=>'<td><button class="lnk" type="button" data-act="upview" data-id="'+v+'">'+ic('clip',13)+' '+v+'</button></td>');
 if(sid==='docs')h+=docsFromTx(e);return h};
/* documents produced by transactions (read only) */
function docsFromTx(e){const R=[],add=(src,nm,no,d,ref)=>R.push({src,nm,no,d,ref});
 (DB['/employee_movement']||[]).filter(m=>m.nik===e.nik&&m.status==='Posted').forEach(m=>add('Personnel Change (PCN)','SK '+(m.tipe_pcn||'PCN'),m.nomor||m.no_pcn||'',m.tanggal_efektif,'/employee_movement'));
 (DB['/trn_pelanggaran']||[]).filter(m=>m.nik===e.nik&&m.status==='Posted').forEach(m=>add('Violation','Warning letter '+(nmOf('/tingkat_peringatan',m.kode_peringatan)||m.kode_peringatan||''),m.nomor_pelanggaran,m.tanggal_mulai,'/trn_pelanggaran'));
 (DB['/employee_termination']||[]).filter(m=>m.nik===e.nik&&m.status==='Posted').forEach(m=>add('Termination','Termination letter · '+(m.nama_terminasi||''),m.nomor||'',m.tanggal_efektif,'/employee_termination'));
 (DB['/personal_data_change']||[]).filter(m=>m.nik===e.nik&&m.doc).forEach(m=>add('Personal Data Change','Supporting document · '+(m.alasan||''),m.no,m.tgl,'/personal_data_change'));
 (DB['/new_employee']||[]).filter(m=>m.nik===e.nik||(m.nama&&m.nama===e.nama&&m.status==='Approved')).forEach(m=>add('New Employee','Employment contract (PKWT/PKWTT)',m.nik_manual||'',m.tanggal_bergabung,'/new_employee'));
 return '<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><b>Documents from transactions</b><span class="mut small">Added automatically by each module · read only here</span></div>'+(R.length?'<div class="tw"><table><thead><tr><th>Document</th><th>No.</th><th>Date</th><th>Source</th><th></th></tr></thead><tbody>'+R.sort((a,b)=>String(b.d).localeCompare(String(a.d))).map(r=>'<tr><td><b style="font-weight:600">'+esc(r.nm)+'</b></td><td class="num">'+esc(r.no||'—')+'</td><td>'+esc(dfmt(r.d))+'</td><td>'+chipFor(r.src)+'</td><td>'+B('Open','goto',{sm:1,id:r.ref})+'</td></tr>').join('')+'</tbody></table></div>':'<p class="empty">No document from transactions yet.</p>')+'</section>'}
/* data: Issued By dropped from view; PoH as Other Status (report 01 POH reads it) */
function ostatPohSeed(){EMP().forEach(e=>{if(!e.poh)return;const X=pmX(e.nik);X.ostat=X.ostat||[];if(!X.ostat.some(o=>o.st==='Point of Hire'))X.ostat.push({st:'Point of Hire',nilai:pohName(e),mulai:e.tanggal_bergabung,akhir:'',ket:''})})}
(function(){const t=SESTD&&SESTD.find(x=>x.id==='poh');if(t)t.rows=e=>{const P=(pmX(e.nik).ostat||[]).filter(o=>o.st==='Point of Hire');return P.length?P.map(o=>[e.nik,e.nama,o.nilai||pohName(e),o.ket||'',o.mulai||'',o.akhir||'']):e.poh?[[e.nik,e.nama,pohName(e),'Point of Hire',e.tanggal_bergabung,'']]:[]}})();
const _load35=load;load=function(){const r=_load35.apply(this,arguments);if(r&&!DB.__c9){['/other_status_type','/other_attribute_type'].forEach(k=>{if(!(DB[k]||[]).length){const c=CFG[k];DB[k]=c.seed.map((a,i)=>toRow(c,a,i))}});ostatPohSeed();DB.__c9=1;save()}return r};
const _seedAll35=seedAll;seedAll=function(){const r=_seedAll35.apply(this,arguments);['/other_status_type','/other_attribute_type'].forEach(k=>{if(!(DB[k]||[]).length){const c=CFG[k];DB[k]=c.seed.map((a,i)=>toRow(c,a,i))}});ostatPohSeed();DB.__c9=1;return r};
