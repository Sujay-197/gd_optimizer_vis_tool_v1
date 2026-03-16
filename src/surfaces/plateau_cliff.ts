import type { SurfaceDef } from './types';

export const plateauCliff: SurfaceDef = {
  id: 'plateau_cliff',
  name: 'Plateau + Cliff',
  rangeX: [-2.5, 2.5],
  rangeY: [-2.5, 2.5],
  fn: (x, y) => 3 * Math.tanh(2 * (x + y)) + 0.5 * Math.sin(4 * x) * Math.cos(3 * y),
  grad: (x, y) => {
    const sech2 = 1 - Math.tanh(2 * (x + y)) ** 2;
    const gx = 6 * sech2 + 2 * Math.cos(4 * x) * Math.cos(3 * y);
    const gy = 6 * sech2 - 1.5 * Math.sin(4 * x) * Math.sin(3 * y);
    return [gx, gy];
  },
  pathology: 'vanishing_gradient_plateau, exploding_gradient_cliff',
  notes: 'Custom surface; demonstrates gradient clipping necessity',
};
