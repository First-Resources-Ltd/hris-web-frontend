/* ===== UAT 5 (Hasil UAT5.docx, 29-11-2026) ===== */

/* ---------- UAT5-01/02: New Employee — several identity cards, each with the fields of its type; no NPWP box ----------
 * idcards = JSON list. The KTP (or the first card) is also kept in id_type / no_ktp / ktp_valid, which other screens
 * read. KTP Address is asked only when there is a KTP. NPWP is filled in PPh 21 › Employee PTKP. */
const IDF37={no:'Card Number',penerbit:'Issued By',terbit:'Issue Date',seumur:'Valid for Life',exp:'Valid Until',alamat:'KTP Address'};
const idKind37=t=>{const s=String(t||'');return /^KTP/i.test(s)?'KTP':/keluarga|family card|^KK/i.test(s)?'KK':/pas+por/i.test(s)?'PAS':/kitas|kitap|visa/i.test(s)?'KIT':/^SIM/i.test(s)?'SIM':'OTH'};
const idCols37=t=>({KTP:['no','penerbit','seumur','exp','alamat'],KK:['no','penerbit','terbit'],PAS:['no','penerbit','terbit','exp'],KIT:['no','penerbit','terbit','exp'],SIM:['no','penerbit','exp'],OTH:['no','penerbit','terbit','exp']})[idKind37(t)];
const idExp37=t=>['PAS','KIT','SIM'].includes(idKind37(t));
const idTypes37=()=>{const L_=refRows('/id_card_type').filter(x=>x.aktif!=='Inactive'&&!/npwp/i.test(x.nama)).map(x=>x.nama);return L_.length?L_:['KTP','Kartu Keluarga','Paspor']};
const idName37=t=>idTypes37().find(x=>idKind37(x)===idKind37(t)&&idKind37(t)!=='OTH')||t;
function idRows37(v,cur){let R=[];try{R=JSON.parse(v||'[]')||[]}catch(x){}if(!Array.isArray(R))R=[];cur=cur||{};
 if(!R.length&&!v)R=[{tipe:idName37(cur.id_type||'KTP'),no:cur.no_ktp||'',seumur:cur.ktp_valid?'No':'Yes',exp:cur.ktp_valid||''}];
 else if(R.length===1&&idKind37(R[0].tipe)==='KTP'&&!R[0].no&&cur.no_ktp)R[0].no=cur.no_ktp;
 const k=R.find(x=>idKind37(x.tipe)==='KTP');if(k&&k.alamat===undefined)k.alamat=cur.ktp_address||'';return R}
const idAddr37=R=>(R.find(x=>idKind37(x.tipe)==='KTP')||{}).alamat||'';
const idMain37=R=>R.find(x=>idKind37(x.tipe)==='KTP')||R[0]||{};
(function(){const c=CFG['/new_employee'];if(!c||c.F.some(f=>f.k==='idcards'))return;const i=c.F.findIndex(f=>f.k==='id_type');c.F.splice(i+1,0,...pform('Identity Cards#idcards'));c.F=c.F.filter(f=>f.k!=='npwp');
 c.F.forEach(f=>{if(['idcards','id_type','no_ktp','ktp_valid','ktp_address'].includes(f.k))f.req=false});c._D=null;if(typeof UPSKIP!=='undefined'&&!UPSKIP.includes('idcards'))UPSKIP.push('idcards')})();
const _inp37id=inp;inp=function(f,v,err){if(!(isNE()&&!S.modal))return _inp37id.apply(this,arguments);const cur=drawerCur(),R=idRows37(cur.idcards,cur);
 if(['id_type','no_ktp','ktp_valid'].includes(f.k)){const m=idMain37(R),x={id_type:m.tipe,no_ktp:m.no,ktp_valid:m.exp}[f.k];return '<input type="hidden" id="f_'+f.k+'" name="'+f.k+'" value="'+esc(x||'')+'">'}
 if(f.k==='ktp_address')return '<input type="hidden" id="f_ktp_address" name="ktp_address" value="'+esc(idAddr37(R))+'">';
 if(f.k!=='idcards')return _inp37id.apply(this,arguments);
 const T=idTypes37(),fld=(r,i,k)=>{if(k==='exp'&&idKind37(r.tipe)==='KTP'&&r.seumur!=='No')return '';if(k==='alamat')return '<label class="lbl" style="grid-column:1/-1"><span>'+IDF37[k]+' <span class="req">*</span></span><textarea data-idc="'+i+'.alamat" rows="2">'+esc(r.alamat||'')+'</textarea></label>';
  const a='data-idc="'+i+'.'+k+'"',q=k==='no'||(k==='exp'&&(idExp37(r.tipe)||r.seumur==='No'));
  return '<label class="lbl"><span>'+IDF37[k]+(q?' <span class="req">*</span>':'')+'</span>'+(k==='seumur'?'<select '+a+'><option'+(r.seumur!=='No'?' selected':'')+'>Yes</option><option'+(r.seumur==='No'?' selected':'')+'>No</option></select>':'<input '+a+(k==='terbit'||k==='exp'?' type="date"':'')+' value="'+esc(r[k]||'')+'">')+'</label>'};
 return '<div class="lbl full"><span>Identity Cards <span class="mut small" style="font-weight:400">(add every card, e.g. KTP and Kartu Keluarga or Paspor)</span></span><input type="hidden" id="f_idcards" name="idcards" value="'+esc(JSON.stringify(R))+'">'+
  R.map((r,i)=>'<div class="idc37"><div class="row jb" style="gap:10px;margin-bottom:8px"><label class="lbl" style="flex:1;max-width:320px"><span>Card Type</span><select data-idc="'+i+'.tipe">'+(T.includes(r.tipe)||!r.tipe?T:[r.tipe].concat(T)).map(t=>'<option'+(t===r.tipe?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><button type="button" class="icb del" data-idcdel="'+i+'" aria-label="Remove card '+(i+1)+'">'+ic('trash',16)+'</button></div><div class="idcf37">'+idCols37(r.tipe).map(k=>fld(r,i,k)).join('')+'</div></div>').join('')+
  '<div><button type="button" class="btn sm" data-idcadd="1">+ Add identity card</button></div>'+(err?'<span class="err">'+esc(err)+'</span>':'')+'</div>'};
function idSync37(){const h=document.getElementById('f_idcards');if(!h)return null;const R=idRows37(h.value);document.querySelectorAll('[data-idc]').forEach(el=>{const [i,k]=el.dataset.idc.split('.');if(R[+i])R[+i][k]=el.value});
 h.value=JSON.stringify(R);const m=idMain37(R);[['id_type',m.tipe],['no_ktp',m.no],['ktp_valid',m.exp],['ktp_address',idAddr37(R)]].forEach(x=>{const n=document.getElementById('f_'+x[0]);if(n)n.value=x[1]||''});return R}
function idDraw37(R){const m=idMain37(R),st=S.drawer.vals&&S.drawer.vals.__status;S.drawer.vals=Object.assign(readForm(),{idcards:JSON.stringify(R),id_type:m.tipe||'',no_ktp:m.no||'',ktp_valid:m.exp||'',ktp_address:idAddr37(R)});if(st)S.drawer.vals.__status=st;render()}
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.idc)idSync37()},true);
document.addEventListener('change',e=>{const d=e.target.dataset&&e.target.dataset.idc;if(!d)return;const R=idSync37();if(R&&/\.(tipe|seumur)$/.test(d)){const r=R[+d.split('.')[0]],keep=idCols37(r.tipe);['penerbit','terbit','seumur','exp','alamat'].forEach(k=>{if(!keep.includes(k))delete r[k]});if(r.seumur==='Yes')r.exp='';idDraw37(R)}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-idcadd],[data-idcdel]');if(!t)return;const R=idSync37()||[];
 if(t.dataset.idcadd){const T=idTypes37(),n=T.find(x=>!R.some(r=>r.tipe===x))||T[0];R.push({tipe:n,no:''})}else R.splice(+t.dataset.idcdel,1);idDraw37(R)});
function idErr37(R){if(!R.length)return 'Add at least one identity card.';const seen=new Set();for(const r of R){const n=String(r.no||'').trim(),m=refRows('/id_card_type').find(x=>x.nama===r.tipe),dg=m?+m.digits||0:0;
  if(!n)return r.tipe+': fill the card number.';if(dg&&n.replace(/\D/g,'').length!==dg)return r.tipe+': the number must have '+dg+' digits.';if(seen.has(r.tipe+n))return r.tipe+' '+n+' is entered twice.';seen.add(r.tipe+n);
  if(idKind37(r.tipe)==='KTP'&&!String(r.alamat||'').trim())return r.tipe+': fill the KTP Address.';
  if((idExp37(r.tipe)||r.seumur==='No')&&!r.exp)return r.tipe+': fill Valid Until.';if(r.terbit&&r.exp&&r.exp<r.terbit)return r.tipe+': Valid Until is before the Issue Date.'}return ''}
const _validate37id=validate;validate=function(route,vals,id){if(route!=='/new_employee'||!vals||vals.idcards===undefined||vals.idcards==='')return _validate37id.apply(this,arguments);
 const R=idRows37(vals.idcards,vals),m=idMain37(R),ktp=R.some(x=>idKind37(x.tipe)==='KTP');Object.assign(vals,{id_type:m.tipe||'',no_ktp:m.no||'',ktp_valid:m.exp||'',ktp_address:idAddr37(R)});if(vals.same_addr==='Yes'&&ktp)vals.domicile_address=vals.ktp_address;
 const E=_validate37id.apply(this,arguments)||{};['id_type','no_ktp','ktp_valid'].forEach(k=>delete E[k]);const x=idErr37(R);if(x)E.idcards=x;
 delete E.ktp_address;if(!ktp){if(vals.same_addr==='Yes')E.same_addr='There is no KTP: choose No and fill the domicile address'}return E};
(function(){const c=CFG['/new_employee'],op=c.onPost;c.onPost=r=>{const out=op?op(r):undefined;if(!r.idcards)return out;const e=(r.nik_manual&&empBy(r.nik_manual))||EMP().find(x=>x.nama===r.nama&&x.tanggal_bergabung===r.tanggal_bergabung);
 if(e){const L_=idRows37(r.idcards,r).filter(x=>x.no).map(x=>({tipe:x.tipe,no:x.no,penerbit:x.penerbit||'',terbit:x.terbit||'',seumur:idKind37(x.tipe)==='KTP'&&x.seumur!=='No'?'Yes':'No',exp:x.exp||'',file:''}));if(L_.length)pmX(e.nik).idcard=L_}return out}})();

/* ---------- UAT5-03: New Employee — Work and Payroll Location list only the locations of the chosen company ---------- */
const _optsFor37loc=optsFor;optsFor=function(f,cur){const o=_optsFor37loc.apply(this,arguments);if(!['kode_lokasi_fisik','kode_lokasi_payroll'].includes(f.k)||!isNE())return o;
 const co=drawerCur().kode_perusahaan;if(!co)return [];const M=new Set(locsOfCompany(co).map(x=>String(x[0])));return M.size?o.filter(x=>M.has(String(x[0]))):o};

/* ---------- UAT5-04: "Add …" lists can be searched by typing ---------- */
const pickAdd37=(k,label,opts)=>'<div class="pickadd37">'+rpPick({k,l:label},'',opts,'',{ph:'Type to search '+label.toLowerCase()+'…'})+'</div>';

/* ---------- UAT5-05/06: job titles per organization ----------
 * A title mapped without a location applies to every location; titles mapped to the chosen location are added to
 * those (before, one location-specific title hid all general ones). The mapping is filled once from the existing
 * data: titles held by employees (active and resigned) and the organization of each title in Job Title. */
/* Personnel Policy › Job Title follows Organization: No = every active job title can be chosen (user, 02-12-2026) */
posOptsForDept=function(cur){if(pol('emp').jt_org!=='Yes')return (DB['/posisi']||[]).filter(p=>p.aktif!=='Inactive').map(p=>[p.kode,p.nama]);const T=(DB['/trn_posisi']||[]).filter(x=>x.kode_department===cur.kode_department),L_=T.filter(x=>!x.kode_lokasi||x.kode_lokasi===cur.kode_lokasi_fisik),U=L_.length?L_:T;
 return [...new Set(U.map(x=>x.kode_posisi))].map(c=>{const p=refFind('/posisi',c);return p&&p.aktif==='Inactive'?null:[c,p?p.nama:c]}).filter(Boolean)};
function orgjtSeed37(){if(DB.__orgjt37)return 0;const T=DB['/trn_posisi']=DB['/trn_posisi']||[],D=new Set((DB['/department']||[]).filter(d=>d.aktif!=='Inactive').map(d=>d.kode)),P=new Map((DB['/posisi']||[]).filter(p=>p.aktif!=='Inactive').map(p=>[p.kode,p]));
 const have=new Set(T.filter(x=>!x.kode_lokasi).map(x=>x.kode_department+'|'+x.kode_posisi));let id=T.reduce((a,x)=>Math.max(a,+x.id||0),0);
 const add=(d,p)=>{const k=d+'|'+p;if(!d||!p||have.has(k)||!D.has(d)||!P.has(p))return;have.add(k);T.push({id:++id,kode_department:d,kode_lokasi:'',kode_posisi:p,nama_posisi:P.get(p).nama,created_at:nowS(),created_by:'System'})};
 (DB['/personal_data_center']||[]).forEach(e=>add(e.kode_department,e.kode_posisi));P.forEach((p,k)=>add(p.kode_department,k));DB.__orgjt37=1;return 1}
(function(){const L0=load;load=function(){const ok=L0.apply(this,arguments);if(ok)try{if(orgjtSeed37())save()}catch(x){console.error(x)}return ok}})();

/* ---------- UAT5-07: drafts are always listed; a record just saved is never hidden by the period ----------
 * The Period filter left out records without a date or outside the month, so a draft could not be found again. */
const _trxRows37dr=trxRows;trxRows=function(route){const P=pst(route),R=_trxRows37dr.apply(this,arguments);if((!P.d1&&!P.d2)||!['All','Draft',undefined].includes(P.ttab))return R;
 const a=P.d1,b=P.d2;let A;P.d1='';P.d2='';try{A=_trxRows37dr.apply(this,arguments)}finally{P.d1=a;P.d2=b}const S_=new Set(R),D_=A.filter(r=>r.status==='Draft'&&!S_.has(r));return D_.length?D_.concat(R):R};
const _doSave37dr=doSave;doSave=function(){const D=S.drawer,r=D&&D.r,isT=r&&TRX[r],before=isT?new Set((DB[r]||[]).map(x=>x.id)):null,out=_doSave37dr.apply(this,arguments);
 if(isT&&!S.drawer){const P=pst(r);let w=false;(DB[r]||[]).filter(x=>!before.has(x.id)||(D.id&&String(x.id)===String(D.id))).forEach(x=>{const v=String(TRX[r].date(x)||'').slice(0,10);if(!v)return;if(P.d1&&v<P.d1){P.d1=v;w=true}if(P.d2&&v>P.d2){P.d2=v;w=true}});if(w)render()}return out};
