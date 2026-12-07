'use client';
/* Signed-in user + favourites / recently opened, shared with the prototype through the same localStorage keys
 * (hris-api-token, hris-api-me, inf-fav, inf-recent). */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiMe, apiTok, logout as apiLogout, setOnExpired, type Me } from '@/lib/api';
import { DEFAULT_FAV, IDX_R } from '@/lib/nav';

type Session = { me: Me; favs: string[]; recent: string[]; toggleFav: (r: string) => boolean; logout: () => void };
const Ctx = createContext<Session | null>(null);
export const useSession = () => { const s = useContext(Ctx); if (!s) throw new Error('useSession outside SessionProvider'); return s; };

const readList = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const writeList = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
/** route of the current Next.js page ('/agama/' -> '/agama') */
export const routeOf = (pathname: string) => decodeURIComponent(pathname).replace(/\/$/, '') || '/';

/** Shows children only when signed in; otherwise goes to /login/?next=<page> (also when the server says the session expired). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter(), pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [favs, setFavs] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  const toLogin = useCallback((msg?: string) => {
    const q = new URLSearchParams({ next: pathname });
    if (msg) q.set('msg', msg);
    router.replace('/login/?' + q.toString());
  }, [pathname, router]);

  useEffect(() => {
    if (!apiTok.get()) { toLogin(); return; }
    setMe(apiMe.get() || { nik: '', nama: 'User' });
    const f = readList('inf-fav');
    setFavs(f.length ? f : DEFAULT_FAV);
    setOnExpired((m) => { setMe(null); toLogin(m || 'Your session has expired. Please sign in again.'); });
    return () => setOnExpired(null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* recently opened (prototype 14-rail go()) */
  useEffect(() => {
    const r = routeOf(pathname);
    if (!IDX_R[r]) return;
    const n = [r].concat(readList('inf-recent').filter((x) => x !== r)).slice(0, 6);
    writeList('inf-recent', n); setRecent(n);
  }, [pathname]);

  const toggleFav = useCallback((r: string) => {
    const on = !favs.includes(r), n = on ? favs.concat(r) : favs.filter((x) => x !== r);
    setFavs(n); writeList('inf-fav', n);
    return on;
  }, [favs]);
  const logout = useCallback(() => { apiLogout(); setMe(null); router.replace('/login/'); }, [router]);

  if (!me) return null;
  return <Ctx.Provider value={{ me, favs, recent, toggleFav, logout }}>{children}</Ctx.Provider>;
}
