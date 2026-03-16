// 1D Loss Slice canvas renderer

export class SlicePlotRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  render(
    fn: (x: number, y: number) => number,
    p0: [number, number],
    p1: [number, number],
    samples: number = 200,
  ) {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#161b22';
    ctx.fillRect(0, 0, W, H);

    // Compute Euclidean distances and values
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const totalDist = Math.sqrt(dx * dx + dy * dy);
    const dists: number[] = [];
    const vals: number[] = [];
    let vmin = Infinity, vmax = -Infinity;

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const x = p0[0] + t * dx;
      const y = p0[1] + t * dy;
      const d = t * totalDist;
      const v = fn(x, y);
      dists.push(d);
      vals.push(v);
      if (isFinite(v)) {
        vmin = Math.min(vmin, v);
        vmax = Math.max(vmax, v);
      }
    }

    const pad = 30;
    const plotW = W - pad * 2;
    const plotH = H - pad * 2;
    const range = vmax - vmin || 1;

    // Axes
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad, H - pad);
    ctx.lineTo(W - pad, H - pad);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#8b949e';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Euclidean dist', W / 2, H - 4);
    ctx.save();
    ctx.translate(10, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('f', 0, 0);
    ctx.restore();

    // Tick labels
    ctx.fillStyle = '#6e7681';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(vmax.toFixed(2), pad - 4, pad + 6);
    ctx.fillText(vmin.toFixed(2), pad - 4, H - pad + 4);
    ctx.textAlign = 'center';
    ctx.fillText('0', pad, H - pad + 12);
    ctx.fillText(totalDist.toFixed(2), W - pad, H - pad + 12);

    // Plot curve
    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const px = pad + (dists[i] / totalDist) * plotW;
      const py = (H - pad) - ((vals[i] - vmin) / range) * plotH;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Mark local minima/maxima
    for (let i = 1; i < vals.length - 1; i++) {
      const isMin = vals[i] < vals[i - 1] && vals[i] < vals[i + 1];
      const isMax = vals[i] > vals[i - 1] && vals[i] > vals[i + 1];
      if (isMin || isMax) {
        const px = pad + (dists[i] / totalDist) * plotW;
        const py = (H - pad) - ((vals[i] - vmin) / range) * plotH;
        ctx.fillStyle = isMin ? '#1D9E75' : '#E85D24';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
