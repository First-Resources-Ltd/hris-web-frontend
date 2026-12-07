/* ---------- Letter Templates (the user, 05-12-2026) ----------
   HR uploads a Word format (.docx) and names it. A process that needs a letter (PCN, Contract Extension, Probation, Termination,
   Warning Letter, Salary Change) picks one of the Active formats of its kind; the server fills it with the data of HRIS, as a mail
   merge. The format is only the format. The merge fields are written in the format as {{full_name}}; the list is on this page.
   A format may be deleted; the letters printed from it stay recorded (the user, 05-12-2026). New Hire formats can be kept already; they print later. */
const XLTP='/letter_template';
L(XLTP,{t:'xltp',ti:'Letter Templates',c:'',f:''});LIVE.add(XLTP);navAdd30(IDX['g:emp-s-1']?'emp-s-1':'emp-s',I('Letter Templates',XLTP));
const XLTP_TRX=['/employee_movement','/employee_termination','/trn_pelanggaran','/trn_personal_salary'];
const ltrSave=(name,b64,mime)=>{const b=atob(b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u],{type:mime||'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
const LTR_DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';

SRVX[XLTP]=r=>{const P=xp(r);P.f=P.f||'Active';
 if(!xLoad(r,async p=>{const [rows,cat]=await Promise.all([sapi('GET','letter-templates'),sapi('GET','letter-templates/fields')]);p.rows=rows;p.cat=cat;if(!p.fp)p.fp=(cat[0]||{}).process}))return xWait(r,'Letter Templates');
 const R=P.rows.filter(x=>(P.f==='All'||x.status===P.f)&&(!P.q||(x.name+' '+x.process+' '+x.file_name).toLowerCase().includes(P.q.toLowerCase())));
 const add=xBtn(r,'Add'),edit=xBtn(r,'Edit'),del=xBtn(r,'Delete'),post=xBtn(r,'Post'),unpost=xBtn(r,'Unpost');
 const acts=x=>'<div class="row" style="gap:6px;flex-wrap:nowrap">'+B('Format','ltrdl',{sm:1,i:'dl',id:x.id})+(x.status==='Draft'?(edit?B('Edit','ltredit',{sm:1,i:'edit',id:x.id}):'')+(post?B('Post','ltrpost',{sm:1,p:1,i:'send',id:x.id}):''):'')+
  (x.status==='Active'?(unpost&&!x.printed?B('Unpost','ltrunpost',{sm:1,i:'undo',id:x.id}):'')+(del?B('Inactive','ltrst',{sm:1,id:x.id+'|Inactive'}):''):x.status==='Inactive'?(edit?B('Active','ltrst',{sm:1,id:x.id+'|Active'}):''):'')+
  (del?B('Delete','ltrdel',{sm:1,d:1,i:'trash',id:x.id}):'')+'</div>';
 const c=P.cat.find(x=>x.process===P.fp)||P.cat[0]||{common:{},special:{}};
 const fl=(o,t)=>Object.keys(o).length?'<div class="mut small" style="margin:10px 0 4px;font-weight:600">'+t+'</div>'+xTable([['Write in the format'],['Filled with']],Object.keys(o).map(k=>'<tr><td><code style="user-select:all">{{'+esc(k)+'}}</code></td><td>'+esc(o[k])+'</td></tr>')):'';
 return ph('Letter Templates','Word formats (.docx) of the letters. Write the merge fields below in the format, e.g. “Dear {{full_name}}”; HRIS fills them with its data when a letter is printed from the transaction (Print Letter on a PCN, Termination, Violation or Individual Salary Change). A saved format is a Draft: download it with “Format” to check it, change it with “Edit”, then “Post” it. Only Active (posted) formats are offered. “Unpost” brings a format back to Draft while it never printed a letter. Delete removes a format; the letters printed from it stay recorded.',add?B('Add Format','ltradd',{p:1,i:'plus'}):'')+
  '<div class="card tbar" style="gap:10px;flex-wrap:wrap;margin-bottom:12px"><label class="small">Status <select data-chg="ltrf" data-k="f">'+['Active','Inactive','Draft','All'].map(s=>'<option value="'+s+'"'+(s===P.f?' selected':'')+'>'+s+' ('+(s==='All'?P.rows.length:P.rows.filter(x=>x.status===s).length)+')</option>').join('')+'</select></label>'+
  '<input data-chg="ltrf" data-k="q" value="'+esc(P.q||'')+'" placeholder="Search..." style="width:200px"><span style="flex:1"></span>'+B('Reload','xagain',{sm:1,id:r})+'</div>'+
  '<section class="card" style="overflow:hidden">'+xTable([['Name'],['Process'],['File'],['Status'],['Letters printed',1],['Updated'],['']],
   R.map(x=>'<tr><td><b style="font-weight:600">'+esc(x.name)+'</b>'+(x.note?'<br><span class="mut small">'+esc(x.note)+'</span>':'')+'</td><td>'+esc(x.process)+(x.kind?'<br><span class="mut small">'+esc(x.kind)+'</span>':'')+'</td><td class="small">'+esc(x.file_name)+'<br><span class="mut">'+Math.max(1,Math.round(x.size/1024))+' KB</span></td><td>'+chipFor(x.status)+'</td><td class="r">'+x.printed+'</td><td class="small mut">'+esc(dfmt(String(x.updated_at||x.created_at||'').slice(0,10)))+'</td><td>'+acts(x)+'</td></tr>'),
   P.f==='Active'?'No Active format yet. Click “Add Format” to upload one, then Post it.':'No '+(P.f==='All'?'':P.f+' ')+'format.')+'</section>'+
  '<section class="card" style="padding:16px 18px;margin-top:16px"><div class="row jb" style="flex-wrap:wrap;gap:10px"><b>Merge fields</b><label class="small">Process <select data-chg="ltrf" data-k="fp">'+P.cat.map(x=>'<option'+(x.process===c.process?' selected':'')+'>'+esc(x.process)+'</option>').join('')+'</select></label></div>'+
  '<div class="mut small" style="margin-top:6px">'+(c.printed_from?'Printed from the transaction '+esc(srvName(c.printed_from))+'. ':'Not printed from a transaction yet; the format can already be kept. ')+'Dates are written as “1 Desember 2026”. A field that is not in this list is refused when the format is uploaded.</div>'+
  fl(c.common,'Fields of every letter')+fl(c.special,'Fields of '+c.process)+'</section>'};
CHG.ltrf=el=>{xp(XLTP)[el.dataset.k]=el.value};

/* the form of a format (the user, 05-12-2026): name, process, file and note only. HRIS reads the format when it is chosen and
   fills its blanks (----, "Nama :", empty table cells) with the fields it suggests, without showing them in the form. "Preview"
   opens the letter full screen on A4 pages, as a PDF would look, filled with the names of the fields or with the data of a
   transaction; there the user may mark the filled places, change the field of a blank, and download the letter. */
if(!document.getElementById('ltx-css')){const st=document.createElement('style');st.id='ltx-css';st.textContent=
 '#ltpv{position:fixed;inset:0;z-index:9999;background:#525659;display:flex;flex-direction:column;font:14px system-ui,sans-serif}'+
 '#ltpv .lpt{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 16px;background:#2B2D30;color:#fff}'+
 '#ltpv .lpt b{font-size:15px;margin-right:auto}#ltpv .lpt select,#ltpv .lpt input{height:32px;border-radius:8px;border:0;padding:0 8px;max-width:340px}'+
 '#ltpv .lpt button{height:32px;border-radius:8px;border:1px solid #666;background:#3A3D41;color:#fff;padding:0 12px;cursor:pointer}#ltpv .lpt button.on{background:#fff;color:#111}'+
 '#ltpv .lpm{flex:1;display:flex;min-height:0}#ltpv .lps{flex:1;overflow:auto;padding:28px 16px}'+
 '#ltpv .lpa{width:340px;overflow:auto;background:#fff;padding:14px 16px;border-left:1px solid #ddd}#ltpv .lpa label{display:block;font-size:12px;margin:0 0 10px}#ltpv .lpa select{width:100%;margin-top:3px}'+
 '.lt-pg{margin:0 auto 24px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.4);box-sizing:border-box;position:relative;font:11pt/1.15 Calibri,Carlito,sans-serif;color:#000;text-align:left}'+
 '.lt-pg p{margin:0;orphans:1}.lt-pg b{font-weight:700}.lt-pg .lt-n{position:absolute;bottom:30px;left:0;right:0;text-align:center;font:11px system-ui;color:#999}'+
 '.lt-tab{display:inline-block;text-indent:0}.lt-pg table.lt-t{border-collapse:collapse;background:none;font:inherit;width:auto;table-layout:fixed}.lt-pg .lt-t td{padding:0 5.4pt;vertical-align:top;border:0;background:none;height:auto;font:inherit;white-space:normal;overflow:visible;text-overflow:clip;max-width:none;box-sizing:border-box}.lt-pg .lt-tb td{border:.75pt solid #000}.lt-pg .lt-t tr{background:none}'+
 '.lt-v{background:none;color:inherit}#ltpv.hl .lt-v{background:#FFF1B8;outline:1px solid #E5C200}'+
 '.lt-f{color:#1D4ED8}#ltpv .lpw{color:#fff;text-align:center;padding:80px 0}';document.head.appendChild(st)}
const ltrForm=()=>{const P=xp(XLTP),F=P.fm,d=F.det,ks=(P.cat.find(x=>x.process===F.process)||{}).kinds||[];
 const nb=d?d.blanks.length:0,nc=d?d.blanks.filter(b=>(F.ch||{})[b.id]).length:0,nf=d?(d.html.match(/class="lt-f"/g)||[]).length:0;
 return '<div style="display:grid;gap:12px"><label class="small">Name<input data-chg="ltrfm" data-k="name" value="'+esc(F.name||'')+'" maxlength="150" style="width:100%"></label>'+
  '<label class="small">Process<select data-chg="ltrfm" data-k="process" style="width:100%">'+P.cat.map(x=>'<option'+(x.process===F.process?' selected':'')+'>'+esc(x.process)+'</option>').join('')+'</select></label>'+
  (ks.length?'<label class="small">'+esc(F.process)+' Type<select data-chg="ltrfm" data-k="kind_code" style="width:100%"><option value="">All types</option>'+ks.map(k=>'<option value="'+esc(k.code)+'"'+(F.kind_code===k.code?' selected':'')+'>'+esc(k.name)+'</option>').join('')+'</select></label>':'')+
  '<label class="small">Word file (.docx)<input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-chg="ltrfile"></label>'+
  '<div class="small">'+(F.file?'Chosen <b>'+esc(F.file.name)+'</b>':F.id?'Saved file <b>'+esc(F.file_name||'')+'</b>':'')+'</div>'+
  '<label class="small">Note<input data-chg="ltrfm" data-k="note" value="'+esc(F.note||'')+'" maxlength="500" style="width:100%"></label>'+
  (F.detWait?'<div class="mut small">Reading the format…</div>':d?'<div class="small mut">Merge fields found: '+(nf+nc)+(nb?' ('+nc+' of '+nb+' blank(s) filled by HRIS)':'')+'. Click Preview to see the letter.</div>':'')+
  '<div class="row" style="justify-content:flex-end;gap:8px">'+B('Preview','ltrpv',{i:'eye',dis:!d})+B('Save as Draft','ltrsave',{p:1,i:'check'})+'</div></div>'};
const ltrDraw=F=>{if(S.modal&&xp(XLTP).fm===F){S.modal.b=ltrForm();render()}};
const ltrB64=async F=>F.file?(F.b64=F.b64||await xB64(F.file)):F.b64;
const ltrDetect=async F=>{F.det=null;F.ch={};const b=await ltrB64(F);if(!b)return ltrDraw(F);F.detWait=true;ltrDraw(F);
 try{const d=await sapi('POST','letter-templates/detect',{process:F.process,content:b});F.det=d;d.blanks.forEach(b=>{if(b.suggest)F.ch[b.id]=b.suggest})}catch(e){toast(esc(e.message),'err')}
 F.detWait=false;ltrDraw(F)};
/* the preview: its own layer over the whole screen, kept outside the page that is drawn again after every change */
const ltrPv=()=>document.getElementById('ltpv');
/* the pages of the letter: the size and margins of the format (points), filled paragraph by paragraph; a tab goes to the next
   tab stop of its paragraph, or to the default stops, measured from the left of the text as Word does */
const ltrTabs=p=>{const tabs=p.querySelectorAll(':scope .lt-tab');if(!tabs.length)return;const st=(p.dataset.t||'').split(',').filter(Boolean).map(Number),def=+p.closest('.lt-pg').dataset.tab||36;
 const base=p.getBoundingClientRect().left-parseFloat(getComputedStyle(p).marginLeft);
 tabs.forEach(t=>{t.style.width='0';const x=(t.getBoundingClientRect().left-base)*.75,n=st.find(v=>v>x+.5)??Math.ceil((x+.5)/def)*def;t.style.width=Math.max(1,n-x)+'pt'})};
const ltrPages=(host,html)=>{host.innerHTML='';host.style.zoom='';const tmp=document.createElement('div');tmp.innerHTML=html;const doc=tmp.querySelector('.lt-doc')||tmp;
 const [w,h,mt,mr,mb,ml,tab]=(doc.dataset.page||'595.3,841.9,72,72,72,72,36').split(',').map(Number),MAX=(h-mt-mb)/.75;
 const mk=()=>{const pg=document.createElement('div');pg.className='lt-pg';pg.dataset.tab=tab;pg.style.cssText='width:'+w+'pt;min-height:'+h+'pt;padding:'+mt+'pt '+mr+'pt '+mb+'pt '+ml+'pt';const c=document.createElement('div');pg.appendChild(c);host.appendChild(pg);return c};
 let c=mk();[...doc.childNodes].forEach(n=>{c.appendChild(n);if(n.nodeType===1){(n.matches('p')?[n]:[...n.querySelectorAll('p')]).forEach(ltrTabs)}
  if(c.offsetHeight>MAX&&c.childNodes.length>1){c.removeChild(n);c=mk();c.appendChild(n)}});
 const pgs=host.querySelectorAll('.lt-pg');pgs.forEach((p,i)=>p.insertAdjacentHTML('beforeend','<div class="lt-n">'+(i+1)+' / '+pgs.length+'</div>'));
 const pw=pgs[0]?pgs[0].offsetWidth:794,fw=host.clientWidth-32;host.style.zoom=fw<pw?String(Math.max(.4,fw/pw)):''};
const ltrPvDraw=()=>{const F=xp(XLTP).fm,el=ltrPv();if(!el||!F)return;const c=xp(XLTP).cat.find(x=>x.process===F.process)||{},emp=c.printed_from==='employee',d=F.det||{blanks:[],fields:{}};
 el.className=F.hl?'hl':'';
 el.querySelector('.lpt').innerHTML='<b>Preview — '+esc(F.name||'')+'</b><span>Fill with</span>'+(emp?'<input id="ltsrc" value="'+esc(F.src||'')+'" placeholder="Employee No (empty = field names)">':
  '<select id="ltsrc"><option value="">The names of the fields</option>'+(F.list||[]).map(t=>'<option value="'+t.id+'"'+(String(F.src)===String(t.id)?' selected':'')+'>'+esc((t.number||'#'+t.id)+' — '+(t.employee_no||'')+' '+(t.full_name||''))+'</option>').join('')+'</select>')+
  '<button type="button" data-lp="hl" class="'+(F.hl?'on':'')+'">Mark fields</button>'+(d.blanks.length?'<button type="button" data-lp="map" class="'+(F.map?'on':'')+'">Blanks ('+d.blanks.filter(b=>(F.ch||{})[b.id]).length+'/'+d.blanks.length+')</button>':'')+
  '<button type="button" data-lp="dl"'+(F.pv?'':' disabled')+'>Download .docx</button><button type="button" data-lp="x">Close ✕</button>';
 const a=el.querySelector('.lpa');a.style.display=F.map?'':'none';
 if(F.map)a.innerHTML='<div style="font-weight:600;margin-bottom:4px">Blanks of the format</div><div class="mut small" style="margin-bottom:12px">Choose the data that fills each blank; empty keeps it as written.</div>'+
  d.blanks.map(b=>'<label><b>'+esc(b.label||'—')+'</b> <span style="color:#888">'+esc(b.context||'')+'</span><select data-lb="'+b.id+'"><option value="">— keep as written —</option>'+
   Object.entries(d.fields).map(([k,l])=>'<option value="'+esc(k)+'"'+((F.ch||{})[b.id]===k?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>').join('');
 const s=el.querySelector('.lps');if(F.pvWait)s.innerHTML='<div class="lpw">Making the letter…</div>';else if(F.pv)ltrPages(s,F.pv.html);else s.innerHTML='<div class="lpw">The letter could not be made.</div>'};
const ltrPreview=async F=>{F.pvWait=true;ltrPvDraw();const c=xp(XLTP).cat.find(x=>x.process===F.process)||{};
 try{const body={process:F.process,content:await ltrB64(F),blanks:F.ch||{}};if(F.src){if(c.printed_from==='employee')body.employee_no=String(F.src).trim();else body.transaction_id=+F.src}
  F.pv=await sapi('POST','letter-templates/preview',body)}catch(e){F.pv=null;toast(esc(e.message),'err')}F.pvWait=false;ltrPvDraw()};
const ltrList=async F=>{const c=xp(XLTP).cat.find(x=>x.process===F.process)||{};if(!c.printed_from||c.printed_from==='employee')return;
 try{const d=await sapi('GET','transactions?type='+encodeURIComponent(c.printed_from)+'&limit=50');F.list=d.rows||[]}catch(e){F.list=[]}ltrPvDraw()};
const ltrPvClose=()=>{const el=ltrPv();if(el)el.remove();document.removeEventListener('keydown',ltrPvKey);ltrDraw(xp(XLTP).fm)};
const ltrPvKey=e=>{if(e.key==='Escape')ltrPvClose()};
ACT.ltrpv=()=>{const F=xp(XLTP).fm;if(!F.det)return;let el=ltrPv();if(!el){el=document.createElement('div');el.id='ltpv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Preview');
  el.innerHTML='<div class="lpt"></div><div class="lpm"><div class="lps"></div><div class="lpa"></div></div>';document.body.appendChild(el);document.addEventListener('keydown',ltrPvKey);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-lp]');if(!b)return;const k=b.dataset.lp,F=xp(XLTP).fm;
   if(k==='x')ltrPvClose();else if(k==='hl'){F.hl=!F.hl;el.className=F.hl?'hl':'';b.classList.toggle('on',F.hl)}else if(k==='map'){F.map=!F.map;ltrPvDraw()}
   else if(k==='dl'&&F.pv)ltrSave((F.name||'Letter')+' - preview.docx',F.pv.content,F.pv.mime_type)});
  el.addEventListener('change',e=>{const F=xp(XLTP).fm,t=e.target;if(t.id==='ltsrc'){F.src=t.value;ltrPreview(F)}else if(t.dataset.lb){F.ch=F.ch||{};F.ch[t.dataset.lb]=t.value;ltrPreview(F)}})}
 if(!F.list)ltrList(F);ltrPreview(F)};
const ltrOpen=F=>{xp(XLTP).fm=F;openModal({k:'info',w:560,t:F.id?'Edit Format — '+esc(F.name||''):'Add Format',b:ltrForm()});
 // a saved Draft is read again, so its blanks that are still open are found and can be previewed
 if(F.id){F.detWait=true;sapi('GET','letter-templates/'+F.id).then(d=>{F.b64=d.content;F.detWait=false;ltrDetect(F)},e=>{F.detWait=false;toast(esc(e.message),'err');ltrDraw(F)})}};
CHG.ltrfm=el=>{const F=xp(XLTP).fm;F[el.dataset.k]=el.value;if(el.dataset.k==='process'){F.kind_code='';F.list=null;F.src='';F.pv=null;if(S.modal){S.modal.b=ltrForm();render()}if(F.b64||F.file)return ltrDetect(F)}};
CHG.ltrfile=el=>{const f=el.files&&el.files[0];const F=xp(XLTP).fm;if(!f)return;if(!/\.docx$/i.test(f.name))return toast('Only a Word file (.docx) can be used.','err');
 F.file=f;F.b64=null;F.pv=null;if(!F.name)F.name=f.name.replace(/\.docx$/i,'');ltrDetect(F)};
ACT.ltradd=()=>{const P=xp(XLTP);ltrOpen({process:P.fp||(P.cat[0]||{}).process})};
ACT.ltredit=id=>{const x=xp(XLTP).rows.find(y=>String(y.id)===String(id));if(x)ltrOpen({id:x.id,version:x.version,name:x.name,process:x.process,kind_code:x.kind_code||'',note:x.note||'',file_name:x.file_name})};
ACT.ltrsave=()=>{const F=xp(XLTP).fm;
 if(!String(F.name||'').trim())return toast('Fill in the name.','err');if(!F.id&&!F.file)return toast('Choose the Word file (.docx).','err');
 const ch=Object.fromEntries(Object.entries(F.ch||{}).filter(([,v])=>v));
 xDo(XLTP,'Saving…',async()=>{const body={name:F.name.trim(),process:F.process,kind_code:F.kind_code||null,note:F.note||null};
  if(F.file||Object.keys(ch).length){body.file_name=F.file?F.file.name:F.file_name;body.content=await ltrB64(F);body.blanks=ch}
  return F.id?sapi('PUT','letter-templates/'+F.id,Object.assign(body,{version:F.version})):sapi('POST','letter-templates',body)},
  d=>'Saved as Draft: '+d.name+((d.fields||[]).length?' ('+d.fields.length+' merge field(s))':' (no merge field in the format)')+'. Check it, then Post.')};
ACT.ltrpost=id=>{const x=xp(XLTP).rows.find(y=>String(y.id)===String(id));if(!x)return;xDo(XLTP,'Posting…',()=>sapi('POST','letter-templates/'+id+'/post',{version:x.version}),()=>x.name+' is posted and can be used by Print Letter.')};
ACT.ltrunpost=id=>{const x=xp(XLTP).rows.find(y=>String(y.id)===String(id));if(!x)return;xDo(XLTP,'Saving…',()=>sapi('POST','letter-templates/'+id+'/unpost',{version:x.version}),()=>x.name+' is a Draft again.')};
ACT.ltrst=v=>{const [id,st]=String(v).split('|'),x=xp(XLTP).rows.find(y=>String(y.id)===id);if(!x)return;
 xDo(XLTP,'Saving…',()=>sapi('POST','letter-templates/'+id+'/status',{status:st,version:x.version}),()=>x.name+' is '+st+'.')};
ACT.ltrdel=id=>{const x=xp(XLTP).rows.find(y=>String(y.id)===String(id));if(!x)return;
 openModal({k:'info',w:460,t:'Delete Format',b:'<p>Delete the format <b>'+esc(x.name)+'</b>? Its Word file is removed and it is no longer offered by Print Letter.'+(x.printed?' The '+x.printed+' letter(s) printed from it stay recorded.':'')+' This cannot be undone.</p><div class="row" style="justify-content:flex-end">'+B('Delete','ltrdelok',{d:1,i:'trash',id:x.id})+'</div>'})};
ACT.ltrdelok=id=>{const x=xp(XLTP).rows.find(y=>String(y.id)===String(id));if(!x)return;xDo(XLTP,'Deleting…',()=>sapi('POST','letter-templates/'+id+'/delete',{version:x.version}),()=>x.name+' is deleted.')};
ACT.ltrdl=id=>srvWork('Loading…',()=>sapi('GET','letter-templates/'+id).then(d=>()=>ltrSave(d.file_name,d.content,LTR_DOCX),e=>()=>toast(esc(e.message),'err'))).then(f=>f&&f());

/* ---------- Print Letter on a transaction: choose an Active format of its kind; the letter comes filled (.docx) ---------- */
let LTRX=null;
const _trxDetail60=trxDetail;trxDetail=function(route,r){const h=_trxDetail60.apply(this,arguments);
 if(typeof h!=='string'||!r||!/^\d+$/.test(String(r.id))||['Canceled','Rejected'].includes(r.status))return h;
 return h.replace('<div class="row" style="gap:8px">','<div class="row" style="gap:8px">'+B('Print Letter','ltrpick',{i:'dl',id:r.id,r:route}))};
ACT.ltrpick=id=>srvWork('Loading…',()=>sapi('GET','letter-templates/choices?'+(LTRE?'employee_no=':'transaction_id=')+encodeURIComponent(id)).then(L=>()=>{LTRX=id;
 openModal({k:'info',w:560,t:'Print Letter',b:L.length?'<p class="small mut" style="margin-top:0">Choose the format. The letter is filled with the data of HRIS and downloaded as a Word file (.docx); open it in Word to print or save as PDF.</p>'+
  xTable([['Format'],['Process'],['']],L.map(x=>'<tr><td><b style="font-weight:600">'+esc(x.name)+'</b>'+(x.note?'<br><span class="mut small">'+esc(x.note)+'</span>':'')+'</td><td>'+esc(x.process)+'</td><td>'+B('Download','ltrprint',{sm:1,p:1,i:'dl',id:x.id})+'</td></tr>')):
  '<p>There is no Active format for this kind of letter yet. Upload one in <b>Letter Templates</b>.</p>'})},e=>()=>toast(esc(e.message),'err'))).then(f=>f&&f());
ACT.ltrprint=tid=>{const id=LTRX;if(!id)return;srvWork('Making the letter…',()=>sapi('POST','letters',Object.assign(LTRE?{employee_no:String(id)}:{transaction_id:+id},{template_id:+tid})).then(d=>()=>{S.modal=null;render();ltrSave(d.file_name,d.content,d.mime_type);toast('Letter downloaded: '+esc(d.file_name))},e=>()=>toast(esc(e.message),'err'))).then(f=>f&&f())};

/* every transaction prints letters (the user, 05-12-2026: "disemua module"); Employee Data letters (Surat Keterangan Kerja and the like)
   print from Personal Data Center › Identity */
var LTRE=false;
{const _pick=ACT.ltrpick;ACT.ltrpick=(id,b)=>{LTRE=false;return _pick(id,b)};ACT.ltrpicke=id=>{LTRE=true;return _pick(id)};}
const _page60=page;page=function(){const h=_page60.apply(this,arguments);if(S.v!==SRVPDC||typeof h!=='string')return h;
 return h.replace(/(<button class="btn sm" data-act="pdcreq" data-id="([^"]*)">)/,(m,a,nik)=>B('Print Letter','ltrpicke',{sm:1,i:'dl',id:nik})+' '+a)};
