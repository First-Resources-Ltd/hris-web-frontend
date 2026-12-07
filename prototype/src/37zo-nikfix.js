/* ===== Correct the employee IDs of new hires =====
 * Posting used to replace the ID of the file with an automatic ID (fixed in 15-policy.js). UAT_UPD.nikfix.map = [{nama, tgl, nik}]
 * of the uploaded file. Nothing changes by itself: an Administrator sees every old and new ID first and then confirms.
 * The ID is replaced everywhere at once, or nothing changes. The audit keeps the old IDs, because it is a history.
 * It is refused when an old ID is already in a payroll or THR: those records are never changed here. */
const NKF=()=>IS_UAT&&typeof UAT_UPD!=='undefined'&&UAT_UPD&&UAT_UPD.nikfix&&Array.isArray(UAT_UPD.nikfix.map)?UAT_UPD.nikfix:null,NKFSKIP=new Set(['audit','payruns','thr','__updraft','__upd']);
function nkfPlan(){const F=NKF(),out=[];if(!F)return out;const R=DB['/new_employee']||[],nm=s=>String(s||'').toUpperCase().replace(/\s+/g,' ').trim();
 F.map.forEach(m=>{const L_=R.filter(r=>nm(r.nama)===nm(m.nama)&&r.tanggal_lahir===m.tgl&&!/cancel|reject/i.test(r.status||''));if(!L_.length)return;
  const x={nama:m.nama,nik:m.nik,old:'',r:L_[0],why:''};out.push(x);if(L_.length>1){x.why='There are '+L_.length+' New Employee records of this person.';return}
  if(x.r.status!=='Posted'){x.old=String(x.r.nik_manual||'');x.open=1}
  else{x.old=String(x.r.__created||x.r.nik_manual||'');const e=EMP().find(y=>y.nik===x.old);if(!e||e.tanggal_lahir!==m.tgl){x.why='The posted employee is not found.';return}}
  if(x.old===m.nik){x.same=1;return}
  const u=EMP().find(y=>y.nik===m.nik);if(u||(DB.__x||{})[m.nik]){x.why='The ID of the file is already used'+(u?' by '+u.nama:'')+'.';return}
  const other=R.find(y=>y!==x.r&&String(y.nik_manual||'')===m.nik&&!/cancel|reject/i.test(y.status||''));if(other){x.why='The ID of the file is already reserved by '+other.nama+'.';return}
  if(!x.open){const p=(DB.payruns||[]).filter(q=>(q.rows||[]).some(z=>z.nik===x.old)).map(q=>pfmt(q.period)+((q.rows.find(z=>z.nik===x.old)||{}).is_posted==='Yes'?' (posted)':'')),t=(DB.thr||[]).some(q=>(q.rows||[]).some(z=>z.nik===x.old));
   if(p.length||t)x.why='The old ID is already in '+[p.length?'payroll '+p.join(', '):'',t?'THR':''].filter(Boolean).join(' and ')+'. Cancel that process first (Unpost, then Ungenerate).'}});
 const todo=out.filter(x=>!x.same&&!x.why),olds=new Set(todo.filter(x=>!x.open).map(x=>x.old));todo.forEach(x=>{if(olds.has(x.nik))x.why='The ID of the file is also an old ID of this list.';if(todo.some(y=>y!==x&&y.nik===x.nik))x.why='This ID is in the list twice.'});
 return out}
/* every text and key with an old ID; only whole numbers, so a longer number never changes */
function nkfSwap(o,re,M){if(typeof o==='string')return o.replace(re,x=>M.get(x));if(Array.isArray(o))return o.map(x=>nkfSwap(x,re,M));
 if(o&&typeof o==='object'){const n={};Object.keys(o).forEach(k=>{const q=k.replace(re,x=>M.get(x));if(Object.prototype.hasOwnProperty.call(n,q))throw new Error('key '+q+' is used twice');n[q]=nkfSwap(o[k],re,M)});return n}return o}
function nkfBuild(todo){const P=todo.filter(x=>!x.open),M=new Map(P.map(x=>[x.old,x.nik])),next={};if(!M.size)return {next,n:0};const re=new RegExp('(?<!\\d)(?:'+[...M.keys()].join('|')+')(?!\\d)','g');let n=0;
 Object.keys(DB).forEach(k=>{if(NKFSKIP.has(k))return;const a=JSON.stringify(DB[k]);if(a===undefined||a.search(re)<0)return;const v=nkfSwap(JSON.parse(a),re,M),b=JSON.stringify(v);if(b!==a){n+=(a.match(re)||[]).length;next[k]=v}});return {next,n,M,re}}
async function nkfApply(){const A=nkfPlan(),todo=A.filter(x=>!x.same);if(!todo.length)throw new Error('There is nothing to correct.');if(todo.some(x=>x.why))throw new Error('First solve the problems in the list.');
 const {next,n,M,re}=nkfBuild(todo),n0=EMP().length,raw=storeGet(),keep={};
 /* check the result before anything is changed */
 if(M){const E=next['/personal_data_center']||[];if(E.length!==n0||new Set(E.map(e=>e.nik)).size!==n0||[...M.values()].some(v=>E.filter(e=>e.nik===v).length!==1))throw new Error('The check of the new employee IDs failed.');
  for(const k of Object.keys(next)){re.lastIndex=0;if(re.test(Object.keys(next[k]||{}).join(' '))||JSON.stringify(next[k]).split('"').some(s=>{re.lastIndex=0;return re.test(s)&&!/^[:,\[{]/.test(s)}))throw new Error('An old ID is still in '+k+'.')}}
 frzCopy('Before the employee IDs were corrected',raw);
 Object.keys(next).forEach(k=>{keep[k]=DB[k];DB[k]=next[k]});const ids=todo.filter(x=>x.open).map(x=>String(x.r.id)),was={};(DB['/new_employee']||[]).forEach(r=>{const x=todo.find(y=>y.open&&String(y.r.id)===String(r.id));if(x){was[r.id]=r.nik_manual;r.nik_manual=x.nik}});
 const au=(DB.audit||[]).slice(),up=DB.__upd;DB.__upd=Object.assign({},DB.__upd,{[NKF().id]:{at:nowS(),n:todo.length}});
 audit({action:'Update',route:'/personal_data_center',record:'Employee IDs of new hires',detail:todo.length+' employee IDs changed to the ID of the New Employee file ('+n+' places): '+todo.map(x=>(x.old||'(empty)')+' → '+x.nik).join(', ')});
 if(typeof indReset37==='function')indReset37();save();if(STORE.idb&&!await storeIdle()){Object.keys(keep).forEach(k=>{DB[k]=keep[k]});(DB['/new_employee']||[]).forEach(r=>{if(ids.includes(String(r.id)))r.nik_manual=was[r.id]});DB.audit=au;DB.__upd=up;throw new Error('The data could not be saved. Nothing was changed: reload this page and use only one HRIS tab.')}
 return {done:todo.length,places:n}}
ACT.nkfopen=()=>{const A=nkfPlan().filter(x=>!x.same),bad=A.filter(x=>x.why).length;openModal({k:'nikfix',A,bad,busy:0})};
ACT.nkfgo=async()=>{const M=S.modal;if(!M||M.k!=='nikfix'||M.busy||!isAdm())return;M.busy=1;M.err='';render();
 try{const r=await nkfApply();S.modal=null;render();toast(r.done+' employee IDs are corrected. The page is reloaded.');setTimeout(()=>location.reload(),1500)}catch(x){console.error(x);if(S.modal===M){M.busy=0;M.err=x.message;M.A=nkfPlan().filter(z=>!z.same);M.bad=M.A.filter(z=>z.why).length;render()}}};
const _modal37nkf=modalHtml;modalHtml=function(){const M=S.modal;if(!M||M.k!=='nikfix')return _modal37nkf.apply(this,arguments);const n=M.A.length;
 return '<div class="ov c"><div class="md" role="dialog" aria-modal="true" aria-labelledby="mdt" style="width:min(860px,100%)"><div class="mh"><h2 style="font-size:18px;font-weight:700" id="mdt">Correct '+n+' employee IDs</h2>'+
  '<p style="margin:6px 0 10px">Posting gave these new employees an automatic ID. This changes it to the ID of your New Employee file, in all data of the employee at once: salary, SK, bank account, tax, BPJS, leave and other records. A copy of the data is kept first. The audit keeps the old IDs.</p>'+
  (M.bad?'<p class="rv-note bad">'+ic('info',16)+'<span>'+M.bad+' of '+n+' cannot be changed yet. Nothing is changed until every row is ready.</span></p>':'')+(M.err?'<div class="err" role="alert" style="margin:0 0 8px">'+esc(M.err)+'</div>':'')+
  '<div class="tw" style="max-height:min(420px,50vh);overflow:auto"><table><thead><tr><th>Name</th><th>ID now</th><th>ID in the file</th><th>Status</th></tr></thead><tbody>'+M.A.map(x=>'<tr><td>'+esc(x.nama)+'</td><td>'+esc(x.old||'—')+'</td><td><b>'+esc(x.nik)+'</b></td><td>'+(x.why?'<span class="chip c-ba">'+esc(x.why)+'</span>':'<span class="chip c-ok">'+(x.open?'Not posted yet':'Ready')+'</span>')+'</td></tr>').join('')+'</tbody></table></div></div>'+
  '<div class="mf">'+B('Cancel','mclose',{dis:M.busy})+B(M.busy?'Please wait…':'Correct '+n+' employee IDs','nkfgo',{p:1,i:'check',dis:M.busy||M.bad||!n||!isAdm()})+'</div></div></div>'};
const _page37nkf=page;page=function(){const h=_page37nkf.apply(this,arguments);if(!S.auth||typeof h!=='string'||!['/new_employee','/personal_data_center','/employee_termination','/trn_pelanggaran'].includes(S.v)||!isAdm())return h;
 const n=nkfPlan().filter(x=>!x.same).length;if(!n)return h;const b='<div class="rv-ban bad">'+ic('info',18)+'<span><b>'+n+' new employees have another ID than your New Employee file</b><br><span class="small">Correct the IDs before you generate payroll or add other data of these employees.</span></span><span style="flex:1"></span>'+B('Review and correct','nkfopen',{p:1})+'</div>',i=h.search(/<div class="(card|rv-ban)[ "]/);return i<0?b+h:h.slice(0,i)+b+h.slice(i)};
