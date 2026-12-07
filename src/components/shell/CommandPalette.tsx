'use client';
/* Ctrl K search of the prototype (06-app cmdHtml): menus by name or path.
 * Employee search (second half of the prototype list) comes with the Personnel module (it needs the employee list). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../Icon';
import { IDX, IDX_R } from '@/lib/nav';
import { useGo } from './go';

const LEAVES = Object.values(IDX_R);

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const go = useGo();
  const [q, setQ] = useState(''), [i, setI] = useState(0);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { inp.current?.focus(); }, []);
  const L = useMemo(() => {
    const s = q.toLowerCase();
    return LEAVES.filter((x) => !s || (IDX[x.r].map((p) => p.l).join(' ') + ' ' + x.r).toLowerCase().includes(s)).slice(0, s ? 8 : 12);
  }, [q]);
  const cur = Math.min(i, Math.max(0, L.length - 1));
  const pick = (r: string) => { onClose(); go(r); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setI(Math.min(cur + 1, L.length - 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setI(Math.max(cur - 1, 0)); e.preventDefault(); }
    else if (e.key === 'Enter' && L[cur]) { e.preventDefault(); pick(L[cur].r); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };
  const el = (
    <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmd" role="dialog" aria-modal="true" aria-label="Search menu and employees">
        <input id="cmdq" ref={inp} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={key} placeholder="Type a menu or employee name…" aria-label="Search" autoComplete="off" />
        <div style={{ maxHeight: '52vh', overflow: 'auto', padding: '6px 0' }}>
          {L.length ? L.map((x, n) => {
            const top = IDX[x.r][0] as { i?: string };
            return (
              <button key={x.r} type="button" className={'it ' + (n === cur ? 'on' : '')} onClick={() => pick(x.r)}>
                <span className="mut" style={{ display: 'flex' }}><Icon n={top.i || 'right'} s={16} /></span>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 600 }}>{x.l}</b><span className="mut" style={{ fontSize: 12.5, marginLeft: 8 }}>{IDX[x.r].slice(0, -1).map((p) => p.l).join(' › ')}</span></span>
              </button>
            );
          }) : <p className="mut" style={{ padding: '14px 18px', margin: 0 }}>No menu found</p>}
        </div>
      </div>
    </div>
  );
  const h = document.getElementById('ov');
  return h ? createPortal(el, h) : el;
}
