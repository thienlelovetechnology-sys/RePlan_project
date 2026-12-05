import { LabReadout, SimContext } from '../types';
import {
  clamp,
  drawArrow,
  drawGlowDot,
  drawGridAxes,
  drawPlotCurve,
  drawTag,
  numParam,
  strParam,
} from './drawUtils';

function renderRcCircuit(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const mode = strParam(params, 'mode', 'charge');
  const res = numParam(params, 'res', 4.0); // kOhm
  const cap = numParam(params, 'cap', 400); // uF

  const tau = res * cap * 0.001; // seconds (kOhm * uF * 1e-3 = s)
  const vMax = 10;
  const tCycle = Math.max(2.5, tau * 4.5);
  const t = ((time % tCycle) + tCycle) % tCycle;
  const vcAt = (sec: number) =>
    mode === 'charge' ? vMax * (1 - Math.exp(-sec / tau)) : vMax * Math.exp(-sec / tau);
  const vNow = vcAt(t);

  // Left: visual capacitor fill level; Right: Vc(t) plot
  const capW = Math.min(130, width * 0.22);
  const capX = 36;
  const capY = height * 0.28;
  const capH = height * 0.48;
  const fillRatio = clamp(vNow / vMax, 0.02, 1);

  ctx.save();
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(capX, capY, capW, capH, 10);
  ctx.fill();
  ctx.stroke();

  const fh = (capH - 12) * fillRatio;
  ctx.fillStyle = mode === 'charge' ? palette.accent : palette.amber;
  ctx.beginPath();
  ctx.roundRect(capX + 6, capY + capH - 6 - fh, capW - 12, fh, 6);
  ctx.fill();

  ctx.fillStyle = palette.text;
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`V_c = ${vNow.toFixed(2)} V`, capX + capW / 2, capY - 12);

  const plotX = capX + capW + 34;
  const rect = { x: plotX, y: 28, w: Math.max(150, width - plotX - 24), h: height - 58 };
  const map = drawGridAxes(ctx, rect, 0, tCycle, 0, 11, palette, {
    xLabel: 'Thời gian (s)',
    yLabel: 'V_c (V)',
  });
  drawPlotCurve(ctx, map, vcAt, 0, tCycle, palette.accent, 2.8);

  const [tauPx, tauPy] = map.toPx(tau, vcAt(tau));
  drawGlowDot(ctx, tauPx, tauPy, 5, palette.teal);
  const [curPx, curPy] = map.toPx(t, vNow);
  drawGlowDot(ctx, curPx, curPy, 6.5, palette.rose);
  drawTag(ctx, `τ = R·C = ${tau.toFixed(2)}s`, rect.x + 12, rect.y + 10, palette.surface, palette.teal, palette.teal);
  ctx.restore();

  return [
    { label: 'Hằng số thời gian τ', value: `${tau.toFixed(2)} s`, tone: 'primary' },
    { label: 'Điện áp tụ V_c', value: `${vNow.toFixed(2)} / 10 V`, tone: 'success' },
    { label: 'Chế độ', value: mode === 'charge' ? 'Đang nạp' : 'Đang xả', tone: 'warning' },
  ];
}

function renderRlcAc(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const freq = numParam(params, 'freq', 50);
  const res = numParam(params, 'res', 30);
  const ind = numParam(params, 'ind', 100) * 0.001; // H
  const cap = 100e-6; // 100 uF

  const omega = 2 * Math.PI * freq;
  const zl = omega * ind;
  const zc = 1 / (omega * cap);
  const z = Math.hypot(res, zl - zc);
  const phi = Math.atan2(zl - zc, res);
  const f0 = 1 / (2 * Math.PI * Math.sqrt(ind * cap));

  // Left: Phasor diagram
  const pxCenter = width * 0.25;
  const pyCenter = height * 0.54;
  const scale = clamp(65 / Math.max(z, 20), 0.7, 2.0);
  const vr = res * scale;
  const vl = zl * scale;
  const vc = zc * scale;
  const vNet = vl - vc;

  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.beginPath();
  ctx.arc(pxCenter, pyCenter, 72, 0, Math.PI * 2);
  ctx.stroke();

  drawArrow(ctx, pxCenter, pyCenter, pxCenter + vr, pyCenter, palette.teal, 2.4, 8, 'U_R');
  drawArrow(ctx, pxCenter, pyCenter, pxCenter, pyCenter - vl, palette.blue, 2.2, 8, 'U_L');
  drawArrow(ctx, pxCenter, pyCenter, pxCenter, pyCenter + vc, palette.amber, 2.2, 8, 'U_C');
  drawArrow(ctx, pxCenter, pyCenter, pxCenter + vr, pyCenter - vNet, palette.rose, 2.8, 9, 'U');

  // Right: Sine waves u(t) and i(t)
  const plotX = width * 0.48;
  const rect = { x: plotX, y: 28, w: width - plotX - 24, h: height - 58 };
  const map = drawGridAxes(ctx, rect, 0, 6.28, -1.5, 1.5, palette, { xLabel: 'ωt', yLabel: 'u, i' });
  const shift = time * 2.5;
  drawPlotCurve(ctx, map, (x) => Math.sin(x - shift), 0, 6.28, palette.blue, 2.2);
  drawPlotCurve(ctx, map, (x) => (35 / Math.max(z, 18)) * Math.sin(x - shift + phi), 0, 6.28, palette.rose, 2.6);
  drawTag(ctx, `Cộng hưởng f₀ ≈ ${f0.toFixed(1)} Hz`, rect.x + 10, rect.y + 10, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Tổng trở Z', value: `${z.toFixed(1)} Ω`, tone: 'primary' },
    { label: 'Độ lệch pha φ', value: `${((phi * 180) / Math.PI).toFixed(1)}°`, tone: Math.abs(phi) < 0.12 ? 'success' : 'warning' },
    { label: 'Tần số cộng hưởng f₀', value: `${f0.toFixed(1)} Hz`, tone: 'neutral' },
  ];
}

function renderDiodeRectifier(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const rectType = strParam(params, 'rectType', 'full');
  const capFilter = numParam(params, 'capFilter', 140);
  const loadR = numParam(params, 'loadR', 4.0);

  const rect = { x: 32, y: 30, w: width - 64, h: height - 62 };
  const map = drawGridAxes(ctx, rect, 0, 4 * Math.PI, -1.35, 1.35, palette, { xLabel: 'Chu kỳ ωt', yLabel: 'V / V_peak' });

  const phase = time * 1.8;
  // AC input (dashed grey)
  drawPlotCurve(ctx, map, (x) => Math.sin(x + phase), 0, 4 * Math.PI, palette.secondary, 1.6, true);

  // Simulate diode + RC capacitor discharge wave
  const tauFactor = (capFilter * loadR) / 280; // dimensionless smoothing
  const evalOut = (x: number): number => {
    const raw = (w: number) => {
      const s = Math.sin(w + phase);
      return rectType === 'full' ? Math.abs(s) : Math.max(0, s);
    };
    if (tauFactor < 0.05) return raw(x);
    let capV = 0;
    const steps = 60;
    const dx = Math.PI / steps;
    const startW = x - Math.PI * 2;
    for (let i = 0; i <= steps * 2; i++) {
      const w = startW + i * dx;
      const target = raw(w);
      capV = Math.max(target, capV * Math.exp(-dx / Math.max(0.15, tauFactor)));
    }
    return capV;
  };

  drawPlotCurve(ctx, map, evalOut, 0, 4 * Math.PI, palette.teal, 2.8, false, 140);
  drawTag(ctx, 'Đứt nét: AC vào · Xanh: Ngõ ra sau chỉnh lưu', rect.x + 12, rect.y + 10, palette.surface, palette.teal, palette.teal);

  const vRipple = capFilter < 10 ? (rectType === 'full' ? 100 : 100) : clamp(100 / (1 + tauFactor * 2.2), 3, 95);
  const vAvg = rectType === 'full'
    ? (0.637 + (1 - 0.637) * clamp(tauFactor / 3, 0, 0.94)) * 12
    : (0.318 + (1 - 0.318) * clamp(tauFactor / 4, 0, 0.9)) * 12;

  return [
    { label: 'Điện áp DC hiệu dụng', value: `${vAvg.toFixed(2)} / 12 V`, tone: 'success' },
    { label: 'Độ gợn sóng (Ripple)', value: `${vRipple.toFixed(0)}%`, tone: vRipple < 20 ? 'primary' : 'warning' },
  ];
}

function renderPwmMotor(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const duty = numParam(params, 'duty', 50);
  const vmax = numParam(params, 'vmax', 12);
  const freqHz = Math.round(numParam(params, 'freqHz', 5));

  const avgV = (duty / 100) * vmax;
  const plotW = width * 0.56;
  const rect = { x: 28, y: 30, w: plotW, h: height - 64 };
  const map = drawGridAxes(ctx, rect, 0, freqHz, -0.5, vmax + 2, palette, { xLabel: 'Chu kỳ xung', yLabel: 'V(t)' });

  // Draw square PWM wave
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const dFrac = duty / 100;
  for (let c = 0; c < freqHz; c++) {
    const [x0, yLo] = map.toPx(c, 0);
    const [, yHi] = map.toPx(c, vmax);
    const [xDrop] = map.toPx(c + dFrac, 0);
    const [xEnd] = map.toPx(c + 1, 0);
    if (c === 0) ctx.moveTo(x0, yLo);
    ctx.lineTo(x0, yHi);
    ctx.lineTo(xDrop, yHi);
    ctx.lineTo(xDrop, yLo);
    ctx.lineTo(xEnd, yLo);
  }
  ctx.stroke();

  // Average DC level line
  const [, avgY] = map.toPx(0, avgV);
  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(rect.x, avgY);
  ctx.lineTo(rect.x + rect.w, avgY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Spinning rotor on the right
  const rcx = plotW + (width - plotW) * 0.54;
  const rcy = height * 0.5;
  const rr = Math.min(72, (width - plotW) * 0.34);
  const spinAng = time * (duty / 100) * 14;

  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(rcx, rcy, rr, 0, Math.PI * 2);
  ctx.stroke();

  for (let b = 0; b < 4; b++) {
    const ang = spinAng + (b * Math.PI) / 2;
    ctx.strokeStyle = b % 2 === 0 ? palette.accent : palette.teal;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(rcx + Math.cos(ang) * (rr - 10), rcy + Math.sin(ang) * (rr - 10));
    ctx.stroke();
  }
  drawGlowDot(ctx, rcx, rcy, 9, palette.amber);
  drawTag(ctx, `V_avg = ${avgV.toFixed(1)} V`, rect.x + 10, rect.y + 10, palette.surface, palette.rose, palette.rose);
  ctx.restore();

  return [
    { label: 'Áp trung bình V_avg', value: `${avgV.toFixed(2)} V`, tone: 'primary' },
    { label: 'Tốc độ động cơ', value: `${Math.round(duty * 24)} rpm`, tone: 'success' },
  ];
}

function renderPidController(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const kp = numParam(params, 'kp', 2.0);
  const ki = numParam(params, 'ki', 0.6);
  const kd = numParam(params, 'kd', 0.9);

  // Step response simulation: y'' = u - damping*y' - k_spring*y
  const dtStep = 0.04;
  const steps = 160;
  const yPts: number[] = [];
  let y = 0;
  let v = 0;
  let integral = 0;
  let prevErr = 1;
  let maxY = 0;
  const setpoint = 1.0;

  for (let i = 0; i <= steps; i++) {
    yPts.push(y);
    if (y > maxY) maxY = y;
    const err = setpoint - y;
    integral = clamp(integral + err * dtStep, -5, 5);
    const deriv = (err - prevErr) / dtStep;
    prevErr = err;
    const u = kp * err + ki * integral + kd * deriv;
    const acc = (u - 0.55 * v - 0.15 * y);
    v += acc * dtStep;
    y += v * dtStep;
  }

  const maxTime = steps * dtStep;
  const rect = { x: 34, y: 26, w: width - 58, h: height - 56 };
  const map = drawGridAxes(ctx, rect, 0, maxTime, 0, Math.max(1.75, maxY + 0.3), palette, {
    xLabel: 'Thời gian (s)',
    yLabel: 'Đáp ứng y(t)',
  });

  // Setpoint dashed line at y=1
  const [, sy] = map.toPx(0, 1);
  ctx.save();
  ctx.strokeStyle = palette.teal;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(rect.x, sy);
  ctx.lineTo(rect.x + rect.w, sy);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  yPts.forEach((val, idx) => {
    const [px, py] = map.toPx(idx * dtStep, val);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  drawTag(ctx, 'Đứt nét: Mục tiêu (1.0) · Liền: y(t)', rect.x + rect.w - 10, rect.y + 10, palette.surface, palette.accent, palette.accent, 'right');
  ctx.restore();

  const overshoot = Math.max(0, (maxY - 1) * 100);
  const steadyErr = Math.abs(1 - yPts[yPts.length - 1]) * 100;

  return [
    { label: 'Độ vọt lố (Overshoot)', value: `${overshoot.toFixed(1)}%`, tone: overshoot > 20 ? 'danger' : 'success' },
    { label: 'Sai lệch tĩnh', value: `${steadyErr.toFixed(1)}%`, tone: steadyErr > 5 ? 'warning' : 'primary' },
  ];
}

function drawGearWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  teeth: number,
  angle: number,
  fill: string,
  stroke: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const toothH = 8;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.45) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.9) / teeth) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a0) * (r + toothH), Math.sin(a0) * (r + toothH));
    else ctx.lineTo(Math.cos(a0) * (r + toothH), Math.sin(a0) * (r + toothH));
    ctx.lineTo(Math.cos(a1) * (r + toothH), Math.sin(a1) * (r + toothH));
    ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stroke;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(8, r * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderGearTrain(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const z1 = numParam(params, 'z1', 12);
  const z2 = numParam(params, 'z2', 24);
  const rpm1 = numParam(params, 'rpm1', 60);

  const ratio = z2 / z1;
  const rpm2 = rpm1 / ratio;
  const r1 = clamp(z1 * 3.2, 28, 86);
  const r2 = clamp(z2 * 3.2, 34, 112);

  const totalW = r1 + r2 + 12;
  const x1 = width * 0.5 - totalW * 0.5 + r1;
  const x2 = x1 + r1 + r2 + 10;
  const cy = height * 0.54;

  const ang1 = (time * rpm1 * Math.PI) / 30;
  const ang2 = -ang1 / ratio + Math.PI / z2;

  ctx.save();
  drawGearWheel(ctx, x1, cy, r1, z1, ang1, palette.subtle, palette.blue);
  drawGearWheel(ctx, x2, cy, r2, z2, ang2, palette.subtle, palette.accent);

  drawTag(ctx, `Bánh 1: ${z1} răng (${rpm1} rpm)`, x1, cy + r1 + 22, palette.surface, palette.blue, palette.blue, 'center');
  drawTag(ctx, `Bánh 2: ${z2} răng (${rpm2.toFixed(1)} rpm)`, x2, cy + r2 + 22, palette.surface, palette.accent, palette.accent, 'center');
  ctx.restore();

  return [
    { label: 'Tỉ số truyền i = Z₂/Z₁', value: `${ratio.toFixed(2)}×`, tone: 'primary' },
    { label: 'Tốc độ ra ω₂', value: `${rpm2.toFixed(1)} rpm`, tone: 'success' },
    { label: 'Khuếch đại lực', value: `${ratio.toFixed(2)}× mô-men`, tone: 'warning' },
  ];
}

function renderLeverPulley(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const m1 = numParam(params, 'm1', 4.0);
  const d1 = numParam(params, 'd1', 2.0);
  const m2 = numParam(params, 'm2', 2.0);
  const d2 = numParam(params, 'd2', 4.0);

  const t1 = m1 * d1 * 9.8;
  const t2 = m2 * d2 * 9.8;
  const diff = t2 - t1;
  const tilt = clamp(diff / 220, -0.32, 0.32);

  const cx = width * 0.5;
  const cy = height * 0.58;
  const meterPx = Math.min(width * 0.08, 48);

  ctx.save();
  // Fulcrum triangle
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 4);
  ctx.lineTo(cx - 24, cy + 54);
  ctx.lineTo(cx + 24, cy + 54);
  ctx.closePath();
  ctx.fill();

  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Beam
  const halfLen = 5.4 * meterPx;
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-halfLen, -7, halfLen * 2, 14, 6);
  ctx.fill();
  ctx.stroke();

  // Left and Right weights
  const drawMass = (x: number, m: number, color: string, label: string) => {
    const s = 26 + m * 3.2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - s / 2, -7 - s, s, s, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, -7 - s / 2 + 4);
  };
  drawMass(-d1 * meterPx, m1, palette.blue, `${m1}kg`);
  drawMass(d2 * meterPx, m2, palette.rose, `${m2}kg`);
  ctx.restore();

  const balanced = Math.abs(diff) < 1.5;
  drawTag(ctx, balanced ? 'Cân bằng hoàn hảo!' : diff > 0 ? 'Lệch phải' : 'Lệch trái', cx, 24, palette.surface, balanced ? palette.teal : palette.amber, balanced ? palette.teal : palette.amber, 'center');

  return [
    { label: 'Mô-men trái (τ₁)', value: `${t1.toFixed(1)} N·m`, tone: 'primary' },
    { label: 'Mô-men phải (τ₂)', value: `${t2.toFixed(1)} N·m`, tone: 'warning' },
    { label: 'Trạng thái', value: balanced ? 'Cân bằng' : diff > 0 ? 'Nghiêng phải' : 'Nghiêng trái', tone: balanced ? 'success' : 'danger' },
  ];
}

function renderBernoulliVenturi(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const throat = numParam(params, 'throat', 45) / 100;
  const flow = numParam(params, 'flow', 2.0);

  const pipeX = 48;
  const pipeW = width - 96;
  const pipeY = height * 0.62;
  const maxHalfH = 56;
  const minHalfH = maxHalfH * throat;

  const halfHeightAt = (u: number) => {
    const neck = Math.exp(-Math.pow((u - 0.5) / 0.16, 2));
    return maxHalfH - (maxHalfH - minHalfH) * neck;
  };

  ctx.save();
  // Draw pipe walls
  ctx.fillStyle = palette.isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)';
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const x = pipeX + u * pipeW;
    const y = pipeY - halfHeightAt(u);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = 80; i >= 0; i--) {
    const u = i / 80;
    ctx.lineTo(pipeX + u * pipeW, pipeY + halfHeightAt(u));
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Two manometer pressure columns at u=0.18 (wide) and u=0.5 (throat)
  const v1 = flow;
  const v2 = flow / Math.max(0.25, throat);
  const p1 = 100;
  const p2 = clamp(p1 - 12 * (v2 * v2 - v1 * v1), 12, 95);

  const drawGauge = (u: number, pVal: number, label: string, col: string) => {
    const gx = pipeX + u * pipeW;
    const topWall = pipeY - halfHeightAt(u);
    const colH = 95;
    const liqH = (pVal / 100) * (colH - 8);
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.border;
    ctx.fillRect(gx - 12, topWall - colH, 24, colH);
    ctx.strokeRect(gx - 12, topWall - colH, 24, colH);
    ctx.fillStyle = col;
    ctx.fillRect(gx - 10, topWall - liqH, 20, liqH);
    drawTag(ctx, label, gx, topWall - colH - 28, palette.surface, col, col, 'center');
  };

  drawGauge(0.18, p1, `P₁ cao (v=${v1.toFixed(1)})`, palette.blue);
  drawGauge(0.5, p2, `P₂ thấp (v=${v2.toFixed(1)})`, palette.rose);

  // Moving fluid tracer particles accelerating in throat
  for (let i = 0; i < 24; i++) {
    const rawU = ((time * flow * 0.16 + i * 0.13) % 1);
    const lane = ((i % 5) - 2) * 0.34;
    const x = pipeX + rawU * pipeW;
    const y = pipeY + lane * halfHeightAt(rawU);
    drawGlowDot(ctx, x, y, 4, palette.accent);
  }
  ctx.restore();

  return [
    { label: 'Vận tốc vùng rộng v₁', value: `${v1.toFixed(2)} m/s`, tone: 'primary' },
    { label: 'Vận tốc cổ thắt v₂', value: `${v2.toFixed(2)} m/s`, tone: 'warning' },
    { label: 'Áp suất cổ thắt P₂', value: `${p2.toFixed(0)} kPa (giảm)`, tone: 'danger' },
  ];
}

function renderAirfoilLift(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const aoa = numParam(params, 'aoa', 8);
  const v = numParam(params, 'windSpeed', 85);

  const stalled = aoa > 16;
  const cl = stalled ? Math.max(0.2, 1.55 - (aoa - 16) * 0.18) : clamp(0.25 + aoa * 0.1, -0.3, 1.85);
  const liftN = 0.0012 * v * v * cl;

  const cx = width * 0.48;
  const cy = height * 0.54;
  const rad = (-aoa * Math.PI) / 180;

  ctx.save();
  // Streamlines around foil
  for (let l = -3; l <= 3; l++) {
    const baseY = cy + l * 32;
    ctx.strokeStyle = stalled && l <= 0 ? palette.rose : palette.blue;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 24; x <= width - 24; x += 12) {
      const distX = (x - cx) / 110;
      const push = Math.exp(-distX * distX * 1.4);
      const deflect = l < 0 ? -18 * push : l > 0 ? 12 * push : 0;
      const wake = x > cx + 60 && stalled ? Math.sin(x * 0.1 - time * 12 + l) * 10 : 0;
      const py = baseY + deflect + (x > cx ? aoa * 0.9 * push : 0) + wake;
      if (x === 24) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Airfoil silhouette
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad);
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-78, 4);
  ctx.quadraticCurveTo(-18, -32, 82, 4);
  ctx.quadraticCurveTo(-10, 14, -78, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Lift & Drag force vectors
  if (liftN > 0) {
    drawArrow(ctx, cx, cy, cx, cy - clamp(liftN * 7, 18, 120), palette.teal, 3, 9, 'Lực nâng L');
  }
  drawArrow(ctx, cx, cy, cx + clamp(24 + (stalled ? 48 : Math.abs(aoa) * 2), 20, 95), cy, palette.amber, 2.4, 8, 'Cản D');
  drawTag(ctx, stalled ? 'CẢNH BÁO: THẤT TỐC (STALL)!' : `Góc tấn α = ${aoa}° · Bay ổn định`, 20, 20, palette.surface, stalled ? palette.rose : palette.teal, stalled ? palette.rose : palette.teal);
  ctx.restore();

  return [
    { label: 'Lực nâng L', value: `${liftN.toFixed(1)} kN`, tone: stalled ? 'danger' : 'success' },
    { label: 'Hệ số nâng C_L', value: cl.toFixed(2), tone: 'primary' },
    { label: 'Trạng thái dòng khí', value: stalled ? 'Xoáy rối (Stall)' : 'Chảy tầng êm', tone: stalled ? 'danger' : 'success' },
  ];
}

function renderHeatConduction(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const material = strParam(params, 'material', 'copper');
  const tLeft = numParam(params, 'tLeft', 160);
  const tRight = numParam(params, 'tRight', 20);

  const alpha = material === 'copper' ? 1.4 : material === 'steel' ? 0.55 : 0.14;
  const elapsed = (time % 10) * alpha + 0.15;

  const segs = 28;
  const temps: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = i / segs;
    const steady = tLeft + (tRight - tLeft) * x;
    const transient = -(tLeft - tRight) * Math.sin(Math.PI * x) * Math.exp(-elapsed * 1.4) * 0.72;
    temps.push(steady + transient);
  }

  // Top: heated rod bar with thermal color gradient
  const barX = 42;
  const barW = width - 84;
  const barY = 48;
  const barH = 48;
  const segW = barW / temps.length;

  ctx.save();
  temps.forEach((temp, idx) => {
    const norm = clamp((temp - 10) / 200, 0, 1);
    const r = Math.round(59 + norm * 190);
    const g = Math.round(130 - Math.abs(norm - 0.45) * 90);
    const b = Math.round(246 - norm * 220);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(barX + idx * segW, barY, segW + 1, barH);
  });
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, barH);

  // Bottom: temperature profile curve T(x)
  const rect = { x: barX, y: barY + barH + 34, w: barW, h: height - (barY + barH + 68) };
  const map = drawGridAxes(ctx, rect, 0, 1, 0, 230, palette, { xLabel: 'Chiều dài x/L', yLabel: 'T(°C)' });
  ctx.strokeStyle = palette.rose;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  temps.forEach((temp, idx) => {
    const [px, py] = map.toPx(idx / segs, temp);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  const midTemp = temps[Math.floor(temps.length / 2)];
  drawTag(ctx, `Nhiệt độ tại giữa thanh: ${midTemp.toFixed(1)}°C`, barX, 14, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Nhiệt độ giữa thanh', value: `${midTemp.toFixed(1)} °C`, tone: 'warning' },
    { label: 'Độ dẫn nhiệt α', value: material === 'copper' ? 'Cao (Đồng)' : material === 'steel' ? 'TB (Thép)' : 'Thấp (Gốm)', tone: 'primary' },
  ];
}

function renderCarnotEngine(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette, time } = sim;
  const tHot = numParam(params, 'tHot', 700);
  const tCold = numParam(params, 'tCold', 300);

  const eta = clamp(1 - tCold / Math.max(tHot, tCold + 10), 0.05, 0.9);
  const ph = ((time * 0.55) % 1) * 4; // 4 strokes: 0-1 exp isoT, 1-2 adiab, 2-3 comp isoT, 3-4 adiab

  // Left: piston cylinder animated
  const cylX = 46;
  const cylY = 58;
  const cylW = Math.min(140, width * 0.24);
  const cylH = height - 104;
  let volNorm = 0.2;
  let strokeLabel = '1. Giãn đẳng nhiệt (Nhận Q_h)';
  if (ph < 1) {
    volNorm = 0.25 + ph * 0.35;
  } else if (ph < 2) {
    volNorm = 0.6 + (ph - 1) * 0.3;
    strokeLabel = '2. Giãn đoạn nhiệt (Sinh công)';
  } else if (ph < 3) {
    volNorm = 0.9 - (ph - 2) * 0.35;
    strokeLabel = '3. Nén đẳng nhiệt (Thải Q_c)';
  } else {
    volNorm = 0.55 - (ph - 3) * 0.3;
    strokeLabel = '4. Nén đoạn nhiệt';
  }

  ctx.save();
  const gasH = cylH * volNorm;
  const gasTop = cylY + cylH - gasH;
  ctx.fillStyle = ph < 2 ? 'rgba(249, 115, 22, 0.28)' : 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(cylX, gasTop, cylW, gasH);

  // Piston head
  ctx.fillStyle = palette.axis;
  ctx.fillRect(cylX - 2, gasTop - 14, cylW + 4, 14);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(cylX, cylY, cylW, cylH);

  // Right: P-V diagram loop
  const plotX = cylX + cylW + 42;
  const rect = { x: plotX, y: 34, w: Math.max(150, width - plotX - 24), h: height - 70 };
  const map = drawGridAxes(ctx, rect, 0.1, 1.1, 0, 1.2, palette, { xLabel: 'Thể tích V', yLabel: 'Áp suất P' });

  const loopPts: Array<[number, number]> = [];
  const scaleH = tHot / 800;
  const scaleC = tCold / 800;
  for (let i = 0; i <= 20; i++) loopPts.push([0.22 + (i / 20) * 0.38, (0.28 * scaleH) / (0.22 + (i / 20) * 0.38)]);
  for (let i = 1; i <= 20; i++) {
    const v = 0.6 + (i / 20) * 0.32;
    loopPts.push([v, (0.28 * scaleH * Math.pow(0.6 / v, 1.4)) / 0.6]);
  }
  for (let i = 1; i <= 20; i++) {
    const v = 0.92 - (i / 20) * 0.38;
    loopPts.push([v, (0.28 * scaleC) / v]);
  }
  for (let i = 1; i <= 20; i++) {
    const v = 0.54 - (i / 20) * 0.32;
    loopPts.push([v, (0.28 * scaleC * Math.pow(0.54 / v, 1.4)) / 0.54]);
  }

  ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  loopPts.forEach(([vPt, pPt], idx) => {
    const [px, py] = map.toPx(vPt, clamp(pPt, 0.05, 1.15));
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const curPt = loopPts[Math.min(loopPts.length - 1, Math.floor((ph / 4) * loopPts.length))];
  const [dotX, dotY] = map.toPx(curPt[0], clamp(curPt[1], 0.05, 1.15));
  drawGlowDot(ctx, dotX, dotY, 6.5, palette.rose);

  drawTag(ctx, strokeLabel, cylX, 14, palette.surface, palette.accent, palette.accent);
  ctx.restore();

  return [
    { label: 'Hiệu suất Carnot η_max', value: `${(eta * 100).toFixed(1)}%`, tone: 'success' },
    { label: 'Kỳ hiện tại', value: strokeLabel, tone: 'primary' },
  ];
}

function renderBeamBending(sim: SimContext): LabReadout[] {
  const { ctx, width, height, params, palette } = sim;
  const aFrac = numParam(params, 'loadPos', 50) / 100;
  const loadF = numParam(params, 'loadF', 55);
  const stiff = numParam(params, 'stiff', 1.2);

  const bx = 46;
  const bw = width - 92;
  const beamY = height * 0.34;
  const loadX = bx + aFrac * bw;

  // Euler-Bernoulli deflection & bending moment
  const deflAt = (xFrac: number) => {
    const a = aFrac;
    const b = 1 - a;
    const raw =
      xFrac <= a
        ? (b * xFrac * (1 - b * b - xFrac * xFrac))
        : (a * (1 - xFrac) * (1 - a * a - (1 - xFrac) * (1 - xFrac)));
    return clamp(raw * (loadF / stiff) * 2.1, 0, 76);
  };

  ctx.save();
  // Supports
  [bx, bx + bw].forEach((sx) => {
    ctx.fillStyle = palette.secondary;
    ctx.beginPath();
    ctx.moveTo(sx, beamY + 6);
    ctx.lineTo(sx - 12, beamY + 26);
    ctx.lineTo(sx + 12, beamY + 26);
    ctx.closePath();
    ctx.fill();
  });

  // Load arrow
  const loadY = beamY + deflAt(aFrac);
  drawArrow(ctx, loadX, loadY - 58, loadX, loadY - 6, palette.rose, 3.2, 9, `P = ${loadF} kN`);

  // Deflected beam
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const px = bx + u * bw;
    const py = beamY + deflAt(u);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Bottom: Bending moment diagram M(x)
  const rect = { x: bx, y: height * 0.58, w: bw, h: height * 0.32 };
  const map = drawGridAxes(ctx, rect, 0, 1, 0, 30, palette, { xLabel: 'Nhịp cầu x/L', yLabel: 'M(x) kN·m' });
  const mMax = loadF * aFrac * (1 - aFrac) * 1.0; // Normalized L=1 -> P*a*b

  const [mx0, my0] = map.toPx(0, 0);
  const [mxPeak, myPeak] = map.toPx(aFrac, clamp(mMax * 1.4, 1, 28));
  const [mx1, my1] = map.toPx(1, 0);

  ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  ctx.strokeStyle = palette.amber;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(mx0, my0);
  ctx.lineTo(mxPeak, myPeak);
  ctx.lineTo(mx1, my1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const maxDeflMm = (loadF * aFrac * (1 - aFrac)) / stiff * 4.2;
  return [
    { label: 'Mô-men uốn cực đại M_max', value: `${(mMax * 10).toFixed(1)} kN·m`, tone: 'warning' },
    { label: 'Độ võng tối đa δ_max', value: `${maxDeflMm.toFixed(1)} mm`, tone: maxDeflMm > 45 ? 'danger' : 'primary' },
  ];
}

export function renderEngineeringSim(id: string, sim: SimContext): LabReadout[] {
  switch (id) {
    case 'eng-rc-circuit':
      return renderRcCircuit(sim);
    case 'eng-rlc-ac':
      return renderRlcAc(sim);
    case 'eng-diode-rectifier':
      return renderDiodeRectifier(sim);
    case 'eng-pwm-motor':
      return renderPwmMotor(sim);
    case 'eng-pid-controller':
      return renderPidController(sim);
    case 'eng-gear-train':
      return renderGearTrain(sim);
    case 'eng-lever-pulley':
      return renderLeverPulley(sim);
    case 'eng-bernoulli-venturi':
      return renderBernoulliVenturi(sim);
    case 'eng-airfoil-lift':
      return renderAirfoilLift(sim);
    case 'eng-heat-conduction':
      return renderHeatConduction(sim);
    case 'eng-carnot-engine':
      return renderCarnotEngine(sim);
    case 'eng-beam-bending':
      return renderBeamBending(sim);
    default:
      return [];
  }
}
