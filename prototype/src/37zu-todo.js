/* ===== Transaction lists open on the records that still need an action =====
 * The default status filter is "To process": In Progress (Open), Approved and Draft, whatever their date. "All
 * statuses" and each single status stay in the filter (decision of the user, 02-12-2026; before, "All" was the default).
 * The list is drawn as "All" (checkboxes and every bulk button), with only the records that still need an action. */
const TODO37=['Open','Approved','Draft'];
const _trxRows37zu=trxRows;trxRows=function(route){const P=pst(route);if(P.ttab!=='Todo'&&!P.__todoView)return _trxRows37zu.apply(this,arguments);
 const tab=P.ttab,d1=P.d1,d2=P.d2;P.ttab='All';P.d1='';P.d2='';try{return _trxRows37zu.apply(this,arguments).filter(r=>TODO37.includes(r.status))}finally{P.ttab=tab;P.d1=d1;P.d2=d2}};
const _vtrx37zu=V.trx;V.trx=route=>{const P=pst(route);if(P.__todo37!==1){P.__todo37=1;P.__st37=1;P.ttab='Todo'}
 const todo=P.ttab==='Todo';if(todo){P.ttab='All';P.__todoView=1}let h;try{h=_vtrx37zu(route)}finally{if(todo){P.ttab='Todo';delete P.__todoView}}
 if(P.det!=null||P.mass)return h;const n=(DB[route]||[]).filter(r=>TODO37.includes(r.status)).length;
 h=h.replace(/(<select data-chg="trxst"[^>]*>)/,'$1<option value="Todo"'+(todo?' selected':'')+'>To process ('+n+')</option>');
 return todo?h.replace(/(<select data-chg="trxst"[^>]*>[\s\S]*?)<option value="All" selected>/,'$1<option value="All">'):h};
