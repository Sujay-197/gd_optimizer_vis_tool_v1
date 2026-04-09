// Surface registry: map of surface ID -> SurfaceDef

import type { SurfaceDef } from './types';
import { bowl } from './bowl';
import { saddle } from './saddle';
import { rosenbrock } from './rosenbrock';
import { ackley } from './ackley';
import { himmelblau } from './himmelblau';
import { beale } from './beale';
import { plateauCliff } from './plateau_cliff';
import { customSurface } from './custom';

export const SurfaceRegistry: Map<string, SurfaceDef> = new Map([
  ['bowl', bowl],
  ['saddle', saddle],
  ['rosenbrock', rosenbrock],
  ['ackley', ackley],
  ['himmelblau', himmelblau],
  ['beale', beale],
  ['plateau_cliff', plateauCliff],
  ['custom_equation', customSurface],
]);

export function getSurface(id: string): SurfaceDef {
  const s = SurfaceRegistry.get(id);
  if (!s) throw new Error(`Unknown surface: ${id}`);
  return s;
}
