/* ===== Sort on every table header (the user, 05-12-2026) =====
   The grid tables (one header row) already sort (37k-uat2.js). This adds a sort to the other tables of a screen: the
   tables with two header rows (Salary Analysis, THR, BPJS …) and the tables the grid leaves out. A click on a column
   header sorts the rows shown, again for the other direction; a total row stays at the bottom. */
{const XSORT={};
 const xsNum=t=>{const s=String(t).trim();let m=s.match(/^(\d{2})-(\d{2})-(\d{4})$/);if(m)return +(m[3]+m[2]+m[1]);m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return +(m[1]+m[2]+m[3]);
  const n=s.replace(/^(IDR|Rp)\s*/i,'').replace(/,/g,'');return /^-?\d+(\.\d+)?%?$/.test(n)?parseFloat(n):null};
 /* the column of each header cell, with rowspan and colspan; only cells over one column sort */
 const xsCols=T=>{const used=[],out=[];[...T.tHead.rows].forEach((tr,ri)=>{used[ri]=used[ri]||[];let c=0;[...tr.cells].forEach(th=>{while(used[ri][c])c++;
   for(let r=0;r<(th.rowSpan||1);r++){used[ri+r]=used[ri+r]||[];for(let k=0;k<(th.colSpan||1);k++)used[ri+r][c+k]=1}if((th.colSpan||1)===1)out.push([th,c]);c+=th.colSpan||1})});
  return {out,n:Math.max(0,...used.map(u=>u.length))}};
 const xsApply=(T,col,dir,n)=>{const body=T.tBodies[0];if(!body)return;const rows=[...body.rows],data=rows.filter(r=>r.cells.length===n&&!/^\s*total/i.test(r.cells[0].textContent)&&!r.classList.contains('sa-tot')&&!r.classList.contains('tot'));
  if(data.length<2)return;const rest=rows.filter(r=>!data.includes(r));const v=r=>(r.cells[col]||{}).textContent||'';
  data.sort((a,b)=>{const x=v(a),y=v(b),nx=xsNum(x),ny=xsNum(y);return dir*(nx!=null&&ny!=null?nx-ny:x.localeCompare(y,undefined,{numeric:true,sensitivity:'base'}))});
  data.concat(rest).forEach(r=>body.appendChild(r))};
 const xsTables=()=>{const host=document.querySelector('main');if(!host)return [];return [...host.querySelectorAll('table')].filter(T=>T.tHead&&T.tBodies[0]&&!T.classList.contains('g-t')&&!T.querySelector('th.g-h')&&!T.closest('.md,.drw,.ctxm,#rptprint,.slip-doc'))};
 function xsEnhance(){if(!S||!S.v)return;xsTables().forEach((T,i)=>{const {out,n}=xsCols(T),key=S.v+'|'+i;T.dataset.xs=key;T.dataset.xsn=n;
  out.forEach(([th,c])=>{if(!th.textContent.trim()||th.querySelector('input'))return;th.dataset.xsc=c;th.style.cursor='pointer';th.title=th.title||'Click to sort';
   th.classList.remove('g-asc','g-desc');const st=XSORT[key];if(st&&st.c===c)th.classList.add(st.d<0?'g-desc':'g-asc')});
  const st=XSORT[key];if(st)xsApply(T,st.c,st.d,n)})}
 const _r70=render;render=function(){const out=_r70.apply(this,arguments);try{xsEnhance()}catch(e){}return out};
 document.addEventListener('click',e=>{const th=e.target.closest&&e.target.closest('th[data-xsc]');if(!th||th.classList.contains('g-h'))return;const T=th.closest('table');if(!T||!T.dataset.xs)return;
  const key=T.dataset.xs,c=+th.dataset.xsc,st=XSORT[key];XSORT[key]={c,d:st&&st.c===c?-st.d:1};xsEnhance()});
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('th[data-xsc]'))e.target.click()})}
