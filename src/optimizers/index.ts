// Optimizer registry

import type { OptimizerDef } from './types';
import { sgd } from './sgd';
import { adam } from './adam';
import { rmsprop } from './rmsprop';
import { adagrad } from './adagrad';

export const OptimizerRegistry: Map<string, OptimizerDef> = new Map([
  ['sgd', sgd],
  ['adam', adam],
  ['rmsprop', rmsprop],
  ['adagrad', adagrad],
]);

export function getOptimizer(id: string): OptimizerDef {
  const o = OptimizerRegistry.get(id);
  if (!o) throw new Error(`Unknown optimizer: ${id}`);
  return o;
}
