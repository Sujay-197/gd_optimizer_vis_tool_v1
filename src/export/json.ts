// Export paths as JSON

import type { OptimizerState } from '../optimizers/types';
import { state } from '../store/appState';

export function exportPathsJSON(paths: Map<string, OptimizerState>) {
  const data = {
    surface: state.surface,
    start_point: state.startPoint,
    timestamp: new Date().toISOString(),
    optimizers: Array.from(paths.entries()).map(([id, os]) => ({
      id,
      hyperparams: state.hyperparams[id] || {},
      path: os.path,
      steps: os.step,
      converged: os.converged,
    })),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  a.href = url;
  a.download = `lossscape_${state.surface}_${ts}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
