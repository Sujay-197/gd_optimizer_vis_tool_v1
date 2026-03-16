import type { SurfaceDef } from './types';

export const saddle: SurfaceDef = {
  id: 'saddle',
  name: 'Saddle',
  rangeX: [-2.5, 2.5],
  rangeY: [-2.5, 2.5],
  fn: (x, y) => x * x - y * y,
  grad: (x, y) => [2 * x, -2 * y],
  pathology: 'saddle_trapping',
  notes: 'SGD with small lr stalls; demonstrates second-order methods advantage',
};
