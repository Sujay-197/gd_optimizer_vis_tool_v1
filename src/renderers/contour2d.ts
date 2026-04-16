// 2D contour & heatmap renderer using Canvas 2D API

import type { SurfaceDef } from '../surfaces/types';
import type { OptimizerState } from '../optimizers/types';
import { numericalHessian, hessianColor } from '../math/hessian';
import { analyticalGrad, finiteDiffGrad } from '../math/gradient';

// Viridis-inspired ramp (same as 3D)
const VIRIDIS_RGB: [number, number, number][] = [
  [68, 1, 84], [72, 36, 117], [65, 68, 135], [53, 95, 141],
  [42, 120, 142], [33, 145, 140], [34, 168, 132], [68, 191, 112],
  [122, 209, 81], [189, 223, 38], [253, 231, 37],
];

function viridisRGB(t: number): [number, number, number] {
  t = Math.max(0, Math.min(1, t));
  const idx = t * (VIRIDIS_RGB.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(lo + 1, VIRIDIS_RGB.length - 1);
  const f = idx - lo;
  return [
    Math.round(VIRIDIS_RGB[lo][0] + f * (VIRIDIS_RGB[hi][0] - VIRIDIS_RGB[lo][0])),
    Math.round(VIRIDIS_RGB[lo][1] + f * (VIRIDIS_RGB[hi][1] - VIRIDIS_RGB[lo][1])),
    Math.round(VIRIDIS_RGB[lo][2] + f * (VIRIDIS_RGB[hi][2] - VIRIDIS_RGB[lo][2])),
  ];
}

export class Contour2DRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private heatmapCache: ImageData | null = null;
  private hessianCache: ImageData | null = null;
  private cachedSurfaceId: string = '';
  private cachedW: number = 0;
  private cachedH: number = 0;
  private fdErrorCache: ImageData | null = null;
  private fdErrorGrid: number[][] = [];
  private fdErrorRes: number = 0;
  private valuesGrid: number[][] = [];
  private vmin = 0;
  private vmax = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  resize() {
    const w = this.canvas.parentElement!.clientWidth;
    const h = this.canvas.parentElement!.clientHeight;
    this.canvas.width = w;
    this.canvas.height = h;
    this.heatmapCache = null;
    this.hessianCache = null;
    this.fdErrorCache = null;
  }

  render(
    surface: SurfaceDef,
    paths: Map<string, OptimizerState>,
    startPoint: [number, number] | null,
    showHessian: boolean,
    hessianQuality: 'fast' | 'full',
    showPaths: boolean,
    showFdError: boolean,
    activeOptimizers: Set<string>,
    stepLimit: number,
    perturbPaths: Array<Array<[number, number]>>,
  ) {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    if (W === 0 || H === 0) return;

    // Build heatmap cache if needed
    if (!this.heatmapCache || this.cachedSurfaceId !== surface.id || this.cachedW !== W || this.cachedH !== H) {
      this.buildHeatmapCache(surface, W, H);
      this.hessianCache = null;
    }

    // Draw heatmap
    ctx.putImageData(this.heatmapCache!, 0, 0);

    // Draw contour lines
    this.drawContourLines(ctx, surface, W, H);

    // Hessian overlay
    if (showHessian) {
      if (!this.hessianCache) {
        this.buildHessianCache(surface, W, H, hessianQuality);
      }
      ctx.globalAlpha = 0.45;
      ctx.putImageData(this.hessianCache!, 0, 0);
      ctx.globalAlpha = 1.0;
    }

    // FD error overlay: |grad_analytical - grad_fd| / (|grad_analytical| + 1e-8)
    if (showFdError) {
      if (!this.fdErrorCache) {
        this.buildFDErrorCache(surface, W, H);
      }
      ctx.globalAlpha = 0.55;
      ctx.putImageData(this.fdErrorCache!, 0, 0);
      ctx.globalAlpha = 1.0;
      this.drawFDErrorThreshold(ctx, surface, W, H, 0.01);
    }

    // Perturbation paths
    if (perturbPaths.length > 0) {
      for (const pp of perturbPaths) {
        ctx.strokeStyle = 'rgba(180,180,180,0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < pp.length; i++) {
          const [sx, sy] = this.toScreen(pp[i][0], pp[i][1], surface, W, H);
          i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
    }

    // Optimizer paths
    if (showPaths) {
      const colorMap: Record<string, string> = { sgd: '#E85D24', adam: '#1D9E75', rmsprop: '#378ADD', adagrad: '#D4537E' };
      paths.forEach((os, id) => {
        if (!activeOptimizers.has(id)) return;
        const len = Math.min(os.path.length, stepLimit);
        if (len < 2) return;
        ctx.strokeStyle = colorMap[id] || '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < len; i++) {
          const [sx, sy] = this.toScreen(os.path[i][0], os.path[i][1], surface, W, H);
          i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // End dot
        if (len > 0) {
          const last = os.path[len - 1];
          const [ex, ey] = this.toScreen(last[0], last[1], surface, W, H);
          ctx.fillStyle = colorMap[id] || '#fff';
          ctx.beginPath();
          ctx.arc(ex, ey, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Start marker
    if (startPoint) {
      const [sx, sy] = this.toScreen(startPoint[0], startPoint[1], surface, W, H);
      ctx.fillStyle = '#f0c040';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private buildHeatmapCache(surface: SurfaceDef, W: number, H: number) {
    const RES = 300;
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;

    // Evaluate grid
    this.valuesGrid = [];
    let vmin = Infinity, vmax = -Infinity;
    for (let j = 0; j < RES; j++) {
      this.valuesGrid[j] = [];
      for (let i = 0; i < RES; i++) {
        const x = xMin + (xMax - xMin) * i / (RES - 1);
        const y = yMin + (yMax - yMin) * j / (RES - 1);
        const v = surface.fn(x, y);
        const val = isFinite(v) ? v : 0;
        this.valuesGrid[j][i] = val;
        if (isFinite(v)) {
          vmin = Math.min(vmin, val);
          vmax = Math.max(vmax, val);
        }
      }
    }
    this.vmin = vmin;
    this.vmax = vmax;

    // Render to ImageData at canvas size
    const img = this.ctx.createImageData(W, H);
    const range = vmax - vmin || 1;
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const gi = Math.floor((px / W) * (RES - 1));
        const gj = Math.floor((py / H) * (RES - 1));
        const t = (this.valuesGrid[gj][gi] - vmin) / range;
        const [r, g, b] = viridisRGB(t);
        const idx = (py * W + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
      }
    }
    this.heatmapCache = img;
    this.cachedSurfaceId = surface.id;
    this.cachedW = W;
    this.cachedH = H;
  }

  private buildHessianCache(surface: SurfaceDef, W: number, H: number, quality: 'fast' | 'full') {
    const RES = quality === 'full' ? 300 : 150;
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;
    const img = this.ctx.createImageData(W, H);

    // Compute at lower resolution, then upscale
    const classes: string[][] = [];
    for (let j = 0; j < RES; j++) {
      classes[j] = [];
      for (let i = 0; i < RES; i++) {
        const x = xMin + (xMax - xMin) * i / (RES - 1);
        const y = yMin + (yMax - yMin) * j / (RES - 1);
        const h = numericalHessian(surface.fn, x, y);
        classes[j][i] = h.classification;
      }
    }

    // Map to canvas pixels
    const colorLookup: Record<string, [number, number, number]> = {
      local_min: [29, 158, 117],
      local_max: [232, 93, 36],
      saddle: [212, 83, 126],
      flat: [136, 135, 128],
    };

    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const gi = Math.floor((px / W) * (RES - 1));
        const gj = Math.floor((py / H) * (RES - 1));
        const cls = classes[gj]?.[gi] || 'flat';
        const [r, g, b] = colorLookup[cls] || [136, 135, 128];
        const idx = (py * W + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 115; // ~0.45 opacity
      }
    }
    this.hessianCache = img;
  }

  private buildFDErrorCache(surface: SurfaceDef, W: number, H: number) {
    const RES = 180;
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;
    const img = this.ctx.createImageData(W, H);

    this.fdErrorGrid = [];
    this.fdErrorRes = RES;

    for (let j = 0; j < RES; j++) {
      this.fdErrorGrid[j] = [];
      for (let i = 0; i < RES; i++) {
        const x = xMin + (xMax - xMin) * i / (RES - 1);
        const y = yMin + (yMax - yMin) * j / (RES - 1);
        const [gax, gay] = analyticalGrad(surface, x, y);
        const [gfx, gfy] = finiteDiffGrad(surface.fn, x, y);

        const absErr = Math.hypot(gax - gfx, gay - gfy);
        const denom = Math.hypot(gax, gay) + 1e-8;
        const relErr = absErr / denom;
        this.fdErrorGrid[j][i] = relErr;
      }
    }

    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const gi = Math.floor((px / W) * (RES - 1));
        const gj = Math.floor((py / H) * (RES - 1));
        const e = this.fdErrorGrid[gj]?.[gi] ?? 0;
        const t = Math.max(0, Math.min(1, e / 0.05));

        // Gray -> Red ramp
        const r = Math.round(110 + 140 * t);
        const g = Math.round(110 - 85 * t);
        const b = Math.round(110 - 85 * t);
        const idx = (py * W + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
      }
    }

    this.fdErrorCache = img;
  }

  private drawFDErrorThreshold(ctx: CanvasRenderingContext2D, surface: SurfaceDef, W: number, H: number, threshold: number) {
    if (this.fdErrorGrid.length === 0 || this.fdErrorRes < 2) return;

    const RES = this.fdErrorRes;
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.2;

    for (let j = 0; j < RES - 1; j++) {
      for (let i = 0; i < RES - 1; i++) {
        const x0 = xMin + (xMax - xMin) * i / (RES - 1);
        const x1 = xMin + (xMax - xMin) * (i + 1) / (RES - 1);
        const y0 = yMin + (yMax - yMin) * j / (RES - 1);
        const y1 = yMin + (yMax - yMin) * (j + 1) / (RES - 1);

        const v00 = this.fdErrorGrid[j][i];
        const v10 = this.fdErrorGrid[j][i + 1];
        const v01 = this.fdErrorGrid[j + 1][i];
        const v11 = this.fdErrorGrid[j + 1][i + 1];

        const segments = marchingSquareCell(v00, v10, v01, v11, threshold, x0, x1, y0, y1);
        for (const seg of segments) {
          const [sx1, sy1] = this.toScreen(seg[0], seg[1], surface, W, H);
          const [sx2, sy2] = this.toScreen(seg[2], seg[3], surface, W, H);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
        }
      }
    }
  }

  private drawContourLines(ctx: CanvasRenderingContext2D, surface: SurfaceDef, W: number, H: number) {
    const levels = 15;
    const range = this.vmax - this.vmin || 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 0.8;

    // Marching squares simplified: for each level, trace iso-line
    const RES = 100;
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;

    for (let l = 1; l < levels; l++) {
      const threshold = this.vmin + (range * l) / levels;

      for (let j = 0; j < RES - 1; j++) {
        for (let i = 0; i < RES - 1; i++) {
          const x0 = xMin + (xMax - xMin) * i / (RES - 1);
          const x1 = xMin + (xMax - xMin) * (i + 1) / (RES - 1);
          const y0 = yMin + (yMax - yMin) * j / (RES - 1);
          const y1 = yMin + (yMax - yMin) * (j + 1) / (RES - 1);

          const v00 = surface.fn(x0, y0);
          const v10 = surface.fn(x1, y0);
          const v01 = surface.fn(x0, y1);
          const v11 = surface.fn(x1, y1);

          const segments = marchingSquareCell(v00, v10, v01, v11, threshold, x0, x1, y0, y1);
          for (const seg of segments) {
            const [sx1, sy1] = this.toScreen(seg[0], seg[1], surface, W, H);
            const [sx2, sy2] = this.toScreen(seg[2], seg[3], surface, W, H);
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.lineTo(sx2, sy2);
            ctx.stroke();
          }
        }
      }
    }
  }

  toScreen(x: number, y: number, surface: SurfaceDef, W: number, H: number): [number, number] {
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;
    return [
      ((x - xMin) / (xMax - xMin)) * W,
      ((y - yMin) / (yMax - yMin)) * H,
    ];
  }

  fromScreen(sx: number, sy: number, surface: SurfaceDef, W: number, H: number): [number, number] {
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;
    return [
      xMin + (sx / W) * (xMax - xMin),
      yMin + (sy / H) * (yMax - yMin),
    ];
  }

  invalidateCache() {
    this.heatmapCache = null;
    this.hessianCache = null;
    this.fdErrorCache = null;
    this.fdErrorGrid = [];
    this.fdErrorRes = 0;
  }
}

// Simple marching squares for one cell
function marchingSquareCell(
  v00: number, v10: number, v01: number, v11: number,
  threshold: number,
  x0: number, x1: number, y0: number, y1: number,
): [number, number, number, number][] {
  const b00 = v00 >= threshold ? 1 : 0;
  const b10 = v10 >= threshold ? 1 : 0;
  const b01 = v01 >= threshold ? 1 : 0;
  const b11 = v11 >= threshold ? 1 : 0;
  const idx = b00 | (b10 << 1) | (b01 << 2) | (b11 << 3);
  if (idx === 0 || idx === 15) return [];

  const lerp = (a: number, b: number, va: number, vb: number) => a + (threshold - va) / (vb - va + 1e-12) * (b - a);

  // Edge midpoints
  const top = (): [number, number] => [lerp(x0, x1, v00, v10), y0];
  const bottom = (): [number, number] => [lerp(x0, x1, v01, v11), y1];
  const left = (): [number, number] => [x0, lerp(y0, y1, v00, v01)];
  const right = (): [number, number] => [x1, lerp(y0, y1, v10, v11)];

  const seg = (a: () => [number, number], b: () => [number, number]): [number, number, number, number] => {
    const [ax, ay] = a();
    const [bx, by] = b();
    return [ax, ay, bx, by];
  };

  // Classic marching square cases
  switch (idx) {
    case 1: case 14: return [seg(top, left)];
    case 2: case 13: return [seg(top, right)];
    case 3: case 12: return [seg(left, right)];
    case 4: case 11: return [seg(left, bottom)];
    case 5: return [seg(top, right), seg(left, bottom)]; // ambiguous
    case 6: case 9: return [seg(top, bottom)];
    case 7: case 8: return [seg(right, bottom)];
    case 10: return [seg(top, left), seg(right, bottom)]; // ambiguous
    default: return [];
  }
}
