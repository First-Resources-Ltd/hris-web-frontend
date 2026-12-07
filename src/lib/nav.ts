/**
 * Menu of the app, generated from the prototype (prototype/next-export.mjs → src/generated/nav.json) so the menu
 * has one source during the migration. A route that has a Next.js page links to it; every other route opens the
 * prototype at /#/<route> (prototype/src/39-nextbridge.js).
 */
import data from '@/generated/nav.json';

export type NavLeaf = { l: string; r: string; hid?: 1 };
export type NavGroup = { g: string; l: string; i?: string; k: NavNode[] };
export type NavNode = NavLeaf | NavGroup;
export type NavSect = { l: string; k: NavGroup[] };

export const SECTS = data.sects as NavSect[];
export const ICONS = data.icons as Record<string, string>;
export const DEFAULT_FAV = data.defaultFav as string[];
export const MIGRATED = new Set(data.migrated as string[]);
/** module colour per section (prototype 18-sidebar SECCOL) */
export const SECCOL = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#0EA5E9', '#8B5CF6'];

export const isGroup = (n: NavNode): n is NavGroup => 'k' in n;

/** route -> path from the module down to the leaf (prototype IDX) */
export const IDX: Record<string, NavNode[]> = {};
export const IDX_R: Record<string, NavLeaf> = {};
SECTS.forEach((s) => s.k.forEach((m) => (function walk(n: NavNode, path: NavNode[]) {
  if (isGroup(n)) n.k.forEach((c) => walk(c, path.concat(n)));
  else { IDX[n.r] = path.concat(n); IDX_R[n.r] = n; }
})(m, [])));

export const modOf = (r: string): string | null => { const p = IDX[r] || []; return p[0] && isGroup(p[0]) ? p[0].g : null; };
export const sectOf = (r: string) => { const g = modOf(r) || r.replace('/module/', ''); return SECTS.findIndex((s) => s.k.some((n) => n.g === g)); };

/** href of a route: its Next.js page when migrated, else the prototype screen */
export const hrefOf = (r: string) => (MIGRATED.has(r) ? r.replace(/\/?$/, '/') : '/#' + r);
