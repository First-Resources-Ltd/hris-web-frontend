'use client';
/* Page title of the prototype: ph() with the favourite star of 13-crystal.js. */
import type { ReactNode } from 'react';
import { IDX_R } from '@/lib/nav';
import { useSession } from '../shell/session';
import { useToast } from '../Toast';

export function PageHeader({ route, title, desc, actions }: { route: string; title: string; desc?: string; actions?: ReactNode }) {
  const { favs, toggleFav } = useSession();
  const toast = useToast();
  const on = favs.includes(route), star = !!IDX_R[route];
  const lbl = (on ? 'Remove from' : 'Add to') + ' favourites';
  return (
    <div className="ph">
      <div>
        {star ? (
          <h1 className="row" style={{ gap: 10 }}>{title}
            <button className={'fstar big' + (on ? ' on' : '')} type="button" aria-label={lbl} title={lbl}
              onClick={() => toast(toggleFav(route) ? 'Added to favourites.' : 'Removed from favourites.')}>★</button>
          </h1>
        ) : <h1>{title}</h1>}
        {desc ? <p>{desc}</p> : null}
      </div>
      {actions ? <div className="row">{actions}</div> : null}
    </div>
  );
}
