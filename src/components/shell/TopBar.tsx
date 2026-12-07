'use client';
/* Top bar of the approved design: breadcrumb (13-crystal: module links to its overview), favourites (18-sidebar),
 * zoom (14-rail / 27-compile8), search (Ctrl K) and the profile menu (24-useraccess with the api-hris user). */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { IDX, IDX_R, SECCOL, SECTS, isGroup, modOf } from '@/lib/nav';
import { useGo } from './go';
import { useSession } from './session';
import { useZoom } from './zoom';

const ini = (n: string) => String(n || '').split(' ').map((x) => x[0]).join('').slice(0, 2);

function Favourites() {
  const { favs, recent, toggleFav } = useSession();
  const go = useGo();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  const F = favs.filter((r) => IDX_R[r]), R = recent.filter((r) => IDX_R[r] && !favs.includes(r)).slice(0, 4);
  const col = (r: string) => SECCOL[Math.max(0, SECTS.findIndex((s) => s.k.some((x) => x.g === modOf(r))))];
  const goTo = (r: string) => { setOpen(false); go(r); };
  return (
    <div className="favw" ref={ref}>
      <button className={'favb' + (open ? ' on' : '')} type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} title="Favourites">
        <span className="st">★</span><span>Favourites</span>{F.length ? <em>{F.length}</em> : null}
      </button>
      {open && (
        <div className="favpop" role="menu" aria-label="Favourites">
          <div className="favh"><b>Favourites</b><span className="mut small">{F.length}</span></div>
          {F.length ? F.map((r) => (
            <div className="favi" key={r}>
              <button role="menuitem" type="button" onClick={() => goTo(r)}><span className="favd" style={{ background: col(r) }}></span><span><b>{IDX_R[r].l}</b><small>{IDX[r][0].l}</small></span></button>
              <button className="icb" type="button" onClick={() => toggleFav(r)} aria-label={'Remove ' + IDX_R[r].l + ' from favourites'}><Icon n="x" s={14} /></button>
            </div>
          )) : <p className="mut small" style={{ padding: '8px 12px', margin: 0 }}>No favourites yet.</p>}
          {R.length > 0 && <>
            <div className="favh" style={{ borderTop: '1px solid var(--line2)' }}><b>Recently opened</b></div>
            {R.map((r) => (
              <div className="favi" key={r}>
                <button role="menuitem" type="button" onClick={() => goTo(r)}><span className="favd" style={{ background: '#CBD5E1' }}></span><span><b>{IDX_R[r].l}</b><small>{IDX[r][0].l}</small></span></button>
                <button className="icb" type="button" onClick={() => toggleFav(r)} aria-label={'Add ' + IDX_R[r].l + ' to favourites'}>★</button>
              </div>
            ))}
          </>}
          <p className="favtip mut small">Tip: click ☆ next to any page title to pin it here.</p>
        </div>
      )}
    </div>
  );
}

function Profile({ onPwd, onReset }: { onPwd: () => void; onReset: () => void }) {
  const { me, logout } = useSession();
  const go = useGo();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('click', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('click', down); document.removeEventListener('keydown', key); };
  }, [open]);
  /* the api-hris user is an Administrator of the prototype's user manager (38-api apiSetMe) */
  const sub = me.nik + ' · Administrator';
  const item = (i: string, label: string, fn: () => void, st?: React.CSSProperties) => (
    <button className="mi" type="button" style={st} onClick={() => { setOpen(false); fn(); }}><span className="mut" style={{ display: 'flex', ...(st ? { color: 'inherit' } : {}) }}><Icon n={i} s={17} /></span>{label}</button>
  );
  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="pbtn" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Profile menu">
        <span className="av" style={{ width: 36, height: 36, fontSize: 13 }}>{ini(me.nama).toUpperCase()}</span>
        <span style={{ textAlign: 'left' }}>
          <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600 }}>{me.nama}</span>
          <span className="mut" style={{ display: 'block', fontSize: 12 }}>{sub}</span>
        </span>
        <span className="mut" style={{ display: 'flex' }}><Icon n="down" s={16} /></span>
      </button>
      {open && (
        <div className="dd" role="menu">
          <div style={{ padding: 16, background: 'var(--bg)', borderBottom: '1px solid var(--line)' }}>
            <div style={{ fontWeight: 700 }}>{me.nama}</div><div className="mut small">{me.nik}</div>
          </div>
          <div style={{ padding: 6 }}>
            {item('users', 'My profile', () => go('/personal_data_center'))}
            {item('key', 'Change Password', onPwd)}
            {item('refresh', 'Reset sample data', onReset)}
          </div>
          <div style={{ padding: 6, borderTop: '1px solid var(--line)' }}>
            <button className="mi" type="button" onClick={logout} style={{ color: 'var(--ba)', fontWeight: 600 }}><span style={{ display: 'flex' }}><Icon n="out" s={17} /></span>Logout</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function TopBar({ cur, onMob, onCmd, onPwd, onReset }: { cur: string; onMob: () => void; onCmd: () => void; onPwd: () => void; onReset: () => void }) {
  const go = useGo();
  const { zoom, step } = useZoom();
  const path = IDX[cur] || [];
  return (
    <header className="top">
      <div className="row" style={{ gap: 12 }}>
        <button className="ib hbg" type="button" onClick={onMob} aria-label="Open menu"><Icon n="menu" /></button>
        <nav className="crumb" aria-label="Breadcrumb">
          {path.map((n, i) => i === path.length - 1 ? <b key={i}>{n.l}</b>
            : <span key={i} style={{ display: 'contents' }}>
              {i === 0 && isGroup(n) && path.length > 1
                ? <button className="lnk crl" type="button" onClick={() => go('/module/' + n.g)}>{n.l}</button>
                : <span>{n.l}</span>}
              <span className="s">/</span>
            </span>)}
        </nav>
      </div>
      <div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}>
        <Favourites />
        <div className="zm" role="group" aria-label="Zoom content">
          <button type="button" onClick={() => step(-1)} aria-label="Zoom out" title="Zoom out">−</button>
          <button type="button" onClick={() => step(0)} aria-label="Reset zoom" title="Page zoom — click to reset">{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => step(1)} aria-label="Zoom in" title="Zoom in">+</button>
        </div>
        <button className="gs" type="button" onClick={onCmd} aria-label="Search menu and employees (Ctrl K)">
          <Icon n="srch" s={16} />
          <span style={{ flex: 1, textAlign: 'left', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Search menu or employee</span>
          <kbd>Ctrl K</kbd>
        </button>
        <Profile onPwd={onPwd} onReset={onReset} />
      </div>
    </header>
  );
}
