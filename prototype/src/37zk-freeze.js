/* ===== Data lock: a new program version does not change the saved data =====
 * It is on as soon as a payroll calculated here is posted (the recorded history does not count).
 * 1. Opening the page: the data updates of a program version may only add new tables. Everything that was already saved
 *    (employees, masters, settings, transactions, loans, payroll results …) is put back when an update changes it, and
 *    nothing is written to the storage before that check. A change the user agreed to is listed in
 *    prototype/uat/update.json: approved:[{id, keys:['/table', …]}]; it is let through once. Payroll results never are.
 * 2. The first data can never replace it, and Start UAT is blocked.
 * 3. A copy is kept in this browser before the first use of a new program version and before a backup is restored. */
const FRZ={loading:false,want:false,back:[],snaps:[]};
const frzOn=db=>!!db&&(db.payruns||[]).some(r=>(r.rows||[]).some(x=>x.is_posted==='Yes'&&!(x.calc&&x.calc.hist)));
const FRZDATA=new Set(['__x','__uat','__openPer','__loanBak','__oidBak','__updraft']),FRZNEVER=new Set(['payruns','thr']);
const frzFlag=k=>k.startsWith('__')&&!FRZDATA.has(k);
const _save37zk=save;save=function(){if(FRZ.loading){FRZ.want=true;return}return _save37zk.apply(this,arguments)};

/* copies in the same browser storage, next to the data */
function frzCopy(why,raw){if(!STORE.idb||!STORE.db||!raw)return;try{const t=STORE.db.transaction('kv','readwrite'),o=t.objectStore('kv'),q=o.get('copies');
  q.onsuccess=()=>{const L_=q.result||[],id='copy-'+Date.now();o.put(raw,id);L_.unshift({id,why,at:new Date().toLocaleString('en-GB'),size:raw.length});L_.splice(3).forEach(x=>o.delete(x.id));o.put(L_,'copies');FRZ.snaps=L_};
  t.onabort=()=>console.error('copy not kept',t.error)}catch(e){console.error(e)}}
function frzList(){if(!STORE.idb||!STORE.db)return;try{const q=STORE.db.transaction('kv').objectStore('kv').get('copies');q.onsuccess=()=>{const n=(q.result||[]).length!==FRZ.snaps.length;FRZ.snaps=q.result||[];if(n&&S.v==='/uat_data')render()}}catch(e){}}
ACT.frzdl=id=>{try{const q=STORE.db.transaction('kv').objectStore('kv').get(id);q.onsuccess=()=>{if(!q.result){toast('This copy is no longer kept.','err');return}const s=JSON.parse(q.result),x=FRZ.snaps.find(c=>c.id===id)||{};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'Informance HRIS',env:UAT_ENV,at:x.at,db:s.DB})],{type:'application/json'}));a.download='hris_copy_'+String(x.at||'').replace(/[^\d]+/g,'-')+'.json';a.click()}}catch(e){toast(String(e.message||e),'err')}};
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('change',e=>{if(e.target&&e.target.id==='uatfile'&&e.target.files&&e.target.files[0])frzCopy('Before a backup was restored',STORE.raw)},true);

/* the load chain of every earlier file runs inside this check */
let frzInner=load;
load=function(){let raw=null,txt=null;if(IS_UAT)try{txt=storeGet();raw=(JSON.parse(txt||'null')||{}).DB||null}catch(e){raw=null}
 if(!frzOn(raw))return frzInner.apply(this,arguments);
 FRZ.loading=true;FRZ.want=false;FRZ.back=[];let ok;try{ok=frzInner.apply(this,arguments)}finally{FRZ.loading=false}
 if(!ok)return ok;
 const U=typeof UAT_UPD!=='undefined'&&UAT_UPD?UAT_UPD:{},done=raw.__approved||{},ap=[].concat(U.approved||[]).filter(a=>a&&a.id&&!done[a.id]),free=new Set(ap.flatMap(a=>a.keys||[]).filter(k=>!FRZNEVER.has(k)));
 Object.keys(raw).forEach(k=>{if(frzFlag(k)||k==='audit'||free.has(k))return;if(DB[k]===undefined||JSON.stringify(DB[k])!==JSON.stringify(raw[k])){FRZ.back.push(k);DB[k]=raw[k]}});
 if((DB.audit||[]).length<(raw.audit||[]).length||FRZ.back.length)DB.audit=raw.audit;
 /* an update that was put back is not marked as done */
 if(FRZ.back.length)Object.keys(DB).forEach(k=>{if(!frzFlag(k))return;if(raw[k]===undefined)delete DB[k];else DB[k]=raw[k]});
 const B_=typeof UAT_BUILD!=='undefined'?UAT_BUILD:'',fresh=B_&&DB.__build!==B_;
 if(ap.length)DB.__approved=Object.assign({},DB.__approved,...ap.map(a=>({[a.id]:nowS()})));
 if(fresh){frzCopy('Before program version '+B_,txt);DB.__build=B_}
 if(typeof indReset37==='function')indReset37();syncPeriod();
 if(FRZ.back.length)console.warn('Data lock: not changed by the program update:',FRZ.back.join(', '));
 if(FRZ.want||fresh||ap.length)save();return ok};

const _uatstartok37zk=ACT.uatstartok;ACT.uatstartok=function(){if(frzOn(DB)){S.modal=null;render();toast('The data is locked: a payroll is posted. Nothing was cleared.','err');return}return _uatstartok37zk.apply(this,arguments)};
/* "Reset sample data" in the profile menu is only for the review version: here it would delete all data */
if(IS_UAT){const no=()=>{S.modal=null;render();toast('Reset sample data is not available here. Nothing was deleted.','err')};ACT.reset=no;ACT.resetok=no;
 const _prof37zk=profDD;profDD=function(){return _prof37zk.apply(this,arguments).replace(/<button class="mi" data-act="reset">[\s\S]*?<\/button>/,'')}}
const _vuat37zk=V.uat;V.uat=function(){const h=_vuat37zk.apply(this,arguments);if(!IS_UAT)return h;if(!FRZ.asked){FRZ.asked=1;setTimeout(frzList,0)}
 return h+'<section class="card" style="overflow:hidden;margin-top:16px"><div class="tbar"><div><b>Data lock: '+(frzOn(DB)?'ON':'off')+'</b><div class="mut small">'+(frzOn(DB)?'New program versions do not change the saved data. Only your own work changes it.':'It turns on when the first payroll calculated here is posted.')+(FRZ.back.length?' Kept as it was at the last start: '+esc(FRZ.back.join(', ')):'')+'</div></div></div>'+
  (FRZ.snaps.length?'<div class="tw"><table><thead><tr><th>Automatic copy in this browser</th><th>Made at</th><th class="r">Size (MB)</th><th></th></tr></thead><tbody>'+FRZ.snaps.map(x=>'<tr><td>'+esc(x.why)+'</td><td>'+esc(x.at)+'</td><td class="r num">'+(x.size/1e6).toFixed(1)+'</td><td>'+B('Download','frzdl',{sm:1,i:'dl',id:x.id})+'</td></tr>').join('')+'</tbody></table></div>':'')+
  '<p class="mut small" style="padding:10px 16px 14px;margin:0">These copies are lost when the site data of this browser is cleared. Keep downloading a full backup and store it outside this computer.</p></section>'};
