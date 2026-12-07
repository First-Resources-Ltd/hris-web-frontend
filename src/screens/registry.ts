/* API mapping of every migrated screen, by route. scripts/parity.mjs checks each one against the prototype's apiMap(). */
import type { ApiSpec } from './types';
import { agama } from './system/master';

export const SPECS: Record<string, ApiSpec> = {
  '/agama': agama,
};
