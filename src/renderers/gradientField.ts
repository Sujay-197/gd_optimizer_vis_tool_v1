// 2D Gradient vector field renderer

import type { SurfaceDef } from '../surfaces/types';
import { getGrad } from '../math/gradient';
import type { GradientMode } from '../store/appState';

export class GradientFieldRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  resize() {
    const w = this.canvas.parentElement!.clientWidth;
    const h = this.canvas.parentElement!.clientHeight;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  render(surface: SurfaceDef, gradientMode: GradientMode, startPoint: [number, number] | null) {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    if (W === 0 || H === 0) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, W, H);

    const COLS = 22;
    const ROWS = 14;
    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;

    const MAX_ARROW = 20;
    const THRESHOLD = 0.01;

    // Collect gradients and find max magnitude
    const data: { sx: number; sy: number; gx: number; gy: number; mag: number }[] = [];
    let maxMag = 0;

    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const x = xMin + (xMax - xMin) * (i + 0.5) / COLS;
        const y = yMin + (yMax - yMin) * (j + 0.5) / ROWS;
        const [gx, gy] = getGrad(surface, x, y, gradientMode);
        const mag = Math.sqrt(gx * gx + gy * gy);
        const sx = ((x - xMin) / (xMax - xMin)) * W;
        const sy = ((y - yMin) / (yMax - yMin)) * H;
        data.push({ sx, sy, gx, gy, mag });
        maxMag = Math.max(maxMag, mag);
      }
    }

    maxMag = maxMag || 1;

    for (const { sx, sy, gx, gy, mag } of data) {
      if (mag < THRESHOLD) {
        // Zero-gradient marker
        ctx.fillStyle = '#888780';
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      // Arrow in descent direction (negative gradient)
      const len = Math.min(MAX_ARROW, (mag / maxMag) * MAX_ARROW);
      const dx = (-gx / mag) * len;
      const dy = (-gy / mag) * len;

      // Color by magnitude
      const t = Math.min(1, mag / maxMag);
      const r = Math.round(68 + t * 185);
      const g = Math.round(1 + t * 230);
      const b = Math.round(84 + t * (-47));
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;

      // Draw arrow
      const ax = sx - dx / 2;
      const ay = sy - dy / 2;
      const bx = sx + dx / 2;
      const by = sy + dy / 2;

      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Arrowhead
      const headLen = 4;
      const angle = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - headLen * Math.cos(angle - 0.4), by - headLen * Math.sin(angle - 0.4));
      ctx.lineTo(bx - headLen * Math.cos(angle + 0.4), by - headLen * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
    }

    // Start marker
    if (startPoint) {
      const sx = ((startPoint[0] - xMin) / (xMax - xMin)) * W;
      const sy = ((startPoint[1] - yMin) / (yMax - yMin)) * H;
      ctx.fillStyle = '#f0c040';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
