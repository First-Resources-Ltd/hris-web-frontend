/* ===== One-time local changes the user asked for: method of salary items and salary changes (SK) =====
 * {id, items:[{kode,metode}], sk:[{nik,ef,items:{code:amount},desc}], oid:[{nik,per,kode,amt}]} in prototype/uat/update.json (not in git).
 * An amount already in an SK is not added again. The same amount in Other Income & Deduction would be deducted twice:
 * it is removed from the effective month on (a copy stays in DB.__oidBak). */
function updInd37(C){if(!C||(DB.__upd||{})[C.id]||!EMP().length)return 0;const R={items:[],sk:[],oid:[],same:[],removed:[]};
 (C.items||[]).forEach(x=>{const k=refFind('/komponen_gaji',x.kode);if(k&&k.metode!==x.metode){R.items.push(x.kode+' '+k.metode+' > '+x.metode);k.metode=x.metode;k.updated_at=nowS();k.updated_by='Upload'}});indReset37();
 (C.sk||[]).forEach(x=>{const e=empAny(x.nik);if(!e||!e.nik){R.same.push(x.nik+' not found');return}
  Object.keys(x.items).forEach(code=>{const dup=(DB[OID]||[]).filter(a=>a.nik===x.nik&&a.kode_komponen_gaji===code&&+a.upah===+x.items[code]&&String(a.periode).slice(0,7)>=x.ef.slice(0,7));
   if(dup.length){DB.__oidBak=(DB.__oidBak||[]).concat({id:C.id,at:nowS(),rows:dup});DB[OID]=DB[OID].filter(a=>!dup.includes(a));R.removed.push(x.nik+' '+code+' x'+dup.length)}});
  const has=(DB[SKR]||[]).some(r=>r.nik===x.nik&&!/cancel|reject/i.test(r.status||'')&&Object.keys(x.items).some(c=>+skItems37(r)[c]===+x.items[c]));if(has){R.same.push(x.nik);return}
  const r=addRow(SKR,{nik:x.nik,nama:e.nama,nama_jabatan:e.posisi||'',kode_tingkat_jabatan:e.kode_tingkat_jabatan||'',tanggal_efektif:x.ef,upah_baru:'',sk_items:JSON.stringify(x.items),sk_items_lama:JSON.stringify(indBefore37(x.nik,x.ef,0)),deskripsi:x.desc||'',tipe_sk:'Individual'});
  Object.assign(r,{status:'Posted',approved_at:nowS(),approved_by:'Upload',posted_at:nowS(),posted_by:'Upload',created_by:'Upload'});if(CFG[SKR].calc)CFG[SKR].calc(r);R.sk.push(x.nik);indReset37()});
 /* Other Income & Deduction, posted: a record of the same employee, item and month is kept as it is */
 (C.oid||[]).forEach(x=>{const e=empAny(x.nik);if(!e||!e.nik||!oidOk37(refFind('/komponen_gaji',x.kode))){R.same.push(x.nik+' '+x.kode+' not possible');return}
  if((DB[OID]||[]).some(a=>a.nik===x.nik&&a.kode_komponen_gaji===x.kode&&String(a.periode).startsWith(x.per)&&!/cancel|reject/i.test(a.status||''))){R.same.push(x.nik+' '+x.kode);return}
  const r=addRow(OID,{nik:x.nik,nama:e.nama,periode:x.per+'-01',kode_komponen_gaji:x.kode,nama_komponen_gaji:nmOf('/komponen_gaji',x.kode),upah:x.amt,deskripsi:''});
  Object.assign(r,{status:'Posted',approved_at:nowS(),approved_by:'Upload',posted_at:nowS(),posted_by:'Upload',created_by:'Upload'});R.oid.push(x.nik+' '+x.kode)});
 DB.__upd=Object.assign({},DB.__upd,{[C.id]:Object.assign({at:nowS()},R)});audit({action:'Update',route:SKR,record:'Salary items and salary changes',detail:[R.items.join(', '),R.sk.length?'SK: '+R.sk.join(', '):'',R.oid.length?'Other Income & Deduction: '+R.oid.join(', '):'',R.removed.length?'removed from Other Income & Deduction: '+R.removed.join(', '):''].filter(Boolean).join('; ')});return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok&&typeof UAT_UPD!=='undefined'&&IS_UAT)try{let n=0;[].concat(UAT_UPD.ind||[]).forEach(C=>{n+=updInd37(C)});if(n)save()}catch(x){console.error(x)}return ok}})();
