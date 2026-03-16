// Optimizer type definitions

export interface OptimizerDef {
  id: string;
  name: string;
  color: string;
  defaultHyperparams: Record<string, number>;
  createState: () => Record<string, any>;
  step: (
    x: number,
    y: number,
    gradFn: (x: number, y: number) => [number, number],
    hyperparams: Record<string, number>,
    state: Record<string, any>,
    stepNum: number
  ) => { x: number; y: number };
}

export interface OptimizerState {
  id: string;
  x: number;
  y: number;
  step: number;
  converged: boolean;
  path: Array<[number, number, number, number]>; // [x, y, f, grad_norm]
  internalState: Record<string, any>;
}
