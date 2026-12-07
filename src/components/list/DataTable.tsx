'use client';
/* Table + pager of the prototype's generic list (04-engine.js vList / pager / cell): 10 rows per page. */
import type { ReactNode } from 'react';
import { Chip } from '../ui';
import { dfmt, fmtN, isNumType, pfmt, rp } from '@/lib/format';
import type { Col, Row } from '@/screens/types';

export const PAGE = 10;

/** prototype cell(): chips for status / Yes-No, money, %, dates, months, long text cut at 70 */
export function Cell({ col, r, lookup }: { col: Col; r: Row; lookup?: (route: string, code: unknown) => string | undefined }) {
  const k = col.k, v = r[k];
  if (v === '' || v == null) return null;
  if (col.via) { const n = lookup && lookup(col.via, v); return <>{n ?? String(v)}</>; }
  const t = col.type, s = String(v);
  if (k === 'status' || k === 'aktif' || k === 'membership' || /mapping$/.test(k) || ((t === 'bool' || v === 'Yes' || v === 'No') && !/^\d/.test(s))) return <Chip v={v} />;
  if (t === 'money' && !isNaN(+v) && v !== '') return <span className="num">{rp(v)}</span>;
  if (t === 'pct') return <span className="num">{fmtN(v)}%</span>;
  if (t === 'date' || /^\d{4}-\d{2}-\d{2}/.test(s)) return <>{dfmt(v)}</>;
  if (t === 'month') return <>{pfmt(v)}</>;
  return <>{s.length > 70 ? s.slice(0, 70) + '…' : s}</>;
}

/** prototype pager(): "Page x of y · n data" + page buttons with … for long lists */
export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE)), pg = Math.min(page, pages), b: ReactNode[] = [];
  b.push(<button key="p" type="button" onClick={() => onPage(pg - 1)} aria-label="Halaman sebelumnya" disabled={pg <= 1}>‹</button>);
  for (let i = 1; i <= pages; i++) {
    if (pages > 7 && i > 1 && i < pages && Math.abs(i - pg) > 1) { if (i === 2 || i === pages - 1) b.push(<span key={'e' + i} style={{ padding: '0 4px' }}>…</span>); continue; }
    b.push(<button key={i} type="button" className={i === pg ? 'on' : ''} onClick={() => onPage(i)} aria-current={i === pg ? 'page' : undefined}>{i}</button>);
  }
  b.push(<button key="n" type="button" onClick={() => onPage(pg + 1)} aria-label="Halaman berikutnya" disabled={pg >= pages}>›</button>);
  return <div className="pg"><span>Page {pg} of {pages} · {total} data</span><div className="pb">{b}</div></div>;
}

type Props = {
  cols: Col[]; rows: Row[]; page: number; onPage: (p: number) => void; query: string;
  /** action buttons of a row (prototype: edit / delete icons) */
  actions?: (r: Row) => ReactNode;
  lookup?: (route: string, code: unknown) => string | undefined;
  /** row selection (bulk actions): selected ids, toggle one row, toggle every row on the page */
  sel?: Set<string>; onSel?: (id: string, on: boolean) => void; onSelPage?: (ids: string[], on: boolean) => void;
};

export function DataTable({ cols, rows, page, onPage, query, actions, lookup, sel, onSel, onSelPage }: Props) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)), pg = Math.min(page, pages), s = (pg - 1) * PAGE;
  const pageRows = rows.slice(s, s + PAGE);
  const num = (c: Col) => (isNumType(c.type) ? 'r' : undefined);
  const allSel = !!sel && pageRows.length > 0 && pageRows.every((r) => sel.has(String(r.id)));
  return (
    <>
      <div className="tw">
        <table>
          <thead><tr>
            {sel && <th style={{ width: 40 }}><input type="checkbox" aria-label="Select all on this page" checked={allSel} onChange={(e) => onSelPage?.(pageRows.map((r) => String(r.id)), e.target.checked)} /></th>}
            {actions && <th style={{ width: '1%' }}>Action</th>}{cols.map((c) => <th key={c.k} className={num(c)}>{c.l}</th>)}
          </tr></thead>
          <tbody>
            {pageRows.length ? pageRows.map((r) => (
              <tr key={String(r.id)}>
                {sel && <td><input type="checkbox" aria-label="Select row" checked={sel.has(String(r.id))} onChange={(e) => onSel?.(String(r.id), e.target.checked)} /></td>}
                {actions && <td style={{ whiteSpace: 'nowrap' }}>{actions(r)}</td>}
                {cols.map((c) => <td key={c.k} className={num(c)}><Cell col={c} r={r} lookup={lookup} /></td>)}
              </tr>
            )) : <tr><td colSpan={cols.length + 2 + (sel ? 1 : 0)} className="empty">{query ? 'No matching data.' : 'No data'}</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={pg} total={rows.length} onPage={onPage} />
    </>
  );
}
