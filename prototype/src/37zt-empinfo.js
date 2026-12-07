/* ===== Upload problems name the employee =====
 * A message with an employee ID also shows the name and the work location, e.g. "<employee ID> (<name> · <location>)". */
function empTag(msg){return String(msg==null?'':msg).replace(/\b(\d{8,12})\b(?! \()/g,(m,no)=>{const e=typeof empAny==='function'?empAny(no):null;
 if(!e||!e.nama)return m;const loc=e.lokasi_fisik||nmOf('/lokasi',e.kode_lokasi_fisik)||'';return no+' ('+e.nama+(loc?' · '+loc:'')+')'})}
function empTagItems(R){if(R&&R.rev&&Array.isArray(R.rev.items))R.rev.items.forEach(q=>{if(q&&q.msg)q.msg=empTag(q.msg)});return R}
const _rvCheck37zt=rvCheck;rvCheck=function(){return empTagItems(_rvCheck37zt.apply(this,arguments))};
