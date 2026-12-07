/* "This data is in use" check before deleting a master (prototype 22-compile5.js usageOf):
 * counts the records that refer to the code through any of the master's reference fields (useKeys).
 * Sources: the employees (api-hris) and the screens that still keep sample data in the browser (the prototype's
 * localStorage, which holds only screens that are not connected to the server). */
import nav from '@/generated/nav.json';
import { employees } from './core/employees';
import type { Json } from '@/lib/api';
import type { ScreenCfg } from './types';

const LABELS = nav.dsLabels as Record<string, string>;
export const PROTO_KEY = 'informance-hris-proto';

/** the prototype's browser data (sample screens, audit trail), or {} */
export function protoDB(): Record<string, unknown> {
  try { const s = JSON.parse(localStorage.getItem(PROTO_KEY) || 'null'); return (s && s.DB) || {}; } catch { return {}; }
}

export async function usageOf(route: string, c: ScreenCfg, code: unknown): Promise<[string, number][]> {
  const keys = c.useKeys || [], out: [string, number][] = [];
  const scan = (label: string, rows: unknown) => {
    if (!Array.isArray(rows)) return;
    const n = rows.filter((r: Json) => r && keys.some((k) => r[k] !== undefined && String(r[k]) === String(code))).length;
    if (n) out.push([label, n]);
  };
  scan('Employees', await employees());
  const DB = protoDB();
  Object.keys(DB).forEach((ds) => {
    if (ds === route || ds === '/personal_data_center' || !Array.isArray(DB[ds])) return;
    scan(LABELS[ds] || ds.replace(/^\//, '').replace(/_/g, ' '), DB[ds]);
  });
  return out;
}
