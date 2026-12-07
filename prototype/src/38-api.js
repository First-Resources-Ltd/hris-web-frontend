/* ===== api-hris connection =====
 * Active only when the page sets window.HRIS_API (Next.js on localhost/dev, see src/app/page.tsx).
 * The review link (dist-review) does not set it and keeps the sample data.
 *
 * A screen is connected by registering it with apiMap(route, spec) (files api-*.js). A connected screen reads its
 * rows from the API and saves/deletes through the API; a screen that is not registered keeps the sample data and
 * shows a "Sample data" banner, so it is always visible what is real.
 *
 * spec (all optional except list):
 *   list:   'path' | {path, method:'GET'|'POST', q:{...}, pageSize} | async () => rows   rows for the screen
 *           (pageSize: read page by page, 6 pages at a time, for endpoints that are slow per row)
 *   row:    apiRow => screenRow                                                  default: copy + aktif 1/0 -> Active/Inactive
 *   key:    'kode'                                                               field that identifies a row on the API
 *   create: 'METHOD path' | async (row, vals) => any                             Add
 *   update: 'METHOD path' | async (row, vals, old) => any                        Edit
 *   del:    'METHOD path' | async (row) => any                                   Delete
 *   body:   (row, isNew, old) => payload                                         default: the form fields + aktif
 *   bulk:   {Approve: async (rows, reason) => any, Reject: ..., ...}            bulk buttons
 *   deps:   ['/route', ...]                                                      other screens this one needs loaded
 *   reload: ['/route', ...]                                                      screens to reload after a change
 *   after:  rows => rows                                                         post-processing of all rows
 */
const API_ON=(()=>{try{return typeof window!=='undefined'&&!!window.HRIS_API&&!IS_UAT}catch(e){return false}})();
const APIMAP={},API_LOADED={},API_PENDING={},API_ERR={};
let API_BOOTING=false,API_ME=null;
function apiMap(route,spec){APIMAP[route]=spec}
const apiBase=()=>String((window.HRIS_API&&window.HRIS_API.base)||'http://localhost:8000/api').replace(/\/$/,'');
const apiTok={get(){try{return localStorage.getItem('hris-api-token')}catch(e){return null}},set(t){try{t?localStorage.setItem('hris-api-token',t):localStorage.removeItem('hris-api-token')}catch(e){}}};
const apiMe={get(){try{return JSON.parse(localStorage.getItem('hris-api-me')||'null')}catch(e){return null}},set(m){try{m?localStorage.setItem('hris-api-me',JSON.stringify(m)):localStorage.removeItem('hris-api-me')}catch(e){}}};

/* One request. GET sends q as query string, the other methods send it as JSON. Throws Error(message) when the
 * API answers success:false. A FormData body is sent as is (uploads). */
async function api(method,path,q,opt){method=(method||'GET').toUpperCase();opt=opt||{};
 let url=apiBase()+'/'+String(path).replace(/^\//,''),body;const h={Accept:'application/json'};const t=apiTok.get();if(t)h.Authorization='Bearer '+t;
 if(method==='GET'){if(q){const u=new URLSearchParams();Object.keys(q).forEach(k=>{const v=q[k];if(v===undefined||v===null)return;if(Array.isArray(v))v.forEach(x=>u.append(k+'[]',x));else u.append(k,v)});const s=u.toString();if(s)url+=(url.includes('?')?'&':'?')+s}}
 else if(typeof FormData!=='undefined'&&q instanceof FormData)body=q;else{h['Content-Type']='application/json';body=JSON.stringify(q||{})}
 let res,j;
 /* reads (GET, list loaders) are tried 3 times: the local PHP server refuses connections when all workers are busy */
 const tries=method==='GET'||opt.retry?3:1;
 /* a request that gets no answer in 90 s is aborted (a stuck PHP worker must not leave the screen loading forever) */
 for(let i=0;;i++){const ac=typeof AbortController!=='undefined'?new AbortController():null,tm=ac?setTimeout(()=>ac.abort(),opt.timeout||90000):null;
  try{res=await fetch(url,{method,headers:h,body,signal:ac?ac.signal:undefined});clearTimeout(tm);break}
  catch(e){clearTimeout(tm);if(i+1>=tries)throw new Error(e&&e.name==='AbortError'?'The server did not answer in time ('+method+' '+path+').':'Cannot reach the server ('+apiBase()+'). Is the backend running?');await new Promise(ok=>setTimeout(ok,400*(i+1)))}}
 if(opt.raw)return res;
 const txt=await res.text();try{j=txt?JSON.parse(txt):{}}catch(e){throw new Error('Server error '+res.status+' on '+method+' '+path+(txt?': '+txt.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,160):''))}
 if(res.status===401||j.expired_token){apiExpired();throw new Error(j.message||'Session expired, please sign in again.')}
 if(j.success===false||res.status>=400){const m=j.message||(j.errors?Object.values(j.errors).flat().join(', '):'')||('Server error '+res.status);const e=new Error(typeof m==='string'?m:JSON.stringify(m));e.status=res.status;e.body=j;throw e}
 return j}
/* 'PUT agama' -> api('PUT','agama',payload) */
const apiCall=(spec,payload)=>{const m=String(spec).match(/^(GET|POST|PUT|PATCH|DELETE)\s+(.+)$/i);return m?api(m[1],m[2],payload):api('POST',spec,payload)};
/* Every row of a list endpoint. Paginated endpoints (total_page) are read with one big page, or with pageSize
 * page by page, several pages at a time (for endpoints that are slow per row). */
const apiRows=j=>{let d=j.data;if(d&&!Array.isArray(d)&&Array.isArray(d.data))d=d.data;if(!Array.isArray(d))d=d?[d]:[];return d};
async function apiAll(path,q,method,pageSize){method=method||'GET';
 const R={retry:true};if(!pageSize)return apiRows(await api(method,path,Object.assign({limit:100000,page:1},q||{}),R));
 const first=await api(method,path,Object.assign({},q||{},{limit:pageSize,page:1}),R);const pages=+(first.total_page||(first.data&&first.data.last_page)||1),out=[apiRows(first)];
 const todo=[];for(let p=2;p<=pages;p++)todo.push(p);
 const run=async()=>{while(todo.length){const p=todo.shift();out[p-1]=apiRows(await api(method,path,Object.assign({},q||{},{limit:pageSize,page:p}),R))}};
 await Promise.all([run(),run(),run(),run(),run(),run()]);return out.flat()}

/* ----- value conversions shared by the mappings ----- */
const AK={toS:v=>(v===1||v==='1'||v===true||v==='Y'||v==='A'||v==='Active')?'Active':(v===0||v==='0'||v===false||v==='N'||v==='I'||v==='Inactive')?'Inactive':(v==null?'Active':v),
 toN:v=>v==='Inactive'||v===0||v==='0'?0:1,
 sex:v=>v==='L'?'Male':v==='P'?'Female':(v||''),sexApi:v=>v==='Male'?'L':v==='Female'?'P':v,
 d:v=>v&&v!=='0000-00-00'&&v!=='0000-00-00 00:00:00'?String(v).slice(0,10):'',dt:v=>v&&!/^0000/.test(v)?String(v).slice(0,16):'',
 n:v=>v===''||v==null?'':+v,yn:v=>v==1||v==='Y'||v==='Yes'||v===true?'Yes':'No',ynApi:v=>v==='Yes'||v===1||v===true?1:0};
function apiDefRow(r){const o=Object.assign({},r);['aktif','is_active'].forEach(k=>{if(k in o)o[k]=AK.toS(o[k])});
 ['created_at','updated_at'].forEach(k=>{if(o[k])o[k]=AK.dt(o[k])});return o}
/* Default payload: every form field (and the target keys of reference fields) + aktif. */
function apiDefBody(route,r){const c=CFG[route]||{},o={};(c.F||[]).forEach(f=>{const plain=(f.map||[]).filter(m=>m[0]!=='+');if((f.type==='ref'||f.type==='emp')&&plain.length)o[plain[0]]=r[plain[0]];else o[f.k]=r[f.k]});
 const sk=c.stc||(c.C||[]).some(x=>x.k==='status')?'status':'aktif';if('aktif' in r&&sk==='aktif')o.aktif=AK.toN(r.aktif);return o}

/* ----- loading ----- */
const apiDs=r=>dsOf(r);
function apiDeps(route){const c=CFG[route]||{},s=new Set((APIMAP[route]||{}).deps||[]);(c.F||[]).forEach(f=>{if(f.type==='ref'&&f.arg)s.add(f.arg)});fltDefs(c).forEach(d=>{if(d.ref)s.add(d.ref)});
 (c.C||[]).forEach(x=>{if(typeof RESOLVE!=='undefined'&&RESOLVE[x.k])s.add(RESOLVE[x.k][0])});s.delete(route);return [...s].filter(r=>APIMAP[r])}
async function apiLoad(route,force){const m=APIMAP[route];if(!m)return;if(API_PENDING[route])return API_PENDING[route];if(API_LOADED[route]&&!force)return;
 API_PENDING[route]=(async()=>{try{let rows;
  if(typeof m.list==='function')rows=await m.list();else{const L=typeof m.list==='string'?{path:m.list}:m.list;rows=await apiAll(L.path,L.q,L.method,L.pageSize)}
  rows=(rows||[]).map((x,i)=>{const r=m.row?m.row(x,i):apiDefRow(x);if(r.id==null||r.id==='')r.id=i+1;r.__api=x;return r});if(m.after)rows=m.after(rows)||rows;
  DB[apiDs(route)]=rows;API_LOADED[route]=Date.now();delete API_ERR[route]}
 catch(e){API_ERR[route]=e.message;API_LOADED[route]=Date.now();if(!DB[apiDs(route)])DB[apiDs(route)]=[];console.warn('[api] '+route+': '+e.message)}
 finally{delete API_PENDING[route]}})();return API_PENDING[route]}
async function apiEnsure(route){const list=[route].concat(apiDeps(route)).filter(r=>APIMAP[r]&&!API_LOADED[r]);if(!list.length)return;await Promise.all(list.map(r=>apiLoad(r)))}
/* Routes loaded right after sign-in: employees and everything other screens look up by code. */
function apiCoreRoutes(){const s=new Set(['/personal_data_center']);if(typeof RESOLVE!=='undefined')Object.values(RESOLVE).forEach(v=>s.add(v[0]));
 Object.keys(CFG).forEach(k=>(CFG[k].F||[]).forEach(f=>{if(f.type==='ref'&&f.arg)s.add(f.arg)}));return [...s].filter(r=>APIMAP[r])}
async function apiBoot(){API_BOOTING=true;render();const core=apiCoreRoutes();let done=0;
 const q=core.slice(),run=async()=>{while(q.length){const r=q.shift();await apiLoad(r);done++;API_BOOTING={done,total:core.length};render()}};
 await Promise.all([run(),run(),run(),run()]);API_BOOTING=false;apiSetMe();if(APIMAP[S.v])await apiEnsure(S.v);render()}
function apiExpired(){apiTok.set(null);if(S.auth){S.auth=false;S.lerr={u:'Your session has expired. Please sign in again.'};render()}}

/* ----- who is signed in: the employee of the sign-in, as an administrator of the prototype's user manager ----- */
function apiSetMe(){const me=API_ME||apiMe.get();if(!me)return;API_ME=me;try{umSeed();const U=DB.um.users;let u=U.find(x=>x.uid===me.nik);const adm=(DB.um.groups||[]).find(g=>g.type==='Administrator');
 if(!u){u={uid:me.nik,nama:me.nama,nik:me.nik,group:adm?adm.kode:(U[0]||{}).group,adminView:'All',email:'',initiator:'api',pwd:'',status:'Active',failed:0,exMenu:[],exMenuRel:[],exData:{add:{loc:[],jl:[]},rem:{loc:[],jl:[]}}};U.unshift(u)}
 u.nama=me.nama;CURU=me.nik;
  /* the page zoom is kept per user (27-compile8 zKey): read it again now that the user is known */
  if(typeof zLoad==="function")zLoad()}catch(e){console.warn('[api] user',e)}}

if(API_ON){
 /* sign-in: NIK + password, checked by the users service (api-users-new POST /api/login, app hris_web): the password
  * is compared with its user table; terminated employees and users without HRIS Web access are refused. The token
  * it returns (remember_token) is the hris_web token api-hris accepts. Base: window.HRIS_API.users (src/app/page.tsx). */
 const usersBase=()=>String((window.HRIS_API&&window.HRIS_API.users)||apiBase().replace(/\/api$/,'').replace('api-new-hris-ai','api-users-new')).replace(/\/$/,'')+'/api';
 async function usersLogin(nik,password){let res,j={};const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),30000);
  try{res=await fetch(usersBase()+'/login',{method:'POST',signal:ac.signal,headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({nik,password,app_name:'hris_web'})})}
  catch(e){throw new Error(e&&e.name==='AbortError'?'The sign-in server did not answer in time.':'Cannot reach the sign-in server ('+usersBase()+').')}finally{clearTimeout(tm)}
  try{j=await res.json()}catch(e){throw new Error('Sign-in server error '+res.status+'.')}
  if(!j.success||!j.remember_token){const m=j.message==='Validation error'&&j.errors?Object.values(j.errors).flat().join(', '):j.message;throw new Error(m||('Sign-in failed ('+res.status+').'))}
  try{localStorage.setItem('hris-api-access',JSON.stringify(j.access&&Array.isArray(j.access.keys)?j.access:{keys:[],tree:[]}))}catch(e){}
  return j}
 const loginApi=async()=>{const u=$('#lu').value.trim(),p=($('#lp')||{}).value||'',E={};if(!u)E.u='NIK is required';if(!p)E.p='Password is required';S.lu=u;if(Object.keys(E).length){S.lerr=E;render();return}
  S.lerr=null;S.lbusy=true;render();
  try{const j=await usersLogin(u,p);apiTok.set(j.remember_token);API_ME={nik:String(j.data.nik),nama:String(j.data.nama||j.data.nik)};apiMe.set(API_ME);
   Object.keys(API_LOADED).forEach(k=>delete API_LOADED[k]);S.lbusy=false;S.auth=true;S.v='/dashboard';S.P={};S.openMod=undefined;
   if(typeof zLoad==='function')try{zLoad()}catch(e){}await apiBoot();toast('Welcome, '+esc(API_ME.nama)+'.'+(j.data.must_change_password?' Please change your password.':''))}
  catch(e){S.lbusy=false;S.lerr={p:esc(e.message)};render()}};
 SUB.login=ACT.login=loginApi;
 const _logoutApi=ACT.logout;ACT.logout=()=>{apiTok.set(null);apiMe.set(null);API_ME=null;try{localStorage.removeItem('hris-api-access')}catch(e){}_logoutApi()};
 login=function(){let h=_login24();return h.replace(/<p class="mut" style="margin:8px 0 0">[^<]*<\/p>/,'<p class="mut" style="margin:8px 0 0">Sign in with your employee NIK and HRIS password.</p>')
  .replace('>User ID<','>NIK<').replace(/<button class="btn p" type="submit"([^>]*)>/,'<button class="btn p" type="submit"$1'+(S.lbusy?' disabled':'')+'>')};

 /* render: loading screen while signing in, loading placeholder for a screen that is still being read */
 const _renderApi=render;render=function(){if(S.auth&&API_BOOTING){const b=API_BOOTING===true?'':' ('+API_BOOTING.done+'/'+API_BOOTING.total+')';
   $('#root').innerHTML='<div style="display:grid;place-items:center;min-height:100vh"><div class="card" style="padding:28px 34px;text-align:center"><div style="font-weight:700;font-size:17px">Loading data from the server'+b+'</div><div class="mut small" style="margin-top:6px">'+esc(apiBase())+'</div></div></div>';$('#ov').innerHTML='';return}
  return _renderApi.apply(this,arguments)};
 const _pageApi=page;page=function(){const r=S.v;
  if(APIMAP[r]&&!API_LOADED[r]){apiEnsure(r).then(render);return ph(((IDX_R[r]||{}).l)||((CFG[r]||{}).ti)||r,'')+'<div class="card empty" style="padding:40px">Loading data from the server…</div>'}
  const h=_pageApi.apply(this,arguments);
  if(API_ERR[r])return '<div class="banner" role="alert" style="border-color:#F3C7C7;background:var(--bab);color:var(--ba);margin-bottom:14px">'+ic('alert',18)+'<span style="flex:1">Could not read data from the server: '+esc(API_ERR[r])+'</span>'+B('Try again','apiretry',{sm:1,i:'refresh',r})+'</div>'+h;
  if(!APIMAP[r]&&CFG[r]&&!/^\/(dashboard|module\/)/.test(r)&&!(CFG[r].apiNone))return '<div class="banner" style="margin-bottom:14px">'+ic('info',18)+'<span><b>Sample data.</b> This screen is not connected to the server yet; what you see and save here is not stored in the database.</span></div>'+h;
  return h};
 ACT.apiretry=(id,b)=>{const r=b.dataset.r;delete API_LOADED[r];delete API_ERR[r];render()};
 /* navigating to a connected screen refreshes it */
 const _goApi=go;go=function(r){const x=_goApi.apply(this,arguments);if(APIMAP[r]&&API_LOADED[r]&&!API_PENDING[r])apiLoad(r,true).then(()=>{if(S.v===r)render()});return x};
 /* A refresh must keep the sample data of the screens that are not connected yet. save() leaves the connected
  * screens out of the browser copy, and the stored copy is then incomplete for load() (15-policy): it seeds every
  * missing screen again, the seed of a connected screen needs the employees (not loaded yet) and throws, load()
  * fails and boot replaces ALL sample data with a fresh seed. So the connected screens are put back as empty lists
  * before load() reads the copy (their rows come from the server anyway). */
 const _loadApi=load;load=function(){try{const s=JSON.parse(localStorage.getItem(LSK)||'null');
   if(s&&s.DB){let ch=false;Object.keys(APIMAP).forEach(r=>{const k=apiDs(r);if(!(k in s.DB)){s.DB[k]=[];ch=true}});if(ch)localStorage.setItem(LSK,JSON.stringify(s))}}catch(e){}
  return _loadApi.apply(this,arguments)};
 /* connected rows are not kept in the browser; the sample data of the other screens still is */
 const _saveApi=save;save=function(){const keep={};Object.keys(APIMAP).forEach(r=>{const k=apiDs(r);if(k in DB){keep[k]=DB[k];delete DB[k]}});try{return _saveApi.apply(this,arguments)}finally{Object.assign(DB,keep)}};

 /* ----- writes ----- */
 const apiBody=(route,r,isNew,old)=>{const m=APIMAP[route];const b=m.body?m.body(r,isNew,old):apiDefBody(route,r);return b};
 const apiKeyOf=(route,r)=>{const m=APIMAP[route];const k=m.key||'kode';return {[k]:(r.__api&&r.__api[k]!==undefined?r.__api[k]:r[k])}};
 async function apiWrite(kind,route,r,vals,old){const m=APIMAP[route],op=m[kind];
  if(typeof op==='function')return op(r,vals,old);
  if(kind==='del')return apiCall(op,Object.assign(m.delBody?m.delBody(r):apiKeyOf(route,r)));
  return apiCall(op,apiBody(route,r,kind==='create',old))}
 window.__apiWrite=apiWrite;
 async function apiAfterWrite(route){const m=APIMAP[route]||{};await apiLoad(route,true);await Promise.all((m.reload||[]).map(x=>apiLoad(x,true)))}
 const _doSaveApi=doSave;doSave=function(){const D=S.drawer,m=D&&APIMAP[D.r];
  if(!m||(D.id?!m.update:!m.create)||m.saveLocal)return _doSaveApi.apply(this,arguments);
  if(D.busy)return;const c=CFG[D.r],vals=readForm(),E=validate(D.r,vals,D.id);
  if(Object.keys(E).length){D.err=E;D.vals=vals;D.gerr='Please check the highlighted fields.';render();const el=document.querySelector('[aria-invalid="true"]');el&&el.focus();return}
  const old=D.id?rowOf(D.r,D.id):null,r=old?Object.assign({},old):{};applyVals(c,r,vals);D.busy=true;D.vals=vals;D.err={};D.gerr=null;render();
  apiWrite(D.id?'update':'create',D.r,r,vals,old).then(async res=>{S.drawer=null;await apiAfterWrite(D.r);render();toast((res&&res.message)||(D.id?'Data updated successfully':'Data saved successfully'))})
   .catch(e=>{D.busy=false;D.gerr=esc(e.message);render()})};
 const _delokApi=ACT.delok;ACT.delok=function(){const M=S.modal,m=M&&APIMAP[M.r];if(!m)return _delokApi.apply(this,arguments);
  if(!m.del){S.modal=null;render();toast('Delete is not available for this screen.','err');return}
  const r=rowOf(M.r,M.id);if(!r){S.modal=null;render();return}
  apiWrite('del',M.r,r).then(async res=>{S.modal=null;S.drawer=null;await apiAfterWrite(M.r);render();toast((res&&res.message)||'Data deleted successfully')}).catch(e=>{S.modal=null;render();toast(esc(e.message),'err')})};
 const _bulkApi=doBulk;doBulk=function(route,act,reason){const m=APIMAP[route];if(!m)return _bulkApi.apply(this,arguments);
  const P=pst(route),rows=[...P.sel].map(id=>rowOf(route,id)).filter(Boolean);
  let fn=m.bulk&&m.bulk[act];if(!fn&&act==='Delete'&&m.del)fn=async R=>{for(const r of R)await apiWrite('del',route,r)};
  if(!fn){S.modal=null;render();toast(act+' is not connected to the server for this screen yet.','err');return}
  S.modal=null;render();Promise.resolve(fn(rows,reason)).then(async res=>{P.sel=new Set();await apiAfterWrite(route);render();toast((res&&res.message)||(rows.length+' record(s) '+act.toLowerCase()+(/e$/.test(act.toLowerCase())?'d':'ed')+'.'))})
   .catch(async e=>{await apiAfterWrite(route);render();toast(esc(e.message),'err')})};
 /* CSV upload on a connected screen: one create per valid row */
 const _importApi=doImport;doImport=function(){const M=S.modal,m=M&&APIMAP[M.r];if(!m||!m.create)return _importApi.apply(this,arguments);
  const c=CFG[M.r],cols=c.F,t=document.getElementById('impt').value;M.txt=t;const R=parseCsv(t);if(R.length<2){M.err='No data rows. The first row must be the header.';render();return}
  const todo=[],bad=[];R.slice(1).forEach((a,i)=>{const o={};cols.forEach((f,j)=>{let v=(a[j]||'').trim();if(['num','money','pct'].includes(f.type)&&v!=='')v=+v.replace(/[^\d.-]/g,'');o[f.k]=v});
   const E=validate(M.r,o,null);if(Object.keys(E).length)bad.push('Row '+(i+2)+': '+Object.values(E).join(', '));else{const r={};applyVals(c,r,o);todo.push([i+2,r,o])}});
  if(!todo.length){M.err='Fix the file and upload again: '+bad.slice(0,4).join('; ');render();return}
  M.err=null;M.busy=true;render();(async()=>{let ok=0;for(const [n,r,o] of todo){try{await apiWrite('create',M.r,r,o);ok++}catch(e){bad.push('Row '+n+': '+e.message)}}
   await apiAfterWrite(M.r);S.modal=null;render();toast(ok+' added'+(bad.length?', '+bad.length+' row(s) skipped: '+esc(bad.slice(0,2).join('; ')):'.'),bad.length?'err':undefined)})()};

 /* boot: without a token show the sign-in page, with one load the data */
 if(!apiTok.get())S.auth=false;else{API_ME=apiMe.get();setTimeout(()=>apiBoot(),0)}
}
