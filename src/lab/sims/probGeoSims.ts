import { LabReadout, SimContext } from '../types';
import {
  boolParam,
  clamp,
  drawArrow,
  drawGlowDot,
  drawGridAxes,
  drawPlotCurve,
  drawTag,
  numParam,
  strParam,
} from './drawUtils';

function renderUnitCircle(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const degParam = numParam(params, 'angleDeg', 45);
  const autoSpin = boolParam(params, 'autoSpin', true);
  const showTan = boolParam(params, 'showTan', true);

  const theta = autoSpin ? (time * 1.15) % (Math.PI * 2) : (degParam * Math.PI) / 180;
  const cosV = Math.cos(theta);
  const sinV = Math.sin(theta);
  const tanV = Math.abs(cosV) < 0.04 ? NaN : sinV / cosV;

  const cx = Math.min(width * 0.28, 175);
  const cy = height * 0.5;
  const r = Math.min(cx - 28, height * 0.36);

  ctx.save();
  // Axes & circle
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - r - 18, cy);
  ctx.lineTo(cx + r + 18, cy);
  ctx.moveTo(cx, cy - r - 18);
  ctx.lineTo(cx, cy + r + 18);
  ctx.stroke();

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const px = cx + r * cosV;
  const py = cy - r * sinV;

  // Cos & Sin segments
  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, cy);
  ctx.stroke();

  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px, cy);
  ctx.lineTo(px, py);
  ctx.stroke();

  if (showTan && Number.isFinite(tanV) && Math.abs(tanV) < 3.2) {
    const ty = cy - r * tanV;
    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(cx + r, cy);
    ctx.lineTo(cx + r, ty);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    drawGlowDot(ctx, cx + r, ty, 4, palette.amber);
  }

  // Radius line & dot
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();
  drawGlowDot(ctx, px, py, 6, palette.accent);

  // Right: Sine wave projection
  const waveX = cx + r + 42;
  const waveW = width - waveX - 24;
  if (waveW > 110) {
    const rect = { x: waveX, y: cy - r - 10, w: waveW, h: r * 2 + 20 };
    const map = drawGridAxes(ctx, rect, 0, 2 * Math.PI, -1.25, 1.25, palette, { xLabel: 'θ (rad)', yLabel: 'sin θ' });
    drawPlotCurve(ctx, map, (t) => Math.sin(t), 0, 2 * Math.PI, palette.rose, 2.5);
    const [wx, wy] = map.toPx(theta, sinV);
    ctx.strokeStyle = palette.rose;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    drawGlowDot(ctx, wx, wy, 5.5, palette.rose);
  }
  ctx.restore();

  return [
    { label: 'Góc θ', value: `${Math.round((theta * 180) / Math.PI)}°`, tone: 'primary' },
    { label: 'sin θ (Đỏ)', value: sinV.toFixed(3), tone: 'danger' },
    { label: 'cos θ (Xanh)', value: cosV.toFixed(3), tone: 'success' },
    { label: 'tan θ', value: Number.isFinite(tanV) ? tanV.toFixed(2) : '∞', tone: 'warning' },
  ];
}

function renderGaltonBoard(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const bias = numParam(params, 'bias', 0.5);
  const dropRate = numParam(params, 'dropRate', 12);

  const rows = 9;
  const binsCount = rows + 1;
  if (state.galBias !== bias) {
    state.galBias = bias;
    state.galBins = new Array(binsCount).fill(0);
    state.galBalls = [];
    state.galTimer = 0;
  }

  const bins = state.galBins as number[];
  const balls = state.galBalls as Array<{ row: number; col: number; prog: number }>;

  if (playing) {
    state.galTimer = ((state.galTimer as number) || 0) + dt * dropRate;
    while ((state.galTimer as number) >= 1) {
      state.galTimer = (state.galTimer as number) - 1;
      if (balls.length < 48) {
        balls.push({ row: 0, col: 0, prog: 0 });
      }
    }

    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.prog += dt * 7.5;
      if (b.prog >= 1) {
        b.prog = 0;
        b.row += 1;
        if (Math.random() < bias) b.col += 1;
        if (b.row >= rows) {
          bins[clamp(b.col, 0, binsCount - 1)] += 1;
          balls.splice(i, 1);
        }
      }
    }
  }

  const cx = width * 0.5;
  const pegTop = 36;
  const pegSpanY = height * 0.44;
  const pegDx = Math.min(34, (width - 80) / binsCount);
  const pegDy = pegSpanY / rows;

  ctx.save();
  // Pegs
  ctx.fillStyle = palette.secondary;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= r; c++) {
      const px = cx + (c - r * 0.5) * pegDx;
      const py = pegTop + r * pegDy;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Falling balls
  ctx.fillStyle = palette.accent;
  for (const b of balls) {
    const px = cx + (b.col - b.row * 0.5) * pegDx;
    const py = pegTop + (b.row + b.prog) * pegDy;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Histogram bins
  const binBase = height - 24;
  const maxBinH = height * 0.36;
  const maxCount = Math.max(12, ...bins);
  const totalDropped = bins.reduce((a, b) => a + b, 0);

  for (let i = 0; i < binsCount; i++) {
    const bx = cx + (i - (binsCount - 1) * 0.5) * pegDx;
    const bh = (bins[i] / maxCount) * maxBinH;
    ctx.fillStyle = palette.isDark ? 'rgba(251, 191, 36, 0.36)' : 'rgba(217, 119, 6, 0.28)';
    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 1.3;
    ctx.fillRect(bx - pegDx * 0.38, binBase - bh, pegDx * 0.76, bh);
    ctx.strokeRect(bx - pegDx * 0.38, binBase - bh, pegDx * 0.76, bh);
  }

  // Theoretical Gaussian overlay
  if (totalDropped > 5) {
    const mean = rows * bias;
    const sigma = Math.sqrt(rows * bias * (1 - bias));
    ctx.strokeStyle = palette.rose;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let s = 0; s <= 60; s++) {
      const k = (binsCount - 1) * (s / 60);
      const pdf = Math.exp(-0.5 * Math.pow((k - mean) / sigma, 2)) / (sigma * Math.sqrt(2 * Math.PI));
      const expected = pdf * totalDropped;
      const bh = clamp((expected / maxCount) * maxBinH, 0, maxBinH);
      const px = cx + (k - (binsCount - 1) * 0.5) * pegDx;
      const py = binBase - bh;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  return [
    { label: 'Tổng số bi đã rơi', value: String(totalDropped), tone: 'primary' },
    { label: 'Trung bình μ = n·p', value: (rows * bias).toFixed(2), tone: 'success' },
    { label: 'Độ lệch chuẩn σ', value: Math.sqrt(rows * bias * (1 - bias)).toFixed(2), tone: 'neutral' },
  ];
}

function renderMonteCarloPi(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing } = sim;
  const batch = Math.round(numParam(params, 'batch', 20));

  if (!Array.isArray(state.mcPts)) {
    state.mcPts = [];
    state.mcIn = 0;
    state.mcTotal = 0;
    state.mcHist = [];
  }

  const pts = state.mcPts as Array<{ x: number; y: number; inside: boolean }>;
  let insideCount = (state.mcIn as number) || 0;
  let totalCount = (state.mcTotal as number) || 0;
  const hist = state.mcHist as number[];

  if (playing && totalCount < 6000) {
    for (let i = 0; i < batch; i++) {
      const rx = Math.random();
      const ry = Math.random();
      const inside = rx * rx + ry * ry <= 1;
      totalCount++;
      if (inside) insideCount++;
      if (pts.length < 1800) {
        pts.push({ x: rx, y: ry, inside });
      }
    }
    state.mcIn = insideCount;
    state.mcTotal = totalCount;
    hist.push((4 * insideCount) / totalCount);
    if (hist.length > 140) hist.shift();
  }

  const sqSize = Math.min(width * 0.44, height - 56);
  const sqX = 28;
  const sqY = (height - sqSize) * 0.5;

  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2;
  ctx.fillRect(sqX, sqY, sqSize, sqSize);
  ctx.strokeRect(sqX, sqY, sqSize, sqSize);

  // Quarter circle arc
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(sqX, sqY + sqSize, sqSize, -Math.PI / 2, 0);
  ctx.stroke();

  for (const p of pts) {
    ctx.fillStyle = p.inside ? palette.teal : palette.rose;
    ctx.fillRect(sqX + p.x * sqSize - 1.5, sqY + (1 - p.y) * sqSize - 1.5, 3, 3);
  }
  ctx.restore();

  // Right: Convergence plot
  const plotX = sqX + sqSize + 34;
  const rect = { x: plotX, y: 30, w: Math.max(120, width - plotX - 24), h: height - 60 };
  if (rect.w > 95) {
    const map = drawGridAxes(ctx, rect, 0, Math.max(20, hist.length), 2.5, 3.8, palette, { xLabel: 'Mẫu', yLabel: 'Ước lượng π' });
    const [, piY] = map.toPx(0, Math.PI);
    ctx.save();
    ctx.strokeStyle = palette.teal;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(rect.x, piY);
    ctx.lineTo(rect.x + rect.w, piY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    hist.forEach((val, idx) => {
      const [px, py] = map.toPx(idx, clamp(val, 2.5, 3.8));
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  const piEst = totalCount > 0 ? (4 * insideCount) / totalCount : 0;
  return [
    { label: 'Ước lượng π̂', value: piEst.toFixed(4), tone: 'primary' },
    { label: 'Số điểm trong / tổng', value: `${insideCount} / ${totalCount}`, tone: 'neutral' },
    { label: 'Sai số |π̂ - π|', value: Math.abs(piEst - Math.PI).toFixed(4), tone: Math.abs(piEst - Math.PI) < 0.03 ? 'success' : 'warning' },
  ];
}

function renderPythagoras(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const a = numParam(params, 'a', 3);
  const b = numParam(params, 'b', 4);
  const showGrid = boolParam(params, 'showGrid', true);
  const c = Math.hypot(a, b);

  const unit = Math.min(width, height) / (a + b + c + 1.5);
  const ox = width * 0.5 - (b * unit) * 0.45;
  const oy = height * 0.58 + (a * unit) * 0.2;

  const ax = ox;
  const ay = oy - a * unit;
  const bx = ox + b * unit;
  const by = oy;

  ctx.save();
  // Square on a (left of vertical side)
  const drawSquare = (x: number, y: number, side: number, units: number, ang: number, col: string, fillCol: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, side, side);
    if (showGrid) {
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 0.9;
      for (let i = 1; i < units; i++) {
        const off = i * unit;
        ctx.beginPath();
        ctx.moveTo(off, 0);
        ctx.lineTo(off, side);
        ctx.moveTo(0, off);
        ctx.lineTo(side, off);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(0, 0, side, side);
    ctx.restore();
  };

  drawSquare(ox - a * unit, ay, a * unit, a, 0, palette.teal, 'rgba(16, 185, 129, 0.22)');
  drawSquare(ox, oy, b * unit, b, 0, palette.blue, 'rgba(37, 99, 235, 0.22)');

  const hypAng = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
  drawSquare(ax, ay, c * unit, Math.floor(c), hypAng, palette.amber, 'rgba(217, 119, 6, 0.22)');

  // Triangle fill
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.text;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Labels
  drawTag(ctx, `a² = ${(a * a).toFixed(1)}`, ox - a * unit * 0.5, ay + a * unit * 0.5 - 11, palette.surface, palette.teal, palette.border, 'center');
  drawTag(ctx, `b² = ${(b * b).toFixed(1)}`, ox + b * unit * 0.5, oy + b * unit * 0.5 - 11, palette.surface, palette.blue, palette.border, 'center');
  drawTag(ctx, `c² = ${(c * c).toFixed(1)}`, (ax + bx) * 0.5 + 22, (ay + by) * 0.5 - 32, palette.surface, palette.amber, palette.border, 'center');
  ctx.restore();

  return [
    { label: 'Diện tích a² + b²', value: `${(a * a + b * b).toFixed(1)}`, tone: 'success' },
    { label: 'Cạnh huyền c', value: c.toFixed(2), tone: 'primary' },
    { label: 'Diện tích c²', value: `${(c * c).toFixed(1)}`, tone: 'warning' },
  ];
}

function renderConicSections(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const e = numParam(params, 'ecc', 0.65);
  const p = numParam(params, 'pParam', 1.3);

  const kind = e < 0.02 ? 'Đường tròn' : e < 0.98 ? 'Elip' : e <= 1.02 ? 'Parabol' : 'Hyperbol';
  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -5.5, 4.5, -3.5, 3.5, palette, { xLabel: 'x', yLabel: 'y' });

  // Directrix line x = p/e
  if (e > 0.04) {
    const dirX = p / e;
    if (dirX < 4.5) {
      const [dxPx] = map.toPx(dirX, 0);
      ctx.save();
      ctx.strokeStyle = palette.amber;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(dxPx, rect.y);
      ctx.lineTo(dxPx, rect.y + rect.h);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Polar plot r(theta) = p / (1 + e * cos(theta))
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  let pen = false;
  for (let i = 0; i <= 360; i++) {
    const th = (i * Math.PI * 2) / 360;
    const denom = 1 + e * Math.cos(th);
    if (Math.abs(denom) < 0.05) {
      pen = false;
      continue;
    }
    const r = p / denom;
    if (Math.abs(r) > 12) {
      pen = false;
      continue;
    }
    const [px, py] = map.toPx(r * Math.cos(th), r * Math.sin(th));
    if (!pen) {
      ctx.moveTo(px, py);
      pen = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.restore();

  const [fx, fy] = map.toPx(0, 0);
  drawGlowDot(ctx, fx, fy, 6, palette.rose);
  drawTag(ctx, `Tiêu điểm F`, fx + 10, fy - 24, palette.surface, palette.rose, palette.border);

  return [
    { label: 'Dạng đường Conic', value: kind, tone: 'primary' },
    { label: 'Tâm sai e', value: e.toFixed(2), tone: 'warning' },
    { label: 'Tham số tiêu p', value: p.toFixed(1), tone: 'neutral' },
  ];
}

function renderLinearRegression(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, pointer, state } = sim;
  const noise = numParam(params, 'noise', 0.45);
  const showSq = boolParam(params, 'showSquares', true);

  if (state.regNoise !== noise || !Array.isArray(state.regPts)) {
    state.regNoise = noise;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 14; i++) {
      const x = 0.6 + i * 0.48;
      const offset = (Math.sin(i * 4.7 + 1.3) * 0.9) * noise;
      pts.push([x, clamp(0.65 * x + 0.5 + offset, 0.3, 5.6)]);
    }
    state.regPts = pts;
  }

  const rect = { x: 26, y: 24, w: width - 52, h: height - 48 };
  const map = drawGridAxes(ctx, rect, 0, 8, 0, 6, palette, { xLabel: 'x', yLabel: 'y' });
  const pts = state.regPts as Array<[number, number]>;

  if (pointer.clicked && pointer.inside) {
    const [wx, wy] = map.toWorld(pointer.x, pointer.y);
    if (wx > 0.1 && wx < 7.9 && wy > 0.1 && wy < 5.9) {
      pts.push([wx, wy]);
      if (pts.length > 40) pts.shift();
    }
  }

  const n = pts.length;
  const meanX = pts.reduce((s, p) => s + p[0], 0) / n;
  const meanY = pts.reduce((s, p) => s + p[1], 0) / n;
  let num = 0, den = 0;
  for (const [x, y] of pts) {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) * (x - meanX);
  }
  const slope = den > 1e-6 ? num / den : 0;
  const intercept = meanY - slope * meanX;

  let sse = 0, sst = 0;
  for (const [x, y] of pts) {
    const yh = slope * x + intercept;
    sse += (y - yh) * (y - yh);
    sst += (y - meanY) * (y - meanY);
  }
  const r2 = sst > 1e-6 ? clamp(1 - sse / sst, 0, 1) : 1;

  // Residual squares
  if (showSq) {
    ctx.save();
    for (const [x, y] of pts) {
      const yh = slope * x + intercept;
      const [px, py] = map.toPx(x, y);
      const [, pyh] = map.toPx(x, yh);
      const side = Math.abs(py - pyh);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
      ctx.strokeStyle = palette.rose;
      ctx.lineWidth = 1;
      ctx.fillRect(px, Math.min(py, pyh), side, side);
      ctx.strokeRect(px, Math.min(py, pyh), side, side);
    }
    ctx.restore();
  }

  drawPlotCurve(ctx, map, (x) => slope * x + intercept, 0, 8, palette.accent, 2.8);
  for (const [x, y] of pts) {
    const [px, py] = map.toPx(x, y);
    drawGlowDot(ctx, px, py, 5, palette.teal);
  }

  drawTag(ctx, 'Nhấp trên đồ thị để thêm điểm dữ liệu', rect.x + 12, rect.y + 10, palette.surface, palette.text, palette.border);

  return [
    { label: 'Phương trình y =', value: `${slope.toFixed(2)}x + ${intercept.toFixed(2)}`, tone: 'primary' },
    { label: 'Hệ số xác định R²', value: r2.toFixed(3), tone: r2 > 0.75 ? 'success' : 'warning' },
    { label: 'Số điểm mẫu', value: String(n), tone: 'neutral' },
  ];
}

function renderMatrixTransform(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const a = numParam(params, 'a', 1.3);
  const b = numParam(params, 'b', 0.5);
  const c = numParam(params, 'c', 0.2);
  const d = numParam(params, 'd', 1.1);
  const det = a * d - b * c;

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -4, 4, -3, 3, palette, { xLabel: 'x', yLabel: 'y' });
  const tx = (x: number, y: number): [number, number] => [a * x + b * y, c * x + d * y];

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  // Transformed grid lines
  ctx.strokeStyle = palette.isDark ? 'rgba(251, 191, 36, 0.26)' : 'rgba(217, 119, 6, 0.26)';
  ctx.lineWidth = 1.2;
  for (let i = -4; i <= 4; i++) {
    const [x1, y1] = tx(i, -4);
    const [x2, y2] = tx(i, 4);
    const [p1x, p1y] = map.toPx(x1, y1);
    const [p2x, p2y] = map.toPx(x2, y2);
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();

    const [x3, y3] = tx(-4, i);
    const [x4, y4] = tx(4, i);
    const [p3x, p3y] = map.toPx(x3, y3);
    const [p4x, p4y] = map.toPx(x4, y4);
    ctx.beginPath();
    ctx.moveTo(p3x, p3y);
    ctx.lineTo(p4x, p4y);
    ctx.stroke();
  }

  // Unit parallelogram
  const [oX, oY] = map.toPx(0, 0);
  const [iX, iY] = map.toPx(a, c);
  const [jX, jY] = map.toPx(b, d);
  const [ijX, ijY] = map.toPx(a + b, c + d);
  ctx.fillStyle = det >= 0 ? 'rgba(16, 185, 129, 0.26)' : 'rgba(244, 63, 94, 0.26)';
  ctx.beginPath();
  ctx.moveTo(oX, oY);
  ctx.lineTo(iX, iY);
  ctx.lineTo(ijX, ijY);
  ctx.lineTo(jX, jY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawArrow(ctx, oX, oY, iX, iY, palette.teal, 2.8, 9, 'î');
  drawArrow(ctx, oX, oY, jX, jY, palette.rose, 2.8, 9, 'ĵ');

  return [
    { label: 'Định thức det(A)', value: det.toFixed(2), tone: Math.abs(det) < 0.05 ? 'danger' : det > 0 ? 'success' : 'warning' },
    { label: 'Vector î mới', value: `(${a.toFixed(1)}, ${c.toFixed(1)})`, tone: 'primary' },
    { label: 'Vector ĵ mới', value: `(${b.toFixed(1)}, ${d.toFixed(1)})`, tone: 'neutral' },
  ];
}

function renderLawLargeNumbers(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing, dt } = sim;
  const prob = numParam(params, 'prob', 0.5);
  const speed = numParam(params, 'speed', 8);

  if (state.llnP !== prob || !Array.isArray(state.llnHist)) {
    state.llnP = prob;
    state.llnHeads = 0;
    state.llnTotal = 0;
    state.llnHist = [];
    state.llnTimer = 0;
  }

  const hist = state.llnHist as number[];
  let heads = (state.llnHeads as number) || 0;
  let total = (state.llnTotal as number) || 0;

  if (playing && total < 400) {
    state.llnTimer = ((state.llnTimer as number) || 0) + dt * speed;
    while ((state.llnTimer as number) >= 1 && total < 400) {
      state.llnTimer = (state.llnTimer as number) - 1;
      total++;
      if (Math.random() < prob) heads++;
      hist.push(heads / total);
    }
    state.llnHeads = heads;
    state.llnTotal = total;
  }

  const rect = { x: 34, y: 26, w: width - 64, h: height - 56 };
  const map = drawGridAxes(ctx, rect, 0, Math.max(40, hist.length), 0, 1.05, palette, { xLabel: 'Số lần tung n', yLabel: 'Tỉ lệ Ngửa' });

  // Target p line
  const [, py] = map.toPx(0, prob);
  ctx.save();
  ctx.strokeStyle = palette.teal;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rect.x, py);
  ctx.lineTo(rect.x + rect.w, py);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  hist.forEach((v, i) => {
    const [px, y] = map.toPx(i + 1, v);
    if (i === 0) ctx.moveTo(px, y);
    else ctx.lineTo(px, y);
  });
  ctx.stroke();
  ctx.restore();

  const ratio = total > 0 ? heads / total : 0;
  return [
    { label: 'Tổng lần tung', value: String(total), tone: 'neutral' },
    { label: 'Tỉ lệ Ngửa thực tế', value: `${(ratio * 100).toFixed(1)}%`, tone: 'primary' },
    { label: 'Kỳ vọng lý thuyết p', value: `${(prob * 100).toFixed(0)}%`, tone: 'success' },
  ];
}

function renderRandomWalk(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing } = sim;
  const nWalkers = Math.round(numParam(params, 'walkers', 25));
  const stepLen = numParam(params, 'stepLen', 4);

  if (state.rwN !== nWalkers || !Array.isArray(state.rwList)) {
    state.rwN = nWalkers;
    state.rwSteps = 0;
    const list: Array<{ pts: Array<[number, number]>; x: number; y: number; hue: number }> = [];
    for (let i = 0; i < nWalkers; i++) {
      list.push({ pts: [[0, 0]], x: 0, y: 0, hue: (i * 360) / nWalkers });
    }
    state.rwList = list;
  }

  const list = state.rwList as Array<{ pts: Array<[number, number]>; x: number; y: number; hue: number }>;
  if (playing && ((state.rwSteps as number) || 0) < 300) {
    state.rwSteps = ((state.rwSteps as number) || 0) + 1;
    for (const w of list) {
      const ang = Math.random() * Math.PI * 2;
      w.x += Math.cos(ang) * stepLen;
      w.y += Math.sin(ang) * stepLen;
      w.pts.push([w.x, w.y]);
      if (w.pts.length > 160) w.pts.shift();
    }
  }

  const cx = width * 0.5;
  const cy = height * 0.5;
  const steps = (state.rwSteps as number) || 0;
  const rmsTheo = stepLen * Math.sqrt(steps);

  ctx.save();
  // Theoretical RMS circle
  ctx.strokeStyle = palette.teal;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, rmsTheo, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  let sumR2 = 0;
  for (const w of list) {
    sumR2 += w.x * w.x + w.y * w.y;
    ctx.strokeStyle = `hsla(${w.hue}, 72%, ${palette.isDark ? 65 : 46}%, 0.65)`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    w.pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(cx + x, cy + y);
      else ctx.lineTo(cx + x, cy + y);
    });
    ctx.stroke();
    drawGlowDot(ctx, cx + w.x, cy + w.y, 3.8, `hsl(${w.hue}, 78%, 55%)`);
  }
  ctx.restore();

  const rmsObs = Math.sqrt(sumR2 / list.length);
  return [
    { label: 'Số bước N', value: String(steps), tone: 'neutral' },
    { label: 'Bán kính đo được', value: `${rmsObs.toFixed(1)} px`, tone: 'primary' },
    { label: 'Lý thuyết d·√N', value: `${rmsTheo.toFixed(1)} px`, tone: 'success' },
  ];
}

function renderBayesVisual(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const prev = numParam(params, 'prevalence', 4) / 100;
  const sens = numParam(params, 'sensitivity', 92) / 100;
  const fp = numParam(params, 'falsePos', 6) / 100;

  const tp = prev * sens;
  const fn = prev * (1 - sens);
  const fpos = (1 - prev) * fp;
  const tn = (1 - prev) * (1 - fp);
  const postProb = tp / Math.max(1e-6, tp + fpos);

  const boxS = Math.min(width * 0.56, height - 64);
  const bx = 36;
  const by = (height - boxS) * 0.5;
  const sickW = Math.max(18, prev * boxS);
  const healthyW = boxS - sickW;

  ctx.save();
  // Sick column: TP top, FN bottom
  ctx.fillStyle = palette.teal;
  ctx.fillRect(bx, by, sickW, sens * boxS);
  ctx.fillStyle = palette.secondary;
  ctx.fillRect(bx, by + sens * boxS, sickW, (1 - sens) * boxS);

  // Healthy column: FP top, TN bottom
  ctx.fillStyle = palette.rose;
  ctx.fillRect(bx + sickW, by, healthyW, fp * boxS);
  ctx.fillStyle = palette.subtle;
  ctx.fillRect(bx + sickW, by + fp * boxS, healthyW, (1 - fp) * boxS);

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, boxS, boxS);

  // Right explanation legend
  const lx = bx + boxS + 28;
  const lw = width - lx - 24;
  if (lw > 120) {
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.beginPath();
    ctx.roundRect(lx, by, lw, boxS, 10);
    ctx.fill();
    ctx.stroke();

    const rows = [
      { col: palette.teal, title: 'Dương tính thật (TP)', pct: `${(tp * 100).toFixed(2)}%` },
      { col: palette.rose, title: 'Dương tính giả (FP)', pct: `${(fpos * 100).toFixed(2)}%` },
      { col: palette.secondary, title: 'Âm tính giả (FN)', pct: `${(fn * 100).toFixed(2)}%` },
    ];
    rows.forEach((r, idx) => {
      const y = by + 30 + idx * 46;
      ctx.fillStyle = r.col;
      ctx.beginPath();
      ctx.roundRect(lx + 16, y - 6, 14, 14, 4);
      ctx.fill();
      ctx.fillStyle = palette.text;
      ctx.font = '600 12.5px Inter, system-ui, sans-serif';
      ctx.fillText(r.title, lx + 38, y + 4);
      ctx.fillStyle = palette.secondary;
      ctx.font = '500 12px Inter, system-ui, sans-serif';
      ctx.fillText(r.pct, lx + 38, y + 22);
    });

    drawTag(ctx, `P(Bệnh | +) = ${(postProb * 100).toFixed(1)}%`, lx + 16, by + boxS - 40, palette.subtle, palette.accent, palette.accent);
  }
  ctx.restore();

  return [
    { label: 'Xác suất mắc thật P(B|+)', value: `${(postProb * 100).toFixed(1)}%`, tone: postProb > 0.5 ? 'success' : 'warning' },
    { label: 'Tỉ lệ Dương thật', value: `${(tp * 100).toFixed(2)}%`, tone: 'primary' },
    { label: 'Tỉ lệ Dương giả', value: `${(fpos * 100).toFixed(2)}%`, tone: 'danger' },
  ];
}

function renderMarkovChain(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, playing } = sim;
  const staySunny = numParam(params, 'staySunny', 0.7);
  const rainToSun = numParam(params, 'rainToSun', 0.4);
  const speed = Math.round(numParam(params, 'speed', 4));

  const remainSun = 1 - staySunny;
  const P = [
    [staySunny, remainSun * 0.7, remainSun * 0.3],
    [0.45, 0.35, 0.2],
    [rainToSun, 0.3, Math.max(0.05, 1 - rainToSun - 0.3)],
  ];

  // Power iteration for exact stationary distribution
  let pi = [0.34, 0.33, 0.33];
  for (let iter = 0; iter < 40; iter++) {
    const next = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        next[j] += pi[i] * P[i][j];
      }
    }
    pi = next;
  }

  const key = `${staySunny}-${rainToSun}`;
  if (state.mkKey !== key) {
    state.mkKey = key;
    state.mkCur = 0;
    state.mkCounts = [1, 0, 0];
    state.mkSteps = 1;
    state.mkPrevT = 0;
  }

  const counts = state.mkCounts as number[];
  let cur = Number(state.mkCur) || 0;
  let total = Number(state.mkSteps) || 1;
  const prevT = Number(state.mkPrevT) || 0;
  if (playing && sim.time - prevT >= 0.32 / Math.max(1, speed * 0.25)) {
    const jumps = Math.min(8, speed);
    for (let s = 0; s < jumps; s++) {
      const seed = (((total * 1664525 + 1013904223) >>> 0) % 10000) / 10000;
      const row = P[cur];
      cur = seed < row[0] ? 0 : seed < row[0] + row[1] ? 1 : 2;
      counts[cur]++;
      total++;
    }
    state.mkCur = cur;
    state.mkSteps = total;
    state.mkPrevT = sim.time;
  }

  const nodes = [
    { label: 'Nắng', x: width * 0.28, y: height * 0.26, color: palette.amber },
    { label: 'Mây', x: width * 0.16, y: height * 0.68, color: palette.blue },
    { label: 'Mưa', x: width * 0.42, y: height * 0.68, color: palette.purple },
  ];

  ctx.save();
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (i === j) continue;
      const a = nodes[i];
      const b = nodes[j];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const off = 14;
      const sx = a.x + Math.cos(ang) * 34 - Math.sin(ang) * off;
      const sy = a.y + Math.sin(ang) * 34 + Math.cos(ang) * off;
      const ex = b.x - Math.cos(ang) * 36 - Math.sin(ang) * off;
      const ey = b.y - Math.sin(ang) * 36 + Math.cos(ang) * off;
      drawArrow(ctx, sx, sy, ex, ey, cur === i ? a.color : palette.border, 1.8, 7);
    }
  }

  nodes.forEach((n, idx) => {
    const active = idx === cur;
    ctx.fillStyle = active ? n.color : palette.surface;
    ctx.strokeStyle = n.color;
    ctx.lineWidth = active ? 3 : 2;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = active ? '#FFFFFF' : palette.text;
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.label, n.x, n.y);
  });

  // Bar chart comparing empirical vs stationary distribution on the right
  const chartX = width * 0.56;
  const chartW = width - chartX - 28;
  const chartY = 66;
  const chartH = height - 110;
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.roundRect(chartX - 12, 34, chartW + 24, chartH + 56, 10);
  ctx.fill();
  ctx.stroke();

  const barW = Math.min(48, (chartW - 36) / 3);
  nodes.forEach((n, idx) => {
    const emp = counts[idx] / total;
    const theo = pi[idx];
    const bx = chartX + 12 + idx * (barW + 18);
    const bh = emp * chartH;
    ctx.fillStyle = n.color;
    ctx.fillRect(bx, chartY + chartH - bh, barW, bh);

    // Target line for theoretical stationary distribution
    const ty = chartY + chartH - theo * chartH;
    ctx.strokeStyle = palette.text;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx - 4, ty);
    ctx.lineTo(bx + barW + 4, ty);
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(n.label, bx + barW / 2, chartY + chartH + 16);
    ctx.fillStyle = palette.secondary;
    ctx.fillText(`${(emp * 100).toFixed(0)}%`, bx + barW / 2, chartY + chartH - bh - 8);
  });

  drawTag(ctx, `Bước #${total} · Vạch đen: Lý thuyết π`, chartX, 42, palette.subtle, palette.accent);
  ctx.restore();

  return [
    { label: 'Phân phối dừng π(Nắng)', value: `${(pi[0] * 100).toFixed(1)}%`, tone: 'warning' },
    { label: 'Thực nghiệm Nắng', value: `${((counts[0] / total) * 100).toFixed(1)}%`, tone: 'primary' },
    { label: 'Tổng số bước', value: `${total} bước`, tone: 'success' },
  ];
}

function renderVoronoiDelaunay(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, state, pointer } = sim;
  const metric = strParam(params, 'metric', 'euclid');
  const siteCount = Math.round(numParam(params, 'sites', 7));
  const showDelaunay = boolParam(params, 'showDelaunay', true);

  if (!Array.isArray(state.vSites) || state.vBase !== siteCount) {
    state.vBase = siteCount;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < siteCount; i++) {
      const ang = i * 2.39996;
      const rad = 0.18 + ((i + 1) / (siteCount + 1)) * 0.3;
      pts.push({
        x: clamp(0.5 + rad * Math.cos(ang), 0.1, 0.9),
        y: clamp(0.5 + rad * Math.sin(ang) * 0.85, 0.14, 0.88),
      });
    }
    state.vSites = pts;
  }

  const sites = state.vSites as Array<{ x: number; y: number }>;
  if (pointer.clicked && pointer.inside && sites.length < 18) {
    sites.push({ x: clamp(pointer.normX, 0.06, 0.94), y: clamp(pointer.normY, 0.08, 0.92) });
  }

  const fills = palette.isDark
    ? ['#1E3A5F', '#2B3A4A', '#3B2C4A', '#26453E', '#4A3828', '#3F273B', '#28334E', '#2F4858']
    : ['#DBEAFE', '#D1FAE5', '#FEF3C7', '#FCE7F3', '#EDE9FE', '#FFEDD5', '#E0F2FE', '#ECFCCB'];

  const cell = 10;
  const padX = 16;
  const padY = 16;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const sitePx = sites.map((s) => ({ x: padX + s.x * usableW, y: padY + s.y * usableH }));

  ctx.save();
  for (let py = padY; py < padY + usableH; py += cell) {
    for (let px = padX; px < padX + usableW; px += cell) {
      let best = 0;
      let bestD = Infinity;
      const cx = px + cell * 0.5;
      const cy = py + cell * 0.5;
      for (let i = 0; i < sitePx.length; i++) {
        const dx = Math.abs(cx - sitePx[i].x);
        const dy = Math.abs(cy - sitePx[i].y);
        const d = metric === 'manhattan' ? dx + dy : dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      ctx.fillStyle = fills[best % fills.length];
      ctx.fillRect(px, py, cell + 0.6, cell + 0.6);
    }
  }

  if (showDelaunay) {
    ctx.strokeStyle = palette.secondary;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < sitePx.length; i++) {
      // Connect each site to its 2 nearest neighbors for lightweight visual mesh
      const dists = sitePx
        .map((s, j) => ({ j, d: Math.hypot(s.x - sitePx[i].x, s.y - sitePx[i].y) }))
        .filter((item) => item.j !== i)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      for (const n of dists) {
        ctx.beginPath();
        ctx.moveTo(sitePx[i].x, sitePx[i].y);
        ctx.lineTo(sitePx[n.j].x, sitePx[n.j].y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  sitePx.forEach((s, idx) => {
    drawGlowDot(ctx, s.x, s.y, 5.5, idx >= siteCount ? palette.rose : palette.accent);
  });

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, padY, usableW, usableH);
  drawTag(ctx, `Nhấp chuột để thêm trạm (${sites.length} trạm)`, padX + 10, padY + 10, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Số vùng Voronoi', value: `${sites.length} vùng`, tone: 'primary' },
    { label: 'Hệ khoảng cách', value: metric === 'manhattan' ? 'Manhattan L₁' : 'Euclid L₂', tone: 'success' },
  ];
}

export function renderProbGeoSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'pg-unit-circle':
      return renderUnitCircle(sim);
    case 'pg-galton-board':
      return renderGaltonBoard(sim);
    case 'pg-monte-carlo-pi':
      return renderMonteCarloPi(sim);
    case 'pg-pythagoras':
      return renderPythagoras(sim);
    case 'pg-conic-sections':
      return renderConicSections(sim);
    case 'pg-linear-regression':
      return renderLinearRegression(sim);
    case 'pg-matrix-transform':
      return renderMatrixTransform(sim);
    case 'pg-law-large-numbers':
      return renderLawLargeNumbers(sim);
    case 'pg-random-walk':
      return renderRandomWalk(sim);
    case 'pg-bayes-visual':
      return renderBayesVisual(sim);
    case 'pg-markov-chain':
      return renderMarkovChain(sim);
    case 'pg-voronoi-delaunay':
      return renderVoronoiDelaunay(sim);
    default:
      return [];
  }
}
