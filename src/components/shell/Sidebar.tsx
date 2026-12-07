'use client';
/* Sidebar of the approved design: prototype 18-sidebar.js (one labelled sidebar, modules expand in place, one open
 * at a time, menu filter) with the 23-compile6.js changes (Dashboard as a module row, no NEW badges). */
import { useEffect, useState } from 'react';
import { Icon } from '../Icon';
import { SECTS, isGroup, modOf, type NavGroup, type NavLeaf } from '@/lib/nav';
import { useGo } from './go';

type Hit = (l: NavLeaf) => boolean;

function Leaf({ l, sub, cur, go }: { l: NavLeaf; sub?: string; cur: string; go: (r: string) => void }) {
  const on = cur === l.r;
  return (
    <button className={'rl' + (on ? ' on' : '')} type="button" onClick={() => go(l.r)} aria-current={on ? 'page' : undefined}>
      <span>{l.l}{sub ? <small>{sub}</small> : null}</span>
    </button>
  );
}

/** prototype sbLeaves(): loose leaves first, then one header per sub-group with its leaves (nested groups as <small>) */
function leaves(n: NavGroup, hit: Hit, cur: string, go: (r: string) => void) {
  const out: React.ReactNode[] = [];
  n.k.filter((x): x is NavLeaf => !isGroup(x) && hit(x)).forEach((x) => out.push(<Leaf key={x.r} l={x} cur={cur} go={go} />));
  n.k.filter(isGroup).forEach((g) => {
    const L: [NavLeaf, string][] = [];
    (function f(z, pre: string) { z.forEach((x) => { if (isGroup(x)) f(x.k, x.l); else if (hit(x)) L.push([x, pre]); }); })(g.k, '');
    if (L.length) {
      out.push(<div className="sbg" key={'g:' + g.g}>{g.l}</div>);
      L.forEach(([x, pre]) => out.push(<Leaf key={x.r} l={x} sub={pre} cur={cur} go={go} />));
    }
  });
  return out;
}

export function Sidebar({ cur, mob }: { cur: string; mob: boolean }) {
  const go = useGo();
  const [rq, setRq] = useState('');
  const [openMod, setOpenMod] = useState<string | undefined>(undefined);
  useEffect(() => { setOpenMod(undefined); setRq(''); }, [cur]);
  /* only nudge the menu when the active item is out of view (18-sidebar.js) */
  useEffect(() => {
    const n = document.querySelector('.sbl'), a = n && n.querySelector('.rl.on');
    if (!n || !a) return;
    const r = a.getBoundingClientRect(), b = n.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) a.scrollIntoView({ block: 'nearest' });
  }, [cur, openMod]);
  const q = rq.toLowerCase(), hit: Hit = (l) => !l.hid && (!q || l.l.toLowerCase().includes(q));
  const curMod = modOf(cur), om = openMod === undefined ? curMod : openMod;
  const tog = (g: string) => setOpenMod(om === g ? '' : g);

  const mods = SECTS.map((s, si) => {
    const rows = s.k.map((n) => {
      const body = leaves(n, hit, cur, go), isOpen = q ? body.length > 0 : om === n.g;
      if (q && !body.length) return null;
      return (
        <div key={n.g} className={'sbm sec' + si + (isOpen ? ' open' : '') + (curMod === n.g ? ' cur' : '')}>
          <button className="sbh" type="button" onClick={() => tog(n.g)} aria-expanded={isOpen}>
            <span className="sbi"><Icon n={n.i || 'dot'} s={17} /></span><span>{n.l}</span><Icon n="chev" s={14} />
          </button>
          {isOpen && (
            <div className="sbb">
              <button className={'rl ov' + (cur === '/module/' + n.g ? ' on' : '')} type="button" onClick={() => go('/module/' + n.g)}>
                <Icon n="home" s={14} /><span>Module overview</span>
              </button>
              {body}
            </div>
          )}
        </div>
      );
    }).filter(Boolean);
    return rows.length ? [<div key={'s' + si} className={'sbs sec' + si}>{s.l}</div>, ...rows] : null;
  }).filter(Boolean);

  const dashOn = cur === '/dashboard';
  return (
    <nav className={'snav sbx' + (mob ? ' open' : '')} id="sb" aria-label="Main menu">
      <div className="sbtop">
        <button className="rlogo" type="button" onClick={() => go('/dashboard')} aria-label="Dashboard">i</button>
        <div><b>Informance</b><span>HRIS</span></div>
      </div>
      <div className="rf sbf">
        <Icon n="srch" s={14} />
        <input id="rpq" placeholder="Find a menu…" value={rq} onChange={(e) => setRq(e.target.value)} aria-label="Find a menu" autoComplete="off" />
      </div>
      <div className="sbl">
        {!q && (
          <button className={'sbh sbdash' + (dashOn ? ' on' : '')} type="button" onClick={() => go('/dashboard')} aria-current={dashOn ? 'page' : undefined}>
            <span className="sbi"><Icon n="home" s={16} /></span><span>Dashboard</span>
          </button>
        )}
        {mods.length ? mods : <p className="rpe">No menu matches “{rq}”.</p>}
      </div>
    </nav>
  );
}
