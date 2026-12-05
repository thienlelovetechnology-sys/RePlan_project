import { LabParamValues, SimPalette } from '../types';

export function numParam(params: LabParamValues, key: string, fallback: number): number {
  const v = params[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function strParam(params: LabParamValues, key: string, fallback: string): string {
  const v = params[key];
  return typeof v === 'string' ? v : fallback;
}

export function boolParam(params: LabParamValues, key: string, fallback: boolean): boolean {
  const v = params[key];
  return typeof v === 'boolean' ? v : fallback;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function getSimPalette(isDark: boolean, accent: string): SimPalette {
  if (isDark) {
    return {
      isDark: true,
      bg: '#161922',
      surface: '#1F2430',
      subtle: '#262B38',
      grid: 'rgba(148, 163, 184, 0.14)',
      axis: 'rgba(203, 213, 225, 0.45)',
      text: '#E6EAF2',
      secondary: '#9CA6BA',
      border: '#343B4D',
      accent,
      blue: '#60A5FA',
      teal: '#34D399',
      amber: '#FBBF24',
      rose: '#FB7185',
      purple: '#A78BFA',
    };
  }
  return {
    isDark: false,
    bg: '#FAFBFD',
    surface: '#FFFFFF',
    subtle: '#F1F4F9',
    grid: 'rgba(71, 85, 105, 0.11)',
    axis: 'rgba(51, 65, 85, 0.45)',
    text: '#1E2433',
    secondary: '#5B6475',
    border: '#DCE2EC',
    accent,
    blue: '#2563EB',
    teal: '#059669',
    amber: '#D97706',
    rose: '#E11D48',
    purple: '#7C3AED',
  };
}

export interface PlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CoordMapper {
  rect: PlotRect;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  toPx: (wx: number, wy: number) => [number, number];
  toWorld: (px: number, py: number) => [number, number];
  scaleX: number;
  scaleY: number;
}

export function createMapper(
  rect: PlotRect,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number
): CoordMapper {
  const scaleX = rect.w / (xMax - xMin);
  const scaleY = rect.h / (yMax - yMin);
  return {
    rect,
    xMin,
    xMax,
    yMin,
    yMax,
    scaleX,
    scaleY,
    toPx: (wx: number, wy: number) => [
      rect.x + (wx - xMin) * scaleX,
      rect.y + rect.h - (wy - yMin) * scaleY,
    ],
    toWorld: (px: number, py: number) => [
      xMin + (px - rect.x) / scaleX,
      yMin + (rect.y + rect.h - py) / scaleY,
    ],
  };
}

function niceStep(range: number, targetTicks: number): number {
  const raw = range / Math.max(2, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  if (norm < 1.5) return 1 * mag;
  if (norm < 3.5) return 2 * mag;
  if (norm < 7.5) return 5 * mag;
  return 10 * mag;
}

export function drawGridAxes(
  ctx: CanvasRenderingContext2D,
  rect: PlotRect,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  palette: SimPalette,
  opts?: { xLabel?: string; yLabel?: string; showNumbers?: boolean }
): CoordMapper {
  const m = createMapper(rect, xMin, xMax, yMin, yMax);
  const xStep = niceStep(xMax - xMin, 7);
  const yStep = niceStep(yMax - yMin, 6);
  const showNumbers = opts?.showNumbers ?? true;

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  ctx.font = '500 11px Inter, system-ui, sans-serif';
  ctx.fillStyle = palette.secondary;

  const startX = Math.ceil(xMin / xStep) * xStep;
  for (let gx = startX; gx <= xMax + 1e-6; gx += xStep) {
    const [px] = m.toPx(gx, 0);
    ctx.beginPath();
    ctx.moveTo(px, rect.y);
    ctx.lineTo(px, rect.y + rect.h);
    ctx.stroke();
  }

  const startY = Math.ceil(yMin / yStep) * yStep;
  for (let gy = startY; gy <= yMax + 1e-6; gy += yStep) {
    const [, py] = m.toPx(0, gy);
    ctx.beginPath();
    ctx.moveTo(rect.x, py);
    ctx.lineTo(rect.x + rect.w, py);
    ctx.stroke();
  }

  // Main axes
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1.4;
  if (yMin <= 0 && yMax >= 0) {
    const [, ay] = m.toPx(0, 0);
    ctx.beginPath();
    ctx.moveTo(rect.x, ay);
    ctx.lineTo(rect.x + rect.w, ay);
    ctx.stroke();
  }
  if (xMin <= 0 && xMax >= 0) {
    const [ax] = m.toPx(0, 0);
    ctx.beginPath();
    ctx.moveTo(ax, rect.y);
    ctx.lineTo(ax, rect.y + rect.h);
    ctx.stroke();
  }

  if (showNumbers) {
    const [, zeroY] = m.toPx(0, clamp(0, yMin, yMax));
    const [zeroX] = m.toPx(clamp(0, xMin, xMax), 0);
    const labelY = clamp(zeroY + 13, rect.y + 14, rect.y + rect.h - 4);
    const labelX = clamp(zeroX + 5, rect.x + 4, rect.x + rect.w - 30);
    const xLabelReserved = opts?.xLabel ? ctx.measureText(opts.xLabel).width + 24 : 14;

    ctx.textAlign = 'center';
    for (let gx = startX; gx <= xMax + 1e-6; gx += xStep) {
      if (Math.abs(gx) < 1e-6) continue;
      const [px] = m.toPx(gx, 0);
      if (px > rect.x + 14 && px < rect.x + rect.w - xLabelReserved) {
        ctx.fillText(Number(gx.toFixed(2)).toString(), px, labelY);
      }
    }
    ctx.textAlign = 'left';
    for (let gy = startY; gy <= yMax + 1e-6; gy += yStep) {
      if (Math.abs(gy) < 1e-6) continue;
      const [, py] = m.toPx(0, gy);
      if (py > rect.y + 14 && py < rect.y + rect.h - 14) {
        ctx.fillText(Number(gy.toFixed(2)).toString(), labelX, py - 3);
      }
    }
  }

  ctx.restore();

  if (opts?.xLabel) {
    ctx.save();
    const [, zeroY] = m.toPx(0, clamp(0, yMin, yMax));
    const xLabelY = clamp(zeroY + 13, rect.y + 14, rect.y + rect.h - 4);
    ctx.fillStyle = palette.secondary;
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(opts.xLabel, rect.x + rect.w - 6, xLabelY);
    ctx.restore();
  }
  if (opts?.yLabel) {
    ctx.save();
    ctx.fillStyle = palette.secondary;
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.yLabel, rect.x + 8, rect.y + 14);
    ctx.restore();
  }

  return m;
}

export function drawPlotCurve(
  ctx: CanvasRenderingContext2D,
  mapper: CoordMapper,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  color: string,
  lineWidth = 2.4,
  dashed = false,
  samples = 220
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(mapper.rect.x, mapper.rect.y, mapper.rect.w, mapper.rect.h);
  ctx.clip();

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([6, 5]);
  ctx.beginPath();
  let penDown = false;
  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    const y = fn(x);
    if (!Number.isFinite(y) || Math.abs(y) > 500) {
      penDown = false;
      continue;
    }
    const [px, py] = mapper.toPx(x, y);
    if (!penDown) {
      ctx.moveTo(px, py);
      penDown = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2,
  headLen = 9,
  label?: string
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const hl = Math.min(headLen, len * 0.45);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hl * Math.cos(ang - Math.PI / 6), y2 - hl * Math.sin(ang - Math.PI / 6));
  ctx.lineTo(x2 - hl * Math.cos(ang + Math.PI / 6), y2 - hl * Math.sin(ang + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x2 + Math.cos(ang) * 12, y2 + Math.sin(ang) * 12 + 4);
  }
  ctx.restore();
}

export function drawTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg: string,
  fg: string,
  border?: string,
  align: 'left' | 'center' | 'right' = 'left'
) {
  ctx.save();
  ctx.font = '600 11.5px Inter, system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 8;
  const w = metrics.width + padX * 2;
  const h = 22;
  let rx = x;
  if (align === 'center') rx = x - w / 2;
  if (align === 'right') rx = x - w;

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, y, w, h, 6);
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, rx + padX, y + h / 2);
  ctx.restore();
}

export function drawGlowDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpring(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  coils: number,
  amp: number,
  color: string,
  width = 2.2
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const lead = Math.min(18, len * 0.14);
  const bodyLen = len - lead * 2;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + ux * lead, y1 + uy * lead);
  const steps = coils * 2;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const dist = lead + t * bodyLen;
    const side = i % 2 === 1 ? amp : -amp;
    ctx.lineTo(x1 + ux * dist + nx * side, y1 + uy * dist + ny * side);
  }
  ctx.lineTo(x2 - ux * lead, y2 - uy * lead);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function drawBeaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fillRatio: number,
  liquidColor: string,
  palette: SimPalette
) {
  const ratio = clamp(fillRatio, 0.05, 0.92);
  const liqH = h * ratio;
  const liqY = y + h - liqH;
  ctx.save();
  // Liquid
  ctx.fillStyle = liquidColor;
  ctx.beginPath();
  ctx.roundRect(x + 2, liqY, w - 4, liqH - 2, [2, 2, 10, 10]);
  ctx.fill();
  // Meniscus highlight
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 4, liqY, w - 8, 3);
  // Glass outline
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x, y + h - 10);
  ctx.quadraticCurveTo(x, y + h, x + 10, y + h);
  ctx.lineTo(x + w - 10, y + h);
  ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - 10);
  ctx.lineTo(x + w, y + 6);
  ctx.lineTo(x + w + 4, y);
  ctx.stroke();

  // Graduations
  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    const gy = y + h - (h * 0.2 * i);
    ctx.beginPath();
    ctx.moveTo(x + 6, gy);
    ctx.lineTo(x + (i % 2 === 0 ? 18 : 12), gy);
    ctx.stroke();
  }
  ctx.restore();
}

export function wavelengthToHex(nm: number): string {
  const w = clamp(nm, 380, 740);
  let r = 0, g = 0, b = 0;
  if (w < 440) {
    r = -(w - 440) / 60;
    b = 1;
  } else if (w < 490) {
    g = (w - 440) / 50;
    b = 1;
  } else if (w < 510) {
    g = 1;
    b = -(w - 510) / 20;
  } else if (w < 580) {
    r = (w - 510) / 70;
    g = 1;
  } else if (w < 645) {
    r = 1;
    g = -(w - 645) / 65;
  } else {
    r = 1;
  }
  const toHex = (c: number) =>
    Math.round(clamp(c, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
