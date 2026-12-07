/* ===== Temporary UAT mode on port 3200 =====
 * Only used by scripts/build-hris-server.mjs, after all screens of port 3100. The screens calculate as on port 3100; the
 * data are kept in the database of this computer (uat_records), encrypted, instead of in the browser.
 *  - The server checks the sign-in and only lets an Administrator in.
 *  - Only the parts that changed are sent, all together or not at all, and only on top of the newest revision. When
 *    another window saved first, nothing is overwritten: this page stops saving and must be reloaded.
 *  - A failed save stays visible and is tried again with the same request, so it is never saved twice. */
const SU={me:null,rev:0,saved:new Map(),want:null,sending:null,busy:false,last:0,sent:0,size:0,leaving:false,retry:0};
const SUKEY='hris-last-activity',SUMAX=3e6;

/* ---------- requests ---------- */
async function suApi(method,path,body){let r,j=null;
 try{r=await fetch('/hris-api/'+path,{method,credentials:'same-origin',cache:'no-store',redirect:'error',headers:Object.assign({Accept:'application/json'},method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':(SU.me||{}).csrf_token||''}),body:method==='GET'?undefined:body||'{}'});j=await r.json()}
 catch(x){const e=new Error('the HRIS server cannot be reached');e.status=0;throw e}
 if(r.ok&&j&&j.success)return j.data;
 const e=new Error((j&&j.message)||'the HRIS server gave an error');e.status=r.status;e.code=j&&j.code;throw e}

/* ---------- parts: every list is one record, and every payroll month is one record ---------- */
function suParts(){const M=new Map(),put=(c,p,v)=>{const s=JSON.stringify({v});if(s!=='{}')M.set(c+'|'+p,s)};
 Object.keys(DB).forEach(k=>{if(k!=='payruns'){put(k,'',DB[k]);return}
  const R=DB.payruns,P=Array.isArray(R)?R.map(r=>r&&r.period):null;
  if(!P||!P.every(p=>/^\d{4}-\d\d$/.test(p))||new Set(P).size!==P.length){put(k,'',R);return}
  put(k,'months',P);R.forEach(r=>put(k,r.period,r))});return M}
function suJoin(M){const db={},P={};M.forEach((s,key)=>{const i=key.lastIndexOf('|'),c=key.slice(0,i),p=key.slice(i+1),o=JSON.parse(s);if(!('v' in o))return;if(p==='')db[c]=o.v;else (P[c]=P[c]||{})[p]=o.v});
 if(P.payruns){if('payruns' in db)throw new Error('the payroll is stored twice');db.payruns=P.payruns.months.map(m=>{if(!P.payruns[m])throw new Error('payroll '+m+' is missing');return P.payruns[m]})}return db}

/* ---------- save: the same names as on port 3100, so every screen uses them ---------- */
storeGet=()=>JSON.stringify({v:VER,DB:suJoin(SU.saved)});
storeSet=function(){if(!STORE.ready)return;if(STORE.stale){suShow();return}
 if(!EMP().length){storeFail(new Error('the list of employees is empty, so nothing was sent'));return}
 SU.want=suParts();STORE.next='';if(!SU.busy&&!STORE.err)Promise.resolve().then(storeFlush)};
function suShow(){if(STORE.stale)storeMsg('THIS PAGE DOES NOT SAVE ANY MORE: the data was changed in another HRIS window or tab. Reload this page (F5), check your last change and use only one HRIS tab.');
 else if(STORE.err)storeMsg(/sign|session/i.test(STORE.err)?'NOT SAVED: your session ended. Do not close or reload this page. Sign in again at '+location.origin+'/?account=1 in a new tab; the changes of this page are then saved.':'NOT SAVED: '+STORE.err+'. Do not close or reload this page. HRIS tries again by itself.');
 else storeMsg('')}
storeFail=function(e){STORE.err=String((e&&(e.message||e.name))||e||'unknown error');suShow()};
const suDirty=()=>!!(SU.want||SU.sending||SU.busy);
storeFlush=async function(){if(SU.busy||STORE.stale||!STORE.ready)return;
 if(!SU.sending){const W=SU.want;SU.want=null;if(!W){STORE.next=null;return}
  const set=[],now=new Map();W.forEach((s,key)=>{if(SU.saved.get(key)!==s){set.push(key);now.set(key,s)}});
  /* a list that no longer exists stays as an empty record */
  SU.saved.forEach((s,key)=>{if(!W.has(key)&&s!=='{}'){set.push(key);now.set(key,'{}')}});
  if(!set.length){STORE.next=null;return}
  SU.sending={now,body:JSON.stringify({rev:SU.rev,request:crypto.randomUUID(),set:set.map(key=>{const i=key.lastIndexOf('|');return {collection:key.slice(0,i),part:key.slice(i+1),data:now.get(key)}})})}}
 SU.busy=true;STORE.pending++;let again=false;
 try{if(STORE.err){const me=await suApi('GET','auth/me');if(me.user_id!==SU.me.user_id){const e=new Error('another user is signed in now; sign in again as '+SU.me.user_id);e.status=401;throw e}SU.me=me}
  const r=await suApi('POST','uat/save',SU.sending.body);SU.sending.now.forEach((s,k)=>SU.saved.set(k,s));SU.rev=r.rev;SU.sending=null;SU.sent=Date.now();
  STORE.err='';STORE.at=new Date().toLocaleString('en-GB');STORE.rev=SU.rev;SU.size=0;SU.saved.forEach(s=>{SU.size+=s.length});STORE.size=SU.size;suShow();again=true}
 catch(e){console.error('save',e.status,e.code||'');if(e.status===409&&e.code==='CHANGED'){STORE.stale=true;SU.sending=null;SU.want=null;suShow()}else storeFail(e.status===401?Object.assign(new Error('sign in again ('+e.message+')')):e)}
 finally{SU.busy=false;STORE.pending--;if(!SU.want&&!SU.sending)STORE.next=null}
 if(again&&SU.want)await storeFlush()};
/* saved, or the reason why not is on the screen */
storeIdle=()=>new Promise(ok=>{const f=()=>STORE.err||STORE.stale?ok(false):!suDirty()?ok(true):setTimeout(f,40);f()});
setInterval(()=>{if(STORE.err&&!STORE.stale&&(SU.sending||SU.want)&&!SU.busy&&Date.now()-SU.retry>8000){SU.retry=Date.now();storeFlush()}},2000);
addEventListener('beforeunload',e=>{if(!SU.leaving&&(suDirty()||STORE.err)){e.preventDefault();e.returnValue=''}});

/* ---------- session: the same rules as the sign-in page ---------- */
const suShared=()=>{try{return +window.localStorage.getItem(SUKEY)||0}catch(e){return 0}};
const suIdleFor=()=>Date.now()-Math.max(SU.last,suShared());
function suLeave(){SU.leaving=true;document.getElementById('root').innerHTML='';document.getElementById('ov').innerHTML='';location.replace('/')}
const suGone=()=>{if(suDirty()||STORE.err){storeFail(new Error('sign in again'));return}suLeave()};
function suActive(){if(!SU.me)return;const now=Date.now();if(now-SU.last<1000)return;if(SU.last&&suIdleFor()>=SU.me.idle_minutes*60000){suIdle();return}
 SU.last=now;try{window.localStorage.setItem(SUKEY,String(now))}catch(e){}
 if(now-SU.sent>Math.min(60000,SU.me.idle_minutes*20000)){SU.sent=now;suApi('GET','auth/me').then(m=>{if(m.user_id!==SU.me.user_id||m.must_change_password)suGone();else SU.me=m}).catch(e=>{if(e.status===401)suGone()})}}
async function suIdle(){if(!SU.me||suDirty()||STORE.err||SU.leaving||suIdleFor()<SU.me.idle_minutes*60000)return;
 try{await suApi('POST','auth/logout')}catch(e){if(e.status===0)return}suLeave()}
['pointerdown','keydown','scroll','touchstart'].forEach(e=>addEventListener(e,suActive,{passive:true,capture:true}));setInterval(suIdle,5000);
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
ACT.logout=async()=>{if(!await storeIdle()){toast('You are still signed in: the last change is not saved yet.','err');return}
 try{await suApi('POST','auth/logout')}catch(e){if(e.status!==401){toast('You are still signed in: '+esc(e.message)+'.','err');return}}suLeave()};
ACT.umswitch=ACT.logout;ACT.pwd=async()=>{if(await storeIdle()){SU.leaving=true;location.assign('/?account=1')}else toast('First wait until the last change is saved.','err')};
/* passwords belong to the server; the users in User Manager are only used for the screens */
ACT.umupwd=()=>toast('On port 3200 the password is changed on the sign-in page (profile menu › Change Password). Only an Administrator can sign in during this UAT.','err');
const _umuaddSu=ACT.umuadd;if(_umuaddSu)ACT.umuadd=function(){const r=_umuaddSu.apply(this,arguments);toast('This user cannot sign in on port 3200 yet: only the Administrator can, during this UAT.','err');return r};

/* ---------- data page ---------- */
const suNo=()=>{S.modal=null;render();toast('This is not available on port 3200. Nothing was changed.','err')};
ACT.uatres=ACT.uatstart=ACT.uatstartok=ACT.reset=ACT.resetok=suNo;
window.addEventListener('change',e=>{if(e.target&&e.target.id==='uatfile'){e.stopImmediatePropagation();e.target.value='';suNo()}},true);
const _vuatSu=V.uat;V.uat=function(){return _vuatSu.apply(this,arguments).split('Saved in this browser').join('Saved in the database of this computer, revision '+SU.rev).split('Uploaded data stays in this browser through every new version').join('Uploaded data stays in the database of this computer')
 .replace(/ · [\d.,]+ MB/,' · '+fmtN(Math.round(SU.size/1e5)/10)+' MB').replace(/<button[^>]*data-act="uatres"[\s\S]*?<\/button>/,'').replace(/<p class="mut small"[^>]*>These copies are lost[\s\S]*?<\/p>/,'')};
document.title='HRIS 3200 · UAT (database)';

/* ---------- start ---------- */
async function suLoad(){for(let n=0;n<3;n++){const st=await suApi('GET','uat/state'),name=new Map(st.records.map(r=>[r.id,r.collection+'|'+r.part])),M=new Map();let ok=true;
  if(!st.rev)throw new Error('The UAT data is not filled yet.');
  for(let i=0;i<st.records.length&&ok;){const ids=[];let size=0;while(i<st.records.length&&ids.length<200&&(!ids.length||size+ +st.records[i].size<SUMAX)){ids.push(st.records[i].id);size+= +st.records[i].size;i++}
   const r=await suApi('GET','uat/records?ids='+ids.join(','));if(r.rev!==st.rev){ok=false;break}r.records.forEach(x=>M.set(name.get(x.id),x.data));if(r.records.length!==ids.length)throw new Error('A part of the data is missing.')}
  if(ok&&M.size===st.records.length){SU.rev=st.rev;SU.saved=M;M.forEach(s=>{SU.size+=s.length});return}}
 throw new Error('The data is being changed in another window. Try again.')}
function suUser(){umSeed();const id=SU.me.user_id,g=DB.um.groups.find(x=>x.type==='Administrator');let u=umUser(id),n=0;
 if(!u){const e=empAny(id)||{};u={uid:id,nama:SU.me.name,nik:e.nik||'',group:g?g.kode:'ADM',adminView:'All Group',email:'',initiator:'System',status:'Active',failed:0,exMenu:[],exMenuRel:[],exData:{add:{loc:[],jl:[]},rem:{loc:[],jl:[]}},index:{},created_at:nowS()};DB.um.users.push(u);n=1}
 CURU=u.uid;S.auth=true;return n}
/* the same as in 99-boot.js, which is not used here */
function bootRun(){S.open.add('g:emp');openPath(S.v);render()}
async function suBoot(){const root=document.getElementById('root');root.innerHTML='<p role="status" style="padding:40px;font:15px system-ui,sans-serif">Opening the data of the database…</p>';
 try{SU.me=await suApi('GET','auth/me');if(SU.me.must_change_password){location.replace('/');return}
  SU.last=SU.sent=Date.now();try{window.localStorage.setItem(SUKEY,String(SU.last))}catch(e){}
  await suLoad();if(!load()||!EMP().length)throw new Error('The saved data is not in the expected format.');
  STORE.ready=true;STORE.rev=SU.rev;suUser();save();bootRun()}
 catch(e){STORE.ready=false;console.error(e);if(e.status===401){location.replace('/');return}SU.me=null;
  root.innerHTML='<div style="max-width:560px;margin:80px auto;padding:24px;font:15px/1.5 system-ui,sans-serif"><h1 style="font-size:20px">HRIS could not be opened</h1><p>'+esc(e.message)+'</p><p>Nothing was changed. <a href="/?account=1">Back to the sign-in page</a></p></div>'}}
suBoot();
