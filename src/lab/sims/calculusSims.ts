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

function evalCalcFn(kind: string, x: number): { y: number; dy: number } {
  if (kind === 'sine') {
    return { y: 2 * Math.sin(x), dy: 2 * Math.cos(x) };
  }
  if (kind === 'quad') {
    return { y: 0.45 * x * x - 0.5 * x - 0.5, dy: 0.9 * x - 0.5 };
  }
  return { y: 0.25 * x * x * x - 1.2 * x, dy: 0.75 * x * x - 1.2 };
}

function renderDerivativeTangent(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const fnKind = strParam(params, 'fn', 'cubic');
  const x0 = numParam(params, 'x0', 0.8);
  const h = numParam(params, 'h', 1.4);
  const showDeriv = boolParam(params, 'showDeriv', true);

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -4, 4, -3.5, 3.5, palette, { xLabel: 'x', yLabel: 'y' });

  if (showDeriv) {
    drawPlotCurve(ctx, map, (x) => evalCalcFn(fnKind, x).dy, -4, 4, palette.teal, 1.8, true);
  }
  drawPlotCurve(ctx, map, (x) => evalCalcFn(fnKind, x).y, -4, 4, palette.accent, 2.8);

  const p0 = evalCalcFn(fnKind, x0);
  const x1 = x0 + h;
  const p1 = evalCalcFn(fnKind, x1);
  const secantSlope = (p1.y - p0.y) / h;

  // True tangent line
  drawPlotCurve(
    ctx,
    map,
    (x) => p0.y + p0.dy * (x - x0),
    -4,
    4,
    palette.rose,
    2.0,
    false,
    40
  );
  // Secant line
  drawPlotCurve(
    ctx,
    map,
    (x) => p0.y + secantSlope * (x - x0),
    -4,
    4,
    palette.amber,
    2.2,
    false,
    40
  );

  const [px0, py0] = map.toPx(x0, p0.y);
  const [px1, py1] = map.toPx(x1, p1.y);
  const [pxCorner, pyCorner] = map.toPx(x1, p0.y);

  // Right triangle Δx, Δy
  ctx.save();
  ctx.strokeStyle = palette.amber;
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(px0, py0);
  ctx.lineTo(pxCorner, pyCorner);
  ctx.lineTo(px1, py1);
  ctx.stroke();
  ctx.restore();

  drawGlowDot(ctx, px0, py0, 5.5, palette.rose);
  drawGlowDot(ctx, px1, py1, 5, palette.amber);

  drawTag(ctx, 'Tiếp tuyến f\'(x₀)', rect.x + 12, rect.y + 10, palette.surface, palette.rose, palette.rose);
  drawTag(ctx, 'Cát tuyến Δy/Δx', rect.x + 12, rect.y + 38, palette.surface, palette.amber, palette.amber);
  if (showDeriv) {
    drawTag(ctx, 'Đường nét đứt: f\'(x)', rect.x + 12, rect.y + 66, palette.surface, palette.teal, palette.border);
  }

  return [
    { label: 'Hệ số góc cát tuyến', value: secantSlope.toFixed(3), tone: 'warning' },
    { label: "Đạo hàm đúng f'(x₀)", value: p0.dy.toFixed(3), tone: 'primary' },
    { label: 'Sai số |Cát - Tiếp|', value: Math.abs(secantSlope - p0.dy).toFixed(4), tone: Math.abs(secantSlope - p0.dy) < 0.08 ? 'success' : 'neutral' },
    { label: 'Bước nhảy h', value: h.toFixed(2), tone: 'neutral' },
  ];
}

function evalRiemannFn(kind: string, x: number): number {
  if (kind === 'parabola') return 0.35 * x * x + 0.4;
  if (kind === 'bell') return 2.6 * Math.exp(-0.35 * (x - 2.5) * (x - 2.5));
  return 1.6 + Math.sin(x);
}

function exactRiemannIntegral(kind: string, a: number, b: number): number {
  // High-precision Simpson quadrature
  const steps = 200;
  const h = (b - a) / steps;
  let sum = evalRiemannFn(kind, a) + evalRiemannFn(kind, b);
  for (let i = 1; i < steps; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * evalRiemannFn(kind, a + i * h);
  }
  return (sum * h) / 3;
}

function renderRiemannIntegral(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const fnKind = strParam(params, 'fn', 'wave');
  const method = strParam(params, 'method', 'mid');
  const n = Math.round(numParam(params, 'n', 8));
  const a = 0.2;
  const b = numParam(params, 'b', 4.5);

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -0.3, 6.0, -0.5, 4.2, palette, { xLabel: 'x', yLabel: 'f(x)' });

  const dx = (b - a) / n;
  let approx = 0;

  ctx.save();
  for (let i = 0; i < n; i++) {
    const xL = a + i * dx;
    const xR = xL + dx;
    const yL = evalRiemannFn(fnKind, xL);
    const yR = evalRiemannFn(fnKind, xR);
    const yM = evalRiemannFn(fnKind, (xL + xR) / 2);

    ctx.fillStyle = palette.isDark ? 'rgba(129, 140, 248, 0.26)' : 'rgba(79, 95, 168, 0.20)';
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.2;

    if (method === 'trap') {
      approx += 0.5 * (yL + yR) * dx;
      const [pxL, pyL] = map.toPx(xL, yL);
      const [pxR, pyR] = map.toPx(xR, yR);
      const [, py0] = map.toPx(xL, 0);
      ctx.beginPath();
      ctx.moveTo(pxL, py0);
      ctx.lineTo(pxL, pyL);
      ctx.lineTo(pxR, pyR);
      ctx.lineTo(pxR, py0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      const sampleY = method === 'left' ? yL : method === 'right' ? yR : yM;
      approx += sampleY * dx;
      const [pxL, pyTop] = map.toPx(xL, sampleY);
      const [pxR, py0] = map.toPx(xR, 0);
      ctx.fillRect(pxL, pyTop, pxR - pxL, py0 - pyTop);
      ctx.strokeRect(pxL, pyTop, pxR - pxL, py0 - pyTop);
    }
  }
  ctx.restore();

  drawPlotCurve(ctx, map, (x) => evalRiemannFn(fnKind, x), -0.3, 6.0, palette.rose, 2.6);

  const exact = exactRiemannIntegral(fnKind, a, b);
  const err = Math.abs(approx - exact);

  return [
    { label: 'Tổng xấp xỉ', value: approx.toFixed(4), tone: 'primary' },
    { label: 'Tích phân đúng', value: exact.toFixed(4), tone: 'success' },
    { label: 'Sai số tuyệt đối', value: err.toFixed(4), tone: err < 0.05 ? 'success' : 'warning' },
    { label: 'Độ rộng Δx', value: dx.toFixed(3), tone: 'neutral' },
  ];
}

function evalFtcFn(kind: string, t: number): number {
  if (kind === 'linear') return 0.7 * t - 1.4;
  if (kind === 'pulse') return 2.1 * Math.sin(t) * Math.exp(-0.14 * t);
  return 1.8 * Math.cos(0.9 * t);
}

function renderFtcArea(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const kind = strParam(params, 'fn', 'cos');
  const autoSweep = boolParam(params, 'autoSweep', true);
  const sliderX = numParam(params, 'xMax', 3.2);
  const xCur = autoSweep ? 0.4 + ((time * 0.85) % 5.6) : sliderX;

  const topRect = { x: 24, y: 18, w: width - 48, h: (height - 54) * 0.48 };
  const botRect = { x: 24, y: topRect.y + topRect.h + 22, w: width - 48, h: (height - 54) * 0.48 };

  const topMap = drawGridAxes(ctx, topRect, 0, 6.2, -2.5, 2.5, palette, { xLabel: 't', yLabel: 'f(t)' });
  const botMap = drawGridAxes(ctx, botRect, 0, 6.2, -3.5, 3.5, palette, { xLabel: 'x', yLabel: 'F(x) = ∫ f(t)dt' });

  // Fill positive/negative accumulated area
  const steps = 120;
  let accum = 0;
  const fValues: Array<[number, number]> = [];
  const stepX = xCur / steps;
  for (let i = 0; i <= steps; i++) {
    const t = i * stepX;
    const val = evalFtcFn(kind, t);
    if (i > 0) {
      accum += 0.5 * (evalFtcFn(kind, t - stepX) + val) * stepX;
    }
    fValues.push([t, accum]);
  }

  for (let i = 0; i < steps; i++) {
    const t0 = i * stepX;
    const t1 = (i + 1) * stepX;
    const v0 = evalFtcFn(kind, t0);
    const v1 = evalFtcFn(kind, t1);
    const [p0x, p0y] = topMap.toPx(t0, v0);
    const [p1x, p1y] = topMap.toPx(t1, v1);
    const [, yZero] = topMap.toPx(t0, 0);
    ctx.fillStyle = (v0 + v1) >= 0 ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.28)';
    ctx.beginPath();
    ctx.moveTo(p0x, yZero);
    ctx.lineTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p1x, yZero);
    ctx.closePath();
    ctx.fill();
  }

  drawPlotCurve(ctx, topMap, (t) => evalFtcFn(kind, t), 0, 6.2, palette.accent, 2.5);

  // Bottom F(x) curve over full domain
  const fullSteps = 160;
  const dxFull = 6.2 / fullSteps;
  let totalF = 0;
  const allPts: Array<[number, number]> = [[0, 0]];
  for (let i = 1; i <= fullSteps; i++) {
    const t0 = (i - 1) * dxFull;
    const t1 = i * dxFull;
    totalF += 0.5 * (evalFtcFn(kind, t0) + evalFtcFn(kind, t1)) * dxFull;
    allPts.push([t1, totalF]);
  }

  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  allPts.forEach(([x, y], idx) => {
    const [px, py] = botMap.toPx(x, y);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  fValues.forEach(([x, y], idx) => {
    const [px, py] = botMap.toPx(x, y);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();

  const curFx = evalFtcFn(kind, xCur);
  const [tx, ty] = topMap.toPx(xCur, curFx);
  const [bx, by] = botMap.toPx(xCur, accum);

  // Tangent on F(x) with slope curFx
  const [tanX1, tanY1] = botMap.toPx(xCur - 0.7, accum - 0.7 * curFx);
  const [tanX2, tanY2] = botMap.toPx(xCur + 0.7, accum + 0.7 * curFx);
  ctx.save();
  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tanX1, tanY1);
  ctx.lineTo(tanX2, tanY2);
  ctx.stroke();
  ctx.restore();

  drawGlowDot(ctx, tx, ty, 5, palette.accent);
  drawGlowDot(ctx, bx, by, 5, palette.rose);

  return [
    { label: 'Mốc cận x', value: xCur.toFixed(2), tone: 'neutral' },
    { label: 'Giá trị f(x) = F\'(x)', value: curFx.toFixed(3), tone: curFx >= 0 ? 'success' : 'danger' },
    { label: 'Diện tích F(x)', value: accum.toFixed(3), tone: 'primary' },
  ];
}

function evalTaylorExact(kind: string, x: number): number {
  if (kind === 'cos') return Math.cos(x);
  if (kind === 'exp') return Math.exp(x);
  if (kind === 'geom') return Math.abs(1 - x) < 0.03 ? NaN : 1 / (1 - x);
  return Math.sin(x);
}

function evalTaylorPoly(kind: string, deg: number, x: number): number {
  let sum = 0;
  let fact = 1;
  for (let k = 0; k <= deg; k++) {
    if (k > 0) fact *= k;
    if (kind === 'sin') {
      if (k % 2 === 1) {
        const sign = ((k - 1) / 2) % 2 === 0 ? 1 : -1;
        sum += sign * (Math.pow(x, k) / fact);
      }
    } else if (kind === 'cos') {
      if (k % 2 === 0) {
        const sign = (k / 2) % 2 === 0 ? 1 : -1;
        sum += sign * (Math.pow(x, k) / fact);
      }
    } else if (kind === 'exp') {
      sum += Math.pow(x, k) / fact;
    } else {
      sum += Math.pow(x, k);
    }
  }
  return sum;
}

function renderTaylorSeries(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const kind = strParam(params, 'fn', 'sin');
  const degree = Math.round(numParam(params, 'degree', 3));
  const evalX = numParam(params, 'evalX', 1.8);

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -4.2, 4.2, -3.5, 4.5, palette, { xLabel: 'x', yLabel: 'y' });

  if (kind === 'geom') {
    const [ax1] = map.toPx(-1, 0);
    const [ax2] = map.toPx(1, 0);
    ctx.save();
    ctx.fillStyle = palette.isDark ? 'rgba(52, 211, 153, 0.07)' : 'rgba(5, 150, 105, 0.07)';
    ctx.fillRect(ax1, rect.y, ax2 - ax1, rect.h);
    ctx.restore();
  }

  drawPlotCurve(ctx, map, (x) => evalTaylorExact(kind, x), -4.2, 4.2, palette.secondary, 2.2, true);
  drawPlotCurve(ctx, map, (x) => evalTaylorPoly(kind, degree, x), -4.2, 4.2, palette.accent, 2.8);

  const exactVal = evalTaylorExact(kind, evalX);
  const approxVal = evalTaylorPoly(kind, degree, evalX);
  const [px, pyExact] = map.toPx(evalX, clamp(Number.isFinite(exactVal) ? exactVal : 0, -3.5, 4.5));
  const [, pyApprox] = map.toPx(evalX, clamp(approxVal, -3.5, 4.5));

  ctx.save();
  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, pyExact);
  ctx.lineTo(px, pyApprox);
  ctx.stroke();
  ctx.restore();

  drawGlowDot(ctx, px, pyExact, 4.5, palette.teal);
  drawGlowDot(ctx, px, pyApprox, 4.5, palette.accent);

  drawTag(ctx, `Nét đứt: hàm gốc`, rect.x + 12, rect.y + 10, palette.surface, palette.secondary, palette.border);
  drawTag(ctx, `Đa thức Taylor bậc ${degree}`, rect.x + 12, rect.y + 38, palette.surface, palette.accent, palette.accent);

  const err = Number.isFinite(exactVal) ? Math.abs(exactVal - approxVal) : Infinity;

  return [
    { label: 'Giá trị đúng f(x)', value: Number.isFinite(exactVal) ? exactVal.toFixed(4) : '∞', tone: 'success' },
    { label: `Đa thức P_${degree}(x)`, value: approxVal.toFixed(4), tone: 'primary' },
    { label: 'Sai số |f - P|', value: Number.isFinite(err) ? err.toFixed(4) : 'Phân kỳ', tone: err < 0.05 ? 'success' : 'warning' },
  ];
}

function renderLimitsEpsDelta(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const kind = strParam(params, 'fn', 'sinc');
  const eps = numParam(params, 'eps', 0.4);
  const delta = numParam(params, 'delta', 0.7);

  const x0 = kind === 'sinc' ? 0 : kind === 'hole' ? 1 : 1.5;
  const evalFn = (x: number) => {
    if (kind === 'sinc') {
      if (Math.abs(x) < 1e-4) return NaN;
      return Math.sin(2 * x) / x;
    }
    if (kind === 'hole') {
      if (Math.abs(x - 1) < 1e-4) return NaN;
      return (x * x - 1) / (x - 1);
    }
    return 0.5 * x * x + 0.6;
  };
  const limitL = kind === 'sinc' ? 2 : kind === 'hole' ? 2 : 0.5 * 1.5 * 1.5 + 0.6;

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -2.5, 3.8, -0.8, 4.2, palette, { xLabel: 'x', yLabel: 'f(x)' });

  // Check if all samples in (x0-delta, x0+delta) stay within (L-eps, L+eps)
  let satisfied = true;
  for (let i = -40; i <= 40; i++) {
    if (i === 0) continue;
    const tx = x0 + (i / 40) * delta;
    const ty = evalFn(tx);
    if (Number.isFinite(ty) && Math.abs(ty - limitL) >= eps) {
      satisfied = false;
      break;
    }
  }

  // Bands
  const [pxL, pyTop] = map.toPx(x0 - delta, limitL + eps);
  const [pxR, pyBot] = map.toPx(x0 + delta, limitL - eps);
  ctx.save();
  ctx.fillStyle = palette.isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(2, 132, 199, 0.08)';
  ctx.fillRect(rect.x, pyTop, rect.w, pyBot - pyTop);
  ctx.fillStyle = palette.isDark ? 'rgba(251, 191, 36, 0.1)' : 'rgba(217, 119, 6, 0.1)';
  ctx.fillRect(pxL, rect.y, pxR - pxL, rect.h);

  // Target box
  ctx.strokeStyle = satisfied ? palette.teal : palette.rose;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(pxL, pyTop, pxR - pxL, pyBot - pyTop);
  ctx.restore();

  drawPlotCurve(ctx, map, evalFn, -2.5, 3.8, palette.accent, 2.8);

  const [px0, pyL] = map.toPx(x0, limitL);
  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(px0, pyL, 5.5, 0, Math.PI * 2);
  if (kind === 'smooth') {
    ctx.fillStyle = palette.accent;
    ctx.fill();
  } else {
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  drawTag(
    ctx,
    satisfied ? 'Đạt điều kiện ε–δ (Hộp khóa thành công)' : 'Chưa đạt: Đồ thị vượt khỏi dải ±ε!',
    rect.x + 12,
    rect.y + 12,
    palette.surface,
    satisfied ? palette.teal : palette.rose,
    satisfied ? palette.teal : palette.rose
  );

  return [
    { label: 'Giới hạn L', value: limitL.toFixed(3), tone: 'primary' },
    { label: 'Dung sai ε', value: `±${eps.toFixed(2)}`, tone: 'neutral' },
    { label: 'Khoảng δ', value: `±${delta.toFixed(2)}`, tone: 'neutral' },
    { label: 'Trạng thái hộp', value: satisfied ? 'Hợp lệ' : 'Tràn biên', tone: satisfied ? 'success' : 'danger' },
  ];
}

function evalSolidRadius(profile: string, x: number): number {
  if (profile === 'cone') return 0.42 * x;
  if (profile === 'vase') return 1.0 + 0.45 * Math.sin(1.4 * x);
  return Math.sqrt(Math.max(0, x));
}

function renderSolidRevolution(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const profile = strParam(params, 'profile', 'horn');
  const disks = Math.round(numParam(params, 'disks', 12));
  const b = numParam(params, 'b', 3.8);
  const tilt = numParam(params, 'tilt', 0.45);

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -0.4, 5.0, -2.5, 2.5, palette, { xLabel: 'x', yLabel: 'y' });

  const dx = b / disks;
  let approxVol = 0;

  // Draw disks back to front
  for (let i = 0; i < disks; i++) {
    const x0 = i * dx;
    const x1 = x0 + dx;
    const r = evalSolidRadius(profile, x0 + dx * 0.5);
    approxVol += Math.PI * r * r * dx;

    const [px0, pyTop] = map.toPx(x0, r);
    const [px1, pyBot] = map.toPx(x1, -r);
    const [, pyMid] = map.toPx(x0, 0);
    const radY = Math.abs(pyMid - pyTop);
    const radX = Math.max(4, radY * tilt);

    ctx.save();
    ctx.fillStyle = palette.isDark ? 'rgba(129, 140, 248, 0.24)' : 'rgba(79, 95, 168, 0.20)';
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.2;

    // Cylinder slice body
    ctx.beginPath();
    ctx.ellipse(px0, pyMid, radX, radY, 0, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.lineTo(px1, pyTop);
    ctx.ellipse(px1, pyMid, radX, radY, 0, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(px0, pyBot);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front face
    ctx.fillStyle = palette.isDark ? 'rgba(129, 140, 248, 0.35)' : 'rgba(79, 95, 168, 0.30)';
    ctx.beginPath();
    ctx.ellipse(px1, pyMid, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawPlotCurve(ctx, map, (x) => (x <= b ? evalSolidRadius(profile, x) : NaN), 0, 5.0, palette.rose, 2.6);
  drawPlotCurve(ctx, map, (x) => (x <= b ? -evalSolidRadius(profile, x) : NaN), 0, 5.0, palette.rose, 1.6, true);

  // Exact integral
  let exactVol = 0;
  const fine = 200;
  const fdx = b / fine;
  for (let i = 0; i < fine; i++) {
    const r = evalSolidRadius(profile, (i + 0.5) * fdx);
    exactVol += Math.PI * r * r * fdx;
  }

  return [
    { label: 'Thể tích đĩa ΣV', value: approxVol.toFixed(2), unit: 'đvtt', tone: 'primary' },
    { label: 'Thể tích chính xác', value: exactVol.toFixed(2), unit: 'đvtt', tone: 'success' },
    { label: 'Số lát đĩa n', value: String(disks), tone: 'neutral' },
  ];
}

function evalGradSurface(surface: string, x: number, y: number): { z: number; gx: number; gy: number } {
  if (surface === 'twin') {
    const a = (x - 1.2) * (x - 1.2) + (y - 0.6) * (y - 0.6);
    const b = (x + 1.2) * (x + 1.2) + (y + 0.6) * (y + 0.6);
    const e1 = -1.6 * Math.exp(-0.7 * a);
    const e2 = -1.2 * Math.exp(-0.7 * b);
    const z = 0.08 * (x * x + y * y) + e1 + e2 + 1.8;
    const gx = 0.16 * x - 1.4 * (x - 1.2) * e1 - 1.4 * (x + 1.2) * e2;
    const gy = 0.16 * y - 1.4 * (y - 0.6) * e1 - 1.4 * (y + 0.6) * e2;
    return { z, gx, gy };
  }
  const z = 0.25 * (x * x) + 1.15 * (y * y);
  return { z, gx: 0.5 * x, gy: 2.3 * y };
}

function renderGradientDescent(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, pointer, state, playing, dt } = sim;
  const surface = strParam(params, 'surface', 'bowl');
  const lr = numParam(params, 'lr', 0.12);
  const momentum = numParam(params, 'momentum', 0.25);

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -3, 3, -2.2, 2.2, palette, { xLabel: 'x', yLabel: 'y' });

  if (state.gdSurface !== surface) {
    state.gdSurface = surface;
    state.gdX = -2.3;
    state.gdY = 1.6;
    state.gdVx = 0;
    state.gdVy = 0;
    state.gdTrail = [[-2.3, 1.6]];
    state.gdStep = 0;
    state.gdTimer = 0;
  }

  if (pointer.clicked && pointer.inside) {
    const [wx, wy] = map.toWorld(pointer.x, pointer.y);
    state.gdX = clamp(wx, -2.9, 2.9);
    state.gdY = clamp(wy, -2.1, 2.1);
    state.gdVx = 0;
    state.gdVy = 0;
    state.gdTrail = [[state.gdX as number, state.gdY as number]];
    state.gdStep = 0;
  }

  // Draw contour background heatmap using grid cells
  const cols = 48;
  const rows = 36;
  const cw = rect.w / cols;
  const ch = rect.h / rows;
  ctx.save();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = rect.x + (c + 0.5) * cw;
      const py = rect.y + (r + 0.5) * ch;
      const [wx, wy] = map.toWorld(px, py);
      const { z } = evalGradSurface(surface, wx, wy);
      const norm = clamp(z / 4.0, 0, 1);
      if (palette.isDark) {
        const l = Math.round(18 + norm * 32);
        ctx.fillStyle = `hsl(230, 35%, ${l}%)`;
      } else {
        const l = Math.round(97 - norm * 28);
        ctx.fillStyle = `hsl(225, 58%, ${l}%)`;
      }
      ctx.fillRect(rect.x + c * cw, rect.y + r * ch, cw + 0.8, ch + 0.8);
    }
  }
  ctx.restore();

  // Re-draw subtle grid on top
  drawGridAxes(ctx, rect, -3, 3, -2.2, 2.2, palette, { xLabel: 'x', yLabel: 'y' });

  let bx = state.gdX as number;
  let by = state.gdY as number;
  let vx = state.gdVx as number;
  let vy = state.gdVy as number;
  const trail = state.gdTrail as Array<[number, number]>;

  if (playing) {
    state.gdTimer = ((state.gdTimer as number) || 0) + dt;
    if ((state.gdTimer as number) >= 0.08) {
      state.gdTimer = 0;
      const { gx, gy } = evalGradSurface(surface, bx, by);
      vx = momentum * vx - lr * gx;
      vy = momentum * vy - lr * gy;
      bx = clamp(bx + vx, -3, 3);
      by = clamp(by + vy, -2.2, 2.2);
      state.gdX = bx;
      state.gdY = by;
      state.gdVx = vx;
      state.gdVy = vy;
      state.gdStep = ((state.gdStep as number) || 0) + 1;
      trail.push([bx, by]);
      if (trail.length > 140) trail.shift();
    }
  }

  // Draw trail
  ctx.save();
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  trail.forEach(([tx, ty], i) => {
    const [px, py] = map.toPx(tx, ty);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();

  const cur = evalGradSurface(surface, bx, by);
  const [bpx, bpy] = map.toPx(bx, by);
  const gradMag = Math.hypot(cur.gx, cur.gy);
  const [apx, apy] = map.toPx(bx - cur.gx * 0.3, by - cur.gy * 0.3);
  drawArrow(ctx, bpx, bpy, apx, apy, palette.rose, 2.2, 8, '-∇f');
  drawGlowDot(ctx, bpx, bpy, 6.5, palette.amber);

  drawTag(ctx, 'Nhấp bất kỳ trên bản đồ để thả bóng lại', rect.x + 12, rect.y + 10, palette.surface, palette.text, palette.border);

  return [
    { label: 'Giá trị f(x, y)', value: cur.z.toFixed(3), tone: 'primary' },
    { label: 'Độ dốc |∇f|', value: gradMag.toFixed(3), tone: gradMag < 0.08 ? 'success' : 'warning' },
    { label: 'Số bước lặp', value: String(state.gdStep || 0), tone: 'neutral' },
  ];
}

function renderFourierEpicycles(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time, state } = sim;
  const wave = strParam(params, 'wave', 'square');
  const harmonics = Math.round(numParam(params, 'harmonics', 5));
  const freq = numParam(params, 'freq', 1.0);

  const cx = Math.min(width * 0.27, 175);
  const cy = height * 0.5;
  const baseR = Math.min(cx * 0.56, height * 0.24);
  const theta = time * freq * 1.9;

  if (state.fourWave !== wave || state.fourN !== harmonics) {
    state.fourWave = wave;
    state.fourN = harmonics;
    state.fourPath = [];
  }

  let x = cx;
  let y = cy;

  ctx.save();
  for (let i = 0; i < harmonics; i++) {
    let n = i + 1;
    let radius = 0;
    if (wave === 'square') {
      n = 2 * i + 1;
      radius = baseR * (4 / (n * Math.PI));
    } else if (wave === 'saw') {
      n = i + 1;
      const sign = n % 2 === 0 ? -1 : 1;
      radius = sign * baseR * (2 / (n * Math.PI));
    } else {
      n = 2 * i + 1;
      const sign = i % 2 === 0 ? 1 : -1;
      radius = sign * baseR * (8 / (Math.PI * Math.PI * n * n));
    }

    const prevX = x;
    const prevY = y;
    const angle = n * theta;
    x += Math.abs(radius) * Math.cos(angle) * Math.sign(radius);
    y += Math.abs(radius) * Math.sin(angle) * Math.sign(radius);

    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(prevX, prevY, Math.abs(radius), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();

  const waveStartX = cx + baseR * 1.55;
  const trace = state.fourPath as number[];
  if (sim.playing || trace.length === 0) {
    trace.unshift(y);
    if (trace.length > 260) trace.pop();
  }

  // Connecting horizontal line
  ctx.save();
  ctx.strokeStyle = palette.rose;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(waveStartX, trace[0]);
  ctx.stroke();
  ctx.restore();

  // Axis for wave
  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.beginPath();
  ctx.moveTo(waveStartX, cy);
  ctx.lineTo(width - 20, cy);
  ctx.stroke();

  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const dx = Math.max(1.2, (width - 24 - waveStartX) / 220);
  trace.forEach((wy, idx) => {
    const wx = waveStartX + idx * dx;
    if (wx > width - 18) return;
    if (idx === 0) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  });
  ctx.stroke();
  ctx.restore();

  drawGlowDot(ctx, x, y, 5, palette.rose);
  drawGlowDot(ctx, waveStartX, trace[0], 4.5, palette.teal);

  return [
    { label: 'Số vòng điều hòa', value: String(harmonics), tone: 'primary' },
    { label: 'Biên độ tức thời', value: ((cy - y) / baseR).toFixed(3), tone: 'neutral' },
    { label: 'Tần số quay', value: `${freq.toFixed(1)}×`, tone: 'neutral' },
  ];
}

function evalOdeSlope(ode: string, x: number, y: number): number {
  if (ode === 'cooling') return -0.6 * (y - 0.5);
  if (ode === 'spiral') return Math.sin(x) - 0.35 * y;
  return 0.8 * y * (1 - y / 2.5);
}

function renderOdeSlopeField(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, pointer, state } = sim;
  const ode = strParam(params, 'ode', 'logistic');
  const y0Param = numParam(params, 'y0', 0.4);
  const density = Math.round(numParam(params, 'density', 16));

  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -0.5, 6.5, -2.8, 3.6, palette, { xLabel: 't', yLabel: 'y(t)' });

  if (state.odeMode !== ode || state.odeY0 !== y0Param) {
    state.odeMode = ode;
    state.odeY0 = y0Param;
    state.odeSeedX = 0;
    state.odeSeedY = y0Param;
  }

  if (pointer.clicked && pointer.inside) {
    const [wx, wy] = map.toWorld(pointer.x, pointer.y);
    state.odeSeedX = clamp(wx, 0, 6);
    state.odeSeedY = clamp(wy, -2.6, 3.4);
  }

  const seedX = state.odeSeedX as number;
  const seedY = state.odeSeedY as number;

  // Draw slope dashes
  ctx.save();
  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 1.3;
  for (let i = 0; i <= density; i++) {
    for (let j = 0; j <= Math.round(density * 0.75); j++) {
      const wx = -0.2 + (6.4 * i) / density;
      const wy = -2.5 + (5.9 * j) / Math.round(density * 0.75);
      const slope = evalOdeSlope(ode, wx, wy);
      const [px, py] = map.toPx(wx, wy);
      const ang = Math.atan(slope * (map.scaleY / map.scaleX));
      const len = 8;
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang) * len, py + Math.sin(ang) * len);
      ctx.lineTo(px + Math.cos(ang) * len, py - Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Integrate forward & backward with RK4
  const integrate = (dir: 1 | -1) => {
    const pts: Array<[number, number]> = [[seedX, seedY]];
    let x = seedX;
    let y = seedY;
    const h = 0.05 * dir;
    for (let step = 0; step < 140; step++) {
      const k1 = evalOdeSlope(ode, x, y);
      const k2 = evalOdeSlope(ode, x + h / 2, y + (h * k1) / 2);
      const k3 = evalOdeSlope(ode, x + h / 2, y + (h * k2) / 2);
      const k4 = evalOdeSlope(ode, x + h, y + h * k3);
      x += h;
      y += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
      if (x < -0.5 || x > 6.5 || y < -3.5 || y > 4.2) break;
      pts.push([x, y]);
    }
    return pts;
  };

  const fwd = integrate(1);
  const bwd = integrate(-1).reverse();
  const curve = [...bwd, ...fwd.slice(1)];

  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  curve.forEach(([cx, cy], idx) => {
    const [px, py] = map.toPx(cx, cy);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();

  const [spx, spy] = map.toPx(seedX, seedY);
  drawGlowDot(ctx, spx, spy, 5.5, palette.rose);
  drawTag(ctx, 'Nhấp bất kỳ trên đồ thị để đặt điều kiện đầu', rect.x + 12, rect.y + 10, palette.surface, palette.text, palette.border);

  const endY = fwd[fwd.length - 1]?.[1] ?? seedY;
  return [
    { label: 'Điểm đầu (t₀, y₀)', value: `(${seedX.toFixed(1)}, ${seedY.toFixed(2)})`, tone: 'primary' },
    { label: 'Độ dốc tại điểm đầu', value: evalOdeSlope(ode, seedX, seedY).toFixed(3), tone: 'neutral' },
    { label: 'Xu hướng y cuối', value: endY.toFixed(2), tone: 'success' },
  ];
}

function renderParametricCycloid(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const R = numParam(params, 'radius', 1.0);
  const raceMode = boolParam(params, 'raceMode', true);
  const showVec = boolParam(params, 'showVectors', true);

  if (!raceMode) {
    const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
    const map = drawGridAxes(ctx, rect, -0.5, 8.2, -0.4, 3.2, palette, { xLabel: 'x (m)', yLabel: 'y (m)' });
    const theta = (time * 1.4) % (2 * Math.PI + 0.5);
    const cx = R * theta;
    const cy = R;

    // Trace cycloid up to theta
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (theta * i) / 120;
      const [px, py] = map.toPx(R * (t - Math.sin(t)), R * (1 - Math.cos(t)));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const [wpx, wpy] = map.toPx(cx, cy);
    const [rx] = map.toPx(cx + R, cy);
    const rPx = Math.abs(rx - wpx);
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wpx, wpy, rPx, 0, Math.PI * 2);
    ctx.stroke();

    const ptX = R * (theta - Math.sin(theta));
    const ptY = R * (1 - Math.cos(theta));
    const [ppx, ppy] = map.toPx(ptX, ptY);
    ctx.beginPath();
    ctx.moveTo(wpx, wpy);
    ctx.lineTo(ppx, ppy);
    ctx.stroke();

    if (showVec) {
      const vx = R * (1 - Math.cos(theta));
      const vy = R * Math.sin(theta);
      const [vax, vay] = map.toPx(ptX + vx * 0.45, ptY + vy * 0.45);
      drawArrow(ctx, ppx, ppy, vax, vay, palette.rose, 2.2, 8, 'v');
    }
    drawGlowDot(ctx, ppx, ppy, 5.5, palette.rose);
    ctx.restore();

    return [
      { label: 'Góc lăn θ', value: `${((theta * 180) / Math.PI).toFixed(0)}°`, tone: 'primary' },
      { label: 'Độ cao điểm P', value: `${ptY.toFixed(2)} m`, tone: 'neutral' },
      { label: 'Tốc độ tại P', value: `${(2 * R * Math.abs(Math.sin(theta / 2))).toFixed(2)}`, tone: 'success' },
    ];
  }

  // Brachistochrone 2-ball race
  const rect = { x: 24, y: 24, w: width - 48, h: height - 48 };
  const endX = Math.PI * R;
  const endY = -2 * R;
  const map = drawGridAxes(ctx, rect, -0.3, endX + 0.5, endY - 0.4, 0.4, palette, { xLabel: 'x (m)', yLabel: 'y (m)' });

  // Draw straight ramp and cycloid ramp
  ctx.save();
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 2.6;
  const [sx0, sy0] = map.toPx(0, 0);
  const [sx1, sy1] = map.toPx(endX, endY);
  ctx.beginPath();
  ctx.moveTo(sx0, sy0);
  ctx.lineTo(sx1, sy1);
  ctx.stroke();

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const th = (Math.PI * i) / 100;
    const [px, py] = map.toPx(R * (th - Math.sin(th)), -R * (1 - Math.cos(th)));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const g = 9.81;
  // Exact travel times
  const tCycloid = Math.PI * Math.sqrt(R / g);
  const slopeLen = Math.hypot(endX, Math.abs(endY));
  const accelLine = (g * Math.abs(endY)) / slopeLen;
  const tLine = Math.sqrt((2 * slopeLen) / accelLine);

  const cycle = tLine + 0.9;
  const localT = time % cycle;

  // Cycloid theta grows linearly with t: th = t * sqrt(g/R)
  const thCur = clamp(localT * Math.sqrt(g / R), 0, Math.PI);
  const cycX = R * (thCur - Math.sin(thCur));
  const cycY = -R * (1 - Math.cos(thCur));

  // Straight line s = 0.5 * a * t^2
  const sFrac = clamp((0.5 * accelLine * localT * localT) / slopeLen, 0, 1);
  const linX = endX * sFrac;
  const linY = endY * sFrac;

  const [cpx, cpy] = map.toPx(cycX, cycY);
  const [lpx, lpy] = map.toPx(linX, linY);

  drawGlowDot(ctx, lpx, lpy, 6.5, palette.amber);
  drawGlowDot(ctx, cpx, cpy, 7, palette.accent);

  drawTag(ctx, `Đường Cycloid (về đích: ${tCycloid.toFixed(2)}s)`, rect.x + 12, rect.y + 12, palette.surface, palette.accent, palette.accent);
  drawTag(ctx, `Đường thẳng (về đích: ${tLine.toFixed(2)}s)`, rect.x + 12, rect.y + 40, palette.surface, palette.amber, palette.amber);

  return [
    { label: 'Thời gian Cycloid', value: `${tCycloid.toFixed(3)} s`, tone: 'success' },
    { label: 'Thời gian Đường thẳng', value: `${tLine.toFixed(3)} s`, tone: 'warning' },
    { label: 'Nhanh hơn', value: `${(((tLine - tCycloid) / tLine) * 100).toFixed(1)}%`, tone: 'primary' },
  ];
}

function evalNewtonFn(kind: string, x: number): { y: number; dy: number } {
  if (kind === 'cosx') {
    return { y: Math.cos(x) - x, dy: -Math.sin(x) - 1 };
  }
  if (kind === 'sqrt2') {
    return { y: x * x - 2, dy: 2 * x };
  }
  return { y: 0.35 * (x * x * x - 2 * x - 2), dy: 0.35 * (3 * x * x - 2) };
}

function renderNewtonRaphson(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const kind = strParam(params, 'fn', 'cubic');
  const x0 = numParam(params, 'x0', 2.6);
  const steps = Math.round(numParam(params, 'steps', 3));

  const rect = { x: 26, y: 24, w: width - 52, h: height - 48 };
  const map = drawGridAxes(ctx, rect, -2.5, 3.6, -2.5, 4.0, palette, {
    xLabel: 'x',
    yLabel: 'f(x)',
  });

  drawPlotCurve(ctx, map, (x) => evalNewtonFn(kind, x).y, -2.5, 3.6, palette.accent, 2.8);

  const xs: number[] = [x0];
  let cur = x0;
  for (let i = 0; i < steps; i++) {
    const { y, dy } = evalNewtonFn(kind, cur);
    const safeDy = Math.abs(dy) < 0.04 ? (dy >= 0 ? 0.04 : -0.04) : dy;
    const next = clamp(cur - y / safeDy, -4, 4.5);
    xs.push(next);
    cur = next;
  }

  for (let i = 0; i < xs.length - 1; i++) {
    const xi = xs[i];
    const xNext = xs[i + 1];
    const yi = evalNewtonFn(kind, xi).y;
    const [px0, py0] = map.toPx(xi, 0);
    const [pxy, pyy] = map.toPx(xi, yi);
    const [pxNext, pyNext] = map.toPx(xNext, 0);

    // Vertical drop to curve
    ctx.save();
    ctx.strokeStyle = palette.amber;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(pxy, pyy);
    ctx.stroke();

    // Tangent line to x_{n+1}
    ctx.setLineDash([]);
    ctx.strokeStyle = i === xs.length - 2 ? palette.rose : palette.teal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pxy, pyy);
    ctx.lineTo(pxNext, pyNext);
    ctx.stroke();
    ctx.restore();

    drawGlowDot(ctx, pxy, pyy, 4.5, palette.amber);
    drawGlowDot(ctx, px0, py0, 4, palette.teal);
  }

  const last = xs[xs.length - 1];
  const [lx, ly] = map.toPx(last, 0);
  drawGlowDot(ctx, lx, ly, 6.5, palette.rose);
  const err = Math.abs(evalNewtonFn(kind, last).y);

  drawTag(
    ctx,
    `x₀=${x0.toFixed(2)} → xₙ=${last.toFixed(4)}`,
    rect.x + 12,
    rect.y + 10,
    palette.surface,
    palette.rose,
    palette.rose
  );

  return [
    { label: 'Nghiệm xấp xỉ xₙ', value: last.toFixed(5), tone: 'primary' },
    { label: 'Sai số |f(xₙ)|', value: err < 0.0001 ? '< 10⁻⁴' : err.toFixed(4), tone: err < 0.01 ? 'success' : 'warning' },
    { label: 'Số bước tiếp tuyến', value: `${steps} bước`, tone: 'neutral' },
  ];
}

function stepLorenz(x: number, y: number, z: number, rho: number, dt: number): [number, number, number] {
  const sigma = 10;
  const beta = 8 / 3;
  const dx = sigma * (y - x);
  const dy = x * (rho - z) - y;
  const dz = x * y - beta * z;
  return [x + dx * dt, y + dy * dt, z + dz * dt];
}

function renderLorenzChaos(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const rho = numParam(params, 'rho', 28);
  const delta = numParam(params, 'delta', 0.02);
  const yawDeg = numParam(params, 'yaw', 35);

  const yaw = (yawDeg * Math.PI) / 180;
  const totalSteps = Math.min(700, 120 + Math.floor(time * 90));
  const h = 0.012;

  const tr1: Array<[number, number, number]> = [[1.0, 1.0, 1.0]];
  const tr2: Array<[number, number, number]> = [[1.0 + delta, 1.0, 1.0]];
  for (let i = 0; i < totalSteps; i++) {
    const p1 = tr1[tr1.length - 1];
    const p2 = tr2[tr2.length - 1];
    tr1.push(stepLorenz(p1[0], p1[1], p1[2], rho, h));
    tr2.push(stepLorenz(p2[0], p2[1], p2[2], rho, h));
  }

  const cx = width * 0.5;
  const cy = height * 0.86;
  const sc = Math.min(width / 58, height / 56);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const project = (pt: [number, number, number]): [number, number] => [
    cx + (pt[0] * cosY - pt[1] * sinY) * sc,
    cy - pt[2] * sc + (pt[0] * sinY + pt[1] * cosY) * 0.18 * sc,
  ];

  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  const drawTrail = (pts: Array<[number, number, number]>, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const [px, py] = project(pt);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  };

  drawTrail(tr1, palette.accent);
  drawTrail(tr2, palette.rose);

  const head1 = tr1[tr1.length - 1];
  const head2 = tr2[tr2.length - 1];
  const [hx1, hy1] = project(head1);
  const [hx2, hy2] = project(head2);
  drawGlowDot(ctx, hx1, hy1, 5.5, palette.accent);
  drawGlowDot(ctx, hx2, hy2, 5.5, palette.rose);

  const dist = Math.hypot(head1[0] - head2[0], head1[1] - head2[1], head1[2] - head2[2]);
  drawTag(ctx, 'Quỹ đạo A (gốc)', 32, 30, palette.surface, palette.accent, palette.accent);
  drawTag(ctx, `Quỹ đạo B (+${delta.toFixed(3)})`, 32, 58, palette.surface, palette.rose, palette.rose);
  ctx.restore();

  return [
    { label: 'Khoảng cách 2 hạt', value: dist.toFixed(2), tone: dist > 10 ? 'danger' : 'success' },
    { label: 'Tham số ρ', value: rho.toFixed(1), tone: rho > 24.7 ? 'warning' : 'primary' },
    { label: 'Trạng thái', value: rho > 24.7 ? 'Hỗn loạn cánh bướm' : 'Hội tụ ổn định', tone: 'neutral' },
  ];
}

export function renderCalculusSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'calc-derivative-tangent':
      return renderDerivativeTangent(sim);
    case 'calc-riemann-integral':
      return renderRiemannIntegral(sim);
    case 'calc-ftc-area':
      return renderFtcArea(sim);
    case 'calc-taylor-series':
      return renderTaylorSeries(sim);
    case 'calc-limits-asymptote':
      return renderLimitsEpsDelta(sim);
    case 'calc-solid-revolution':
      return renderSolidRevolution(sim);
    case 'calc-gradient-descent':
      return renderGradientDescent(sim);
    case 'calc-fourier-epicycles':
      return renderFourierEpicycles(sim);
    case 'calc-ode-slope-field':
      return renderOdeSlopeField(sim);
    case 'calc-parametric-cycloid':
      return renderParametricCycloid(sim);
    case 'calc-newton-raphson':
      return renderNewtonRaphson(sim);
    case 'calc-lorenz-chaos':
      return renderLorenzChaos(sim);
    default:
      return [];
  }
}
