import type { SurfaceDef } from './types';

export const beale: SurfaceDef = {
  id: 'beale',
  name: 'Beale',
  rangeX: [-4.5, 4.5],
  rangeY: [-4.5, 4.5],
  fn: (x, y) =>
    (1.5 - x + x * y) ** 2 +
    (2.25 - x + x * y * y) ** 2 +
    (2.625 - x + x * y * y * y) ** 2,
  grad: (x, y) => {
    const a = 1.5 - x + x * y;
    const b = 2.25 - x + x * y * y;
    const c = 2.625 - x + x * y * y * y;
    const dadx = -1 + y;
    const dady = x;
    const dbdx = -1 + y * y;
    const dbdy = 2 * x * y;
    const dcdx = -1 + y * y * y;
    const dcdy = 3 * x * y * y;
    return [
      2 * (a * dadx + b * dbdx + c * dcdx),
      2 * (a * dady + b * dbdy + c * dcdy),
    ];
  },
  pathology: 'flat_region, sharp_valley',
  notes: 'Large flat region misleads gradient descent; good plateau demo',
};
