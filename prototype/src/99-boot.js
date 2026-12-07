/* ===== boot ===== */
function bootRun(){S.open.add('g:emp');openPath(S.v);render()}
/* UAT: read the stored data first. If it cannot be read it is left untouched: never replaced by the first data. */
function bootStop(msg,raw){STORE.ready=false;const r=document.getElementById('root');r.innerHTML='<div style="max-width:640px;margin:80px auto;padding:24px;font:15px/1.5 system-ui,sans-serif"><h1 style="font-size:20px">The saved data could not be opened</h1><p>'+esc(msg)+'</p><p><b>Nothing was changed or deleted.</b> Close other HRIS tabs and reload this page.</p></div>';
 if(raw){const b=document.createElement('button');b.textContent='Download the saved data';b.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='hris_saved_data.json';a.click()};r.firstChild.appendChild(b)}}
if(!STORE.idb){if(!load()){seedAll();save()}bootRun()}
else{document.getElementById('root').innerHTML='<p style="padding:40px;font:15px system-ui,sans-serif">Opening the saved data…</p>';
 storeOpen().then(raw=>{
  /* first start after this change: take over the data that was still in localStorage (kept there as it is) */
  if(!raw)try{raw=localStorage.getItem(LSK)}catch(e){}
  STORE.raw=raw||null;STORE.ready=true;
  try{if(!load()){if(raw){bootStop('The saved data is not in the expected format.',raw);return}seedAll();save();/* the data updates run when data is loaded: run them on the first start too */
   if(!load())throw new Error('the first data could not be opened')}save();bootRun()}catch(e){console.error(e);bootStop(String((e&&e.message)||e),raw)}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
 },e=>bootStop(String((e&&e.message)||e)));
 addEventListener('beforeunload',e=>{if(STORE.next!=null||STORE.pending||STORE.err){e.preventDefault();e.returnValue=''}})}
