'use client';
/* Add / edit drawer of the generic list (prototype drawerHtml + inp + readForm). Inputs are uncontrolled and read
 * on save, like the prototype's readForm(), so typing never re-renders the page. */
import { useEffect, useRef, useState } from 'react';
import { Drawer, Modal } from '../Overlay';
import { Icon } from '../Icon';
import { Btn } from '../ui';
import { fieldVal, hasStatusSelect, statusKey, type Vals } from '@/screens/engine';
import type { Field, Row, ScreenCfg } from '@/screens/types';

/** Field types the generic drawer supports so far (ref / emp pickers come with the first screen that needs them). */
export const DRAWER_TYPES = ['text', 'area', 'date', 'month', 'num', 'money', 'pct', 'email', 'time', 'sel', 'bool'];

/* 22-compile5: a locked field on edit (read-only input / disabled select, key note under it). A disabled select is
 * still read on save (readForm reads .value), as in the prototype. */
const LOCK_TITLE = 'Cannot be changed after the record is created';
const LockNote = () => <span className="lkn"><Icon n="key" s={12} />Locked — cannot be changed after creation</span>;

function Input({ f, v, err, locked }: { f: Field; v: string | number; err?: string; locked?: boolean }) {
  const id = 'f_' + f.k;
  const a = { id, name: f.k, 'aria-required': f.req ? true : undefined, 'aria-invalid': err ? true : undefined, 'aria-describedby': err ? id + '_e' : undefined,
    defaultValue: v == null ? '' : String(v), ...(locked ? { className: 'lk', title: LOCK_TITLE, 'data-lk': '1' } : {}) };
  let h;
  if (f.type === 'sel' || f.type === 'bool') {
    const o = f.type === 'bool' ? ['Yes', 'No'] : f.opts || [];
    const opts = v !== '' && v != null && !o.includes(String(v)) ? [String(v)].concat(o) : o;
    h = <select {...a} disabled={locked}><option value="">{'Select ' + f.l.replace(/\s*\(.*\)/, '')}</option>{opts.map((x) => <option key={x} value={x}>{x}</option>)}</select>;
  } else if (f.type === 'area') h = <textarea {...a} readOnly={locked} />;
  else {
    const t = ({ date: 'date', month: 'month', num: 'number', money: 'number', pct: 'number', email: 'email', time: 'time' } as Record<string, string>)[f.type] || 'text';
    h = <input {...a} type={t} readOnly={locked} {...(t === 'number' ? { step: 'any', inputMode: 'decimal' as const } : {})} />;
  }
  return (
    <label className={'lbl' + (f.type === 'area' ? ' full' : '') + (locked ? ' lkw' : '')} htmlFor={id}>
      <span>{f.l}{f.req && <> <span className="req" aria-hidden="true">*</span></>}</span>
      {h}
      {err && <span className="err" id={id + '_e'}>{err}</span>}
      {locked && <LockNote />}
    </label>
  );
}

/* 19-compile2: the add form is saved in the browser while typing (inf-auto<route>) and offered again next time */
export const draftKey = (route: string) => 'inf-auto' + route;
export const draftClear = (route: string) => { try { localStorage.removeItem(draftKey(route)); } catch { /* storage blocked */ } };
export function draftGet(route: string): { t: string; v: Vals } | null {
  try { const s = JSON.parse(localStorage.getItem(draftKey(route)) || 'null'); return s && s.v && Object.values(s.v).some((x) => x !== '' && x != null) ? s : null; } catch { return null; }
}

type Props = {
  route: string; c: ScreenCfg; row: Row | null; vals?: Vals | null; err?: Record<string, string>; gerr?: string | null; restored?: string | null;
  onSave: (vals: Vals) => void; onDelete?: () => void; onClose: () => void; onHistory?: () => void;
};

export function FormDrawer({ route, c, row, vals, err = {}, gerr, restored, onSave, onDelete, onClose, onHistory }: Props) {
  const locked = (k: string) => !!row && c.lock.includes(k);
  const form = useRef<HTMLFormElement>(null);
  const init = useRef<string | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [leave, setLeave] = useState(false);
  useEffect(() => { try { init.current = JSON.stringify(read()); } catch { /* not rendered */ } return () => clearTimeout(timer.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* 19-compile2 formDirty / askClose: a changed form asks before it is closed */
  const close = () => { let dirty = false; try { dirty = init.current != null && JSON.stringify(read()) !== init.current; } catch { /* closed */ } if (dirty) setLeave(true); else onClose(); };
  const discard = () => { draftClear(route); setLeave(false); onClose(); };
  const autosave = () => {
    if (row) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { try { localStorage.setItem(draftKey(route), JSON.stringify({ t: new Date().toLocaleString('en-GB'), v: read() })); } catch { /* storage blocked */ } }, 600);
  };
  /* prototype readForm(): trimmed values, numbers as numbers, plus __status */
  const read = (): Vals => {
    const fm = form.current!, o: Vals = {};
    c.fields.forEach((f) => {
      const el = fm.elements.namedItem(f.k) as HTMLInputElement | null;
      if (!el) return;
      let v: string | number = el.value.trim();
      if (['num', 'money', 'pct'].includes(f.type) && v !== '') v = +v;
      o[f.k] = v;
    });
    const st = fm.elements.namedItem('__status') as HTMLSelectElement | null;
    if (st) o.__status = st.value;
    return o;
  };
  const save = () => onSave(read());
  const title = row ? String(row[c.ck[0]] || 'Detail') : (c.add || 'Add');
  const st = hasStatusSelect(c) ? ((vals ? vals.__status : (row ? row[statusKey(c)] : 'Active')) || 'Active') : null;
  return (
    <>
    <Drawer sub={c.ti} title={title} onClose={close}
      head={row && onHistory ? <button className="btn sm" type="button" onClick={onHistory} title="Change history of this record"><Icon n="clock" s={14} />History</button> : null}
      foot={<>
        {row && onDelete && !c.noadd && !c.tabs && !c.acts && !c.pdc && <Btn label="Delete" d i="trash" onClick={onDelete} />}
        <span style={{ flex: 1 }}></span>
        <Btn label="Cancel" onClick={close} />
        <Btn label={c.addLabel && !row ? c.addLabel : 'Save'} p i="check" onClick={save} />
      </>}>
      {restored && <div className="banner" style={{ marginBottom: 12 }}><Icon n="undo" s={16} /><span>Restored your unsaved entry from {restored}. <button className="lnk" type="button" onClick={discard}>Start empty instead</button></span></div>}
      {gerr &&<div className="banner" role="alert" style={{ borderColor: '#F3C7C7', background: 'var(--bab)', color: 'var(--ba)', marginBottom: 14 }}><Icon n="alert" s={18} /><span>{gerr}</span></div>}
      <form className="fg" id="frm" ref={form} noValidate onSubmit={(e) => { e.preventDefault(); save(); }} onInput={autosave}>
        {c.fields.map((f) => (
          <div key={f.k} style={{ display: 'contents' }}>
            {c.sec[f.k] && <div className="fsec">{c.sec[f.k]}</div>}
            <Input f={f} v={vals ? vals[f.k] : fieldVal(f, row)} err={err[f.k]} locked={locked(f.k)} />
          </div>
        ))}
        {st !== null && (
          <label className={'lbl' + (locked('__status') ? ' lkw' : '')} htmlFor="f___status"><span>Status</span>
            <select id="f___status" name="__status" defaultValue={String(st)} disabled={locked('__status')}
              {...(locked('__status') ? { className: 'lk', title: LOCK_TITLE, 'data-lk': '1' } : {})}><option>Active</option><option>Inactive</option></select>
            {locked('__status') && <LockNote />}
          </label>
        )}
        <button type="submit" hidden></button>
      </form>
    </Drawer>
    {leave && (
      <Modal w={460} footless onClose={() => setLeave(false)} head={<>
        <h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">Leave this form?</h2>
        <div style={{ marginTop: 10 }}>
          <p style={{ marginTop: 0 }}>You have unsaved changes in <b>{c.ti}</b>.</p>
          <div className="row" style={{ justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <Btn label="Keep editing" onClick={() => setLeave(false)} /><Btn label="Discard" d onClick={discard} />
          </div>
        </div>
      </>} />
    )}
    </>
  );
}
