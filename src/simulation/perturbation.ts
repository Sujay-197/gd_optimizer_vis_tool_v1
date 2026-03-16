// Perturbation Probe: N=8 radial perturbations from start point

import type { SurfaceDef } from '../surfaces/types';
import { getGrad } from '../math/gradient';
import { norm2 } from '../math/linalg';
import { OptimizerRegistry } from '../optimizers/index';
import type { GradientMode } from '../store/appState';

const N_PERTURBATIONS = 8;
const CONVERGE_THRESHOLD = 1e-5;

export function computePerturbation(
  surface: SurfaceDef,
  startPoint: [number, number],
  eps: number,
  maxSteps: number,
  hyperparams: Record<string, number>,
  gradientMode: GradientMode,
): Array<Array<[number, number]>> {
  const sgd = OptimizerRegistry.get('sgd')!;
  const paths: Array<Array<[number, number]>> = [];

  for (let i = 0; i < N_PERTURBATIONS; i++) {
    const angle = (2 * Math.PI * i) / N_PERTURBATIONS;
    const px = startPoint[0] + eps * Math.cos(angle);
    const py = startPoint[1] + eps * Math.sin(angle);

    const hp = { ...sgd.defaultHyperparams, ...hyperparams };
    const internalState = sgd.createState();
    let x = px, y = py;
    const path: [number, number][] = [[x, y]];

    const gradFn = (gx: number, gy: number) => getGrad(surface, gx, gy, gradientMode);
    const clampFactor = 1.5;
    const xRange = surface.rangeX[1] - surface.rangeX[0];
    const yRange = surface.rangeY[1] - surface.rangeY[0];

    for (let s = 0; s < maxSteps; s++) {
      const [gx, gy] = gradFn(x, y);
      if (norm2(gx, gy) < CONVERGE_THRESHOLD) break;

      const next = sgd.step(x, y, gradFn, hp, internalState, s);
      x = Math.max(surface.rangeX[0] - clampFactor * xRange, Math.min(surface.rangeX[1] + clampFactor * xRange, next.x));
      y = Math.max(surface.rangeY[0] - clampFactor * yRange, Math.min(surface.rangeY[1] + clampFactor * yRange, next.y));
      path.push([x, y]);
    }

    paths.push(path);
  }

  return paths;
}
