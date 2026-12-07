/* ===== Sidebar option A: icon rail + flat menu panel · content zoom ===== */
const SECTS=(()=>{const o=[];let cur=null;NAV.forEach(n=>{if(n.sec){cur={l:n.sec,k:[]};o.push(cur)}else if(n.g&&cur)cur.k.push(n)});return o})();
const modOf=r=>{const p=IDX[r]||[];return p[0]&&p[0].g?p[0].g:null};
let RECENT=[];try{RECENT=JSON.parse(localStorage.getItem('inf-recent')||'[]')}catch(e){}
const _go=go;go=function(r){_go(r);if(IDX_R[r]){RECENT=[r].concat(RECENT.filter(x=>x!==r)).slice(0,6);try{localStorage.setItem('inf-recent',JSON.stringify(RECENT))}catch(e){}}S.rail=null;S.rq=''};
function railLeaf(l,sub){const on=S.v===l.r;return '<button class="rl'+(on?' on':'')+'" data-act="nav" data-id="'+l.r+'"'+(on?' aria-current="page"':'')+'><span>'+esc(l.l)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+(l.neu?'<em>NEW</em>':'')+'</button>'}
function railPanel(key){const q=(S.rq||'').toLowerCase(),hit=l=>!l.hid&&(!q||l.l.toLowerCase().includes(q));
 const filt='<div class="rf">'+ic('srch',14)+'<input id="rpq" placeholder="Filter menu…" value="'+esc(S.rq||'')+'" aria-label="Filter menu" autocomplete="off"></div>';
 if(key==='home'||key==='fav'){const F=FAV.filter(r=>IDX_R[r]&&hit(IDX_R[r])),R=RECENT.filter(r=>IDX_R[r]&&!FAV.includes(r)&&hit(IDX_R[r]));
  return '<div class="rph"><b>'+(key==='fav'?'Favourites':'Home')+'</b></div>'+filt+'<div class="rpb">'+(key==='home'?railLeaf({l:'Home',r:'/dashboard'}):'')+
   '<div class="rs">Favourites</div>'+(F.length?F.map(r=>railLeaf(IDX_R[r],IDX[r][0].l)).join(''):'<p class="rpe">Click ★ next to a page title to pin it here.</p>')+
   (R.length?'<div class="rs">Recently opened</div>'+R.map(r=>railLeaf(IDX_R[r],IDX[r][0].l)).join(''):'')+'</div>'}
 const n=TOPS.find(x=>x.g===key);if(!n)return '';let body='';
 const walk=(items,label)=>{let h='',loose=items.filter(x=>!x.k&&hit(x));if(loose.length)h+=(label?'<div class="rs">'+esc(label)+'</div>':'')+loose.map(x=>railLeaf(x)).join('');
  items.filter(x=>x.k).forEach(g=>{const leaves=[];(function f(z,pre){z.forEach(x=>{if(x.k)f(x.k,x.l);else if(hit(x))leaves.push([x,pre])})})(g.k,'');if(leaves.length)h+='<div class="rs">'+esc(g.l)+'</div>'+leaves.map(x=>railLeaf(x[0],x[1])).join('')});return h};
 body=walk(n.k,'Activities');
 return '<div class="rph"><span class="rpi">'+ic(n.i,18)+'</span><b>'+esc(n.l)+'</b></div>'+filt+'<div class="rpb"><button class="rl ov'+(S.v==='/module/'+key?' on':'')+'" data-act="nav" data-id="/module/'+key+'">'+ic('home',14)+'<span>Module overview</span></button>'+(body||'<p class="rpe">No menu matches “'+esc(S.rq)+'”.</p>')+'</div>'}
side=function(){const cur=S.rail||modOf(S.v)||(S.v==='/dashboard'?'home':'home'),open=!S.col;
 const ri=(key,icon,label,act,id)=>'<button class="ri'+(cur===key&&open?' on':cur===key?' cur':'')+'" data-act="'+(act||'railgo')+'" data-id="'+(id||key)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+(icon==='★'?'<span class="st">★</span>':ic(icon,20))+'</button>';
 const rail='<div class="rail"><button class="rlogo" data-act="railgo" data-id="home" aria-label="Home" title="Informance HRIS">i</button>'+ri('home','home','Home')+
  SECTS.map(s=>'<span class="rsep" title="'+esc(s.l)+'"></span>'+s.k.map(n=>ri(n.g,n.i,n.l)).join('')).join('')+
  '<span style="flex:1"></span>'+ri('fav','★','Favourites')+'<button class="ri" data-act="cmd" aria-label="Search (Ctrl K)" title="Search (Ctrl K)">'+ic('srch',20)+'</button>'+
  '<button class="ri" data-act="col" aria-label="'+(open?'Hide':'Show')+' menu panel" title="'+(open?'Hide':'Show')+' menu panel">'+ic('panel',20)+'</button></div>';
 return '<nav class="snav'+(S.mob?' open':'')+'" id="sb" aria-label="Main menu">'+rail+(open?'<div class="rpan">'+railPanel(cur)+'</div>':'')+'</nav>'};
Object.assign(ACT,{railgo:id=>{S.col=false;if(S.rail===id&&id!=='home'&&id!=='fav'){go('/module/'+id);return}S.rail=id;S.rq='';render()}});
document.addEventListener('input',e=>{if(e.target.id==='rpq'){S.rq=e.target.value;render()}});

/* ---------- content zoom (right side) ---------- */
let ZOOM=1;try{ZOOM=+localStorage.getItem('inf-zoom')||1}catch(e){}
const _topBar2=topBar;topBar=function(){const h=_topBar2(),z='<div class="zm" role="group" aria-label="Zoom content"><button data-act="zoom" data-id="-1" aria-label="Zoom out" title="Zoom out">−</button><button data-act="zoom" data-id="0" aria-label="Reset zoom" title="Reset zoom">'+Math.round(ZOOM*100)+'%</button><button data-act="zoom" data-id="1" aria-label="Zoom in" title="Zoom in">+</button></div>';
 return h.replace('<button class="gs"',z+'<button class="gs"')};
const _render2=render;render=function(){_render2();const m=document.getElementById('main');if(m&&m.style)m.style.zoom=ZOOM===1?'':String(ZOOM)};
ACT.zoom=id=>{const steps=[.7,.8,.9,1,1.1,1.25,1.4];let i=steps.indexOf(ZOOM);if(i<0)i=3;ZOOM=+id===0?1:steps[Math.max(0,Math.min(steps.length-1,i+ +id))];try{localStorage.setItem('inf-zoom',ZOOM)}catch(e){}render()};
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||!e.altKey)return;if(e.key==='='||e.key==='+'){e.preventDefault();ACT.zoom('1')}else if(e.key==='-'){e.preventDefault();ACT.zoom('-1')}else if(e.key==='0'){e.preventDefault();ACT.zoom('0')}});
