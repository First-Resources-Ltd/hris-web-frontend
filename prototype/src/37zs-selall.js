/* ===== "Select all" boxes show what is selected =====
 * Every table: the box in the title is ticked when all rows are ticked and half ticked when some are, so a second
 * click on it clears the selection. Runs after each render, for every box whose action ends with "all". */
function selAllSync(){if(typeof document==='undefined')return;document.querySelectorAll('input[type=checkbox][data-chg$="all"]').forEach(h=>{
 const box=h.closest('table')||h.closest('.card')||h.closest('section');if(!box)return;
 const R=[...box.querySelectorAll('tbody input[type=checkbox]')].filter(x=>x!==h&&!x.disabled&&!(x.dataset.chg||'').endsWith('all'));
 const on=R.filter(x=>x.checked).length;h.checked=R.length>0&&on===R.length;h.indeterminate=on>0&&on<R.length})}
const _render37zs=render;render=function(){const out=_render37zs.apply(this,arguments);try{selAllSync()}catch(e){}return out};
