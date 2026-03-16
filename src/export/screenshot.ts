// Screenshot export

import { state } from '../store/appState';

export function exportScreenshot(canvasOrDataURL: HTMLCanvasElement | string) {
  const dataURL = typeof canvasOrDataURL === 'string'
    ? canvasOrDataURL
    : canvasOrDataURL.toDataURL('image/png');

  const a = document.createElement('a');
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  a.href = dataURL;
  a.download = `lossscape_${state.surface}_${state.viewMode}_${ts}.png`;
  a.click();
}
