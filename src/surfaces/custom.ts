import type { SurfaceDef } from './types';

export interface CustomSurfaceConfig {
  equation: string;
  rangeX: [number, number];
  rangeY: [number, number];
}

const ALLOWED_IDENTIFIERS = new Set([
  'x', 'y',
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh',
  'exp', 'log', 'sqrt', 'abs',
  'floor', 'ceil', 'round',
  'pow', 'min', 'max',
  'pi', 'e',
]);

const DEFAULT_CONFIG: CustomSurfaceConfig = {
  equation: '0.3*(x^2 + y^2) + 0.2*sin(2*x)*cos(2*y)',
  rangeX: [-3, 3],
  rangeY: [-3, 3],
};

function normalizeExpression(input: string): string {
  let expr = input.trim();
  if (!expr) throw new Error('Equation cannot be empty');

  if (/[^0-9a-zA-Z_+\-*/^().,\s]/.test(expr)) {
    throw new Error('Equation has unsupported characters');
  }

  if (/(?:constructor|__proto__|prototype|window|document|globalThis|Function|eval|this)/i.test(expr)) {
    throw new Error('Equation contains blocked identifier');
  }

  const ids = expr.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  for (const id of ids) {
    if (!ALLOWED_IDENTIFIERS.has(id.toLowerCase())) {
      throw new Error(`Unsupported identifier: ${id}`);
    }
  }

  expr = expr.replace(/\^/g, '**');
  expr = expr.replace(/\bpi\b/gi, 'Math.PI');
  expr = expr.replace(/\be\b/gi, 'Math.E');

  const fnNames = [
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh',
    'exp', 'log', 'sqrt', 'abs',
    'floor', 'ceil', 'round',
    'pow', 'min', 'max',
  ];

  for (const name of fnNames) {
    const re = new RegExp(`\\b${name}\\s*\\(`, 'gi');
    expr = expr.replace(re, `Math.${name}(`);
  }

  return expr;
}

function buildEquationFn(equation: string): (x: number, y: number) => number {
  const normalized = normalizeExpression(equation);
  const fn = new Function('x', 'y', `return ${normalized};`) as (x: number, y: number) => number;

  const probe = fn(0.1, -0.2);
  if (!Number.isFinite(probe)) {
    throw new Error('Equation evaluates to non-finite value');
  }

  return (x: number, y: number) => {
    const v = fn(x, y);
    return Number.isFinite(v) ? v : 0;
  };
}

export const customSurface: SurfaceDef = {
  id: 'custom_equation',
  name: 'Custom Equation',
  rangeX: [...DEFAULT_CONFIG.rangeX],
  rangeY: [...DEFAULT_CONFIG.rangeY],
  fn: buildEquationFn(DEFAULT_CONFIG.equation),
  pathology: 'user_defined',
  notes: 'Editable f(x,y) expression; gradient uses finite difference by default.',
};

export function updateCustomSurface(config: CustomSurfaceConfig): void {
  customSurface.fn = buildEquationFn(config.equation);
  customSurface.rangeX = [...config.rangeX];
  customSurface.rangeY = [...config.rangeY];
  customSurface.notes = `f(x,y) = ${config.equation}`;
}

export function getDefaultCustomSurfaceConfig(): CustomSurfaceConfig {
  return {
    equation: DEFAULT_CONFIG.equation,
    rangeX: [...DEFAULT_CONFIG.rangeX],
    rangeY: [...DEFAULT_CONFIG.rangeY],
  };
}
