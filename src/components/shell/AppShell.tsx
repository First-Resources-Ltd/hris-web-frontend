'use client';
/* Shared layout of every migrated page: <div class="app"> sidebar + top bar + <main class="wrap" id="main">,
 * the same structure and classes as the prototype's render(). */
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SECCOL, sectOf } from '@/lib/nav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPalette } from './CommandPalette';
import { SessionProvider, routeOf, useSession } from './session';
import { ZoomProvider, useZoom } from './zoom';
import { ToastProvider, useToast } from '../Toast';
import { Modal } from '../Overlay';
import { Btn } from '../ui';

/* prototype pwd modal: the prototype does not store a password either */
function PwdModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<Record<string, string>>({});
  const save = () => {
    const f = document.getElementById('pwf') as HTMLFormElement, g = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value;
    const E: Record<string, string> = {};
    if (!g('cur')) E.cur = 'Required';
    if (g('nw').length < 8) E.nw = 'At least 8 characters';
    if (g('cf') !== g('nw')) E.cf = 'Does not match the new password';
    if (Object.keys(E).length) { setErr(E); return; }
    onClose(); toast('Password changed successfully.');
  };
  return (
    <Modal onClose={onClose} head={<>
      <h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">Change Password</h2>
      <form id="pwf" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
        {[['cur', 'Current password'], ['nw', 'New password'], ['cf', 'Confirm new password']].map(([k, l]) => (
          <label className="lbl" htmlFor={'pw_' + k} key={k}>{l}
            <input type="password" id={'pw_' + k} name={k} autoComplete={k === 'cur' ? 'current-password' : 'new-password'} aria-invalid={err[k] ? true : undefined} />
            {err[k] && <span className="err">{err[k]}</span>}
          </label>
        ))}
        <p className="mut small" style={{ margin: 0 }}>This prototype does not store any password.</p>
        <button type="submit" hidden></button>
      </form>
    </>} foot={<Btn label="Save" p i="lock" onClick={save} />} />
  );
}

function ResetModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const ok = () => { try { localStorage.removeItem('informance-hris-proto'); } catch { /* storage blocked */ } onClose(); toast('Sample data restored.'); };
  return (
    <Modal onClose={onClose}
      head={<><h2 style={{ fontSize: 18, fontWeight: 700 }} id="mdt">Reset sample data?</h2><p className="mut" style={{ margin: '8px 0 0' }}>All changes in this prototype will be discarded and the sample data restored.</p></>}
      foot={<Btn label="Reset data" d i="refresh" onClick={ok} />} />
  );
}

function Frame({ children }: { children: ReactNode }) {
  const cur = routeOf(usePathname());
  const { zoom } = useZoom();
  const [mob, setMob] = useState(false), [cmd, setCmd] = useState(false), [pwd, setPwd] = useState(false), [reset, setReset] = useState(false);
  useEffect(() => { setMob(false); window.scrollTo(0, 0); }, [cur]);
  /* module colour follows the current module's section (18-sidebar) */
  useEffect(() => { const si = sectOf(cur); document.documentElement.style.setProperty('--mod', SECCOL[si < 0 ? 0 : si]); }, [cur]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(true); }
      else if (e.key === 'Escape' && mob) setMob(false);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [mob]);
  return (
    <>
      {/* page zoom covers the whole screen (prototype 37c-zoomall.js); --z keeps the sidebar as high as the window */}
      <div className="app" style={zoom === 1 ? undefined : ({ zoom, '--z': zoom } as React.CSSProperties)}>
        <Sidebar cur={cur} mob={mob} />
        <div className="main">
          <TopBar cur={cur} onMob={() => setMob(!mob)} onCmd={() => setCmd(true)} onPwd={() => setPwd(true)} onReset={() => setReset(true)} />
          <main className="wrap" id="main" tabIndex={-1}>{children}</main>
        </div>
      </div>
      {cmd && <CommandPalette onClose={() => setCmd(false)} />}
      {pwd && <PwdModal onClose={() => setPwd(false)} />}
      {reset && <ResetModal onClose={() => setReset(false)} />}
    </>
  );
}

function WithZoom({ children }: { children: ReactNode }) {
  const { me } = useSession();
  return <ZoomProvider user={me.nik}>{children}</ZoomProvider>;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div id="root">
        <SessionProvider><WithZoom><Frame>{children}</Frame></WithZoom></SessionProvider>
      </div>
      <div id="ov" />
    </ToastProvider>
  );
}
