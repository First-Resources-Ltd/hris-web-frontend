/* ===== Local UAT: login with a password, forced change of the first password, session timeout =====
 * Passwords are kept only as salted PBKDF2-SHA-256 hashes in the browser storage, next to the HRIS data but not in it:
 * they are not in a backup, and restoring a backup does not change them. The user list itself is User Manager.
 * The first password comes from scripts/uat-login.mjs and is used once per id.
 * This protects the screen of this computer. It is not server security: the data of a browser is not encrypted. */
Object.assign(POLDEF.sec,{sess:30});
(function(){const pg=POLPAGES.find(x=>x.k==='sec'),t=pg&&pg.tabs[0];if(t&&!/#sess/.test(t.f)){t.f+='|Session timeout without activity (minutes, 1–480)#sess:num';t.use='Change Password, Login, Session'}})();
const LGN={on:IS_UAT&&STORE.idb&&typeof UAT_LOGIN!=='undefined'&&!!UAT_LOGIN,auth:null,uid:'',last:0,wrote:0,force:null,busy:false,msg:'',resume:''};
const LGNKEY='inf-sess',LGNITER=600000,lgnK=u=>String(u||'').toLowerCase();
if(LGN.on)S.auth=false;
const lgnMin=()=>{const v=+pol('sec').sess;return v>=1&&v<=480?v:30};

/* ---------- storage ---------- */
const lgnRead=()=>new Promise((ok,no)=>{const q=STORE.db.transaction('kv').objectStore('kv').get('auth');q.onsuccess=()=>ok(q.result||{users:{},init:''});q.onerror=()=>no(q.error)});
/* change the latest stored version, also when another tab changed it */
const lgnWrite=fn=>new Promise((ok,no)=>{const t=STORE.db.transaction('kv','readwrite',{durability:'strict'}),o=t.objectStore('kv'),q=o.get('auth');let a;
 q.onsuccess=()=>{a=q.result||{users:{},init:''};fn(a);o.put(a,'auth')};t.oncomplete=()=>{LGN.auth=a;ok(a)};t.onabort=()=>no(t.error||new Error('the password could not be saved'))});

/* ---------- hash ---------- */
const lgnHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),lgnBytes=h=>new Uint8Array((h.match(/../g)||[]).map(x=>parseInt(x,16)));
async function lgnHash(pwd,salt,iter){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pwd),'PBKDF2',false,['deriveBits']);return lgnHex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:lgnBytes(salt),iterations:iter},k,256))}
async function lgnMake(pwd,must){const salt=lgnHex(crypto.getRandomValues(new Uint8Array(16)));return {salt,iter:LGNITER,hash:await lgnHash(pwd,salt,LGNITER),must:!!must,at:Date.now(),failed:0,until:0}}
async function lgnSame(rec,pwd){const h=await lgnHash(pwd,rec?rec.salt:'00'.repeat(16),rec?rec.iter:LGNITER);if(!rec||h.length!==rec.hash.length)return false;let d=0;for(let i=0;i<h.length;i++)d|=h.charCodeAt(i)^rec.hash.charCodeAt(i);return d===0}
function lgnTemp(){const SETS=['ABCDEFGHJKLMNPQRSTUVWXYZ','abcdefghijkmnpqrstuvwxyz','23456789','@#%+=?'],rnd=n=>{const a=new Uint32Array(1),m=Math.floor(4294967296/n)*n;do crypto.getRandomValues(a);while(a[0]>=m);return a[0]%n},pick=s=>s[rnd(s.length)];
 const c=SETS.map(pick),len=Math.max(12,+pol('sec').min||0);while(c.length<len)c.push(pick(SETS.slice(0,3).join('')));for(let i=c.length-1;i>0;i--){const j=rnd(i+1);[c[i],c[j]]=[c[j],c[i]]}return c.join('')}
function lgnRule(v,u){const p=pol('sec'),min=Math.max(8,+p.min||0),l=v.toLowerCase(),first=String((u&&u.nama)||'').split(' ')[0].toLowerCase();
 if(v.length<min)return 'At least '+min+' characters (Security Policy)';if(p.complex==='Yes'&&!(/[a-z]/.test(v)&&/[A-Z]/.test(v)&&/\d/.test(v)&&/[^A-Za-z0-9]/.test(v)))return 'Use upper and lower case, a number and a symbol';
 if(u&&(l.includes(lgnK(u.uid))||(first.length>2&&l.includes(first))))return 'Do not use your user ID or name';return ''}

/* ---------- session ---------- */
function lgnTouch(force){LGN.last=Date.now();if(force||LGN.last-LGN.wrote>5000){LGN.wrote=LGN.last;try{sessionStorage.setItem(LGNKEY,JSON.stringify({u:LGN.uid,t:LGN.last}))}catch(e){}}}
const lgnLog=(action,uid,detail,bad)=>{const u=umUser(uid)||{};audit(Object.assign({action,record:uid,detail,route:''},bad?{result:'Failed',uid:u.uid||uid,user:u.nama||uid}:{}))};
function lgnStart(uid,back){const u=umUser(uid);if(!u)return;const keep=LGN.resume===u.uid;CURU=u.uid;LGN.uid=u.uid;LGN.force=null;LGN.msg='';LGN.resume='';S.lerr=null;S.lu='';S.auth=true;lgnTouch(true);
 if(!keep&&!back){S.v='/dashboard';S.P={};S.openMod=undefined;S.drawer=S.modal=S.cmd=null}S.dd=null;if(typeof zLoad==='function')zLoad();
 if(!back){u.failed=0;u.last_login=nowS();lgnLog('Login',u.uid,keep?'Signed in again after the session ended':'Signed in');save()}render();if(!back)toast('Welcome, '+u.nama+' ('+((umGroup(u.group)||{}).nama||u.group)+').')}
function lgnEnd(why){const uid=LGN.uid;if(!S.auth)return;if(why==='time'&&S.drawer&&document.getElementById('frm'))try{S.drawer.vals=Object.assign({},S.drawer.vals,readForm())}catch(e){}
 lgnLog('Logout',uid,why==='time'?'Session ended after '+lgnMin()+' minutes without activity':why==='user'?'The user is not active any more':'Signed out');if(typeof audSave==='function')audSave();else save();
 try{sessionStorage.removeItem(LGNKEY);localStorage.removeItem('inf-user')}catch(e){}
 LGN.uid='';LGN.force=null;LGN.resume=why==='time'?uid:'';LGN.msg=why==='time'?'Your session ended after '+lgnMin()+' minutes without activity. Sign in again to continue; an open form is kept.':why==='user'?'This user is not active any more.':'';
 if(why!=='time'){S.drawer=S.modal=S.cmd=null}S.dd=null;S.lu=why==='time'?uid:'';S.lerr=null;S.auth=false;lgnWarn(0);render()}
function lgnWarn(sec){let n=document.getElementById('sesswarn');if(!sec){if(n)n.remove();return}if(!n){n=document.createElement('div');n.id='sesswarn';n.setAttribute('role','alert');n.style.cssText='position:fixed;right:20px;bottom:20px;z-index:9999;background:#1e293b;color:#fff;padding:14px 18px;border-radius:12px;font:600 14px/1.5 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)';document.body.appendChild(n)}
 n.textContent='Your session ends in '+sec+' seconds. Click or press any key to stay signed in.'}
/* true when the session is still valid */
function lgnCheck(){if(!LGN.on||!S.auth)return true;const u=umUser(LGN.uid);if(!u||u.status!=='Active'){lgnEnd('user');return false}
 const now=Date.now(),lim=lgnMin()*60000,idle=now-LGN.last;if(idle<-60000){LGN.last=now;return true}if(idle>=lim){lgnEnd('time');return false}
 const left=Math.ceil((lim-idle)/1000);lgnWarn(left<=Math.min(60,lim/3000)?left:0);return true}
if(LGN.on&&typeof document!=='undefined'&&document.addEventListener){
 /* the first action after a long pause (also after sleep) ends the session instead of extending it */
 ['pointerdown','keydown','wheel','touchstart'].forEach(ev=>window.addEventListener(ev,e=>{if(!S.auth)return;if(!lgnCheck()){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();return}lgnTouch();lgnWarn(0)},{capture:true,passive:false}));
 setInterval(lgnCheck,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)lgnCheck()});window.addEventListener('focus',()=>lgnCheck())}

/* ---------- start: read the passwords first, then show the login page or go on with the running session ---------- */
async function lgnBoot(){if(!(window.crypto&&crypto.subtle))throw new Error('The login needs http://localhost:3100. Open that address.');LGN.auth=await lgnRead();umSeed();const L_=UAT_LOGIN;
 if(LGN.auth.init!==L_.id){await lgnWrite(a=>{if(a.init===L_.id)return;a.users[lgnK(L_.uid)]={salt:L_.salt,iter:L_.iter,hash:L_.hash,must:true,at:Date.now(),failed:0,until:0};a.init=L_.id});const u=umUser(L_.uid);if(u&&u.status!=='Active'){u.status='Active';u.failed=0;save()}}
 if(!umUser(L_.uid)){const e=empAny(L_.uid)||{},g=DB.um.groups.find(x=>x.type==='Administrator');DB.um.users.push({uid:L_.uid,nama:e.nama||L_.uid,nik:e.nik||'',group:g?g.kode:'ADM',adminView:'All Group',email:e.email_kantor||'',initiator:'System',status:'Active',failed:0,exMenu:[],exMenuRel:[],exData:{add:{loc:[],jl:[]},rem:{loc:[],jl:[]}},index:{},created_at:nowS()});save()}
 let s=null;try{s=JSON.parse(sessionStorage.getItem(LGNKEY)||'null')}catch(e){}const u=s&&umUser(s.u),r=u&&LGN.auth.users[lgnK(u.uid)],idle=s?Date.now()-s.t:-1;
 return u&&r&&!r.must&&u.status==='Active'&&idle>=0&&idle<lgnMin()*60000?u.uid:''}
if(LGN.on){const _boot37zl=bootRun;bootRun=function(){S.auth=false;lgnBoot().then(uid=>{_boot37zl();if(uid)lgnStart(uid,true)},e=>{console.error(e);document.getElementById('root').innerHTML='<div style="max-width:640px;margin:80px auto;padding:24px;font:15px/1.5 system-ui,sans-serif"><h1 style="font-size:20px">The login could not be opened</h1><p>'+esc(String((e&&e.message)||e))+'</p><p><b>No data was changed.</b> Close other HRIS tabs and reload this page.</p></div>'})}}

/* ---------- login page ---------- */
const lgnFld=(id,l,ac,err,v,t)=>'<label class="lbl" for="'+id+'">'+l+'<input id="'+id+'" type="'+(t||'password')+'" autocomplete="'+ac+'" value="'+esc(v||'')+'"'+(err?' aria-invalid="true"':'')+(LGN.busy?' disabled':'')+'>'+(err?'<span class="err" role="alert">'+esc(err)+'</span>':'')+'</label>';
const lgnBtn=t=>'<button class="btn p" type="submit" style="height:46px;font-size:15px"'+(LGN.busy?' disabled':'')+'>'+(LGN.busy?'Please wait…':t)+'</button>';
const _login37zl=login;login=function(){if(!LGN.on)return _login37zl.apply(this,arguments);const h=_login37zl(),E=S.lerr||{},F=LGN.force,left=h.slice(0,h.indexOf('<section class="lg-r">')).replace('Prototype for review · sample data','Local UAT · the data stays in this browser');
 const head=(t,s)=>'<div><h2 style="font-size:28px;font-weight:800;letter-spacing:-.02em">'+t+'</h2><p class="mut" style="margin:8px 0 0">'+esc(s)+'</p></div>';
 const form=F?'<form class="lg-f" data-sub="lgnew" novalidate>'+head('Change your password',(F.old?'Your password has expired.':'This is the first login with this password.')+' Choose a new password to continue.')+'<input type="text" autocomplete="username" value="'+esc(F.uid)+'" readonly hidden>'+lgnFld('ln1','New password','new-password',E.n)+lgnFld('ln2','Confirm new password','new-password',E.c)+
   '<p class="mut small" style="margin:0">At least '+Math.max(8,+pol('sec').min||0)+' characters'+(pol('sec').complex==='Yes'?', with upper and lower case, a number and a symbol':'')+'. Do not use your user ID or name.</p>'+lgnBtn('Save and sign in')+'<button class="btn" type="button" data-act="lgback">Back to login</button></form>'
  :'<form class="lg-f" data-sub="login" novalidate>'+head('Welcome back','Sign in with your user ID and password.')+(LGN.msg?'<div class="banner" role="status">'+ic('info',18)+'<span>'+esc(LGN.msg)+'</span></div>':'')+lgnFld('lu','User ID','username',E.u,S.lu,'text')+lgnFld('lp','Password','current-password',E.p)+lgnBtn('Sign in')+'</form>';
 return left+'<section class="lg-r">'+form+'</section></div>'};
const _lgpick37zl=ACT.lgpick;ACT.lgpick=function(){if(!LGN.on)return _lgpick37zl.apply(this,arguments)};
ACT.lgback=()=>{LGN.force=null;S.lerr=null;render()};
const lgnShow=E=>{LGN.busy=false;S.lerr=E;render();const x=document.querySelector('.lg-f [aria-invalid]');if(x)x.focus()};
if(LGN.on){
 SUB.login=ACT.login=async()=>{if(LGN.busy||LGN.force)return;const id=$('#lu').value.trim(),p=$('#lp').value;S.lu=id;if(!id||!p){lgnShow(Object.assign({},id?{}:{u:'User ID is required'},p?{}:{p:'Password is required'}));return}
  LGN.busy=true;S.lerr=null;render();try{LGN.auth=await lgnRead();const u=umUser(id),k=lgnK(id),rec=u&&LGN.auth.users[k],adm=u&&isAdm(u),lock=+pol('sec').lock||0;
   if(adm&&rec&&rec.until>Date.now()){lgnShow({p:'Too many failed logins. Try again in '+Math.ceil((rec.until-Date.now())/60000)+' minute(s).'});return}
   const good=await lgnSame(rec,p);
   if(u&&u.status==='Blocked'){lgnShow({u:'This user is blocked after too many failed logins. Ask the administrator to unblock it (User Manager › Unblock User).'});return}
   if(!good){let m=u&&!rec&&u.status==='Active'?'This user has no password yet. Ask the administrator to use Reset Password (User Manager › User).':'User ID or password is wrong';
    if(rec&&lock){if(adm){await lgnWrite(a=>{const r=a.users[k];if(!r)return;r.failed=(+r.failed||0)+1;if(r.failed>=lock){r.failed=0;r.until=Date.now()+15*60000;m='Too many failed logins. Try again in 15 minutes.'}})}
     else{u.failed=(+u.failed||0)+1;if(u.failed>=lock){u.status='Blocked';m='Too many failed logins. This user is now blocked; ask the administrator to unblock it.'}}}
    lgnLog('Login',id,m,true);save();lgnShow({p:m});return}
   if(u.status!=='Active'){lgnLog('Login',id,'Inactive user',true);save();lgnShow({u:'This user is inactive.'});return}
   if(rec.failed||rec.until)await lgnWrite(a=>{const r=a.users[k];if(r){r.failed=0;r.until=0}});
   LGN.busy=false;const exp=+pol('sec').exp||0,old=exp>0&&Date.now()-rec.at>exp*864e5;if(rec.must||old){LGN.force={uid:u.uid,old:!rec.must,hash:rec.hash};S.lerr=null;render();const n=$('#ln1');if(n)n.focus();return}
   lgnStart(u.uid)}catch(e){console.error(e);lgnShow({p:'The login failed: '+String((e&&e.message)||e)})}};
 SUB.lgnew=async()=>{const F=LGN.force;if(!F||LGN.busy)return;const n=$('#ln1').value,c=$('#ln2').value,u=umUser(F.uid),E={},m=lgnRule(n,u);if(!u||u.status!=='Active'){LGN.force=null;lgnShow({u:'This user is not active.'});return}if(m)E.n=m;if(n!==c)E.c='Does not match the new password';if(E.n||E.c){lgnShow(E);return}
  LGN.busy=true;S.lerr=null;render();try{LGN.auth=await lgnRead();const k=lgnK(F.uid),cur=LGN.auth.users[k];if(!cur||cur.hash!==F.hash){LGN.force=null;lgnShow({p:'The password was changed meanwhile. Sign in again.'});return}
   if(await lgnSame(cur,n)){lgnShow({n:'Choose a password that is different from the current one'});return}
   const r=await lgnMake(n,false);await lgnWrite(a=>{a.users[k]=r});LGN.busy=false;audit({action:'Update',route:'/user_manager',record:F.uid,detail:'Password changed at login',uid:F.uid,user:u.nama});lgnStart(F.uid)}catch(e){console.error(e);lgnShow({n:'The password could not be saved: '+String((e&&e.message)||e)})}};
 ACT.logout=()=>lgnEnd('out');
 /* profile menu › Change Password */
 ACT.pwdok=async()=>{const f=$('#pwf');if(!f||LGN.busy)return;const c=f.cur.value,n=f.nw.value,k2=f.cf.value,uid=LGN.uid,k=lgnK(uid),u=umUser(uid),E={},m=lgnRule(n,u);if(!c)E.cur='Required';if(m)E.nw=m;if(n!==k2)E.cf='Does not match the new password';
  const bad=x=>{LGN.busy=false;if(S.modal&&S.modal.k==='pwd'){S.modal.err=x;render()}};if(Object.keys(E).length){bad(E);return}LGN.busy=true;try{LGN.auth=await lgnRead();const cur=LGN.auth.users[k];if(!await lgnSame(cur,c)){bad({cur:'The current password is wrong'});return}if(c===n){bad({nw:'Choose a password that is different from the current one'});return}
   const r=await lgnMake(n,false);await lgnWrite(a=>{a.users[k]=r});LGN.busy=false;audit({action:'Update',route:'/user_manager',record:uid,detail:'Password changed'});save();S.modal=null;render();toast('Password changed.')}catch(e){console.error(e);bad({nw:'The password could not be saved: '+String((e&&e.message)||e)})}};
 const _modal37zl=modalHtml;modalHtml=function(){const h=_modal37zl.apply(this,arguments);return S.modal&&S.modal.k==='pwd'?h.replace('This prototype does not store any password.','The password is kept only as a protected hash in this browser.'):h};

 /* ---------- User Manager: one-time password for a new user and Reset Password ---------- */
 const lgnGive=async(uid,t)=>{try{const p=lgnTemp(),r=await lgnMake(p,true);await lgnWrite(a=>{a.users[lgnK(uid)]=r});const u=umUser(uid);if(u){delete u.pwd;u.failed=0;if(u.status==='Blocked')u.status='Active'}audit({action:'Update',route:'/user_manager',record:uid,detail:'One-time password created'});save();
   S.modal={k:'info',t,w:480,b:'<p style="margin:0 0 12px">One-time password of <b>'+esc(uid)+'</b>. It is shown only now; give it to the user directly. It must be changed at the first login.</p><div class="row" style="gap:10px"><code id="lgtmp" style="font-size:20px;font-weight:700;letter-spacing:.06em;padding:10px 14px;border:1px solid var(--line);border-radius:10px;user-select:all">'+esc(p)+'</code>'+B('Copy','lgcopy',{i:'check'})+'</div>'};render()}
  catch(e){console.error(e);toast('The password could not be saved: '+esc(String((e&&e.message)||e)),'err')}};
 ACT.lgcopy=()=>{const n=document.getElementById('lgtmp');if(n&&navigator.clipboard)navigator.clipboard.writeText(n.textContent).then(()=>toast('Copied.'),()=>toast('Select the password and press Ctrl+C.','err'))};
 ACT.umuadd=()=>openModal({k:'pmf',t:'Add User',sub:'After saving, a one-time password is shown. The user must change it at the first login.',fs:UF27(),act:'umu',ctx:{},vals:{adminView:'Own Group'},w:680});
 const _umu37zl=PMOK.umu;PMOK.umu=function(o,M){const isNew=!M.ctx.uid,r=_umu37zl.apply(this,arguments);if(isNew&&umUser(o.uid))lgnGive(o.uid,'User '+esc(o.uid)+' created');return r};
 ACT.umupwd=id=>{const u=umUser(id);if(!u)return;openModal({k:'confirm',t:'Reset the password of '+esc(u.uid)+'?',b:'The current password stops working. A one-time password is shown and must be changed at the next login.'+(u.status==='Blocked'?' The user is also unblocked.':''),ok:'Reset Password',act:'lgreset',id:u.uid,i:'key'})};
 ACT.lgreset=id=>{S.modal=null;render();if(umUser(id))lgnGive(id,'Password reset')};
 const _vum37zl=V.um;V.um=function(){return _vum37zl.apply(this,arguments).replace(/(data-act="umupwd"[^>]*>(?:(?!<\/button>)[\s\S])*?)Change Password/g,'$1Reset Password')};
}
/* Security Policy: the timeout must be 1 to 480 minutes */
const _polsave37zl=ACT.polsave;ACT.polsave=function(id,b){const r=(b&&b.dataset.r)||S.v;if(r!=='/policy_security')return _polsave37zl.apply(this,arguments);const before=pol('sec').sess,out=_polsave37zl.apply(this,arguments),v=+pol('sec').sess;
 if(!(Number.isInteger(v)&&v>=1&&v<=480)){DB.policy.sec.sess=before;save();render();toast('Session timeout: use 1 to 480 minutes. The previous value is kept.','err')}return out};
