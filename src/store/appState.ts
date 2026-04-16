// Reactive application state

import type { OptimizerState } from '../optimizers/types';
import { bus, Events } from './events';

export type ViewMode = '3d' | 'contour' | 'gradient';
export type GradientMode = 'analytical' | 'finite_diff';

export interface Overlays {
  hessian: boolean;
  paths: boolean;
  fdError: boolean;
}

export type HessianQuality = 'fast' | 'full';

export class AppState {
  surface: string = 'bowl';
  viewMode: ViewMode = '3d';
  overlays: Overlays = { hessian: false, paths: true, fdError: false };
  hessianQuality: HessianQuality = 'fast';
  gradientMode: GradientMode = 'analytical';
  startPoint: [number, number] | null = null;
  slicePoints: [[number, number], [number, number]] | null = null;
  paths: Map<string, OptimizerState> = new Map();
  isRacing: boolean = false;
  animStep: number = 0;
  maxSteps: number = 100;
  animSpeed: number = 5;
  meshDensity: number = 80;
  perturbEps: number = 0.1;
  perturbPaths: Array<Array<[number, number]>> = [];

  hyperparams: Record<string, Record<string, number>> = {
    sgd: { lr: 0.01, momentum: 0.0 },
    adam: { lr: 0.01, beta1: 0.9, beta2: 0.999, eps: 1e-8 },
    rmsprop: { lr: 0.01, rho: 0.9, eps: 1e-8 },
    adagrad: { lr: 0.01, eps: 1e-8 },
  };

  activeOptimizers: Set<string> = new Set(['sgd', 'adam', 'rmsprop', 'adagrad']);

  setSurface(id: string) {
    this.surface = id;
    this.reset();
    bus.emit(Events.SURFACE_CHANGE, id);
  }

  setViewMode(mode: ViewMode) {
    this.viewMode = mode;
    bus.emit(Events.VIEW_CHANGE, mode);
  }

  toggleOverlay(key: keyof Overlays) {
    this.overlays[key] = !this.overlays[key];
    bus.emit(Events.OVERLAY_CHANGE, this.overlays);
  }

  setHessianQuality(quality: HessianQuality) {
    this.hessianQuality = quality;
  }

  setGradientMode(mode: GradientMode) {
    this.gradientMode = mode;
    bus.emit(Events.GRADIENT_MODE_CHANGE, mode);
  }

  setStartPoint(x: number, y: number) {
    this.startPoint = [x, y];
    this.clearPaths();
    bus.emit(Events.START_POINT_SET, this.startPoint);
  }

  setSliceEnd(x: number, y: number) {
    if (!this.startPoint) return;
    this.slicePoints = [this.startPoint, [x, y]];
    bus.emit(Events.SLICE_POINT_SET, this.slicePoints);
  }

  clearPaths() {
    this.paths.clear();
    this.perturbPaths = [];
    this.isRacing = false;
    this.animStep = 0;
  }

  reset() {
    this.startPoint = null;
    this.slicePoints = null;
    this.clearPaths();
    bus.emit(Events.RESET);
  }
}

export const state = new AppState();
