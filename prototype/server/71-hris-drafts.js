/* ===== Delete a draft (the user, 05-12-2026) =====
   A draft opened from the status "Drafts" has the button Delete draft next to Save as Draft, on every form with drafts.
   The server removes it (only within the rights of the menu); the records of the list are never deleted here. */
{const _dh71=drawerHtml;drawerHtml=function(){let h=_dh71.apply(this,arguments);const D=S.drawer;
  if(D&&SRV.ready&&SRV.types[D.r]&&xIsDraft(D.id)&&typeof h==='string')h=h.replace(/(<button[^>]*data-act="drsave")/,B('Delete draft','drdel',{i:'x'}).replace('<button','<button style="margin-right:8px"')+'$1');return h};
 ACT.drdel=()=>{const D=S.drawer;if(!D||!xIsDraft(D.id))return;openModal({k:'confirm',t:'Delete this draft?',b:'The draft is removed for everyone. Nothing else changes.',ok:'Delete draft',act:'drdelok',id:D.id,i:'x'})};
 ACT.drdelok=id=>{const D=S.drawer,r=(D&&D.r)||S.v;S.modal=null;srvWork('Deleting the draft…',async()=>{await sapi('DELETE','drafts/'+xDraftId(id));await srvLoad(r);return ()=>{S.drawer=null;render();toast('The draft is deleted.')}})
  .then(f=>f&&f()).catch(e=>srvInfo('The draft was not deleted',[e.message]))}}
/* Termination: no NEW flag in the sidebar either (XNEW), the user checked every screen (05-12-2026) */
for(let i=XNEW.length-1;i>=0;i--){const p=IDX[XNEW[i]];if(p&&p[0]&&p[0].g==='trm')XNEW.splice(i,1)}
