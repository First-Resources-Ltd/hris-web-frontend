'use client';
/* Generic list screen (prototype vList + the api-hris connection of 38-api.js), built from:
 *   - the screen's design (src/generated/screens.json, from CFG[route]) and
 *   - its API mapping (src/screens/**, a copy of the screen's apiMap() in prototype api-*.js).
 * Loading, error banner with "Try again", add / edit drawer, delete confirmation, reload after every write and the
 * toast messages follow the prototype. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '../Icon';
import { Btn, Banner } from '../ui';
import { Modal } from '../Overlay';
import { useToast } from '../Toast';
import { PageHeader } from './PageHeader';
import { ListStrip } from './ListStrip';
import { DataTable } from './DataTable';
import { DRAWER_TYPES, FormDrawer, draftClear, draftGet } from './FormDrawer';
import nav from '@/generated/nav.json';
import { IDX_R } from '@/lib/nav';
import { applyVals, filterKey, loadRows, validate, writeRow, type Vals } from '@/screens/engine';
import { employees } from '@/screens/core/employees';
import { protoDB, usageOf } from '@/screens/usage';
import { screenCfg, type ApiSpec, type Row, type ScreenCfg } from '@/screens/types';

/* audit trail of the prototype (29-audit.js): kept in the browser; the History button shows the entries of a record */
const AUDCLR: Record<string, string> = { Create: 'c-ok', Update: 'c-pr', Delete: 'c-ba', Approve: 'c-ok', Post: 'c-ok', Cancel: 'c-wa', Activate: 'c-ok', Upload: 'c-pr', Rejected: 'c-ba' };
type Aud = { route: string; recId: string; at: string; uid: string; action: string; detail?: string; changes?: string[][] };
const audRec = (r: Row) => { const k = String(r.kode ?? r.nik ?? r.no ?? r.id), n = (r.nama as string) || ''; return k + (n && n !== k ? ' – ' + n : ''); };

function HistoryModal({ route, row, onClose }: { route: string; row: Row; onClose: () => void }) {
  const A = (protoDB().audit as Aud[]) || [], E = A.filter((e) => e.route === route && String(e.recId) === String(row.id));
  const since = (A.slice(-1)[0] || {}).at || nav.today;
  return (
    <Modal onClose={onClose} foot={null} head={<>
      <h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">History · {audRec(row)}</h2>
      {E.length ? (
        <div className="mut" style={{ margin: '8px 0 0' }}><div className="tw" style={{ maxHeight: 420, overflow: 'auto' }}><table>
          <thead><tr><th>Date &amp; time</th><th>User</th><th>Action</th><th>Changes</th></tr></thead>
          <tbody>{E.map((e, i) => (
            <tr key={i}><td className="num small">{e.at}</td><td>{e.uid}</td><td><span className={'chip ' + (AUDCLR[e.action] || '')}>{e.action}</span></td>
              <td className="small">{(e.changes || []).length ? (e.changes || []).map((c, j) => <span key={j}>{j > 0 && <br />}<b style={{ fontWeight: 600 }}>{c[0]}</b>: {c[1] || '—'} → {c[2] || '—'}</span>) : e.detail || ''}</td></tr>
          ))}</tbody>
        </table></div></div>
      ) : <>{/* the prototype nests <p> in <p>: the browser closes the first one, so the text is a plain <p> */}
        <p className="mut" style={{ margin: '8px 0 0' }}></p><p>No change recorded for this record yet (the audit trail started on {since}).</p></>}
    </>} />
  );
}

/** Design features the generic Next.js list does not have yet. A screen that uses one must not be migrated with
 * this component until the feature is added (it would silently lose it), so it fails loudly instead. */
function unsupported(c: ScreenCfg): string[] {
  const out: string[] = [];
  (['tabs', 'ttabs', 'stabs', 'ptabs', 'tabs1', 'tabs2', 'acts', 'btn', 'advf', 'rowx', 'pdc', 'ro', 'stv', 'approx'] as const)
    .forEach((k) => { if ((c as Record<string, unknown>)[k]) out.push(k); });
  if (c.flt.length) out.push('flt');
  c.fields.forEach((f) => { if (!DRAWER_TYPES.includes(f.type)) out.push('field ' + f.k + ':' + f.type); });
  c.cols.forEach((x) => { if (x.via) out.push('column ' + x.k + ' via ' + x.via); });
  return out;
}

type DrawerState = { id: Row['id'] | null; vals?: Vals | null; err?: Record<string, string>; gerr?: string | null; busy?: boolean; restored?: string | null };

export function MasterListScreen({ route, spec }: { route: string; spec: ApiSpec }) {
  const c = screenCfg(route);
  const missing = unsupported(c);
  if (missing.length) throw new Error(route + ': the generic list does not support ' + missing.join(', ') + ' yet.');
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const [delId, setDelId] = useState<Row['id'] | null>(null);
  const [inUse, setInUse] = useState<{ row: Row; used: [string, number][] } | null>(null);
  const [hist, setHist] = useState<Row | null>(null);
  /* bulk delete (prototype 37b-bulkdelete.js) */
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState<{ k: 'confirm' | 'some' | 'all'; ids: string[]; n: number; used: [Row, [string, number][]][] } | null>(null);
  const master = c.lock.includes('kode') && c.useKeys.length > 0;
  /* the prototype has the employees loaded before a delete is asked; read them in the background */
  useEffect(() => { if (master) employees().catch(() => {}); }, [master]);

  /* prototype apiLoad: a failed read keeps the rows it had (or none) and shows the error banner */
  const load = useCallback(async () => {
    try { const r = await loadRows(spec); setRows(r); setLoadErr(null); }
    catch (e) { setLoadErr((e as Error).message); setRows((x) => x || []); console.warn('[api] ' + route + ': ' + (e as Error).message); }
  }, [route, spec]);
  useEffect(() => { load(); }, [load]);

  const fk = filterKey(c);
  const shown = useMemo(() => {
    let R = (rows || []).slice();
    if (c.st && st) R = R.filter((r) => r[fk] === st);
    const s = q.toLowerCase();
    if (s) R = R.filter((r) => c.ck.some((k) => String(r[k] == null ? '' : r[k]).toLowerCase().includes(s)));
    return R;
  }, [rows, st, q, c, fk]);

  const label = IDX_R[route]?.l || c.ti;
  if (!rows) return <><PageHeader route={route} title={label} /><div className="card empty" style={{ padding: 40 }}>Loading data from the server…</div></>;

  const rowOf = (id: Row['id'] | null) => (id == null ? null : rows.find((r) => String(r.id) === String(id)) || null);

  /* prototype doSave (38-api): validate, write, read the screen again, toast; a failed write keeps the form open */
  const save = async (vals: Vals) => {
    const D = drawer!;
    if (D.busy) return;
    const E = validate(c, vals, D.id, rows);
    if (Object.keys(E).length) {
      setDrawer({ ...D, err: E, vals, gerr: 'Please check the highlighted fields.' });
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    const old = rowOf(D.id), r: Row = old ? Object.assign({}, old) : ({} as Row);
    applyVals(c, r, vals);
    setDrawer({ ...D, busy: true, vals, err: {}, gerr: null });
    try {
      const res = await writeRow(D.id ? 'update' : 'create', c, spec, r, vals, old);
      /* the saved entry is no longer a draft (the prototype kept it for connected screens and offered it again) */
      if (!D.id) draftClear(route);
      setDrawer(null);
      await load();
      toast((res && res.message) || (D.id ? 'Data updated successfully' : 'Data saved successfully'));
    } catch (e) { setDrawer({ ...D, busy: false, vals, err: {}, gerr: (e as Error).message }); }
  };
  /* prototype ACT.delok (38-api) */
  const del = async () => {
    const r = rowOf(delId);
    if (!r) { setDelId(null); return; }
    try {
      const res = await writeRow('del', c, spec, r);
      setDelId(null); setDrawer(null);
      await load();
      toast((res && res.message) || 'Data deleted successfully');
    } catch (e) { setDelId(null); toast((e as Error).message, 'err'); }
  };

  /* 22-compile5 ACT.del: a master whose code is still used is not deleted; it can be set to Inactive instead */
  const askDelete = async (id: Row['id']) => {
    const row = rowOf(id);
    if (row && row.kode != null && master) {
      let used: [string, number][];
      try { used = await usageOf(route, c, row.kode); }
      catch (e) { toast('Could not check where ' + row.kode + ' is used: ' + (e as Error).message, 'err'); return; }
      if (used.length) { setInUse({ row, used }); return; }
    }
    setDelId(id);
  };
  /* Set Inactive is stored on the server (PUT with aktif 0); in the prototype it only changed the browser copy */
  const setInactive = async (row: Row) => {
    const sk = filterKey(c) === 'status' ? 'status' : 'aktif';
    try {
      await writeRow('update', c, spec, Object.assign({}, row, { [sk]: 'Inactive' }), {}, row);
      setInUse(null); setDrawer(null);
      await load();
      toast(((row.nama as string) || row.kode) + ' set to Inactive.');
    } catch (e) { setInUse(null); toast((e as Error).message, 'err'); }
  };

  const canDel = !c.ro && !c.noadd && !c.tabs && !c.acts && !c.pdc;
  /* every list whose rows can be deleted one by one can delete several at once (37b-bulkdelete.js) */
  const bulkOn = canDel && !c.ttabs && !!spec.del;
  const selRows = () => [...sel].map((id) => rowOf(id)).filter((r): r is Row => !!r);
  const askBulk = async () => {
    const rows = selRows(), ids = rows.map((r) => String(r.id));
    setSel(new Set(ids));
    if (!rows.length) return;
    if (master) {
      const used: [Row, [string, number][]][] = [], free: string[] = [];
      try {
        for (const r of rows) { const u = r.kode != null ? await usageOf(route, c, r.kode) : []; if (u.length) used.push([r, u]); else free.push(String(r.id)); }
      } catch (e) { toast('Could not check where the selected records are used: ' + (e as Error).message, 'err'); return; }
      if (used.length) { setBulk({ k: free.length ? 'some' : 'all', ids: free, n: rows.length, used }); return; }
    }
    setBulk({ k: 'confirm', ids, n: ids.length, used: [] });
  };
  /* prototype doBulk (38-api): one DELETE per row, then the list is read again */
  const runBulk = async (ids: string[]) => {
    setBulk(null);
    const rows = ids.map((id) => rowOf(id)).filter((r): r is Row => !!r);
    try {
      for (const r of rows) await writeRow('del', c, spec, r);
      setSel(new Set());
      await load();
      toast(rows.length + ' record(s) deleted.');
    } catch (e) { await load(); toast((e as Error).message, 'err'); }
  };
  const selN = selRows().length;
  const actions = (r: Row) => <>
    <button className="icb" type="button" onClick={() => setDrawer({ id: r.id })} aria-label="Edit"><Icon n="edit" s={16} /></button>
    {canDel && <button className="icb del" type="button" onClick={() => askDelete(r.id)} aria-label="Delete"><Icon n="trash" s={16} /></button>}
  </>;

  return (
    <>
      {loadErr && (
        <Banner i="alert" err><span style={{ flex: 1 }}>Could not read data from the server: {loadErr}</span>
          <Btn label="Try again" sm i="refresh" onClick={() => { setLoadErr(null); setRows(null); load(); }} /></Banner>
      )}
      <PageHeader route={route} title={c.ti || label} desc={c.su}
        actions={!c.noadd && c.add ? <Btn label={c.add} p i="plus" onClick={() => { const d = draftGet(route); setDrawer({ id: null, vals: d ? d.v : null, restored: d ? d.t : null }); }} /> : null} />
      <ListStrip route={route} c={c} rows={rows} />
      <section className="card" style={{ overflow: 'hidden' }}>
        <div className="tbar">
          <div className="row">
            <label className="sin"><Icon n="srch" s={16} />
              <input id="pq" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={c.q || 'Search...'} aria-label={c.q || 'Search'} />
            </label>
            {!!c.st && (
              <select aria-label="Status" style={{ width: 'auto' }} value={st} onChange={(e) => { setSt(e.target.value); setPage(1); }}>
                <option value="">Status: All</option><option>Active</option><option>Inactive</option>
              </select>
            )}
          </div>
          {bulkOn && <div className="row" style={{ gap: 6 }}><Btn label={'Delete' + (selN ? ' (' + selN + ')' : '')} sm i="trash" d dis={!selN} onClick={askBulk} /></div>}
        </div>
        <DataTable cols={c.cols} rows={shown} page={page} onPage={(p) => setPage(Math.max(1, p))} query={q} actions={actions}
          {...(bulkOn ? {
            sel,
            onSel: (id: string, on: boolean) => setSel((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; }),
            onSelPage: (ids: string[], on: boolean) => setSel((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; }),
          } : {})} />
      </section>
      {drawer && (
        <FormDrawer key={String(drawer.id)} route={route} c={c} row={rowOf(drawer.id)} vals={drawer.vals} err={drawer.err} gerr={drawer.gerr} restored={drawer.restored}
          onSave={save} onDelete={canDel ? () => askDelete(drawer.id!) : undefined} onClose={() => setDrawer(null)}
          onHistory={() => { const r = rowOf(drawer.id); if (r) setHist(r); }} />
      )}
      {delId != null && (
        <Modal onClose={() => setDelId(null)}
          head={<><h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">Delete data?</h2><p className="mut" style={{ margin: '8px 0 0' }}>This record will be permanently deleted from {c.ti}.</p></>}
          foot={<Btn label="Delete" d i="trash" onClick={del} />} />
      )}
      {inUse && (() => {
        const { row, used } = inUse, sk = row.aktif !== undefined ? 'aktif' : 'status', inactive = row[sk] === 'Inactive';
        return (
          <Modal onClose={() => setInUse(null)} foot={inactive ? <Btn label="OK" p i="key" onClick={() => setInUse(null)} /> : <Btn label="Set Inactive" p i="key" onClick={() => setInactive(row)} />}
            head={<>
              <h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">This data is in use</h2>
              <p className="mut" style={{ margin: '8px 0 0' }}><b>{String(row.kode)} – {String(row.nama || '')}</b> cannot be deleted because it is used in: </p>
              <ul className="usel">{used.slice(0, 8).map(([l, n]) => <li key={l}>{l} <span className="mut">({n} record{n > 1 ? 's' : ''})</span></li>)}</ul>
              {inactive ? 'It is already inactive.' : <>You can set it to <b>Inactive</b> instead, so it can no longer be chosen for new data.</>}
              {/* the prototype's <ul> inside <p>: the browser ends the <p> early and turns the closing tag into an empty <p> */}
              <p></p>
            </>} />
        );
      })()}
      {hist && <HistoryModal route={route} row={hist} onClose={() => setHist(null)} />}
      {bulk && bulk.k === 'confirm' && (
        <Modal onClose={() => setBulk(null)}
          head={<><h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">Confirmation</h2><p className="mut" style={{ margin: '8px 0 0' }}>Delete {bulk.n} selected record(s)?</p></>}
          foot={<Btn label="Delete" d i="trash" onClick={() => runBulk(bulk.ids)} />} />
      )}
      {bulk && bulk.k !== 'confirm' && (() => {
        const L = (
          <ul className="usel">
            {bulk.used.slice(0, 8).map(([r, u]) => <li key={String(r.id)}><b>{String(r.kode)} – {String(r.nama || '')}</b> <span className="mut">({u.map((x) => x[0] + ' ' + x[1]).slice(0, 3).join(', ')})</span></li>)}
            {bulk.used.length > 8 && <li className="mut">… {bulk.used.length - 8} more</li>}
          </ul>
        );
        /* the prototype's confirm puts the text in <p> and the list after it (the browser ends the <p> at <ul>) */
        return bulk.k === 'all' ? (
          <Modal onClose={() => setBulk(null)} foot={<Btn label="OK" p i="key" onClick={() => setBulk(null)} />} head={<>
            <h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">This data is in use</h2>
            <p className="mut" style={{ margin: '8px 0 0' }}>The selected record{bulk.used.length > 1 ? 's are' : ' is'} still used and cannot be deleted:</p>{L}
            You can set them to <b>Inactive</b> instead, so they can no longer be chosen for new data.<p></p>
          </>} />
        ) : (
          <Modal onClose={() => setBulk(null)} foot={<Btn label={'Delete ' + bulk.ids.length} d i="trash" onClick={() => runBulk(bulk.ids)} />} head={<>
            <h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">Some data is in use</h2>
            <p className="mut" style={{ margin: '8px 0 0' }}>{bulk.used.length} of {bulk.n} selected record(s) cannot be deleted because they are still used:</p>{L}
            Delete the other {bulk.ids.length} record(s)?<p></p>
          </>} />
        );
      })()}
    </>
  );
}
