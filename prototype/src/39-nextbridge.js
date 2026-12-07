/* ===== Next.js migration bridge (only in public/hris/app.js, added by build.mjs before 99-boot.js) =====
 * NEXT_ROUTES (prepended by build.mjs) = routes that already have a Next.js page (src/app/(hris)/<route>/page.tsx).
 * - the screen is kept in the URL hash (/#/kota): a link opens that screen and a refresh stays on it;
 * - opening a migrated route goes to its Next.js page (/agama/) instead of the prototype screen.
 * Active only when the Next.js page sets window.HRIS_NEXT; the review link (dist-review) has no bridge at all.
 */
const NEXT_ON=(()=>{try{return typeof window!=='undefined'&&!!window.HRIS_NEXT&&!!window.location&&!!window.history}catch(e){return false}})();
if(NEXT_ON){
 /* localStorage hris-next-off=1: keep migrated screens in the prototype too (side-by-side comparison only) */
 const off=(()=>{try{return localStorage.getItem('hris-next-off')==='1'}catch(e){return false}})();
 const isNext=r=>!off&&NEXT_ROUTES.includes(r);
 const toNext=r=>{window.location.href=r.replace(/\/?$/,'/')};
 const known=r=>!!(r&&(CFG[r]||IDX[r]));
 const fromHash=()=>{const h=decodeURIComponent(window.location.hash||'').replace(/^#/,'');return h&&h[0]==='/'?h:''};
 /* boot: open the screen named in the hash */
 const h0=fromHash();if(h0&&isNext(h0))toNext(h0);else if(known(h0))S.v=h0;
 const _goNext=go;go=function(r){if(isNext(r)){toNext(r);return}return _goNext.apply(this,arguments)};
 /* keep the hash on the screen that is shown (also after sign-in, which sets S.v without go) */
 const _renderNext=render;render=function(){const x=_renderNext.apply(this,arguments);
  try{if(S.auth&&S.v&&fromHash()!==S.v){if(isNext(S.v)){toNext(S.v);return x}window.history.replaceState(null,'','#'+S.v)}}catch(e){}return x};
 window.addEventListener('hashchange',()=>{const r=fromHash();if(r&&r!==S.v){if(isNext(r))toNext(r);else if(known(r))go(r)}});
}
