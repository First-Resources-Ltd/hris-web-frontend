/* Screen definitions. The design part (titles, columns, form fields, flags) is generated from the prototype's CFG
 * (src/generated/screens.json); the API part (ApiSpec) is a copy of the screen's apiMap() in prototype api-*.js. */
import screens from '@/generated/screens.json';
import type { Json } from '@/lib/api';

export type Col = { k: string; l: string; type: string; via?: string };
export type Field = { k: string; l: string; type: string; req?: boolean; arg?: string; map?: string[]; opts?: string[] };
export type ScreenCfg = {
  /** ck = every CFG.C key (search runs over these); cols = the columns shown (prototype dcols) */
  ti: string; su: string; add: string; q: string; ck: string[]; cols: Col[]; fields: Field[]; sec: Record<string, string>;
  flt: { l: string; k: string; ref?: string; opts?: string[] | null }[];
  st?: unknown; stv?: string; stc?: unknown; stk?: string; tabs?: string; ttabs?: string; stabs?: string; ptabs?: string;
  acts?: string; ro?: unknown; pdc?: unknown; noadd?: unknown; btn?: string; advf?: unknown; rowx?: string;
  key?: string; rk?: string; rn?: string; ds?: string; addLabel?: string; refName?: unknown; approx?: unknown;
  /** fields read-only on edit (22-compile5), reference fields other data uses this master's code with */
  lock: string[]; useKeys: string[];
};
export const SCREENS = screens as unknown as Record<string, ScreenCfg>;
export const screenCfg = (route: string): ScreenCfg => {
  const c = SCREENS[route];
  if (!c) throw new Error('No generic screen definition for ' + route + ' (CFG[route].t is not "list")');
  return c;
};

/** A screen row: the API row after row(), with the original API row in __api (prototype apiLoad). */
export type Row = Json & { id: number | string; __api?: Json };

export type ListSpec = string | { path: string; method?: string; q?: Record<string, unknown>; pageSize?: number } | (() => Promise<Json[]>);
export type WriteOp = string | ((row: Row, vals: Json, old: Row | null) => Promise<Json | null | undefined>);
export type ApiSpec = {
  list: ListSpec;
  key?: string;
  create?: WriteOp;
  update?: WriteOp;
  del?: string | ((row: Row) => Promise<Json | null | undefined>);
  delBody?: (row: Row) => Json;
  body?: (row: Row, isNew: boolean, old: Row | null) => Json;
  row?: (x: Json, i: number) => Json;
  after?: (rows: Row[]) => Row[] | void;
  deps?: string[];
  reload?: string[];
};
