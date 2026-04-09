// LossScape — Main Entry Point
// Wires all modules: renderers, simulation, UI controls, and state management

import './style.css';
import { state } from './store/appState';
import { bus, Events } from './store/events';
import { SurfaceRegistry, getSurface } from './surfaces/index';
import { getDefaultCustomSurfaceConfig, updateCustomSurface } from './surfaces/custom';
import { OptimizerRegistry } from './optimizers/index';
import { Surface3DRenderer } from './renderers/surface3d';
import { Contour2DRenderer } from './renderers/contour2d';
import { GradientFieldRenderer } from './renderers/gradientField';
import { SlicePlotRenderer } from './renderers/slicePlot';
import { computeRace, type RaceSummary } from './simulation/race';
import { computePerturbation } from './simulation/perturbation';
import { numericalHessian } from './math/hessian';
import { getGrad } from './math/gradient';
import { norm2 } from './math/linalg';
import { exportPathsJSON } from './export/json';
import { exportScreenshot } from './export/screenshot';

// ─── DOM REFS ───
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas2d = $<HTMLCanvasElement>('canvas-2d');
const container3d = $<HTMLDivElement>('canvas-3d-container');
const surfaceSelect = $<HTMLSelectElement>('surface-select');
const toastEl = $<HTMLDivElement>('toast');
const statusText = $<HTMLSpanElement>('status-text');
const sliceCanvas = $<HTMLCanvasElement>('slice-canvas');
const customGroup = $<HTMLDivElement>('group-custom');
const customEqInput = $<HTMLInputElement>('custom-eq');
const customXMinInput = $<HTMLInputElement>('custom-x-min');
const customXMaxInput = $<HTMLInputElement>('custom-x-max');
const customYMinInput = $<HTMLInputElement>('custom-y-min');
const customYMaxInput = $<HTMLInputElement>('custom-y-max');
const hessianQualityGroup = $<HTMLDivElement>('group-hessian-quality');

// ─── RENDERERS ───
const renderer3d = new Surface3DRenderer(container3d);
const contourRenderer = new Contour2DRenderer(canvas2d);
const gradFieldRenderer = new GradientFieldRenderer(canvas2d);
const slicePlotRenderer = new SlicePlotRenderer(sliceCanvas);

// ─── POPULATE SURFACE SELECT ───
SurfaceRegistry.forEach((s) => {
  const opt = document.createElement('option');
  opt.value = s.id;
  opt.textContent = s.name;
  surfaceSelect.appendChild(opt);
});

// ─── POPULATE OPTIMIZER TOGGLES ───
const optTogglesContainer = $<HTMLDivElement>('optimizer-toggles');
OptimizerRegistry.forEach((opt) => {
  const div = document.createElement('div');
  div.className = 'opt-toggle';
  div.innerHTML = `
    <input type="checkbox" id="opt-${opt.id}" checked />
    <span class="opt-swatch" style="background:${opt.color}"></span>
    <label for="opt-${opt.id}">${opt.name}</label>
  `;
  optTogglesContainer.appendChild(div);
  div.querySelector('input')!.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    if (checked) state.activeOptimizers.add(opt.id);
    else state.activeOptimizers.delete(opt.id);
    renderAll();
  });
});

// ─── TOAST ───
let toastTimeout: number;
function showToast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toastEl.classList.add('hidden'), 2000);
}

// ─── VIEW SWITCHING ───
function updateViewVisibility() {
  const is3d = state.viewMode === '3d';
  container3d.style.display = is3d ? 'block' : 'none';
  canvas2d.style.display = is3d ? 'none' : 'block';
  const meshSlider = $('slider-mesh');
  if (meshSlider) meshSlider.style.display = is3d ? 'flex' : 'none';
}

// ─── RENDER ───
let animId = 0;

function renderAll() {
  const surface = getSurface(state.surface);

  if (state.viewMode === '3d') {
    renderer3d.updatePaths(state.paths, surface, state.isRacing ? state.animStep : 99999);
    renderer3d.render();
  } else if (state.viewMode === 'contour') {
    contourRenderer.render(
      surface, state.paths, state.startPoint,
      state.overlays.hessian, state.hessianQuality, state.overlays.paths,
      state.activeOptimizers,
      state.isRacing ? state.animStep : 99999,
      state.perturbPaths,
    );
  } else {
    gradFieldRenderer.render(surface, state.gradientMode, state.startPoint);
  }
}

function startAnimLoop() {
  function loop() {
    animId = requestAnimationFrame(loop);
    if (state.viewMode === '3d') {
      renderer3d.render();
    }
  }
  loop();
}

// ─── RACE ANIMATION ───
let raceAnimTimer: number = 0;

function startRaceAnimation(summaries: RaceSummary[]) {
  state.isRacing = true;
  state.animStep = 0;
  statusText.textContent = 'Racing…';
  statusText.style.color = '#f0c040';

  const maxPathLen = Math.max(...Array.from(state.paths.values()).map(p => p.path.length));
  const msPerStep = 110 - state.animSpeed * 10; // speed 1=100ms, speed 10=10ms

  clearInterval(raceAnimTimer);
  raceAnimTimer = window.setInterval(() => {
    state.animStep++;
    renderAll();

    if (state.animStep >= maxPathLen) {
      clearInterval(raceAnimTimer);
      state.isRacing = false;
      statusText.textContent = 'Race Complete';
      statusText.style.color = '#1D9E75';
      showRaceSummary(summaries);
    }
  }, msPerStep);
}

function showRaceSummary(summaries: RaceSummary[]) {
  const section = $('section-race-summary');
  section.classList.remove('hidden');
  const tbody = document.querySelector('#race-table tbody')!;
  tbody.innerHTML = '';
  for (const s of summaries) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="color:${getOptColor(s.optimizer)}">${s.optimizer}</td>
      <td>${s.steps}</td>
      <td>${s.final_f.toFixed(4)}</td>
      <td>${s.converged ? '✓' : '✗'}</td>
    `;
    tbody.appendChild(tr);
  }
}

function getOptColor(name: string): string {
  const map: Record<string, string> = { SGD: '#E85D24', Adam: '#1D9E75', RMSprop: '#378ADD', Adagrad: '#D4537E' };
  return map[name] || '#fff';
}

function toggleCustomControlsVisibility() {
  customGroup.style.display = state.surface === 'custom_equation' ? 'flex' : 'none';
}

function updateHessianQualityVisibility() {
  hessianQualityGroup.style.display = state.overlays.hessian ? 'flex' : 'none';
}

function setGradientModeUI(mode: 'analytical' | 'finite_diff') {
  document.querySelectorAll('.btn-grad').forEach((b) => {
    const isActive = (b as HTMLElement).dataset.grad === mode;
    b.classList.toggle('active', isActive);
  });
}

function applyCustomEquation() {
  const equation = customEqInput.value.trim();
  const xMin = Number(customXMinInput.value);
  const xMax = Number(customXMaxInput.value);
  const yMin = Number(customYMinInput.value);
  const yMax = Number(customYMaxInput.value);

  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || !Number.isFinite(yMin) || !Number.isFinite(yMax)) {
    showToast('Custom range values must be valid numbers');
    return;
  }
  if (xMin >= xMax || yMin >= yMax) {
    showToast('Use min < max for x and y ranges');
    return;
  }
  if (xMax - xMin < 0.05 || yMax - yMin < 0.05) {
    showToast('Custom range is too small');
    return;
  }

  try {
    updateCustomSurface({
      equation,
      rangeX: [xMin, xMax],
      rangeY: [yMin, yMax],
    });
    contourRenderer.invalidateCache();
    if (state.surface === 'custom_equation') {
      rebuildSurface();
      renderAll();
    }
    showToast('Custom equation applied');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid custom equation';
    showToast(msg);
  }
}

// ─── EVENT HANDLERS ───

// Surface select
surfaceSelect.addEventListener('change', () => {
  state.setSurface(surfaceSelect.value);
  toggleCustomControlsVisibility();

  if (state.surface === 'custom_equation') {
    state.setGradientMode('finite_diff');
    setGradientModeUI('finite_diff');
  }

  rebuildSurface();
  renderAll();
});

// View buttons
document.querySelectorAll('.btn-view').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-view').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.setViewMode((btn as HTMLElement).dataset.view as any);
    updateViewVisibility();
    resizeRenderers();
    renderAll();
  });
});

// Overlay toggles
$('btn-hessian').addEventListener('click', () => {
  state.toggleOverlay('hessian');
  $('btn-hessian').classList.toggle('active', state.overlays.hessian);
  $('section-hessian-legend').classList.toggle('hidden', !state.overlays.hessian);
  updateHessianQualityVisibility();
  renderAll();
});

$('btn-paths').addEventListener('click', () => {
  state.toggleOverlay('paths');
  $('btn-paths').classList.toggle('active', state.overlays.paths);
  renderAll();
});

// Gradient mode
document.querySelectorAll('.btn-grad').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-grad').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.setGradientMode((btn as HTMLElement).dataset.grad as any);
    renderAll();
  });
});

document.querySelectorAll('.btn-hessq').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.btn-hessq').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.setHessianQuality((btn as HTMLElement).dataset.hq as 'fast' | 'full');
    contourRenderer.invalidateCache();
    renderAll();
  });
});

$('btn-apply-custom').addEventListener('click', applyCustomEquation);
customEqInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') applyCustomEquation();
});

// Race button
$('btn-race').addEventListener('click', () => {
  if (!state.startPoint) {
    showToast('Set a start point first');
    return;
  }
  const surface = getSurface(state.surface);
  const { paths, summaries } = computeRace(
    surface, state.startPoint, state.activeOptimizers, state.hyperparams,
    state.maxSteps, state.gradientMode,
  );
  state.paths = paths;
  startRaceAnimation(summaries);
});

// Perturb button
$('btn-perturb').addEventListener('click', () => {
  if (!state.startPoint) {
    showToast('Set a start point first');
    return;
  }
  const surface = getSurface(state.surface);
  state.perturbPaths = computePerturbation(
    surface, state.startPoint, state.perturbEps, state.maxSteps,
    state.hyperparams.sgd, state.gradientMode,
  );
  $('slider-perturb-eps').style.display = 'flex';
  statusText.textContent = 'Perturbation complete';
  renderAll();
});

// Slice button
$('btn-slice').addEventListener('click', () => {
  showToast('Shift-click a second point on contour view for loss slice');
  if (state.viewMode !== 'contour') {
    // Switch to contour view
    document.querySelectorAll('.btn-view').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-view="contour"]')?.classList.add('active');
    state.setViewMode('contour');
    updateViewVisibility();
    resizeRenderers();
    renderAll();
  }
});

// Reset button
$('btn-reset').addEventListener('click', () => {
  state.reset();
  clearInterval(raceAnimTimer);
  $('section-race-summary').classList.add('hidden');
  $('section-hessian-detail').classList.add('hidden');
  $('section-slice').classList.add('hidden');
  $('slider-perturb-eps').style.display = 'none';
  statusText.textContent = 'Ready';
  statusText.style.color = '#1D9E75';
  contourRenderer.invalidateCache();
  renderAll();
});

// Export
$('btn-export-json').addEventListener('click', () => {
  if (state.paths.size === 0) {
    showToast('Run a race first to export paths');
    return;
  }
  exportPathsJSON(state.paths);
  showToast('JSON exported!');
});

$('btn-screenshot').addEventListener('click', () => {
  if (state.viewMode === '3d') {
    exportScreenshot(renderer3d.getScreenshot());
  } else {
    exportScreenshot(canvas2d);
  }
  showToast('Screenshot saved!');
});

// ─── SLIDERS ───
const rangeLR = $<HTMLInputElement>('range-lr');
const valLR = $('val-lr');
rangeLR.addEventListener('input', () => {
  const lr = Math.pow(10, parseFloat(rangeLR.value));
  valLR.textContent = lr.toFixed(4);
  state.hyperparams.sgd.lr = lr;
  state.hyperparams.adam.lr = lr;
  state.hyperparams.rmsprop.lr = lr;
  state.hyperparams.adagrad.lr = lr;
});

const rangeMomentum = $<HTMLInputElement>('range-momentum');
const valMomentum = $('val-momentum');
rangeMomentum.addEventListener('input', () => {
  const m = parseFloat(rangeMomentum.value);
  valMomentum.textContent = m.toFixed(2);
  state.hyperparams.sgd.momentum = m;
});

const rangeSteps = $<HTMLInputElement>('range-steps');
const valSteps = $('val-steps');
rangeSteps.addEventListener('input', () => {
  state.maxSteps = parseInt(rangeSteps.value);
  valSteps.textContent = rangeSteps.value;
});

const rangeSpeed = $<HTMLInputElement>('range-speed');
const valSpeed = $('val-speed');
rangeSpeed.addEventListener('input', () => {
  state.animSpeed = parseInt(rangeSpeed.value);
  valSpeed.textContent = rangeSpeed.value;
});

const rangeMesh = $<HTMLInputElement>('range-mesh');
const valMesh = $('val-mesh');
rangeMesh.addEventListener('input', () => {
  state.meshDensity = parseInt(rangeMesh.value);
  valMesh.textContent = rangeMesh.value;
  rebuildSurface();
  renderAll();
});

const rangePerturbEps = $<HTMLInputElement>('range-perturb-eps');
const valPerturbEps = $('val-perturb-eps');
rangePerturbEps.addEventListener('input', () => {
  state.perturbEps = parseFloat(rangePerturbEps.value);
  valPerturbEps.textContent = state.perturbEps.toFixed(2);
});

// ─── CANVAS INTERACTION ───
canvas2d.addEventListener('click', (e) => {
  const surface = getSurface(state.surface);
  const rect = canvas2d.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const [x, y] = contourRenderer.fromScreen(sx, sy, surface, canvas2d.width, canvas2d.height);

  if (e.shiftKey && state.startPoint) {
    // Slice end point
    state.setSliceEnd(x, y);
    const sSection = $('section-slice');
    sSection.classList.remove('hidden');
    slicePlotRenderer.render(surface.fn, state.slicePoints![0], state.slicePoints![1]);
    showToast(`Slice: (${state.slicePoints![0][0].toFixed(2)}, ${state.slicePoints![0][1].toFixed(2)}) → (${x.toFixed(2)}, ${y.toFixed(2)})`);
  } else {
    // Set start point
    state.setStartPoint(x, y);
    statusText.textContent = `Start: (${x.toFixed(2)}, ${y.toFixed(2)})`;

    // Hessian detail if overlay active
    if (state.overlays.hessian) {
      showHessianDetail(surface.fn, x, y);
    }
  }
  renderAll();
});

canvas2d.addEventListener('mousemove', (e) => {
  if (state.viewMode === '3d') return;
  const surface = getSurface(state.surface);
  const rect = canvas2d.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const [x, y] = contourRenderer.fromScreen(sx, sy, surface, canvas2d.width, canvas2d.height);

  const f = surface.fn(x, y);
  const [gx, gy] = getGrad(surface, x, y, state.gradientMode);
  const gradMag = norm2(gx, gy);
  const h = numericalHessian(surface.fn, x, y);

  $('ro-x').textContent = x.toFixed(3);
  $('ro-y').textContent = y.toFixed(3);
  $('ro-f').textContent = f.toFixed(4);
  $('ro-grad').textContent = gradMag.toFixed(4);
  $('ro-hessian').textContent = h.classification;
});

function showHessianDetail(fn: (x: number, y: number) => number, x: number, y: number) {
  const h = numericalHessian(fn, x, y);
  const section = $('section-hessian-detail');
  section.classList.remove('hidden');
  $('hessian-matrix').textContent = `H = [${h.fxx.toFixed(3)}, ${h.fxy.toFixed(3)}]\n    [${h.fxy.toFixed(3)}, ${h.fyy.toFixed(3)}]`;
  $('hessian-eigen').textContent = `λ₁=${h.eigenvalues[0].toFixed(4)}\nλ₂=${h.eigenvalues[1].toFixed(4)}\ndet=${h.det.toFixed(4)} tr=${h.trace.toFixed(4)}\nType: ${h.classification}`;
}

// ─── RESIZE HANDLING ───
function resizeRenderers() {
  if (state.viewMode === '3d') {
    renderer3d.resize();
  } else {
    contourRenderer.resize();
    gradFieldRenderer.resize();
  }
}

function rebuildSurface() {
  const surface = getSurface(state.surface);
  renderer3d.buildSurface(surface, state.meshDensity);
  contourRenderer.invalidateCache();
}

window.addEventListener('resize', () => {
  resizeRenderers();
  renderAll();
});

// ─── INIT ───
function init() {
  const customDefaults = getDefaultCustomSurfaceConfig();
  customEqInput.value = customDefaults.equation;
  customXMinInput.value = String(customDefaults.rangeX[0]);
  customXMaxInput.value = String(customDefaults.rangeX[1]);
  customYMinInput.value = String(customDefaults.rangeY[0]);
  customYMaxInput.value = String(customDefaults.rangeY[1]);

  updateViewVisibility();
  toggleCustomControlsVisibility();
  updateHessianQualityVisibility();
  resizeRenderers();
  rebuildSurface();
  startAnimLoop();
  renderAll();
  statusText.textContent = 'Ready';
}

init();
