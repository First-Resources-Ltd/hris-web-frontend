/* ===== Bulk delete on every generic list whose rows can be deleted one by one =====
 * Same pattern as the lists with acts:'Delete' (e.g. /employee_last_spt): a checkbox column (select all on the page)
 * and a "Delete (n)" button in the toolbar, then the usual "Delete n selected record(s)?" confirmation (doBulk).
 * The row edit / delete icons stay. Masters keep the in-use rule of 22-compile5: a selected record whose code is
 * still used is not deleted; the dialog names it and offers to delete the others.
 * Connected screens delete through the API (38-api doBulk: one DELETE per row, then the list is read again). */
const bulkDelOn=route=>{const c=CFG[route];if(!c||c.t!=='list'||c.ro||c.noadd||c.tabs||c.ttabs||c.acts||c.pdc)return false;
 if(typeof API_ON!=='undefined'&&API_ON&&APIMAP[route]&&!APIMAP[route].del)return false;return true};
const _vList37b=vList;vList=function(route){let h=_vList37b.apply(this,arguments);if(!bulkDelOn(route))return h;
 const P=pst(route),R=rowsOf(route),pg=pager(route,R.length),pageRows=R.slice(pg.s,pg.s+pg.n),r_=esc(route);
 const selN=[...P.sel].filter(id=>R.some(r=>String(r.id)===id)).length,allSel=pageRows.length&&pageRows.every(r=>P.sel.has(String(r.id)));
 /* checkbox column */
 h=h.replace('<thead><tr><th style="width:1%">Action</th>','<thead><tr><th style="width:40px"><input type="checkbox" data-chg="selall" data-r="'+r_+'" aria-label="Select all on this page"'+(allSel?' checked':'')+'></th><th style="width:1%">Action</th>');
 h=h.replace(/<tr><td style="white-space:nowrap"><button class="icb" data-act="open" data-r="([^"]*)" data-id="([^"]*)"/g,(m,r,id)=>'<tr><td><input type="checkbox" data-chg="sel" data-r="'+r+'" data-id="'+id+'" aria-label="Select row"'+(P.sel.has(String(id))?' checked':'')+'></td>'+m.slice(4));
 h=h.replace(/<tr><td colspan="(\d+)" class="empty">/,(m,n)=>'<tr><td colspan="'+(+n+1)+'" class="empty">');
 /* toolbar button, right of the search / filters */
 const btn='<div class="row" style="gap:6px">'+B('Delete'+(selN?' ('+selN+')':''),'bulk',{sm:1,i:'trash',r:route,id:'Delete',dis:!selN,d:1})+'</div>';
 h=h.replace(/(<div class="tbar"><div class="row">[\s\S]*?<\/div>)(<\/div><div class="tw">)/,'$1'+btn+'$2');
 return h};
/* only the selected rows that are still in the list count (a row deleted elsewhere drops out) */
let BULKFREE=null;
const _bulk37b=ACT.bulk;ACT.bulk=(id,b)=>{const route=b.dataset.r,c=CFG[route];if(id!=='Delete'||!bulkDelOn(route))return _bulk37b(id,b);
 const P=pst(route),rows=[...P.sel].map(x=>rowOf(route,x)).filter(Boolean);P.sel=new Set(rows.map(r=>String(r.id)));
 if(!isMaster(c))return _bulk37b(id,b);
 const used=[],free=[];rows.forEach(r=>{const u=r.kode!=null?usageOf(route,r.kode):[];(u.length?used:free).push([r,u])});
 if(!used.length)return _bulk37b(id,b);
 const list='<ul class="usel">'+used.slice(0,8).map(([r,u])=>'<li><b>'+esc(r.kode)+' – '+esc(r.nama||'')+'</b> <span class="mut">('+esc(u.map(x=>x[0]+' '+x[1]).slice(0,3).join(', '))+')</span></li>').join('')+(used.length>8?'<li class="mut">… '+(used.length-8)+' more</li>':'')+'</ul>';
 BULKFREE=free.map(x=>String(x[0].id));
 if(!free.length){openModal({k:'confirm',t:'This data is in use',b:'The selected record'+(used.length>1?'s are':' is')+' still used and cannot be deleted:'+list+'You can set them to <b>Inactive</b> instead, so they can no longer be chosen for new data.',ok:'OK',act:'mclose',i:'key'});return}
 openModal({k:'confirm',t:'Some data is in use',b:used.length+' of '+rows.length+' selected record(s) cannot be deleted because they are still used:'+list+'Delete the other '+free.length+' record(s)?',ok:'Delete '+free.length,act:'bulkfree',d:1,i:'trash',r:route})};
ACT.bulkfree=(id,b)=>{const route=b.dataset.r,P=pst(route);P.sel=new Set(BULKFREE||[]);BULKFREE=null;S.modal=null;doBulk(route,'Delete')};
