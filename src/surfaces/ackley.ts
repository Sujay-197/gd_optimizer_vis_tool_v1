import type { SurfaceDef } from './types';

const TWO_PI = 2 * Math.PI;

export const ackley: SurfaceDef = {
  id: 'ackley',
  name: 'Ackley',
  rangeX: [-3, 3],
  rangeY: [-3, 3],
  fn: (x, y) => {
    const a = -20 * Math.exp(-0.2 * Math.sqrt(0.5 * (x * x + y * y)));
    const b = -Math.exp(0.5 * (Math.cos(TWO_PI * x) + Math.cos(TWO_PI * y)));
    return a + b + Math.E + 20;
  },
  grad: (x, y) => {
    const r = Math.sqrt(0.5 * (x * x + y * y)) || 1e-12;
    const expR = Math.exp(-0.2 * r);
    const expCos = Math.exp(0.5 * (Math.cos(TWO_PI * x) + Math.cos(TWO_PI * y)));
    const drdx = 0.5 * x / r;
    const drdy = 0.5 * y / r;
    const gx = -20 * expR * (-0.2 * drdx) + expCos * 0.5 * TWO_PI * Math.sin(TWO_PI * x);
    const gy = -20 * expR * (-0.2 * drdy) + expCos * 0.5 * TWO_PI * Math.sin(TWO_PI * y);
    return [gx, gy];
  },
  pathology: 'multimodal_nonconvex, flat_outer_basin',
  notes: 'Gradient nearly zero far from origin; demonstrates exploration vs exploitation',
};
