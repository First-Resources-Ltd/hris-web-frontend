/* ---------- Setup pages open read-only: Edit to change, Save or Cancel to lock again ----------
 * Severance Setup, Performance Allowance Rate and the policy pages showed their settings as open inputs, which can be
 * changed by accident. In view mode every input is disabled and the add / delete / save buttons are hidden; Edit
 * unlocks the page, Cancel puts the values back as they were, a successful Save locks it again. */
const LOCK37={
 sevset:{hide:['ssrow','ssdel','sssave'],save:['sssave'],snap:()=>JSON.stringify(sevT()),back:s=>{DB.sevTab=JSON.parse(s)}},
 tpann:{hide:['tpadel','tpapost','tparev','tpaun37'],save:[],snap:()=>JSON.stringify(DB['/tp_rate_annual']||[]),back:s=>{DB['/tp_rate_annual']=JSON.parse(s)}},
 policy:{hide:['polsave','poldef','polnsave'],save:['polsave','polnsave'],snap:()=>'',back:(s,r)=>{const P=pst(r);P.vals=null;P.err=null}}};
const lockCtl0_37=h=>h.replace(/<(input|select|textarea)\b(?![^>]*(?:\bid="pq"|\bdata-keep|type="hidden"|\bdata-act="poltab"))/g,'<$1 disabled');
/* view mode: values as plain text (a list), not input boxes */
const lockCtl37=h=>{if(typeof document==='undefined'||!document.createElement)return lockCtl0_37(h);const T=document.createElement('template');T.innerHTML=h;
 T.content.querySelectorAll('input,select,textarea').forEach(x=>{if(x.type==='hidden'||x.id==='pq'||x.hasAttribute('data-keep'))return;
  if(x.type==='checkbox'||x.type==='radio'){x.disabled=true;return}
  const v=x.tagName==='SELECT'?((x.querySelector('option[selected]')||x.options[0]||{}).textContent||''):x.tagName==='TEXTAREA'?x.textContent:(x.getAttribute('value')||'');
  const sp=document.createElement('span');sp.className='ro37';sp.textContent=v===''?'—':(x.type==='number'&&v!==''&&!isNaN(+v)&&Math.abs(+v)>=1000?fmtN(+v):v);if(/text-align:\s*right/.test(x.getAttribute('style')||'')||x.classList.contains('num')||x.type==='number')sp.classList.add('num');x.replaceWith(sp)});return T.innerHTML};
function lockWrap37(type){const f=V[type],L_=LOCK37[type];if(!f)return;V[type]=function(route){let h=f.apply(this,arguments);const P=pst(route);
  if(!/<(input|select|textarea)\b(?![^>]*(?:\bid="pq"|type="hidden"))/.test(h)&&!L_.hide.some(a=>h.includes('data-act="'+a+'"')))return h;
  if(P.__ed)return '<div class="card tbar lock37 on" style="margin-bottom:12px;gap:10px"><span class="row" style="gap:8px">'+ic('edit',16)+'<b>Editing</b><span class="mut small">Save to keep the changes, Cancel to put the previous values back.</span></span>'+
   '<span class="row" style="gap:8px">'+B('Cancel','lk37x',{sm:1,i:'undo',r:route})+(L_.save.length?'':B('Done','lk37done',{sm:1,p:1,i:'check',r:route}))+'</span></div>'+h;
  h=lockCtl37(h).replace(new RegExp('<button[^>]*data-act="('+L_.hide.join('|')+')"[^>]*>[\\s\\S]*?</button>','g'),'');
  return '<div class="card tbar lock37" style="margin-bottom:12px;gap:10px"><span class="row" style="gap:8px">'+ic('lock',16)+'<b>View only</b><span class="mut small">The settings are locked so they are not changed by accident. Click Edit to change them.</span></span>'+B('Edit','lk37ed',{sm:1,p:1,i:'edit',r:route})+'</div>'+h};
 L_.save.forEach(a=>{const g=ACT[a];if(!g)return;ACT[a]=function(id,b){const r=(b&&b.dataset&&b.dataset.r)||S.v,out=g.apply(this,arguments),P=pst(r);if(!P.err||!Object.keys(P.err).length){P.__ed=false;P.__snap=null;render()}return out}})}
Object.keys(LOCK37).forEach(lockWrap37);
const lkType37=r=>(CFG[r]&&CFG[r].t)||(typeof POLPAGES!=='undefined'&&POLPAGES.some(x=>x.r===r)?'policy':'');
ACT.lk37ed=(id,b)=>{const r=b.dataset.r,L_=LOCK37[lkType37(r)],P=pst(r);P.__ed=true;P.__snap=L_?L_.snap():'';render()};
ACT.lk37x=(id,b)=>{const r=b.dataset.r,L_=LOCK37[lkType37(r)],P=pst(r);if(L_&&P.__snap!=null)L_.back(P.__snap,r);P.__ed=false;P.__snap=null;render();toast('Changes cancelled.')};
ACT.lk37done=(id,b)=>{const P=pst(b.dataset.r);P.__ed=false;P.__snap=null;save();render();toast('Saved.')};
/* leaving the page ends the edit (unsaved values are put back) */
const _go37lk=go;go=function(r){const cur=S.v,P=cur&&pst(cur),L_=LOCK37[lkType37(cur)];if(P&&P.__ed&&L_){if(P.__snap!=null)L_.back(P.__snap,cur);P.__ed=false;P.__snap=null}return _go37lk.apply(this,arguments)};
/* policy tabs: switching tab keeps the page locked */
const _poltab37=ACT.poltab;ACT.poltab=function(id,b){const P=pst(b.dataset.r);if(P.__ed){const L_=LOCK37.policy;L_.back('',b.dataset.r);P.__ed=false}return _poltab37.apply(this,arguments)};

/* ---------- Violation: Warning End fills itself from Warning Start + the warning level's period (months) ---------- */
function vioEnd37(start,lvl){const w=refFind('/tingkat_peringatan',lvl);return start&&w&&+w.period_month?dAdd(mAdd(start,+w.period_month),-1):''}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('change',e=>{const n=e.target;if(!S.drawer||S.drawer.r!=='/trn_pelanggaran'||!n.name||!['tanggal_mulai','kode_peringatan'].includes(n.name))return;
 const fm=document.getElementById('frm');if(!fm)return;const st=(fm.elements.tanggal_mulai||{}).value,lv=(fm.elements.kode_peringatan||{}).value,end=vioEnd37(st,lv);if(!end)return;
 const box=fm.querySelector('[data-dt="tanggal_akhir"]');if(!box)return;box.querySelector('.dt-t').value=dtShow(end);dtSet(box,end,false);box.dataset.fv=end;
 const h=box.querySelector('.dt-h');if(h)h.textContent=dfmt(end)+' · '+(refFind('/tingkat_peringatan',lv).period_month)+' months from Warning Start'});
