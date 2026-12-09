/* ===== Recruitment · Configuration: Recruitment Template, as in the old recruitment app (the user, 08-12-2026) =====
   Old app: recruitment_setup/widgets/dialog_form_recruitment_template.dart (+ model_recruitment_template, service_recruitment_template).
   The list is the master list of 77 with Duplicate; a template opens as a dialog with the tabs Steps & Forms and Recruiters.
   Data: /recruitment-templates of the recruitment portal; the forms come from the picked Form Template (/recruitment-form-templates). */
const REC_STEPS=[['screening','Screening'],['interview','Interview'],['technical_test','Technical Test'],['psychotest','Psychotest'],
 ['document_administration','Document Administration'],['offering','Offering'],['mcu','MCU'],['onboarding','Onboarding']];
const recStepLabel=c=>(REC_STEPS.find(s=>s[0]===c)||[c,c])[1];
{const RTP='/recruitment_config/recruitment_template',API='recruitment-templates';
 /* the steps a template may use, in the order of the API */
 const TSTEPS=['screening','interview','technical_test','psychotest','offering','mcu','onboarding'];
 const flat=stages=>{const out=[];(stages||[]).forEach(s=>(s.steps||[]).forEach(st=>{if(REC_STEPS.some(x=>x[0]===st.tahapan))out.push({tahapan:st.tahapan,urutan:+s.urutan||1,
   forms:(st.forms||[]).filter(f=>f&&typeof f==='object').map(f=>({kode:String(f.kode),nama:f.nama||'',jenis_form:f.jenis_form||null}))})}));return out};
 /* 1. Screening › 2. Interview + Technical Test › 3. Onboarding */
 const summary=steps=>{const by={};steps.forEach(s=>(by[s.urutan]=by[s.urutan]||[]).push(recStepLabel(s.tahapan)));
  return Object.keys(by).map(Number).sort((a,b)=>a-b).map(k=>k+'. '+by[k].join(' + ')).join(' › ')};
 const dash='<span class="mut">—</span>';
 RMS[RTP]={api:API,l:'Recruitment Template',sub:'Steps, their order and the forms per step, used by recruiters (else the default template)',
  use:"Each PTK follows the template of its recruiter (or the default template). When a candidate is picked, the template's steps and forms are copied to the candidate and stay fixed; editing a template changes the process for the candidates picked from then on.",
  delMsg:n=>'Delete "'+n+'"?<br><br>The default template cannot be deleted. Its recruiters then use the default; candidates already in process keep their steps.',
  f:[['code','Code',{gen:1,api:'kode'}],['name','Template',{api:'nama'}],
   ['is_default','Default',{fmt:x=>recTone(recYes(x.is_default)?'Yes':'No',recYes(x.is_default)?'c-in':'')}],
   ['form_template','Form Template',{fmt:x=>esc(x.nama_form_template||x.kode_form_template||'')||dash}],
   ['recruiters','Recruiters',{fmt:x=>esc((x.recruiters||[]).map(r=>r.nama||r.nik).join(', '))||dash}],
   ['process','Process',{fmt:x=>'<span style="display:inline-block;min-width:260px">'+(esc(summary(flat(x.stages)))||dash)+'</span>'}],
   ['ptk_count','PTKs',{t:'num',fmt:x=>esc(String(x.jumlah_ptk??0))}]],
  rowAct:(r,x)=>xBtn(r,'Add')?' '+B('Duplicate','rtdup',{sm:1,i:'copy',id:String(x.kode)}):''};
 LIVE.add(RTP);if(IDX_R[RTP])IDX_R[RTP].hid=0;

 /* ---------- the dialog (E = xp(RTP).ed) ---------- */
 const E=()=>xp(RTP).ed;
 const blank=()=>({nama:'',aktif:true,is_default:false,kode_form_template:null,nama_form_template:null,steps:[{tahapan:'onboarding',urutan:2,forms:[]}],recruiters:[],jumlah_ptk:0,digunakan:false});
 const open=async(r,x)=>{const P=xp(RTP);P.ed={kode:x?String(x.kode):null,tab:'steps',d:x?null:blank(),fts:null,err:'',chk:0};openModal({k:'rtpl'});render();
  const e=P.ed;
  rpApi('GET','recruitment-form-templates/dropdown').then(j=>{if(P.ed!==e)return;e.fts=j.data||[];
   // a new template starts on the default form template
   if(!e.kode&&e.d&&!e.d.kode_form_template){const def=e.fts.find(t=>recYes(t.is_default));if(def)e.d.kode_form_template=def.kode}render()}).catch(x2=>{if(P.ed===e){e.fts=[];e.err=x2.message;render()}});
  if(!x)return;
  try{const d=(await rpApi('GET',API+'/'+encodeURIComponent(x.kode))).data||{};if(P.ed!==e)return;
   e.d=Object.assign(blank(),d,{steps:flat(d.stages),recruiters:(d.recruiters||[]).map(z=>({nik:String(z.nik),nama:z.nama||null})),aktif:recYes(d.aktif),is_default:recYes(d.is_default)});
   e.loadedDefault=e.d.is_default;render()}
  catch(x2){if(P.ed===e){P.ed=null;S.modal=null;toast(x2.message,'err');render()}}};
 RMS[RTP].open=open;
 const ft=e=>(e.fts||[]).find(t=>t.kode===e.d.kode_form_template);
 const before=d=>d.steps.filter(s=>s.tahapan!=='onboarding');
 const lastStage=d=>before(d).reduce((m,s)=>Math.max(m,s.urutan),0);
 const sorted=d=>d.steps.slice().sort((a,b)=>a.tahapan==='onboarding'?1:b.tahapan==='onboarding'?-1:(a.urutan-b.urutan)||(TSTEPS.indexOf(a.tahapan)-TSTEPS.indexOf(b.tahapan)));
 /* what is typed is read before anything else happens */
 const harvest=()=>{const e=E();if(!e||!e.d)return;const g=id=>document.getElementById(id);
  if(g('rt_nama'))e.d.nama=g('rt_nama').value;if(g('rt_aktif'))e.d.aktif=g('rt_aktif').checked;if(g('rt_def')&&!g('rt_def').disabled)e.d.is_default=g('rt_def').checked};
 const rLabel=x=>x.nama?x.nama+' ('+x.nik+')':x.nik;

 const stepsTab=e=>{const d=e.d,list=sorted(d),n=before(d).length;
  const row=s=>{const i=d.steps.indexOf(s),onb=s.tahapan==='onboarding';
   return '<tr><td style="width:90px">'+(onb?'<span class="mut small">Last</span>':'<select aria-label="Stage of '+esc(recStepLabel(s.tahapan))+'" data-chg="rtstage" data-i="'+i+'">'+
     Array.from({length:n},(_,k)=>k+1).map(k=>'<option'+(Math.min(Math.max(s.urutan,1),n)===k?' selected':'')+'>'+k+'</option>').join('')+'</select>')+'</td>'+
    '<td style="width:170px">'+esc(recStepLabel(s.tahapan))+'</td><td><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">'+
    s.forms.map((f,j)=>'<span class="rec-chip"><button type="button" class="rec-chl" title="Preview form" data-act="rtprev" data-id="'+esc(f.kode)+'">'+esc(f.nama)+'</button>'+
     '<button type="button" aria-label="Remove '+esc(f.nama)+'" data-act="rtfrm" data-id="'+i+'|'+j+'">×</button></span>').join('')+
    B('Form','rtfadd',{sm:1,i:'plus',id:String(i)})+'</div></td>'+
    '<td style="width:90px">'+(onb?'':B('Remove','rtsrm',{sm:1,d:1,id:String(i)}))+'</td></tr>'};
  return (d.digunakan?recNote('<b>Followed by '+esc(String(d.jumlah_ptk))+' PTK(s):</b> changes apply to the candidates picked from now on. Candidates already in process keep their steps.'):'')+
   recHead('Steps ('+list.length+')',B('Add Step','rtsadd',{sm:1,i:'plus'}))+
   '<div class="rec-sec" style="padding:0;overflow:hidden">'+xTable([['Stage'],['Step'],['Forms'],['']],list.map(row),'No steps.')+'</div>'+
   (e.stepsErr?'<span class="err" role="alert">'+esc(e.stepsErr)+'</span>':'')+
   recNote('Steps with the same stage number run in parallel; a later stage opens when every step before it has passed. Onboarding is always the last stage. A form is on one step at most; a form on no step is never shown to the candidate. The forms come from the picked Form Template; a form limited to some steps (e.g. the C&amp;B form on Offering) is only offered there. Click a form to preview it.')};
 const recTab=e=>{const d=e.d,lock=!!(e.kode&&d.is_default&&e.loadedDefault);
  return '<label class="lbl" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="rt_def"'+(d.is_default?' checked':'')+(lock?' disabled':'')+'> Default Template</label>'+
   (lock?recNote('This is the default template. To change it, make another template the default.'):'')+
   recHead('Recruiters ('+d.recruiters.length+')',B('Add Recruiter','rtradd',{sm:1,i:'plus'}))+
   (d.recruiters.length?'<div class="row" style="gap:8px;flex-wrap:wrap">'+d.recruiters.map((x,i)=>'<span class="rec-chip">'+esc(rLabel(x))+'<button type="button" aria-label="Remove '+esc(rLabel(x))+'" data-act="rtrrm" data-id="'+i+'">×</button></span>').join('')+'</div>':
    recNote(d.is_default?'No recruiter of its own: every recruiter without a template uses this one.':'No recruiter uses this template yet.'))+
   recNote("A PTK gets its recruiter's template when the recruiter is assigned (else the default). A recruiter is on one template only: adding them here moves them from their current template.")};
 const body=e=>{const head='<h2 style="font-size:18px;font-weight:700" id="mdt">'+esc(e.kode?'Recruitment Template · '+e.kode:'Add Recruitment Template')+'</h2><p class="mut small" style="margin:2px 0 14px">Steps in order, forms per step and the recruiters that use it</p>';
  if(!e.d)return head+'<div class="card empty">Loading…</div>';const d=e.d,cur=ft(e);
  const opts=(e.fts||[]).map(t=>'<option value="'+esc(t.kode)+'"'+(t.kode===d.kode_form_template?' selected':'')+'>'+esc(t.nama+(recYes(t.is_default)?' (default)':''))+'</option>').join('')+
   (d.kode_form_template&&e.fts&&!cur?'<option value="'+esc(d.kode_form_template)+'" selected>'+esc(d.nama_form_template||d.kode_form_template)+'</option>':'');
  const req=' <span class="req" aria-hidden="true">*</span>';
  return head+'<div class="fg">'+
   '<label class="lbl" for="rt_nama"><span>Template Name'+req+'</span><input id="rt_nama" maxlength="150" value="'+esc(d.nama||'')+'">'+(e.chk&&!String(d.nama||'').trim()?'<span class="err">Template name is required</span>':'')+'</label>'+
   '<label class="lbl" for="rt_ft"><span>Form Template'+req+'</span><select id="rt_ft" data-chg="rtft">'+(e.fts?'<option value=""'+(d.kode_form_template?'':' selected')+'>Select…</option>'+opts:'<option>Loading…</option>')+'</select>'+(e.chk&&!d.kode_form_template?'<span class="err">Form template is required</span>':'')+'</label>'+
   '<label class="lbl" style="flex-direction:row;align-items:center;gap:8px;padding-top:22px"><input type="checkbox" id="rt_aktif"'+(d.aktif?' checked':'')+'> Active</label></div>'+
   recTabs(e.tab,[['steps','Steps & Forms'],['recruiters','Recruiters',d.recruiters.length]],'rttab')+(e.tab==='steps'?stepsTab(e):recTab(e))+
   (e.err?'<div class="err" role="alert" style="margin-top:10px">'+esc(e.err)+'</div>':'')};
 const _m80=modalHtml;modalHtml=function(){const M=S.modal;if(!M||M.k!=='rtpl')return _m80();const e=E();if(!e)return '';
  const can=xBtn(RTP,e.kode?'Edit':'Add');
  return '<div class="ov c"><div class="md" role="dialog" aria-modal="true" aria-labelledby="mdt" style="width:min(900px,100%);max-height:92vh;display:flex;flex-direction:column"><div class="mh" style="overflow:auto">'+body(e)+'</div>'+
   '<div class="mf">'+B(e.kode?'Close':'Cancel','rtclose')+(can&&e.d?B(e.kode?'Save Changes':'Save','rtsave',{p:1,i:'check'}):'')+'</div></div></div>'};
 ACT.rtclose=()=>{xp(RTP).ed=null;S.modal=null;render()};
 ACT.rttab=t=>{harvest();E().tab=t;render()};
 CHG.rtstage=el=>{harvest();const s=E().d.steps[+el.dataset.i];if(s)s.urutan=+el.value};
 /* another form template: the forms that are not in it leave their steps (asked first) */
 CHG.rtft=el=>{harvest();const e=E(),d=e.d,k=el.value;if(!k||k===d.kode_form_template){render();return}
  const nx=(e.fts||[]).find(t=>t.kode===k),keep=new Set(((nx||{}).forms||[]).map(f=>String(f.kode)));
  const dropped=[];d.steps.forEach(s=>s.forms.forEach(f=>{if(!keep.has(f.kode))dropped.push(f.nama)}));
  const go=()=>{d.kode_form_template=k;d.steps.forEach(s=>{s.forms=s.forms.filter(f=>keep.has(f.kode))});render()};
  if(!dropped.length)return go();
  recAsk({t:'Change Form Template',msg:'These forms are not in the new form template and will be removed from their steps: '+esc(dropped.join(', '))+'. Continue?',go})};
 ACT.rtsadd=()=>{harvest();const d=E().d,used=new Set(d.steps.map(s=>s.tahapan));
  recPick({t:'Add Step',search:async q=>TSTEPS.filter(c=>!used.has(c)).map(c=>[c,recStepLabel(c)]).filter(x=>!q||x[1].toLowerCase().includes(q.toLowerCase())),
   done:v=>{d.steps.push({tahapan:v,urutan:lastStage(d)+1,forms:[]});E().stepsErr='';render()}})};
 ACT.rtsrm=i=>{harvest();E().d.steps.splice(+i,1);render()};
 ACT.rtfadd=i=>{harvest();const e=E(),d=e.d,s=d.steps[+i];if(!s)return;const used=new Set();d.steps.forEach(z=>z.forms.forEach(f=>used.add(f.kode)));
  const opts=((ft(e)||{}).forms||[]).filter(f=>!used.has(String(f.kode))&&(!Array.isArray(f.tahapan_diizinkan)||f.tahapan_diizinkan.includes(s.tahapan)));
  recPick({t:'Add Form to '+recStepLabel(s.tahapan),search:async q=>opts.filter(f=>!q||String(f.nama).toLowerCase().includes(q.toLowerCase())).map(f=>[String(f.kode),f.nama+'  ·  '+(f.jenis_form_nama||'Custom form')]),
   done:v=>{const f=opts.find(z=>String(z.kode)===v);if(f){s.forms.push({kode:String(f.kode),nama:f.nama,jenis_form:f.jenis_form||null});render()}}})};
 ACT.rtfrm=id=>{harvest();const [i,j]=id.split('|').map(Number);const s=E().d.steps[i];if(s){s.forms.splice(j,1);render()}};
 ACT.rtprev=k=>{harvest();if(typeof recFormPreview==='function')recFormPreview(k);else toast('Form preview is not available.','err')};
 ACT.rtradd=()=>{harvest();const d=E().d,chosen=new Set(d.recruiters.map(x=>x.nik));
  recPick({t:'Add Recruiter',search:async q=>(await recLook.employees(q)).filter(x=>!chosen.has(x[0])),done:(v,l)=>{d.recruiters.push({nik:v,nama:l.replace(/\s*\([^)]*\)$/,'')});render()}})};
 ACT.rtrrm=i=>{harvest();E().d.recruiters.splice(+i,1);render()};
 ACT.rtsave=()=>{harvest();const e=E(),d=e.d;e.chk=1;e.err='';e.stepsErr='';
  const bad=!String(d.nama||'').trim()||!d.kode_form_template;
  if(!before(d).length){e.stepsErr='Add at least one step before onboarding';e.tab='steps'}
  if(bad||e.stepsErr){render();return}
  // onboarding = the stage after the last of the others
  const last=lastStage(d);d.steps.forEach(s=>{if(s.tahapan==='onboarding')s.urutan=last+1});
  const b={nama:d.nama.trim(),aktif:!!d.aktif,recruiters:d.recruiters.map(x=>x.nik),kode_form_template:d.kode_form_template,
   steps:d.steps.map(s=>({tahapan:s.tahapan,urutan:s.urutan,forms:s.forms.map(f=>f.kode)}))};
  if(d.is_default)b.is_default=true; // the API never takes the default away: another template takes it over
  const send=cancel=>srvWork('Saving…',async()=>{try{const j=await rpApi(e.kode?'PUT':'POST',API+(e.kode?'/'+encodeURIComponent(e.kode):''),cancel?Object.assign({cancel_pending_reviews:true},b):b);
    toast(j.message||'Data saved successfully');rmReload(RTP)}
   catch(x){const w=x.status===409&&x.data&&x.data.reason==='pending_screening_reviews'?(x.data.candidates||[]).map(c=>c.nama||c.kode):null;
    if(w&&!cancel){recAsk({t:'Remove Screening',msg:esc(w.length+' candidate(s) are waiting for the PTK users to approve their screening: '+w.slice(0,5).join(', ')+(w.length>5?', ...':'')+'. Removing screening cancels these approvals and notifies the users in MSS. Continue?'),go:()=>send(true)});return}
    e.err=x.message;render()}});
  send(false)};
 /* Duplicate: the steps and forms into a new active template (not the default, no recruiters), then open the copy */
 ACT.rtdup=k=>{const x=((xp(RTP).res||{}).data||[]).find(z=>String(z.kode)===k)||{};
  recAsk({t:'Duplicate Recruitment Template',msg:'Copy the steps and forms of "'+esc(x.nama||k)+'" into a new active template? The copy is not the default and has no recruiters yet.',ok:'Duplicate',
   go:()=>srvWork('Copying…',async()=>{try{const j=await rpApi('POST',API+'/'+encodeURIComponent(k)+'/duplicate',{});toast(j.message||'Data saved successfully');
    xp(RTP).st='';const kode=(j.data||{}).kode;if(kode)open(RTP,{kode});else render()}catch(e2){toast(e2.message,'err');render()}})})}}
