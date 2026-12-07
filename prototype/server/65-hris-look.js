/* ---------- One look for every screen of port 3200 (the user, 05-12-2026: "format like the design I approved") ----------
   The approved design is the standard list page: buttons with an icon, the search box with the magnifier icon, filters that read
   "Status: All" inside the drop-down, tabs with an underline, a short page description. Screens written later draw some of these
   their own way; after every render this pass gives them the standard look. Only the look: no data, no action and no event changes
   (every action of a screen is on data-act / data-chg, which stay on the same elements). */
const LOOK_I=[[/^(reload|refresh|check again)$/i,'refresh'],[/^(add|new)\b/i,'plus'],[/(excel|export|download|template|format)$/i,'dl'],[/^(upload|import)\b/i,'up'],
 [/^edit\b/i,'edit'],[/^delete\b/i,'trash'],[/^(unpost|unposting|undo)\b/i,'undo'],[/^(post|send|submit)\b/i,'send'],[/^(view|preview|open)\b/i,'eye'],
 [/^(filter|advance filter)\b/i,'filter'],[/^(cancel|close|clear)\b/i,'x'],[/^(inactive|inactivate)\b/i,'ban'],[/^(copy|duplicate)\b/i,'copy'],[/^print\b/i,'file'],[/^all (months|periods)$/i,'cal']];
function lookPass(root){if(!root||!root.querySelectorAll)return;
 /* buttons of the page and of its tool bars: an icon when the screen gave none (not in tables: the row buttons stay short) */
 root.querySelectorAll('.ph .row .btn,.tbar .btn').forEach(b=>{if(b.querySelector('svg')||b.closest('table'))return;const t=b.textContent.trim();const m=LOOK_I.find(x=>x[0].test(t));
  if(m)b.insertAdjacentHTML('afterbegin',ic(m[1],16))});
 /* a plain search box in a tool bar: the standard box with the magnifier */
 root.querySelectorAll('.tbar input:not([type]),.tbar input[type="text"],.tbar input[type="search"]').forEach(i=>{if(i.closest('.sin')||!/search|cari/i.test(i.placeholder||''))return;
  const l=document.createElement('label');l.className='sin';l.innerHTML=ic('srch',16);i.style.width='';i.parentNode.insertBefore(l,i);l.appendChild(i);if(!i.getAttribute('aria-label'))i.setAttribute('aria-label','Search')});
 /* "Status <select>" in a tool bar: the label goes inside the options, as "Status: Active" */
 root.querySelectorAll('.tbar label').forEach(l=>{const s=l.children.length===1&&l.firstElementChild.tagName==='SELECT'?l.firstElementChild:null;if(!s||l.dataset.look)return;
  const t=[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();if(!t||t.length>24)return;
  [...s.options].forEach(o=>{if(!o.text.startsWith(t+':'))o.text=t+': '+o.text});s.setAttribute('aria-label',t);s.style.width='auto';
  [...l.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});l.dataset.look='1';l.classList.add('look-f')})}
const _renderLook=render;render=function(){_renderLook();lookPass(document.getElementById('main'))};
/* a long page description shows two lines; a click on it shows all of it (kept per page until the page closes) */
const LOOK_OPEN=new Set();
const _renderLook2=render;render=function(){_renderLook2();const p=document.querySelector('#main .ph p');if(!p)return;
 if(LOOK_OPEN.has(S.v))p.classList.add('open');else if(p.scrollHeight>p.clientHeight+2){p.classList.add('look-more');p.title='Click to read all'}};
document.addEventListener('click',e=>{const p=e.target.closest&&e.target.closest('#main .ph p');if(!p||!(p.classList.contains('look-more')||p.classList.contains('open')))return;
 if(p.classList.toggle('open'))LOOK_OPEN.add(S.v);else LOOK_OPEN.delete(S.v)});
/* the module "PPh 21 (Income Tax)" is called "PPh 21" on 3200 (the user, 05-12-2026) */
(function lookNames(){const walk=a=>(a||[]).forEach(n=>{if(n&&n.g==='tax'&&n.l==='PPh 21 (Income Tax)')n.l='PPh 21';if(n&&n.k)walk(n.k)});walk(NAV)})();
/* no render() here: this runs while app.js is still loading, before the data is there; a render then stopped the rest of app.js
   (the files after this one did not load). The first render comes after the sign-in, with the new names. */
