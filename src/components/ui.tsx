'use client';
/* Small building blocks with the prototype's markup (04-engine.js B(), chipFor(), banners). */
import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { chipClass } from '@/lib/format';

type BtnProps = { label: ReactNode; onClick?: () => void; p?: boolean; d?: boolean; ok?: boolean; sm?: boolean; i?: string; dis?: boolean; g?: boolean; type?: 'button' | 'submit' };
/** prototype B(label, act, {p,d,ok,sm,i,dis}) */
export function Btn({ label, onClick, p, d, ok, sm, i, dis, g, type = 'button' }: BtnProps) {
  const cls = 'btn' + (p ? ' p' : '') + (d ? ' d' : '') + (ok ? ' ok' : '') + (sm ? ' sm' : '') + (g ? ' g' : '');
  return <button className={cls} type={type} onClick={onClick} disabled={dis}>{i && <Icon n={i} s={16} />}{label}</button>;
}

/** prototype chipFor(v) */
export function Chip({ v }: { v: unknown }) {
  if (v === '' || v == null) return null;
  const s = String(v);
  return <span className={'chip ' + chipClass(s)}><i></i>{s}</span>;
}

/** info banner ("Sample data." etc.) */
export function Banner({ children, i = 'info', err, style }: { children: ReactNode; i?: string; err?: boolean; style?: React.CSSProperties }) {
  const st: React.CSSProperties = err ? { borderColor: '#F3C7C7', background: 'var(--bab)', color: 'var(--ba)', marginBottom: 14, ...style } : { marginBottom: 14, ...style };
  return <div className="banner" role={err ? 'alert' : undefined} style={st}><Icon n={i} s={18} />{children}</div>;
}
