// Gradient computation: analytical and finite-difference

import type { SurfaceDef } from '../surfaces/types';

const FD_H = 1e-4;

/** Compute gradient using the surface's analytical gradient if available, else FD */
export function analyticalGrad(surface: SurfaceDef, x: number, y: number): [number, number] {
  if (surface.grad) {
    return surface.grad(x, y);
  }
  return finiteDiffGrad(surface.fn, x, y);
}

/** Central difference gradient approximation */
export function finiteDiffGrad(
  fn: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number = FD_H
): [number, number] {
  const gx = (fn(x + h, y) - fn(x - h, y)) / (2 * h);
  const gy = (fn(x, y + h) - fn(x, y - h)) / (2 * h);
  return [gx, gy];
}

/** Get gradient based on mode */
export function getGrad(
  surface: SurfaceDef,
  x: number,
  y: number,
  mode: 'analytical' | 'finite_diff'
): [number, number] {
  if (mode === 'analytical') {
    return analyticalGrad(surface, x, y);
  }
  return finiteDiffGrad(surface.fn, x, y);
}
