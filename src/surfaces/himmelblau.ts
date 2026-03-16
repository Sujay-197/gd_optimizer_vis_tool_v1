import type { SurfaceDef } from './types';

export const himmelblau: SurfaceDef = {
  id: 'himmelblau',
  name: 'Himmelblau',
  rangeX: [-5, 5],
  rangeY: [-5, 5],
  fn: (x, y) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2,
  grad: (x, y) => {
    const u = x * x + y - 11;
    const v = x + y * y - 7;
    return [
      4 * x * u + 2 * v,
      2 * u + 4 * y * v,
    ];
  },
  pathology: 'multiple_global_minima',
  notes: 'Optimizer choice determines which minimum is reached; init sensitivity demo',
};
