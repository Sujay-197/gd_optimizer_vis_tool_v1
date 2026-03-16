// Loss Slice: parameterized 1D path between two points (computed on demand by SlicePlotRenderer)
// This module provides utility functions for the slice feature

export function sampleSlice(
  fn: (x: number, y: number) => number,
  p0: [number, number],
  p1: [number, number],
  samples: number = 200,
): { t: number[]; dist: number[]; values: number[] } {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const totalDist = Math.sqrt(dx * dx + dy * dy);

  const t: number[] = [];
  const dist: number[] = [];
  const values: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const ti = i / samples;
    const x = p0[0] + ti * dx;
    const y = p0[1] + ti * dy;
    t.push(ti);
    dist.push(ti * totalDist);
    values.push(fn(x, y));
  }

  return { t, dist, values };
}
