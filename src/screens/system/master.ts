/* System Manager + Organization Design masters: a copy of prototype/src/api-10-system-org.js.
 * Keep the endpoints and payloads exactly as there: the payload contains only real columns. */
import { AK, ApiError, apiCall, type Json } from '@/lib/api';
import type { ApiSpec, Row } from '../types';

/** write that adds the server's error list (jsonFalse {message, error:[...]}) to the message (api-10 soCall) */
export const soCall = async (spec: string, payload: Json) => {
  try { return await apiCall(spec, payload); }
  catch (e) {
    const b = (e as ApiError).body, L = b && Array.isArray(b.error) ? (b.error as string[]) : [];
    if (L.length) (e as Error).message = (e as Error).message + ': ' + L.join(', ');
    throw e;
  }
};
export const nn = (v: unknown) => (v === undefined || v === null ? '' : v);
/** api-10 simple(): kode / nama / aktif */
export const simple = (r: Row) => ({ kode: r.kode, nama: r.nama, aktif: AK.toN(r.aktif) });

/** api-10 master(route, path, extra): kode/nama master on the old endpoints GET/POST/PUT/DELETE <path> */
export function master(path: string, extra: Partial<ApiSpec> = {}): ApiSpec {
  const spec: ApiSpec = Object.assign({
    list: path, key: 'kode',
    create: (r: Row) => soCall('POST ' + path, spec.body!(r, true, null)),
    update: (r: Row) => soCall('PUT ' + path, spec.body!(r, false, null)),
    del: (r: Row) => soCall('DELETE ' + path, { kode: (r.__api && r.__api.kode) || r.kode }),
    body: simple,
  } as ApiSpec, extra);
  return spec;
}

/* ----- System Manager ----- */
export const agama = master('agama');
