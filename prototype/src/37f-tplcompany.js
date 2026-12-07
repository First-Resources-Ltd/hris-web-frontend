/* ===== Salary Template: one, several or all companies (user request 27 Nov 2026) =====
 * Company is a list of ticks (like "Salary Items in this template") with a filter; nothing ticked = all companies.
 * It is not required (21-compile4 made every early reference field of a master required). The codes are kept in
 * kode_perusahaan as "R01,R03" (empty = all); the database already links a template to several companies
 * (trn_template_gaji_perusahaan, api-30-payroll.js). Every place that matches a template to an employee's company
 * reads the list. */
const tplCos=t=>String((t&&t.kode_perusahaan)||'').split(',').map(s=>s.trim()).filter(Boolean);
const tplForCo=(t,co)=>{const L=tplCos(t);return !L.length||L.includes(co)};
(function(){const c=CFG['/template_gaji'];if(!c)return;const f=(c.F||[]).find(x=>x.k==='kode_perusahaan');if(!f)return;
 f.req=false;f.type='text';f.l='Company (none ticked = all companies)';f.map=[];
 const calc0=c.calc;c.calc=r=>{if(calc0)calc0(r);const L=tplCos(r);r.nama_perusahaan=L.length?L.map(k=>nmOf('/perusahaan',k)||k).join(', '):'All companies'}})();
const _inp37f=inp;inp=function(f,v,err){
 if(f.k!=='kode_perusahaan'||!S.drawer||S.drawer.r!=='/template_gaji')return _inp37f.apply(this,arguments);
 const on=new Set(String(v||'').split(',').filter(Boolean)),C=(DB['/perusahaan']||[]).filter(x=>x.aktif!=='Inactive'||on.has(x.kode));
 const sync="const h=document.getElementById('f_kode_perusahaan');h.value=[...document.querySelectorAll('.tplco input:checked')].map(x=>x.value).join(',');const n=document.getElementById('tplco_n');if(n)n.textContent=h.value?h.value.split(',').length+' selected':'All companies'";
 return '<div class="lbl" style="grid-column:1/-1"><span>Company <span class="mut small" style="font-weight:500">— tick one or more; none ticked = all companies</span></span>'+
  '<input type="hidden" id="f_kode_perusahaan" name="kode_perusahaan" value="'+esc(v||'')+'">'+
  '<div class="row" style="gap:10px;margin-bottom:6px"><label class="sin" style="max-width:320px"><input id="tplco_q" placeholder="Filter companies…" autocomplete="off" aria-label="Filter companies" oninput="const q=this.value.toLowerCase();document.querySelectorAll(\'.tplco label\').forEach(l=>{l.style.display=l.textContent.toLowerCase().includes(q)?\'\':\'none\'})"></label>'+
  '<b class="small" id="tplco_n">'+(on.size?on.size+' selected':'All companies')+'</b>'+
  '<button type="button" class="lnk small" onclick="document.querySelectorAll(\'.tplco input\').forEach(x=>{x.checked=false});'+sync.replace(/"/g,'&quot;')+'">Clear (all companies)</button></div>'+
  '<div class="cks tplco" style="max-height:220px;overflow:auto">'+C.map(x=>'<label><input type="checkbox" value="'+esc(x.kode)+'"'+(on.has(x.kode)?' checked':'')+' onchange="'+sync.replace(/"/g,'&quot;')+'"> '+esc(x.nama)+' <span class="mut small">'+esc(x.kode)+'</span></label>').join('')+'</div>'+
  (err?'<span class="err">'+err+'</span>':'')+'</div>'};
/* matching a template with an employee's company */
tplForCompany=function(co){const T=(DB['/template_gaji']||[]).filter(t=>t.aktif!=='Inactive');return T.find(t=>tplCos(t).includes(co))||T.find(t=>!tplCos(t).length)||null};
tplOfEmp=function(e){const m=(DB['/employee_template_gaji']||[]).find(x=>x.nik===e.nik);const t=m&&refFind('/template_gaji',m.template_code);return t&&tplForCo(t,e.kode_perusahaan)?t:tplForCompany(e.kode_perusahaan)};
tplsForCompany=function(co){return (DB['/template_gaji']||[]).filter(t=>t.aktif!=='Inactive'&&tplForCo(t,co))};
const _validate37f=validate;validate=function(route,vals,id){const E=_validate37f.apply(this,arguments);
 if(route==='/employee_template_gaji'&&vals.template_code&&E.template_code&&/^This template belongs to/.test(E.template_code)){
  const t=refFind('/template_gaji',vals.template_code)||{},e=empBy(vals.nik)||{};
  if(tplForCo(t,e.kode_perusahaan))delete E.template_code;else E.template_code='This template is for '+(t.nama_perusahaan||tplCos(t).join(', '))+'; the employee works at '+(e.nama_perusahaan||e.kode_perusahaan)}
 return E};
