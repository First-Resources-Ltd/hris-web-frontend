'use client';
/* Sign-in page: same markup as the prototype login (38-api.js). NIK + password, checked by the users service
 * (api-users-new POST /api/login, app hris_web). The token is shared with the prototype. */
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { passwordLogin } from '@/lib/api';
import { MIGRATED } from '@/lib/nav';

function LoginForm() {
  const router = useRouter(), sp = useSearchParams();
  const [nik, setNik] = useState(''), [pwd, setPwd] = useState(''), [err, setErr] = useState<{ u?: string; p?: string }>({}), [busy, setBusy] = useState(false);
  useEffect(() => { const m = sp.get('msg'); if (m) setErr({ u: m }); }, [sp]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = nik.trim(), E: { u?: string; p?: string } = {};
    if (!u) E.u = 'NIK is required';
    if (!pwd) E.p = 'Password is required';
    if (E.u || E.p) { setErr(E); return; }
    setErr({}); setBusy(true);
    try {
      const who = await passwordLogin(u, pwd);
      setPwd('');
      if (who.mustChangePassword) { try { sessionStorage.setItem('hris-must-change-password', '1'); } catch { /* storage blocked */ } }
      const next = sp.get('next') || '/';
      const r = decodeURIComponent(next).replace(/\/$/, '');
      /* a migrated page stays in Next.js; anything else (the prototype at "/") is loaded fresh so it reads the token */
      if (MIGRATED.has(r)) router.replace(next); else window.location.href = next.startsWith('/') ? next : '/';
    } catch (x) { setBusy(false); setPwd(''); setErr({ p: (x as Error).message }); }
  };
  return (
    <div className="login">
      <section className="lg-l">
        <div className="row" style={{ gap: 12 }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg,#6366F1,#A855F7)', fontWeight: 800, fontSize: 18 }}>i</span>
          <div><div style={{ fontSize: 17, fontWeight: 700 }}>Informance HRIS</div><div style={{ fontSize: 12.5, color: '#94A3B8' }}>Human Capital Suite</div></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 480 }}>
          <h1 style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-.03em' }}>One system for the entire employee journey.</h1>
        </div>
        <div style={{ fontSize: 12.5, color: '#94A3B8' }}>Prototype for review · sample data</div>
      </section>
      <section className="lg-r">
        <form className="lg-f" noValidate onSubmit={submit}>
          <div>
            <h2 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em' }}>Welcome back</h2>
            <p className="mut" style={{ margin: '8px 0 0' }}>Sign in with your employee NIK and HRIS password.</p>
          </div>
          <label className="lbl" htmlFor="lu">NIK<input id="lu" autoComplete="username" value={nik} onChange={(e) => setNik(e.target.value)} aria-invalid={err.u ? true : undefined} />
            {err.u && <span className="err">{err.u}</span>}
          </label>
          <label className="lbl" htmlFor="lp">Password<input id="lp" type="password" autoComplete="current-password" value={pwd} onChange={(e) => setPwd(e.target.value)} aria-invalid={err.p ? true : undefined} />
            {err.p && <span className="err">{err.p}</span>}
          </label>
          <button className="btn p" type="submit" style={{ height: 46, fontSize: 15 }} disabled={busy}>Sign in</button>
        </form>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return <div id="root"><Suspense><LoginForm /></Suspense></div>;
}
