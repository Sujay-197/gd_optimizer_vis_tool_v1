// 2x2 linear algebra utilities

/** Eigenvalues of a 2x2 matrix [[a, b], [c, d]] via characteristic polynomial */
export function eigenvalues2x2(a: number, b: number, c: number, d: number): [number, number] {
  const trace = a + d;
  const det = a * d - b * c;
  const disc = trace * trace - 4 * det;
  const sqrtDisc = Math.sqrt(Math.max(0, disc));
  return [(trace + sqrtDisc) / 2, (trace - sqrtDisc) / 2];
}

/** Determinant of a 2x2 matrix [[a, b], [c, d]] */
export function det2x2(a: number, b: number, c: number, d: number): number {
  return a * d - b * c;
}

/** Trace of a 2x2 matrix [[a, b], [c, d]] */
export function trace2x2(a: number, _b: number, _c: number, d: number): number {
  return a + d;
}

/** L2 norm of a 2D vector */
export function norm2(gx: number, gy: number): number {
  return Math.sqrt(gx * gx + gy * gy);
}
