// Numerical Hessian computation and classification

import { eigenvalues2x2, det2x2, trace2x2 } from './linalg';

const HESSIAN_H = 1e-3;
const FLAT_EPS = 0.005;

export interface HessianResult {
  fxx: number;
  fyy: number;
  fxy: number;
  eigenvalues: [number, number];
  det: number;
  trace: number;
  classification: 'local_min' | 'local_max' | 'saddle' | 'flat';
}

/** Compute numerical Hessian via 2nd-order finite differences */
export function numericalHessian(
  fn: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number = HESSIAN_H
): HessianResult {
  const f00 = fn(x, y);
  const fxx = (fn(x + h, y) - 2 * f00 + fn(x - h, y)) / (h * h);
  const fyy = (fn(x, y + h) - 2 * f00 + fn(x, y - h)) / (h * h);
  const fxy = (fn(x + h, y + h) - fn(x + h, y - h) - fn(x - h, y + h) + fn(x - h, y - h)) / (4 * h * h);

  const [l1, l2] = eigenvalues2x2(fxx, fxy, fxy, fyy);
  const det = det2x2(fxx, fxy, fxy, fyy);
  const trace = trace2x2(fxx, fxy, fxy, fyy);

  let classification: HessianResult['classification'];
  if (Math.abs(det) < FLAT_EPS) {
    classification = 'flat';
  } else if (l1 > 0 && l2 > 0) {
    classification = 'local_min';
  } else if (l1 < 0 && l2 < 0) {
    classification = 'local_max';
  } else {
    classification = 'saddle';
  }

  return { fxx, fyy, fxy, eigenvalues: [l1, l2], det, trace, classification };
}

/** Color mapping for Hessian classification */
export function hessianColor(classification: HessianResult['classification']): string {
  switch (classification) {
    case 'local_min': return '#1D9E75';
    case 'local_max': return '#E85D24';
    case 'saddle': return '#D4537E';
    case 'flat': return '#888780';
  }
}
