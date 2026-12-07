/* ===== Page zoom covers the whole screen: sidebar, top bar and content (user request 26 Nov 2026) =====
 * The zoom buttons in the top bar, Ctrl + / Ctrl − / Ctrl 0 and Ctrl + wheel (14-rail, 27-compile8) used to zoom the
 * content (#main) only. They now zoom the whole app (.app). An open form or dialog keeps its own form zoom.
 * --z tells the CSS the factor, so the sidebar stays exactly as high as the window (extra.css: .snav height). */
const _render37c=render;render=function(){const x=_render37c.apply(this,arguments);
 const m=document.getElementById('main');if(m&&m.style)m.style.zoom='';
 const a=document.querySelector('#root .app');if(a&&a.style){a.style.zoom=ZOOM===1?'':String(ZOOM);if(a.style.setProperty)a.style.setProperty('--z',String(ZOOM))}
 return x};
