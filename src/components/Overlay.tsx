'use client';
/* Overlays of the prototype: right drawer (.ov.r > aside.drw) and centred dialog (.ov.c > .md), including the
 * changes the prototype makes after render():
 *   - 22-compile5 / 27-compile8: a form zoom box in the drawer header (before ×) and in the dialog header;
 *   - 20-compile3: dialogs get × at the top and lose their Cancel / Close buttons at the bottom (a footer whose only
 *     button was Cancel / Close is removed).
 * Click on the backdrop or Escape closes; the first field gets the focus when opened (prototype S._fresh). */
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { useOverlayZoom, useZoom } from './shell/zoom';

/* Escape closes the top overlay only (prototype closeTop: dialog before drawer) */
const STACK: { current: () => void }[] = [];
if (typeof document !== 'undefined') document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && STACK.length) { e.preventDefault(); STACK[STACK.length - 1].current(); }
});
function useOverlay(onClose: () => void, focusSel: string) {
  const ref = useRef<HTMLDivElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>(focusSel)?.focus();
    STACK.push(close);
    return () => { const i = STACK.indexOf(close); if (i >= 0) STACK.splice(i, 1); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}
const host = () => (typeof document !== 'undefined' ? document.getElementById('ov') : null);

/** zoom box of an open form (22-compile5 zmBox, text and title from 27-compile8) */
export function ZoomBox({ cls }: { cls: 'zm-d' | 'zm-m' }) {
  const { ozoom, stepOverlay } = useZoom();
  return (
    <div className={'zm zm-s ' + cls} role="group" aria-label="Zoom">
      <button type="button" onClick={() => stepOverlay(-1)} aria-label="Zoom out" title="Zoom out (Ctrl −)">−</button>
      <button type="button" onClick={() => stepOverlay(0)} aria-label="Reset zoom" title="Form zoom — click to reset (Ctrl 0)">{Math.round(ozoom * 100)}%</button>
      <button type="button" onClick={() => stepOverlay(1)} aria-label="Zoom in" title="Zoom in (Ctrl +)">+</button>
    </div>
  );
}

export function Drawer({ sub, title, children, foot, onClose, head }: { sub: string; title: string; children: ReactNode; foot: ReactNode; onClose: () => void; head?: ReactNode }) {
  /* the prototype focuses before it adds the header buttons (History), so the header is not searched */
  const ref = useOverlay(onClose, '.drw .db input,.drw .db select,.drw .db textarea,.drw .db .btn,.drw .df .btn');
  const z = useOverlayZoom();
  const el = (
    <div className="ov r" ref={ref} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="drw" role="dialog" aria-modal="true" aria-labelledby="dwt" style={z}>
        <div className="dh">
          <div><div className="mut small">{sub}</div><h2 id="dwt" style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>{title}</h2></div>
          {head}
          <ZoomBox cls="zm-d" />
          <button className="icb" type="button" onClick={onClose} aria-label="Close"><Icon n="x" s={18} /></button>
        </div>
        <div className="db">{children}</div>
        <div className="df">{foot}</div>
      </aside>
    </div>
  );
  const h = host();
  return h ? createPortal(el, h) : el;
}

/** foot: the dialog's buttons without Cancel / Close (20-compile3 removes those). footless: the footer is removed
 * (its only button was Cancel / Close). An empty foot keeps an empty footer, as the prototype does when it had
 * Cancel and Close. */
export function Modal({ head, foot, onClose, w, footless }: { head: ReactNode; foot?: ReactNode; onClose: () => void; w?: number; footless?: boolean }) {
  const ref = useOverlay(onClose, '.md input,.md textarea,.md select,.md .btn.p');
  const z = useOverlayZoom();
  const el = (
    <div className="ov c" ref={ref} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="md" role="dialog" aria-modal="true" aria-labelledby="mdt" style={{ ...(w ? { width: `min(${w}px,100%)` } : {}), ...z }}>
        <div className="mh">
          <ZoomBox cls="zm-m" />
          <button className="icb mx" type="button" onClick={onClose} aria-label="Close" title="Close"><Icon n="x" s={18} /></button>
          {head}
        </div>
        {!footless && <div className="mf">{foot}</div>}
      </div>
    </div>
  );
  const h = host();
  return h ? createPortal(el, h) : el;
}
