'use client';
/* Content zoom of the prototype (14-rail + 27-compile8): the page and an open form zoom separately, with the
 * top-bar buttons, Ctrl +/-/0 and Ctrl + wheel; remembered per user in localStorage inf-zoom-<user> / inf-ozoom-<user>
 * (same keys as the prototype, so the setting is shared). */
import { createContext, useCallback, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';

const ZSTEPS = [.5, .6, .7, .8, .9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2];
const zStep = (z: number, d: number) => {
  if (+d === 0) return 1;
  let i = ZSTEPS.findIndex((s) => s >= z - 0.001);
  if (i < 0) i = ZSTEPS.length - 1;
  if (ZSTEPS[i] !== z && d < 0) i++;
  return ZSTEPS[Math.max(0, Math.min(ZSTEPS.length - 1, i + (d > 0 ? 1 : -1)))];
};
const get = (k: string) => { try { return +(localStorage.getItem(k) || 0); } catch { return 0; } };
const put = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* storage blocked */ } };
const ovOpen = () => !!document.querySelector('#ov .drw, #ov .md');

type Z = { zoom: number; ozoom: number; step: (d: number) => void; stepOverlay: (d: number) => void };
const Ctx = createContext<Z>({ zoom: 1, ozoom: 1, step: () => {}, stepOverlay: () => {} });
export const useZoom = () => useContext(Ctx);
/** style for an open drawer / modal */
export const useOverlayZoom = (): CSSProperties => { const { ozoom } = useContext(Ctx); return ozoom === 1 ? {} : { zoom: ozoom }; };

export function ZoomProvider({ user, children }: { user: string; children: ReactNode }) {
  const kz = 'inf-zoom-' + (user || 'x'), ko = 'inf-ozoom-' + (user || 'x');
  const [zoom, setZoom] = useState(1), [ozoom, setOzoom] = useState(1);
  useEffect(() => { setZoom(get(kz) || get('inf-zoom') || 1); setOzoom(get(ko) || 1); }, [kz, ko]);
  const change = useCallback((d: number, inOv: boolean) => {
    if (inOv) setOzoom((z) => { const n = zStep(z, d); put(ko, n); return n; });
    else setZoom((z) => { const n = zStep(z, d); put(kz, n); return n; });
  }, [kz, ko]);
  const step = useCallback((d: number) => change(d, false), [change]);
  const stepOverlay = useCallback((d: number) => change(d, true), [change]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || !['=', '+', '-', '_', '0'].includes(e.key)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      change(e.key === '0' ? 0 : e.key === '-' || e.key === '_' ? -1 : 1, ovOpen());
    };
    let acc = 0, t = 0;
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault(); acc += e.deltaY; const now = Date.now();
      if (Math.abs(acc) < 40 && now - t < 250) return;
      t = now; const d = acc < 0 ? 1 : -1; acc = 0;
      const tg = e.target as HTMLElement | null;
      change(d, !!(tg && tg.closest && tg.closest('#ov .drw,#ov .md')));
    };
    document.addEventListener('keydown', key, true);
    window.addEventListener('wheel', wheel, { passive: false });
    return () => { document.removeEventListener('keydown', key, true); window.removeEventListener('wheel', wheel); };
  }, [change]);
  return <Ctx.Provider value={{ zoom, ozoom, step, stepOverlay }}>{children}</Ctx.Provider>;
}
