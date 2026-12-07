/* ===== Sidebar option B: one labelled sidebar, modules expand in place (one open at a time) ===== */
function sbLeaves(n,hit){let h='';const loose=n.k.filter(x=>!x.k&&hit(x));if(loose.length)h+=loose.map(x=>railLeaf(x)).join('');
 n.k.filter(x=>x.k).forEach(g=>{const L=[];(function f(z,pre){z.forEach(x=>{if(x.k)f(x.k,x.l);else if(hit(x))L.push([x,pre])})})(g.k,'');if(L.length)h+='<div class="sbg">'+esc(g.l)+'</div>'+L.map(x=>railLeaf(x[0],x[1])).join('')});return h}
side=function(){const q=(S.rq||'').toLowerCase(),hit=l=>!l.hid&&(!q||l.l.toLowerCase().includes(q)),curMod=modOf((typeof SEGPARENT!=='undefined'&&SEGPARENT[S.v])||S.v);
 const openMod=S.openMod===undefined?curMod:S.openMod;
 const mods=SECTS.map((s,si)=>{const rows=s.k.map(n=>{const body=sbLeaves(n,hit),isOpen=q?!!body:openMod===n.g;if(q&&!body)return '';
   return '<div class="sbm sec'+si+(isOpen?' open':'')+(curMod===n.g?' cur':'')+'"><button class="sbh" data-act="modtog" data-id="'+n.g+'" aria-expanded="'+isOpen+'"><span class="sbi">'+ic(n.i,17)+'</span><span>'+esc(n.l)+'</span>'+ic('chev',14)+'</button>'+
    (isOpen?'<div class="sbb"><button class="rl ov'+(S.v==='/module/'+n.g?' on':'')+'" data-act="nav" data-id="/module/'+n.g+'">'+ic('home',14)+'<span>Module overview</span></button>'+body+'</div>':'')+'</div>'}).join('');
  return rows?'<div class="sbs sec'+si+'">'+esc(s.l)+'</div>'+rows:''}).join('');
 const F=FAV.filter(r=>IDX_R[r]&&hit(IDX_R[r]));
 return '<nav class="snav sbx'+(S.mob?' open':'')+'" id="sb" aria-label="Main menu"><div class="sbtop"><button class="rlogo" data-act="nav" data-id="/dashboard" aria-label="Home">i</button><div><b>Informance</b><span>HRIS</span></div></div>'+
  '<div class="rf sbf">'+ic('srch',14)+'<input id="rpq" placeholder="Find a menu…" value="'+esc(S.rq||'')+'" aria-label="Find a menu" autocomplete="off"></div>'+
  '<div class="sbl">'+(q?'':railLeaf({l:'Home',r:'/dashboard'}))+

  (mods||'<p class="rpe">No menu matches “'+esc(S.rq)+'”.</p>')+'</div></nav>'};
ACT.modtog=id=>{const cur=S.openMod===undefined?modOf(S.v):S.openMod;S.openMod=cur===id?'':id;render();const b=document.querySelector('[data-act="modtog"][data-id="'+id+'"]');if(b){b.focus();b.scrollIntoView({block:'nearest'})}};
const _go18=go;go=function(r){_go18(r);S.openMod=undefined};
if(!IC.chev)IC.chev='<path d="m9 6 6 6-6 6"/>';
/* keep the sidebar where it was after every click / page change; only nudge if the active item is out of view */
let SBTOP=0;const _render18=render;render=function(){const l=document.querySelector('.sbl');if(l)SBTOP=l.scrollTop;_render18();const n=document.querySelector('.sbl');if(n&&n.querySelector){n.scrollTop=SBTOP;const a=n.querySelector('.rl.on');if(a){const r=a.getBoundingClientRect(),b=n.getBoundingClientRect();if(r.top<b.top||r.bottom>b.bottom)a.scrollIntoView({block:'nearest'})}}};

/* module colour follows the current module's section */
const SECCOL=['#6366F1','#10B981','#F59E0B','#EC4899','#0EA5E9','#8B5CF6'];
const _render18b=render;render=function(){const g=modOf((typeof SEGPARENT!=='undefined'&&SEGPARENT[S.v])||S.v)||(S.v||'').replace('/module/','');const si=SECTS.findIndex(s=>s.k.some(n=>n.g===g));document.documentElement&&document.documentElement.style&&document.documentElement.style.setProperty&&document.documentElement.style.setProperty('--mod',SECCOL[si<0?0:si]);_render18b()};

/* favourites live in the top bar (star button + dropdown) instead of the sidebar */
const _topBar18=topBar;topBar=function(){const h=_topBar18(),n=FAV.filter(r=>IDX_R[r]).length,o=!!S.favOpen;
 const pop=o?'<div class="favpop" role="menu" aria-label="Favourites"><div class="favh"><b>Favourites</b><span class="mut small">'+n+'</span></div>'+
  (n?FAV.filter(r=>IDX_R[r]).map(r=>'<div class="favi"><button role="menuitem" data-act="favgo" data-id="'+r+'"><span class="favd" style="background:'+SECCOL[Math.max(0,SECTS.findIndex(s=>s.k.some(x=>x.g===modOf(r))))]+'"></span><span><b>'+esc(IDX_R[r].l)+'</b><small>'+esc(IDX[r][0].l)+'</small></span></button><button class="icb" data-act="fav" data-id="'+r+'" aria-label="Remove '+esc(IDX_R[r].l)+' from favourites">'+ic('x',14)+'</button></div>').join(''):'<p class="mut small" style="padding:8px 12px;margin:0">No favourites yet.</p>')+
  (RECENT.filter(r=>IDX_R[r]&&!FAV.includes(r)).length?'<div class="favh" style="border-top:1px solid var(--line2)"><b>Recently opened</b></div>'+RECENT.filter(r=>IDX_R[r]&&!FAV.includes(r)).slice(0,4).map(r=>'<div class="favi"><button role="menuitem" data-act="favgo" data-id="'+r+'"><span class="favd" style="background:#CBD5E1"></span><span><b>'+esc(IDX_R[r].l)+'</b><small>'+esc(IDX[r][0].l)+'</small></span></button><button class="icb" data-act="fav" data-id="'+r+'" aria-label="Add '+esc(IDX_R[r].l)+' to favourites">★</button></div>').join(''):'')+
  '<p class="favtip mut small">Tip: click ☆ next to any page title to pin it here.</p></div>':'';
 const btn='<div class="favw"><button class="favb'+(o?' on':'')+'" data-act="favtog" aria-haspopup="menu" aria-expanded="'+o+'" title="Favourites"><span class="st">★</span><span>Favourites</span>'+(n?'<em>'+n+'</em>':'')+'</button>'+pop+'</div>';
 return h.replace('<div class="zm"',btn+'<div class="zm"')};
ACT.favtog=()=>{S.favOpen=!S.favOpen;render()};
ACT.favgo=id=>{S.favOpen=false;go(id)};
document.addEventListener('mousedown',e=>{if(S.favOpen&&!(e.target.closest&&e.target.closest('.favw'))){S.favOpen=false;render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.favOpen){S.favOpen=false;render()}});
