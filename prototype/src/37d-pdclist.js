/* ===== Personal Data Center: employee list first, searchable filters, location follows the company (26 Nov 2026) =====
 * 1. The page opens on a list of the employees that match the filters (name A–Z); a click on a name opens the full
 *    profile, with "Back to list" and ‹ › for the previous / next employee of the list.
 * 2. Company, Organization and Location are type-to-search lists (same look as Job Title), no long dropdown to scroll.
 * 3. With a company chosen, Location lists only the locations mapped to that company (Company Location,
 *    /detail_perusahaan). A chosen location that is not mapped to the new company is cleared. */
const PDCSS=[['nama_perusahaan','Company','Type a company…'],['department','Organization','Type an organization…'],['lokasi_fisik','Location','Type a location…']];
/* list in name order: the list, ‹ › and the "n of N" counter use the same order */
const _pdcList37=pdcList20;pdcList20=pdcList=function(P){return _pdcList37(P).slice().sort((a,b)=>String(a.nama||'').localeCompare(String(b.nama||'')))};
/* locations mapped to the chosen company (by name, as the filters are), or null when no company / no mapping */
function pdcMappedLoc(F){const co=F.nama_perusahaan;if(!co)return null;const c=(DB['/perusahaan']||[]).find(x=>x.nama===co);if(!c)return null;
 const L_=(DB['/detail_perusahaan']||[]).filter(x=>x.kode_perusahaan===c.kode).map(x=>x.nama_lokasi||nmOf('/lokasi',x.kode_lokasi)).filter(Boolean);
 return L_.length?[...new Set(L_)].sort((a,b)=>a.localeCompare(b)):[]}
const pdcToList=route=>{const P=pst(route);P.open=false;P.pg=1};
function pdcSsel(route,k,label,ph,opts,cur,P,note){const open=P.ssOpen===k,q=(open?P.ssQ||'':'').toLowerCase(),hits=q?opts.filter(o=>o.toLowerCase().includes(q)):opts;
 return '<div class="msel ssel pss'+(open?' open':'')+'"><span>'+esc(label)+'</span><button type="button" class="msel-b" data-act="pdcss" data-r="'+route+'" data-id="'+k+'" aria-expanded="'+open+'">'+esc(cur||'All')+ic('down',14)+'</button>'+
  (open?'<div class="msel-p"><div class="sin" style="margin-bottom:6px">'+ic('srch',14)+'<input id="pdcssq" data-r="'+route+'" placeholder="'+esc(ph)+'" value="'+esc(P.ssQ||'')+'" autocomplete="off" aria-label="Search '+esc(label.toLowerCase())+'"></div>'+
   (note?'<div class="mut small" style="padding:4px 8px 6px">'+note+'</div>':'')+
   '<button class="ssel-o'+(cur?'':' on')+'" data-act="pdcssset" data-r="'+route+'" data-k="'+k+'" data-id="">All</button>'+
   hits.slice(0,80).map(o=>'<button class="ssel-o'+(o===cur?' on':'')+'" data-act="pdcssset" data-r="'+route+'" data-k="'+k+'" data-id="'+esc(o)+'">'+esc(o)+'</button>').join('')+
   '<div class="mut small" style="padding:6px 8px">'+(hits.length>80?'Showing 80 of '+hits.length+' — keep typing':hits.length+' '+label.toLowerCase()+'(s)')+'</div></div>':'')+'</div>'}
const _pdc37=V.pdc;
V.pdc=route=>{const P=pst(route),F=P.pf||(P.pf={status:''});
 /* the company–location mapping is a connected list that is not read at sign-in */
 if(typeof API_ON!=='undefined'&&API_ON&&APIMAP['/detail_perusahaan']&&!API_LOADED['/detail_perusahaan']&&!API_PENDING['/detail_perusahaan'])apiLoad('/detail_perusahaan').then(()=>{if(S.v===route)render()});
 if(P.open&&!pdcList20(P).some(e=>e.nik===P.nik))P.open=false;
 let h=_pdc37(route);
 /* 2 + 3: searchable Company / Organization / Location (options = those of the select the earlier layers built) */
 PDCSS.forEach(([k,label,ph])=>{h=h.replace(new RegExp('<label><span>'+label+'</span><select data-chg="pdcf" data-r="[^"]*" data-k="'+k+'">([\\s\\S]*?)</select></label>'),(m,body)=>{
   let opts=[...body.matchAll(/<option(?: [^>]*)?>([^<]*)<\/option>/g)].map(x=>x[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')).filter(x=>x!=='All');
   let note='';
   const waiting=typeof API_ON!=='undefined'&&API_ON&&APIMAP['/detail_perusahaan']&&!API_LOADED['/detail_perusahaan'];
   /* the work location of an employee may be outside Company Location (the user, 05-12-2026): the filter keeps every location */
   if(false&&k==='lokasi_fisik'&&F.nama_perusahaan){const M=pdcMappedLoc(F);if(waiting)note='Loading the locations of '+esc(F.nama_perusahaan)+'…';
    else if(M&&M.length){opts=M;note='Locations of <b>'+esc(F.nama_perusahaan)+'</b>'}else if(M)note='No location is mapped to '+esc(F.nama_perusahaan)+' (Company Location); all locations are shown.'}
   /* only the work locations of the data access of the user (the user, 05-12-2026) */
   if(k==='lokasi_fisik'&&typeof SRV!=='undefined'&&SRV.me&&Array.isArray(SRV.me.locations)){const N=SRV.me.locations.map(c=>nmOf('/lokasi',c)||c);opts=opts.filter(o=>N.includes(o))}
   return pdcSsel(route,k,label,ph,opts,F[k]||'',P,note)})});
 const stepRe=/<div class="row" style="gap:8px"><button class="icb bd" data-act="pdcstep"[\s\S]*?aria-label="Next employee"[^>]*>[\s\S]*?<\/button><\/div>/;
 const L_=pdcList20(P);
 if(P.open){
  /* 1. profile of one employee: back to the list */
  return h.replace(stepRe,m=>'<div class="row" style="gap:8px">'+B('Back to list','pdclist',{sm:1,i:'left',r:route})+m.replace('<div class="row" style="gap:8px">',''))}
 /* 1. the list */
 const m=h.match(stepRe);if(!m)return h;const end=h.indexOf(m[0])+m[0].length,cut=h.indexOf('</div></div>',end)+'</div></div>'.length;
 const head=h.slice(0,cut).replace(m[0],'<span class="small mut" style="align-self:flex-end;padding-bottom:8px"><b style="color:var(--ink)">'+L_.length+'</b> employee'+(L_.length===1?'':'s')+'</span>').replace(/<button class="btn" data-act="pdcexp"[\s\S]*?<\/button>/,'');
 const pg=pager(route,L_.length),rows=L_.slice(pg.s,pg.s+pg.n);
 const list='<section class="card" style="overflow:hidden;margin-top:16px"><div class="tw"><table><thead><tr><th>Employee ID</th><th>Employee Name</th><th>Join Date</th><th>Termination Date</th><th>Employment Type</th><th>Job Level</th><th>Job Title</th><th>Organization</th><th>Location</th><th>Company</th><th>Status</th></tr></thead><tbody>'+
  (rows.map(e=>'<tr><td class="num">'+esc(e.nik)+'</td><td><button class="lnk" data-act="pdcopen" data-r="'+route+'" data-id="'+esc(e.nik)+'" style="font-weight:600;text-align:left">'+esc(e.nama)+'</button></td><td class="num">'+esc(dmy31(e.tanggal_bergabung||''))+'</td><td class="num">'+esc(dmy31(e.tanggal_resign||''))+'</td><td>'+esc(e.tipe_karyawan||'')+'</td><td>'+esc(e.kode_tingkat_jabatan||e.tingkat_jabatan||'')+'</td><td>'+esc(e.posisi||'')+'</td><td>'+esc(e.department||'')+'</td><td>'+esc(e.lokasi_fisik||'')+'</td><td>'+esc(e.nama_perusahaan||'')+'</td><td>'+chipFor(e.status)+'</td></tr>').join('')||
   '<tr><td colspan="11" class="empty">No employee matches the filters.</td></tr>')+'</tbody></table></div>'+pg.html+'</section>';
 return head+list};
Object.assign(ACT,{
 pdcopen:(id,b)=>{const P=pst(b.dataset.r);P.nik=id;P.open=true;P.row=0;render();window.scrollTo(0,0)},
 pdclist:(id,b)=>{pst(b.dataset.r).open=false;render()},
 pdcss:(id,b)=>{const P=pst(b.dataset.r);P.ssOpen=P.ssOpen===id?null:id;P.ssQ='';P.jtOpen=false;P.jlOpen=false;render();setTimeout(()=>{const i=document.getElementById('pdcssq');i&&i.focus()},0)},
 pdcssset:(id,b)=>{const r=b.dataset.r,k=b.dataset.k,P=pst(r),F=P.pf||(P.pf={});F[k]=id||'';P.ssOpen=null;P.ssQ='';P.row=0;P.nik=null;
  if(false&&k==='nama_perusahaan'&&F.lokasi_fisik){const M=pdcMappedLoc(F);if(M&&M.length&&!M.includes(F.lokasi_fisik))F.lokasi_fisik=''}
  pdcToList(r);render()}});
/* any filter change shows the list again */
const _pdcnav37=ACT.pdcnav;ACT.pdcnav=(id,b)=>{const P=pst(b.dataset.r);P.open=true;return _pdcnav37(id,b)};
const _pdcfclr37=ACT.pdcfclr;ACT.pdcfclr=(id,b)=>{pdcToList(b.dataset.r);return _pdcfclr37(id,b)};
const _pdcjtset37=ACT.pdcjtset;ACT.pdcjtset=(id,b)=>{pdcToList(b.dataset.r);return _pdcjtset37(id,b)};
const _pdcjlall37=ACT.pdcjlall;ACT.pdcjlall=(id,b)=>{pdcToList(b.dataset.r);return _pdcjlall37(id,b)};
const _pdcf37=CHG.pdcf;CHG.pdcf=el=>{pdcToList(el.dataset.r);return _pdcf37(el)};
const _pdcjlc37=CHG.pdcjlc;CHG.pdcjlc=el=>{pdcToList(el.dataset.r);return _pdcjlc37(el)};
document.addEventListener('input',e=>{if(e.target.id!=='pdcssq')return;const P=pst(e.target.dataset.r);P.ssQ=e.target.value;render();const i=document.getElementById('pdcssq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}});
document.addEventListener('mousedown',e=>{const o=document.querySelector('.pss.open');if(o&&!o.contains(e.target)){pst('/personal_data_center').ssOpen=null;render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.v==='/personal_data_center'&&pst(S.v).ssOpen){pst(S.v).ssOpen=null;render()}});
