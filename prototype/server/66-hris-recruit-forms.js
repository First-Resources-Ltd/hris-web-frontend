/* ===== Recruitment forms and templates as in the recruitment application of the colleague (the user, 05-12-2026) =====
   Form Template → its forms → sections → fields; Recruitment Template → steps and the forms of a step; Interview Template →
   score guide and competencies; MCU Template → examinations. Every list is set here by the user; the server checks it. */
{const RFT='/recruitment_form_template',RF='/recruitment_form',RTP='/recruitment_config/recruitment_template',RIT='/recruitment_config/process_template',RMT='/recruitment_config/mcu_template',RIC='/recruitment_config/interview_competency';
 const FT=['text','textarea','number','currency','currency_basis','date','email','phone','select','radio','yes_no','file'],WD=['full','half','third'],CNB=['','amount','ya_tidak','hari','teks','ya_tidak_teks','ya_tidak_amount_tenor'];
 const FTY=['Profile Form','Application Form','C&B Form','Administration Form'],STEPS=['Screening','Interview','Technical Test','Psychotest','Document Administration','Offering','MCU','Onboarding'];
 const ms=c=>srvAll('masters?collection='+encodeURIComponent(c)),J=s=>{try{const v=JSON.parse(s||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};
 const ED=()=>xp(S.v).ed,getp=(o,p)=>p.split('.').reduce((x,k)=>x[k],o);
 const put=(o,p,v)=>{const a=p.split('.'),k=a.pop();(a.length?a.reduce((x,y)=>x[y],o):o)[k]=v};
 CHG.rs=el=>{const E=ED();if(!E)return;put(E,el.dataset.p,el.type==='checkbox'?el.checked:el.value);if(el.dataset.rr)render()};
 const ro=()=>{const E=ED();return !E||!xBtn(E.menu||S.v,E.id?'Edit':'Add')},dis=()=>ro()?' disabled':'';
 const I=(p,v,l,w)=>'<label class="lbl"'+(w?' style="'+w+'"':'')+'>'+(l?'<span>'+l+'</span>':'')+'<input data-chg="rs" data-p="'+p+'" value="'+esc(v==null?'':String(v))+'" aria-label="'+esc(l||p)+'"'+dis()+'></label>';
 const T=(p,v,l)=>'<label class="lbl" style="display:block;margin-top:6px"><span>'+l+'</span><textarea rows="2" style="width:100%" data-chg="rs" data-p="'+p+'"'+dis()+'>'+esc(v||'')+'</textarea></label>';
 const Sl=(p,v,opts,l,rr)=>'<label class="lbl">'+(l?'<span>'+l+'</span>':'')+'<select data-chg="rs" data-p="'+p+'"'+(rr?' data-rr="1"':'')+' aria-label="'+esc(l||p)+'"'+dis()+'>'+opts.map(o=>{const [k,n]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(k)+'"'+(String(k)===String(v==null?'':v)?' selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select></label>';
 const C=(p,v,l,rr)=>'<label class="small" style="white-space:nowrap"><input type="checkbox" data-chg="rs" data-p="'+p+'"'+(rr?' data-rr="1"':'')+(v?' checked':'')+dis()+'> '+l+'</label>';
 const mv=(p,i)=>ro()?'':B('↑','rsop',{sm:1,id:'up|'+p+'|'+i})+B('↓','rsop',{sm:1,id:'dn|'+p+'|'+i})+B('Remove','rsop',{sm:1,id:'del|'+p+'|'+i});
 const NEW={sec:()=>({title:'',description:'',display:'fields',repeating:false,min_rows:'',max_rows:'',binding:'',cols:'',if_field:'',if_op:'=',if_value:'',fields:[NEW.field()]}),
  field:()=>({code:'',label:'',type:'text',required:false,system:false,active:true,width:'full',binding:'',salary_item:'',cnb_input:'',cnb_repeat:false,basis:'',options_source:'',options:'',placeholder:'',help:'',max_length:'',min:'',max:'',file_types:'',file_max_kb:'',if_field:'',if_op:'=',if_value:''}),
  step:()=>({step:'',forms:[]}),guide:()=>({score:'',label:'',description:''}),crit:()=>({competency:'',weight:''}),item:()=>({examination:'',age_above:''})};
 ACT.rsop=v=>{const [op,p,i]=String(v).split('|'),A=getp(ED(),p);if(op==='add')A.push(NEW[i]());else{const n=+i;if(op==='del')A.splice(n,1);else{const j=n+(op==='up'?-1:1);if(j>=0&&j<A.length)[A[n],A[j]]=[A[j],A[n]]}}render()};
 ACT.rsmore=p=>{const x=getp(ED(),p);x._more=!x._more;render()};
 ACT.rsclose=()=>{xp(S.v).ed=null;render()};
 /* the condition (show if) as three inputs; columns and the C&B basis as short text */
 const ifIn=x=>{const c=x.show_if||{};return {if_field:c.field||'',if_op:c.operator||'=',if_value:c.value==null?'':String(c.value)}},ifOut=x=>x.if_field?{field:x.if_field,operator:x.if_op||'=',value:x.if_value||''}:null;
 const colsIn=a=>(a||[]).map(c=>c.code+':'+c.label).join(', '),colsOut=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf(':');return {code:(i<0?x:x.slice(0,i)).trim(),label:(i<0?x:x.slice(i+1)).trim()}});
 const basisIn=a=>(a||[]).map(o=>Object.keys(o).map(k=>k+'='+o[k]).join(',')).join('; '),basisOut=s=>String(s||'').split(';').map(x=>x.trim()).filter(Boolean).map(x=>Object.fromEntries(x.split(',').map(y=>y.split('=').map(z=>z.trim())).filter(y=>y[0])));
 const nul=v=>v===''||v==null?null:v,nn=v=>v==null?'':v;
 /* the list of a page with Add, Open and Make active / inactive */
 const list=(r,title,sub,cols,rows,cells,kind,empty)=>ph(title,sub,xBtn(r,'Add')?B('Add','rsadd',{p:1,i:'plus',id:kind}):'')+'<section class="card" style="overflow:hidden">'+xTable(cols.map(c=>[c]).concat([['Status'],['']]),
  rows.map(x=>'<tr>'+cells(x).map(c=>'<td>'+c+'</td>').join('')+'<td>'+chipFor(x.status)+'</td><td style="white-space:nowrap">'+B('Open','rsopen',{sm:1,id:kind+'|'+x.id})+(xBtn(r,'Edit')?' '+B(x.status==='Active'?'Make inactive':'Make active','rsst',{sm:1,id:kind+'|'+x.id}):'')+'</td></tr>'),empty)+'</section>';
 const SRC={},rowsOf=k=>xp(SRC[k].page).rows[SRC[k].r]||[];
 ACT.rsadd=k=>{const K=SRC[k];xp(K.page).ed=Object.assign({kind:k,menu:K.page,status:'Active'},K.blank());render()};
 ACT.rsopen=v=>{const [k,id]=String(v).split('|'),K=SRC[k],x=rowsOf(k).find(z=>String(z.id)===id);if(!x)return;xp(K.page).ed=Object.assign({kind:k,menu:K.page,id:x.id,version:x.version,status:x.status},K.in(x.data||{}));render()};
 ACT.rsst=v=>{const [k,id]=String(v).split('|'),K=SRC[k],x=rowsOf(k).find(z=>String(z.id)===id);if(!x)return;
  srvWork('Saving…',async()=>{try{await sapi('PUT','masters/'+x.id,{version:x.version,status:x.status==='Active'?'Inactive':'Active',data:x.data});return ()=>xAgain(K.page)}catch(e){return ()=>toast(esc(e.message),'err')}}).then(f=>f&&f())};
 ACT.rssave=()=>{const E=ED(),K=SRC[E.kind],data=K.out(E);
  srvWork('Saving…',async()=>{try{await (E.id?sapi('PUT','masters/'+E.id,{version:E.version,status:E.status,data}):sapi('POST','masters',{collection:K.r,status:'Active',data}));
    return ()=>{xp(K.page).ed=null;xAgain(K.page);toast('Saved.')}}
   catch(e){const m=Object.values(e.errors||{}).flat()[0];return ()=>toast(esc(m||e.message),'err')}}).then(f=>f&&f())};
 const foot=()=>'<div class="tbar" style="margin-top:12px">'+(ro()?'':B('Save','rssave',{p:1,i:'check'}))+B('Close','rsclose')+'</div>';
 const head=E=>E.id?'<label class="lbl"><span>Code</span><input value="'+esc(E.code)+'" disabled></label>':I('code',E.code,'Code *');
 const box=(t,h)=>'<section class="card" style="padding:16px;margin-top:16px"><div class="tbar"><b>'+t+'</b></div>'+h+foot()+'</section>';
 const load=async(P,cs)=>{P.rows={};for(const c of cs)P.rows[c]=await ms(c)};
 const opt=(rows,act)=>rows.filter(x=>x.status==='Active'||x.record_key===act).map(x=>[x.record_key,x.record_key+' - '+(x.name||'')]);

 /* ---------- Form Template: the forms, their sections and fields ---------- */
 SRC.ft={r:RFT,page:RFT,blank:()=>({code:'',template:'',description:''}),in:d=>({code:d.code||'',template:d.template||'',description:d.description||''}),out:E=>({code:E.code,template:E.template,description:E.description})};
 SRC.form={r:RF,page:RFT,blank:()=>({code:'',form_template:xp(RFT).tpl||'',form:'',description:'',form_type:FTY[0],filled_in:'Portal 2',order:'',secs:[NEW.sec()]}),
  in:d=>({code:d.code||'',form_template:d.form_template||'',form:d.form||'',description:d.description||'',form_type:d.form_type||FTY[0],filled_in:d.filled_in||'Portal 2',order:nn(d.order),
   secs:J(d.sections).map(s=>Object.assign({},s,ifIn(s),{cols:colsIn(s.columns),min_rows:nn(s.min_rows),max_rows:nn(s.max_rows),
    fields:(s.fields||[]).map(f=>Object.assign(NEW.field(),f,ifIn(f),{basis:basisIn(f.cnb_basis),max_length:nn(f.max_length),min:nn(f.min),max:nn(f.max),file_max_kb:nn(f.file_max_kb)}))}))}),
  out:E=>({code:E.code,form_template:E.form_template,form:E.form,description:E.description,form_type:E.form_type,filled_in:E.filled_in,order:E.order,
   sections:JSON.stringify(E.secs.map(s=>({title:s.title,description:s.description,display:s.display,repeating:!!s.repeating,min_rows:nul(s.min_rows),max_rows:nul(s.max_rows),binding:s.binding,columns:colsOut(s.cols),show_if:ifOut(s),
    fields:s.fields.map(f=>({code:f.code,label:f.label,type:f.type,required:!!f.required,system:!!f.system,active:f.active!==false,width:f.width,binding:f.binding,salary_item:f.salary_item,cnb_input:f.cnb_input,cnb_repeat:!!f.cnb_repeat,cnb_basis:basisOut(f.basis),
     options_source:f.options_source,options:f.options,placeholder:f.placeholder,help:f.help,max_length:nul(f.max_length),min:nul(f.min),max:nul(f.max),file_types:f.file_types,file_max_kb:nul(f.file_max_kb),show_if:ifOut(f)}))})))})};
 const LISTS=()=>[['','(choices written here)']].concat(Object.keys(SRV.cols||{}).sort().map(c=>[c,(SRV.cols[c].title||c)+' ('+c+')']));
 function ftForm(E,P){const codes=[].concat(...E.secs.map(s=>s.fields.map(f=>f.code))).filter(Boolean),ifs=[['','(always)']].concat(codes.map(c=>[c,c])),items=[['','—']].concat(opt(P.rows['/komponen_gaji']||[]));
  const cond=(p,x)=>'<div class="row" style="gap:6px;align-items:flex-end;margin-top:6px">'+Sl(p+'.if_field',x.if_field,ifs,'Show only when')+Sl(p+'.if_op',x.if_op,['=','!='],'')+I(p+'.if_value',x.if_value,'value','width:90px')+'</div>';
  const fld=(i,f,j)=>{const p='secs.'+i+'.fields.'+j,ch=f.type==='select'||f.type==='radio';
   return '<tr><td class="mut">'+(j+1)+'</td><td>'+I(p+'.code',f.code,'','width:150px')+'</td><td>'+I(p+'.label',f.label,'','min-width:200px')+'</td><td>'+Sl(p+'.type',f.type,FT,'',1)+'</td><td>'+Sl(p+'.width',f.width,WD,'')+'</td><td>'+C(p+'.required',f.required,'Required')+'<br>'+C(p+'.active',f.active!==false,'Active')+'</td>'+
    '<td>'+(ch?Sl(p+'.options_source',f.options_source,LISTS(),'',1)+(f.options_source?'':'<textarea rows="2" style="width:170px" data-chg="rs" data-p="'+p+'.options" placeholder="one choice per line" aria-label="Choices"'+dis()+'>'+esc(f.options||'')+'</textarea>'):f.type==='file'?I(p+'.file_types',f.file_types,'types','width:130px')+I(p+'.file_max_kb',f.file_max_kb,'max KB','width:80px'):'')+'</td>'+
    '<td style="white-space:nowrap">'+B(f._more?'Less':'More','rsmore',{sm:1,id:p})+' '+mv('secs.'+i+'.fields',j)+'</td></tr>'+
    (f._more?'<tr><td></td><td colspan="7"><div class="fg">'+I(p+'.binding',f.binding,'Binding (where the answer is kept)')+Sl(p+'.salary_item',f.salary_item,items,'Salary item (C&B)')+Sl(p+'.cnb_input',f.cnb_input,CNB,'C&B input')+I(p+'.basis',f.basis,'C&B basis (e.g. current=gross,expected=nett)')+
     I(p+'.placeholder',f.placeholder,'Placeholder')+I(p+'.help',f.help,'Help text')+I(p+'.max_length',f.max_length,'Most characters')+I(p+'.min',f.min,'Least value')+I(p+'.max',f.max,'Most value')+'</div><div class="row" style="gap:12px;margin-top:6px">'+C(p+'.system',f.system,'System field (kept by the process)')+C(p+'.cnb_repeat',f.cnb_repeat,'C&B repeating')+'</div>'+cond(p,f)+'</td></tr>':'')};
  const secs=E.secs.map((s,i)=>{const p='secs.'+i;return '<div class="card" style="padding:12px;margin:10px 0"><div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap"><b>'+(i+1)+'.</b>'+I(p+'.title',s.title,'Section title *','flex:1;min-width:240px')+Sl(p+'.display',s.display,[['fields','Fields'],['table','Table (columns)']],'Show as',1)+
    C(p+'.repeating',s.repeating,'Repeating rows',1)+(s.repeating?I(p+'.min_rows',s.min_rows,'Least rows','width:90px')+I(p+'.max_rows',s.max_rows,'Most rows','width:90px'):'')+I(p+'.binding',s.binding,'Binding','width:140px')+mv('secs',i)+'</div>'+
    (s.display==='table'?I(p+'.cols',s.cols,'Columns (code:Label, separated by commas)','display:block;margin-top:6px'):'')+T(p+'.description',s.description,'Description')+cond(p,s)+
    '<div class="tw" style="margin-top:8px"><table><thead><tr><th>#</th><th>Code *</th><th>Label *</th><th>Type</th><th>Width</th><th></th><th>Choices / file</th><th></th></tr></thead><tbody>'+s.fields.map((f,j)=>fld(i,f,j)).join('')+'</tbody></table></div>'+
    (ro()?'':'<div style="margin-top:6px">'+B('Add field','rsop',{sm:1,i:'plus',id:'add|'+p+'.fields|field'})+'</div>')+'</div>'}).join('');
  return box(E.id?'Form '+esc(E.code):'New form','<div class="fg">'+head(E)+Sl('form_template',E.form_template,[['','—']].concat(opt(P.rows[RFT]||[],E.form_template)),'Form Template *')+I('form',E.form,'Form name *')+
   Sl('form_type',E.form_type,FTY,'Kind of form')+Sl('filled_in',E.filled_in,['Portal 1','Portal 2'],'Filled in at')+I('order',E.order,'Order')+'</div>'+T('description',E.description,'Description')+
   '<h4 style="margin:14px 0 4px">Sections</h4>'+secs+(ro()?'':B('Add section','rsop',{sm:1,i:'plus',id:'add|secs|sec'})))}
 function ftPage(r){const P=xp(r);if(!xLoad(r,p=>load(p,[RFT,RF,'/komponen_gaji'])))return xWait(r,'Form Template');const E=P.ed,F=P.rows[RF]||[];
  let h=list(r,'Form Template','A form template has the forms a candidate fills in (profile, application, C&B, administration). Click Forms, then Open a form to set its sections and fields.',['Code','Template','Description','Forms'],P.rows[RFT]||[],
   x=>[esc(x.record_key),esc(x.data.template||''),esc(x.data.description||''),F.filter(f=>f.data.form_template===x.record_key).length+' '+B(P.tpl===x.record_key?'Hide forms':'Forms','rstpl',{sm:1,id:x.record_key})],'ft','No form template yet.');
  if(P.tpl)h+='<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar" style="padding:10px 12px"><b>Forms of '+esc(P.tpl)+'</b><span style="flex:1"></span>'+(xBtn(r,'Add')?B('Add form','rsadd',{sm:1,i:'plus',id:'form'}):'')+'</div>'+
   xTable([['Code'],['Form'],['Kind'],['Filled in at'],['Sections',1],['Fields',1],['Status'],['']],F.filter(f=>f.data.form_template===P.tpl).sort((a,b)=>(+a.data.order||0)-(+b.data.order||0)).map(x=>{const S2=J(x.data.sections);return '<tr><td>'+esc(x.record_key)+'</td><td>'+esc(x.data.form||'')+'</td><td>'+esc(x.data.form_type||'')+'</td><td>'+esc(x.data.filled_in||'')+'</td><td class="r">'+S2.length+'</td><td class="r">'+S2.reduce((n,s)=>n+(s.fields||[]).length,0)+'</td><td>'+chipFor(x.status)+'</td><td style="white-space:nowrap">'+B('Open','rsopen',{sm:1,id:'form|'+x.id})+(xBtn(r,'Edit')?' '+B(x.status==='Active'?'Make inactive':'Make active','rsst',{sm:1,id:'form|'+x.id}):'')+'</td></tr>'}),'No form yet.')+'</section>';
  if(E)h+=E.kind==='form'?ftForm(E,P):box(E.id?'Form Template '+esc(E.code):'New form template','<div class="fg">'+head(E)+I('template',E.template,'Template name *')+'</div>'+T('description',E.description,'Description'));
  return h}
 ACT.rstpl=k=>{const P=xp(RFT);P.tpl=P.tpl===k?'':k;render()};

 /* ---------- Recruitment Template: the steps and the forms of a step ---------- */
 SRC.rt={r:RTP,page:RTP,blank:()=>({code:'',template:'',default:'No',form_template:'',steps:[]}),in:d=>({code:d.code||'',template:d.template||'',default:d.default||'No',form_template:d.form_template||'',steps:J(d.steps).map(s=>({step:s.step,forms:s.forms||[]}))}),
  out:E=>({code:E.code,template:E.template,default:E.default,form_template:E.form_template,steps:JSON.stringify(E.steps.map(s=>({step:s.step,forms:s.forms})))})};
 CHG.rsform=el=>{const s=ED().steps[+el.dataset.i],c=el.value;s.forms=el.checked?s.forms.concat(c):s.forms.filter(x=>x!==c)};
 function rtPage(r){const P=xp(r);if(!xLoad(r,p=>load(p,[RTP,RFT,RF])))return xWait(r,'Recruitment Template');const E=P.ed;
  let h=list(r,'Recruitment Template','The steps of the recruitment process in order, and the forms a candidate fills in at a step.',['Code','Template','Default','Form Template','Process'],P.rows[RTP]||[],
   x=>[esc(x.record_key),esc(x.data.template||''),esc(x.data.default||'No'),esc(x.data.form_template||''),esc(J(x.data.steps).map(s=>s.step).join(' → '))],'rt','No recruitment template yet.');
  if(E){const forms=(P.rows[RF]||[]).filter(f=>f.status==='Active'&&f.data.form_template===E.form_template);
   h+=box(E.id?'Recruitment Template '+esc(E.code):'New recruitment template','<div class="fg">'+head(E)+I('template',E.template,'Template name *')+Sl('default',E.default,['No','Yes'],'Default')+
    Sl('form_template',E.form_template,[['','—']].concat(opt(P.rows[RFT]||[],E.form_template)),'Form Template *',1)+'</div><h4 style="margin:14px 0 4px">Steps</h4>'+
    xTable([['#'],['Step'],['Forms at this step'],['']],E.steps.map((s,i)=>'<tr><td>'+(i+1)+'</td><td>'+Sl('steps.'+i+'.step',s.step,[['','—']].concat(STEPS),'')+'</td><td>'+(forms.map(f=>'<label class="small" style="margin-right:10px"><input type="checkbox" data-chg="rsform" data-i="'+i+'" value="'+esc(f.record_key)+'"'+(s.forms.includes(f.record_key)?' checked':'')+dis()+'> '+esc(f.data.form||f.record_key)+'</label>').join('')||'<span class="mut small">Choose the Form Template first.</span>')+'</td><td style="white-space:nowrap">'+mv('steps',i)+'</td></tr>'),'No step yet.')+
    (ro()?'':B('Add step','rsop',{sm:1,i:'plus',id:'add|steps|step'})))}
  return h}

 /* ---------- Interview Template: the score guide and the competencies ---------- */
 SRC.it={r:RIT,page:RIT,blank:()=>({code:'',template:'',default:'No',lowest_score:'1',highest_score:'4',pass_above:'',kiv_above:'',note_length:'20',guide:[],crit:[NEW.crit()]}),
  in:d=>({code:d.code||'',template:d.template||'',default:d.default||'No',lowest_score:nn(d.lowest_score),highest_score:nn(d.highest_score),pass_above:nn(d.pass_above),kiv_above:nn(d.kiv_above),note_length:nn(d.note_length),
   guide:J(d.score_guide).map(g=>({score:nn(g.score),label:g.label,description:g.description})),crit:J(d.criteria).map(c=>({competency:c.competency,weight:nn(c.weight)}))}),
  out:E=>({code:E.code,template:E.template,default:E.default,lowest_score:E.lowest_score,highest_score:E.highest_score,pass_above:E.pass_above,kiv_above:E.kiv_above,note_length:E.note_length,
   score_guide:JSON.stringify(E.guide.map(g=>({score:nul(g.score),label:g.label,description:g.description}))),criteria:JSON.stringify(E.crit.map(c=>({competency:c.competency,weight:nul(c.weight)})))})};
 function itPage(r){const P=xp(r);if(!xLoad(r,p=>load(p,[RIT,RIC])))return xWait(r,'Interview Template');const E=P.ed,cn=k=>String(k).split('|').filter(Boolean).join(' - ');
  let h=list(r,'Interview Template','The scale of the scores, when to suggest Pass or Keep In View, and the competencies the interviewer scores.',['Code','Template','Default','Scale','Competencies'],P.rows[RIT]||[],
   x=>[esc(x.record_key),esc(x.data.template||''),esc(x.data.default||'No'),esc((x.data.lowest_score||'')+'–'+(x.data.highest_score||'')),String(J(x.data.criteria).length)],'it','No interview template yet.');
  if(E)h+=box(E.id?'Interview Template '+esc(E.code):'New interview template','<div class="fg">'+head(E)+I('template',E.template,'Template name *')+Sl('default',E.default,['No','Yes'],'Default')+
   I('lowest_score',E.lowest_score,'Lowest score *')+I('highest_score',E.highest_score,'Highest score *')+I('pass_above',E.pass_above,'Suggest "Pass" when the average is above')+I('kiv_above',E.kiv_above,'Suggest "Keep In View" when the average is above')+I('note_length',E.note_length,'Least characters of the note *')+'</div>'+
   '<h4 style="margin:14px 0 4px">Score guide</h4>'+xTable([['Score'],['Label'],['Description'],['']],E.guide.map((g,i)=>'<tr><td>'+I('guide.'+i+'.score',g.score,'','width:70px')+'</td><td>'+I('guide.'+i+'.label',g.label,'','width:140px')+'</td><td><textarea rows="2" style="width:100%;min-width:320px" data-chg="rs" data-p="guide.'+i+'.description" aria-label="Description"'+dis()+'>'+esc(g.description||'')+'</textarea></td><td style="white-space:nowrap">'+mv('guide',i)+'</td></tr>'),'No guide yet.')+(ro()?'':B('Add score','rsop',{sm:1,i:'plus',id:'add|guide|guide'}))+
   '<h4 style="margin:14px 0 4px">Competencies</h4>'+xTable([['#'],['Competency (Interview Competency)'],['Weight'],['']],E.crit.map((c,i)=>'<tr><td>'+(i+1)+'</td><td>'+Sl('crit.'+i+'.competency',c.competency,[['','—']].concat((P.rows[RIC]||[]).filter(x=>x.status==='Active'||x.record_key===c.competency).map(x=>[x.record_key,cn(x.record_key)])),'')+'</td><td>'+I('crit.'+i+'.weight',c.weight,'','width:90px')+'</td><td style="white-space:nowrap">'+mv('crit',i)+'</td></tr>'),'No competency yet.')+(ro()?'':B('Add competency','rsop',{sm:1,i:'plus',id:'add|crit|crit'})));
  return h}

 /* ---------- MCU Template: the examinations ---------- */
 SRC.mt={r:RMT,page:RMT,blank:()=>({code:'',template:'',default:'No',items:[NEW.item()]}),in:d=>({code:d.code||'',template:d.template||'',default:d.default||'No',items:J(d.items).map(x=>({examination:x.examination,age_above:nn(x.age_above)}))}),
  out:E=>({code:E.code,template:E.template,default:E.default,items:JSON.stringify(E.items.map(x=>({examination:x.examination,age_above:nul(x.age_above)})))})};
 function mtPage(r){const P=xp(r);if(!xLoad(r,p=>load(p,[RMT])))return xWait(r,'MCU Template');const E=P.ed;
  let h=list(r,'MCU Template','The examinations of the medical check up; an examination may be only for candidates above an age.',['Code','Template','Default','Examinations'],P.rows[RMT]||[],x=>[esc(x.record_key),esc(x.data.template||''),esc(x.data.default||'No'),String(J(x.data.items).length)],'mt','No MCU template yet.');
  if(E)h+=box(E.id?'MCU Template '+esc(E.code):'New MCU template','<div class="fg">'+head(E)+I('template',E.template,'Template name *')+Sl('default',E.default,['No','Yes'],'Default')+'</div>'+
   '<h4 style="margin:14px 0 4px">Examinations</h4>'+xTable([['#'],['Examination'],['Only above the age'],['']],E.items.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+I('items.'+i+'.examination',x.examination,'','min-width:360px')+'</td><td>'+I('items.'+i+'.age_above',x.age_above,'','width:80px')+'</td><td style="white-space:nowrap">'+mv('items',i)+'</td></tr>'),'No examination yet.')+
   (ro()?'':B('Add examination','rsop',{sm:1,i:'plus',id:'add|items|item'})));
  return h}
 const PAGES={[RFT]:ftPage,[RTP]:rtPage,[RIT]:itPage,[RMT]:mtPage},setP=()=>Object.keys(PAGES).forEach(r=>{SRVX[r]=PAGES[r]});setP();
 {const _l=srvLists;srvLists=async function(){const out=await _l.apply(this,arguments);setP();return out}}}
