import type { SurfaceDef } from './types';

export const bowl: SurfaceDef = {
  id: 'bowl',
  name: 'Bowl (Convex)',
  rangeX: [-3, 3],
  rangeY: [-3, 3],
  fn: (x, y) => 0.3 * (x * x + y * y),
  grad: (x, y) => [0.6 * x, 0.6 * y],
  pathology: 'convex_ideal',
  notes: 'Baseline reference; all optimizers converge cleanly',
};
