'use client';
/* prototype toast(m, kind): bottom message, removed after 4 s */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type T = { id: number; m: string; kind?: 'err' };
type ToastFn = (m: string, kind?: 'err') => void;
const Ctx = createContext<ToastFn>(() => {});
export const useToast = () => useContext(Ctx);

let seq = 0;
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([]);
  const toast = useCallback<ToastFn>((m, kind) => {
    const id = ++seq;
    setList((l) => l.concat({ id, m, kind }));
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      {list.length > 0 && (
        <div className="toastw" role="status">
          {list.map((t) => (
            <div className="toast" key={t.id}>
              <span style={{ display: 'flex', color: t.kind === 'err' ? '#FCA5A5' : '#86EFAC' }}><Icon n={t.kind === 'err' ? 'alert' : 'check'} s={17} /></span>
              <span>{t.m}</span>
            </div>
          ))}
        </div>
      )}
    </Ctx.Provider>
  );
}
