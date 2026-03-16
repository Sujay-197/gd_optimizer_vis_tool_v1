// Optimizer Race simulation

import type { SurfaceDef } from '../surfaces/types';
import type { OptimizerState } from '../optimizers/types';
import { OptimizerRegistry } from '../optimizers/index';
import { getGrad } from '../math/gradient';
import { norm2 } from '../math/linalg';
import type { GradientMode } from '../store/appState';

const CONVERGE_THRESHOLD = 1e-5;
const MAX_STEPS_HARD = 2000;

export interface RaceSummary {
  optimizer: string;
  converged: boolean;
  steps: number;
  final_x: number;
  final_y: number;
  final_f: number;
  final_grad_norm: number;
}

/** Run all active optimizers to completion, return full paths */
export function computeRace(
  surface: SurfaceDef,
  startPoint: [number, number],
  activeOptimizers: Set<string>,
  hyperparams: Record<string, Record<string, number>>,
  maxSteps: number,
  gradientMode: GradientMode,
): { paths: Map<string, OptimizerState>; summaries: RaceSummary[] } {
  const paths = new Map<string, OptimizerState>();
  const summaries: RaceSummary[] = [];
  const clampFactor = 1.5;

  activeOptimizers.forEach(id => {
    const opt = OptimizerRegistry.get(id);
    if (!opt) return;

    const hp = { ...opt.defaultHyperparams, ...hyperparams[id] };
    const internalState = opt.createState();
    let x = startPoint[0];
    let y = startPoint[1];
    const path: [number, number, number, number][] = [];
    let converged = false;
    const steps = Math.min(maxSteps, MAX_STEPS_HARD);

    const gradFn = (px: number, py: number) => getGrad(surface, px, py, gradientMode);

    for (let s = 0; s < steps; s++) {
      const f = surface.fn(x, y);
      const [gx, gy] = gradFn(x, y);
      const gNorm = norm2(gx, gy);
      path.push([x, y, f, gNorm]);

      if (gNorm < CONVERGE_THRESHOLD) {
        converged = true;
        break;
      }

      const next = opt.step(x, y, gradFn, hp, internalState, s);
      // Domain clamping
      const xRange = surface.rangeX[1] - surface.rangeX[0];
      const yRange = surface.rangeY[1] - surface.rangeY[0];
      x = Math.max(surface.rangeX[0] - clampFactor * xRange, Math.min(surface.rangeX[1] + clampFactor * xRange, next.x));
      y = Math.max(surface.rangeY[0] - clampFactor * yRange, Math.min(surface.rangeY[1] + clampFactor * yRange, next.y));
    }

    // Final point
    if (!converged) {
      const f = surface.fn(x, y);
      const [gx, gy] = gradFn(x, y);
      path.push([x, y, f, norm2(gx, gy)]);
    }

    const last = path[path.length - 1];
    paths.set(id, {
      id,
      x: last[0],
      y: last[1],
      step: path.length,
      converged,
      path,
      internalState,
    });

    summaries.push({
      optimizer: opt.name,
      converged,
      steps: path.length,
      final_x: last[0],
      final_y: last[1],
      final_f: last[2],
      final_grad_norm: last[3],
    });
  });

  return { paths, summaries };
}
