import type { SurfaceDef } from './types';

export const rosenbrock: SurfaceDef = {
  id: 'rosenbrock',
  name: 'Rosenbrock',
  rangeX: [-2, 2],
  rangeY: [-1, 3],
  fn: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
  grad: (x, y) => [
    -2 * (1 - x) + 200 * (y - x * x) * (-2 * x),
    200 * (y - x * x),
  ],
  pathology: 'ravine_oscillation, ill_conditioning',
  notes: 'Condition number ~10^4; Adam navigates banana; SGD oscillates',
};
