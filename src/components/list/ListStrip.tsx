'use client';
/* Summary strip under the title of a list page (prototype 12-ext.js): module path, records, status mix, last update. */
import { Icon } from '../Icon';
import { Chip } from '../ui';
import { dfmt } from '@/lib/format';
import { IDX } from '@/lib/nav';
import { isMaster, stripKey } from '@/screens/engine';
import type { Row, ScreenCfg } from '@/screens/types';

export function ListStrip({ route, c, rows }: { route: string; c: ScreenCfg; rows: Row[] }) {
  const path = (IDX[route] || []).slice(0, -1).map((p) => p.l), sk = stripKey(c), cnt: Record<string, number> = {};
  if (sk) rows.forEach((r) => { const v = (r[sk] as string) || 'Active'; cnt[v] = (cnt[v] || 0) + 1; });
  const last = rows.map((r) => String(r.updated_at || r.created_at || '')).filter(Boolean).sort().pop();
  const m = isMaster(c);
  return (
    <div className="lstat">
      <span className="lp"><Icon n={m ? 'book' : 'clip'} s={14} />{path.join(' › ')}</span>
      <span className="ls"><b>{rows.length}</b> {m ? 'master record(s)' : 'record(s)'}</span>
      {Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => <span className="ls" key={k}><Chip v={k} /> <b>{v}</b></span>)}
      {last ? <span className="ls mut">Last update {dfmt(last.slice(0, 16))}</span> : null}
    </div>
  );
}
